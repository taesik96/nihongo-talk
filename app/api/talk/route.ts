import type { NextRequest } from "next/server";
import { isRefusalReason } from "@/lib/refusal-reasons";
import { z } from "zod";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { getTalkSetup } from "@/lib/content";
import { describeJaWithReading } from "@/lib/furigana";
import { memoryForTutor, readMateMemory } from "@/lib/memory";
import { loadScripts } from "@/lib/scripts";
import { TALK_RECENT_MESSAGES } from "@/lib/settings";
import { buildTutorRequest, findLearnerLine, fixReadingLine, fixReplyReadings } from "@/lib/talk";
import { readPartialJsonString, runTutor, runTutorStream, TutorError } from "@/lib/tutor";
import { TutorRequestSchema } from "@/lib/tutor-schema";

// AI 대화 API. 화면은 챕터 id, 고른 상대 반응, 최근 대화, 내 말만 보낸다.
// 상황극과 챕터 문장(잠금 챕터의 교리 문장 포함)은 서버가 챕터 데이터에서 채운다.
// 대화 내용은 저장하지 않는다. MATE는 지난 대화 요약(대화 기억, Step 5)이 있으면 읽어서 튜터에게 보낸다.
// Vercel 함수 실행 시간 한도 (초). 답을 다시 요청하는 경우까지 넉넉히 둔다 (2026-12-13).
export const maxDuration = 60;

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

  // 답은 줄마다 JSON 하나(NDJSON)로 흘려보낸다 (2026-12-13 관리자: 답이 느리다).
  //  {type:"text", reply_ja}: 상대 말이 다 써지면 먼저 보여 준다
  //  {type:"speak", text}: 읽기(히라가나)를 문장이 끝날 때마다 보내 화면이 첫 문장부터 읽는다
  //  {type:"reset"}: 먼저 보낸 말을 버린다 (다시 요청할 때)
  //  {type:"done", reply, display, ms} / {type:"error", error, status}
  const input = tutorInput.data;
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: object) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // 화면이 연결을 끊었다 (교정이 있어 미리 보낸 답을 버린 경우 등)
        }
      };
      let shown = false;
      let echoedEarly: string | null = null;
      let replyJa = "";
      let spokenUpTo = 0;
      const onText = (snapshot: string) => {
        if (echoedEarly) return;
        const ja = readPartialJsonString(snapshot, "reply_ja");
        if (!ja?.complete) return;
        if (!shown) {
          shown = true;
          // 상대가 학습자 카드 문장을 말했으면 보여 주지 않고 아래에서 다시 요청한다
          echoedEarly = findLearnerLine(ja.value, items);
          if (echoedEarly) return;
          replyJa = ja.value;
          send({ type: "text", reply_ja: ja.value });
        }
        const reading = readPartialJsonString(snapshot, "reading");
        if (!reading) return;
        const ready = reading.complete ? reading.value.length : sentenceEnd(reading.value);
        if (ready <= spokenUpTo) return;
        const part = reading.value.slice(spokenUpTo, ready).trim();
        spokenUpTo = ready;
        if (part) send({ type: "speak", text: fixReadingLine(replyJa, part) });
      };

      try {
        let { reply: raw, meta } = await runTutorStream(input, onText, request.signal);
        // 상대가 학습자 카드 문장(특히 학습자가 할 질문)을 말했으면 한 번만 다시 답하게 한다 (2026-11-29).
        const echoed = echoedEarly ?? findLearnerLine(raw.reply_ja, items);
        // 이 교회 예배는 토요일이다. 말이나 힌트에 "일요일 + 교회/예배"가 나오면 한 번만 다시 답하게 한다 (2026-11-29).
        const sunday = mentionsSundayWorship([raw.reply_ja, raw.hints.a.ja, raw.hints.b.ja]);
        if (echoed || sunday) {
          console.warn(`[api/talk] 다시 요청해요(${echoed ? "학습자 문장" : "일요일 예배"}): ${chapter_id}`);
          if (shown && !echoedEarly) send({ type: "reset" });
          ({ reply: raw, meta } = await runTutor({
            ...input,
            note: (echoed
              ? `직전 답에서 너는 학습자가 할 말 「${echoed}」를 말했다. 이 문장은 학습자 몫이다. 상대 역할로 다시 답한다.`
              : "직전 답이나 hints에 일요일 예배가 나왔다. 이 교회 예배는 토요일이다. 일요일 예배를 말하지 않고 다시 답한다."
            ).slice(0, 300),
          }));
        }
        const reply = fixReplyReadings(raw);
        if (process.env.NODE_ENV !== "production") {
          // 개발 모드에서만 토큰 수를 남긴다 (비용 어림용, 2026-11-29).
          console.log(`[api/talk] tokens in ${meta.inputTokens} out ${meta.outputTokens} ${meta.ms}ms`);
        }
        // 모든 한자에 후리가나, 그리고 한글 발음을 붙여 보낸다 (AI가 적은 읽기 대신 서버가 만든다).
        const [replyView, aView, bView] = await Promise.all([
          // AI가 적어 준 읽기로 사전이 틀리게 읽은 낱말(辛い→からい 등)을 고친다 (2026-11-29).
          describeJaWithReading(reply.reply_ja, reply.reading),
          describeJaWithReading(reply.hints.a.ja, reply.hints.a.reading),
          describeJaWithReading(reply.hints.b.ja, reply.hints.b.reading),
        ]);
        send({ type: "done", reply, display: { reply: replyView, a: aView, b: bView }, ms: meta.ms });
      } catch (error) {
        if (request.signal.aborted) {
          // 화면이 버린 요청이라 알릴 곳이 없다
        } else if (error instanceof TutorError) {
          send({ type: "error", error: error.message, status: error.status });
        } else {
          console.error("[api/talk]", error);
          send({ type: "error", error: "서버 오류가 났어요.", status: 500 });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // 이미 닫혔다
        }
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}

/** 문장이 끝난 곳(。！？ 뒤)까지의 길이. 끝난 문장이 없으면 0 */
function sentenceEnd(text: string): number {
  let end = 0;
  for (let i = 0; i < text.length; i++) if ("。！？!?".includes(text[i])) end = i + 1;
  return end;
}

/** 일요일(日曜)과 교회·예배(教会·礼拝)가 한 문장에 함께 나오는지 */
function mentionsSundayWorship(lines: string[]): boolean {
  return lines.some((line) => /日曜/.test(line) && /教会|礼拝|ミサ/.test(line));
}
