import type { NextRequest } from "next/server";
import { isRefusalReason } from "@/lib/refusal-reasons";
import { z } from "zod";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { getTalkSetup } from "@/lib/content";
import { describeJaWithReading } from "@/lib/furigana";
import { memoryForTutor, readMateMemory } from "@/lib/memory";
import { loadScripts } from "@/lib/scripts";
import { TALK_RECENT_MESSAGES } from "@/lib/settings";
import { buildTutorRequest, findLearnerLine, fixReplyReadings } from "@/lib/talk";
import { runTutor, TutorError } from "@/lib/tutor";
import { TutorRequestSchema } from "@/lib/tutor-schema";

// AI 대화 API. 화면은 챕터 id, 고른 상대 반응, 최근 대화, 내 말만 보낸다.
// 상황극과 챕터 문장(잠금 챕터의 교리 문장 포함)은 서버가 챕터 데이터에서 채운다.
// 대화 내용은 저장하지 않는다. MATE는 지난 대화 요약(대화 기억, Step 5)이 있으면 읽어서 튜터에게 보낸다.
const TalkRequestSchema = z.object({
  chapter_id: z.string().min(1).max(100),
  reaction: z.enum(["accept", "refuse", "persuade"]).nullable(),
  /** 전도 거리: 거절·망설임 이유 id (lib/refusal-reasons.ts). 목록에 없으면 쓰지 않는다 */
  reason: z.string().max(30).optional(),
  recent_messages: z
    .array(
      z.object({
        role: z.enum(["ai", "user"]),
        text: z.string().trim().min(1).max(300),
      }),
    )
    .max(TALK_RECENT_MESSAGES),
  user_text: z.string().trim().max(200),
  /** 학습자가 실제로 한 말 (user_text가 고친 문장일 때만). 메아리 코칭용 */
  user_original: z.string().trim().max(200).optional(),
});

export async function POST(request: NextRequest) {
  // Proxy가 먼저 막지만, 공식 문서 권고대로 API 안에서도 한 번 더 확인한다.
  if (!(await isRequestUnlocked(request))) {
    return Response.json({ error: lockedMessage() }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "요청 내용이 JSON 형식이 아니에요." }, { status: 400 });
  }

  const parsed = TalkRequestSchema.safeParse(body);
  if (!parsed.success) {
    const fields = [
      ...new Set(parsed.error.issues.map((issue) => issue.path.map(String).join(".") || "(전체)")),
    ];
    return Response.json({ error: `입력값을 확인해 주세요: ${fields.join(", ")}` }, { status: 400 });
  }
  const { chapter_id, reaction, reason, recent_messages, user_text, user_original } = parsed.data;

  // 챕터 상황극 또는 MATE 캐릭터 (2026-11-29: chapter_id에 MATE id도 받는다)
  const [setup, examples] = await Promise.all([getTalkSetup(chapter_id), loadScripts(chapter_id)]);
  if (!setup) {
    return Response.json({ error: "이 챕터는 아직 대화를 준비 중이에요." }, { status: 404 });
  }
  const { chapter, scenario, items } = setup;
  // MATE 대화 기억: 이 사람의 지난 대화 요약 (없으면 "")
  const memory = setup.kind === "mate" ? memoryForTutor(await readMateMemory(chapter.id)) : "";
  // 빈 말은 AI가 먼저 말하는 상황극의 첫 요청에서만 보낸다.
  if (user_text === "" && (recent_messages.length > 0 || scenario.first_speaker === "user")) {
    return Response.json({ error: "보낼 말이 비어 있어요." }, { status: 400 });
  }

  const tutorInput = TutorRequestSchema.safeParse(
    buildTutorRequest({
      chapter,
      scenario,
      items,
      reaction,
      reason: isRefusalReason(reason) ? reason : null,
      recent: recent_messages,
      userText: user_text,
      userOriginal: user_original && user_original !== user_text ? user_original : undefined,
      examples,
      memory,
    }),
  );
  if (!tutorInput.success) {
    // 상황극 설명이 너무 긴 경우 등 (관리자 데이터 문제)
    console.error("[api/talk] 튜터 입력이 형식에 맞지 않아요", chapter_id, tutorInput.error.issues);
    return Response.json({ error: "이 챕터의 상황극 설정을 확인해야 해요." }, { status: 500 });
  }

  try {
    let { reply: raw, meta } = await runTutor(tutorInput.data);
    // 상대가 학습자 카드 문장(특히 학습자가 할 질문)을 말했으면 한 번만 다시 답하게 한다 (2026-11-29).
    const echoed = findLearnerLine(raw.reply_ja, items);
    // 이 교회 예배는 토요일이다. 말이나 힌트에 "일요일 + 교회/예배"가 나오면 한 번만 다시 답하게 한다 (2026-11-29).
    const sunday = mentionsSundayWorship([raw.reply_ja, raw.hints.a.ja, raw.hints.b.ja]);
    if (echoed || sunday) {
      console.warn(`[api/talk] 다시 요청해요(${echoed ? "학습자 문장" : "일요일 예배"}): ${chapter_id}`);
      ({ reply: raw, meta } = await runTutor({
        ...tutorInput.data,
        note: (echoed
          ? `직전 답에서 너는 학습자가 할 말 「${echoed}」를 말했다. 이 문장은 학습자 몫이다. 상대 역할로 다시 답한다.`
          : "직전 답이나 hints에 일요일 예배가 나왔다. 이 교회 예배는 토요일이다. 일요일 예배를 말하지 않고 다시 답한다."
        ).slice(0, 300),
      }));
    }
    const reply = fixReplyReadings(raw);
    if (process.env.NODE_ENV !== "production") {
      // 개발 모드에서만 토큰 수를 남긴다 (비용 어림용, 2026-11-29).
      console.log(`[api/talk] tokens in ${meta.inputTokens} out ${meta.outputTokens}`);
    }
    // 모든 한자에 후리가나, 그리고 한글 발음을 붙여 보낸다 (AI가 적은 읽기 대신 서버가 만든다).
    // 내 말의 뜻과 교정은 보내기 전에 /api/talk/check에서 받는다 (2026-11-23).
    const [replyView, aView, bView] = await Promise.all([
      // AI가 적어 준 읽기로 사전이 틀리게 읽은 낱말(辛い→からい 등)을 고친다 (2026-11-29).
      describeJaWithReading(reply.reply_ja, reply.reading),
      describeJaWithReading(reply.hints.a.ja, reply.hints.a.reading),
      describeJaWithReading(reply.hints.b.ja, reply.hints.b.reading),
    ]);
    return Response.json({
      reply,
      display: { reply: replyView, a: aView, b: bView },
      ms: meta.ms,
    });
  } catch (error) {
    if (error instanceof TutorError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("[api/talk]", error);
    return Response.json({ error: "서버 오류가 났어요." }, { status: 500 });
  }
}

/** 일요일(日曜)과 교회·예배(教会·礼拝)가 한 문장에 함께 나오는지 */
function mentionsSundayWorship(lines: string[]): boolean {
  return lines.some((line) => /日曜/.test(line) && /教会|礼拝|ミサ/.test(line));
}
