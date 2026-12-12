import type { NextRequest } from "next/server";
import { z } from "zod";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { describeJa } from "@/lib/furigana";

// Vercel 함수 실행 시간 한도 (초, 2026-12-13)
export const maxDuration = 30;

// 일본어 한 줄에 후리가나와 한글 발음을 붙여 돌려준다 (AI를 부르지 않는다).
// AI 대화에서 "이렇게 들렸어요"를 보여 줄 때 쓴다. 글자는 저장하지 않는다.
const DescribeSchema = z.object({ text: z.string().trim().min(1).max(200) });

export async function POST(request: NextRequest) {
  if (!(await isRequestUnlocked(request))) {
    return Response.json({ error: lockedMessage() }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "요청 내용이 JSON 형식이 아니에요." }, { status: 400 });
  }
  const parsed = DescribeSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "입력값을 확인해 주세요." }, { status: 400 });
  }
  try {
    return Response.json(await describeJa(parsed.data.text));
  } catch (error) {
    console.error("[api/describe]", error);
    return Response.json({ error: "읽기를 만들지 못했어요." }, { status: 500 });
  }
}
