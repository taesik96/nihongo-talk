import type { NextRequest } from "next/server";
import { z } from "zod";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { getTalkSetup } from "@/lib/content";
import { describeJaWithReading } from "@/lib/furigana";
import { buildCheckRequest, dropPunctuationOnlyCorrection, dropSameSoundCorrection } from "@/lib/talk";
import { runCheck, TutorError } from "@/lib/tutor";
import { CheckRequestSchema } from "@/lib/tutor-schema";

// Vercel 함수 실행 시간 한도 (초, 2026-12-13)
export const maxDuration = 30;

// 보내기 전 확인 API (2026-11-23). 내가 한 말의 한국어 뜻과, 고칠 곳이 있으면 고친 문장을 돌려준다.
// 화면은 챕터 id, 바로 앞 상대 말, 내 말만 보낸다. 상황과 챕터 문장은 서버가 채운다.
// 말한 글자는 저장하지 않는다.
const TalkCheckSchema = z.object({
  chapter_id: z.string().min(1).max(100),
  previous_ai: z.string().trim().max(300),
  user_text: z.string().trim().min(1).max(200),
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
  const parsed = TalkCheckSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "입력값을 확인해 주세요." }, { status: 400 });
  }
  const { chapter_id, previous_ai, user_text } = parsed.data;

  const setup = await getTalkSetup(chapter_id);
  if (!setup) {
    return Response.json({ error: "이 챕터는 아직 대화를 준비 중이에요." }, { status: 404 });
  }
  const { chapter, scenario, items } = setup;

  const checkInput = CheckRequestSchema.safeParse(
    buildCheckRequest({ chapter, scenario, items, previousAi: previous_ai, userText: user_text }),
  );
  if (!checkInput.success) {
    console.error("[api/talk/check] 확인 입력이 형식에 맞지 않아요", chapter_id, checkInput.error.issues);
    return Response.json({ error: "이 챕터의 상황극 설정을 확인해야 해요." }, { status: 500 });
  }

  try {
    const { reply: raw, meta } = await runCheck(checkInput.data);
    const reply = await dropSameSoundCorrection(user_text, dropPunctuationOnlyCorrection(user_text, raw));
    const correction = reply.correction
      ? await describeJaWithReading(reply.correction.corrected, reply.correction.reading)
      : null;
    return Response.json({ reply, display: { correction }, ms: meta.ms });
  } catch (error) {
    if (error instanceof TutorError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("[api/talk/check]", error);
    return Response.json({ error: "서버 오류가 났어요." }, { status: 500 });
  }
}
