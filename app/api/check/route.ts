import type { NextRequest } from "next/server";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { runCheck, TutorError } from "@/lib/tutor";
import { CheckRequestSchema } from "@/lib/tutor-schema";

// /lab 시험용: 보내기 전 확인 프롬프트(docs/prompts/check.md)를 입력 그대로 부른다.
// 실제 대화 화면은 /api/talk/check를 쓴다 (상황과 챕터 문장을 서버가 채운다).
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

  const parsed = CheckRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "입력값을 확인해 주세요." }, { status: 400 });
  }

  try {
    return Response.json(await runCheck(parsed.data));
  } catch (error) {
    if (error instanceof TutorError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("[api/check]", error);
    return Response.json({ error: "서버 오류가 났어요." }, { status: 500 });
  }
}
