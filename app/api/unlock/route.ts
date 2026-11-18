import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  ACCESS_COOKIE_MAX_AGE,
  getAccessCode,
  makeAccessToken,
  safeEqual,
} from "@/lib/access";

/** 코드가 틀리면 잠깐 기다렸다가 답해서, 아무 코드나 빠르게 넣어 보는 것을 어렵게 한다. */
const WRONG_CODE_DELAY_MS = 1000;

export async function POST(request: NextRequest) {
  const code = getAccessCode();
  if (!code) {
    return NextResponse.json(
      { error: "접속 코드가 아직 설정되지 않았어요. 관리자가 ACCESS_CODE를 설정해야 해요." },
      { status: 503 },
    );
  }

  let input = "";
  try {
    const body = (await request.json()) as { code?: unknown } | null;
    if (typeof body?.code === "string") input = body.code.trim();
  } catch {
    // 형식이 잘못된 요청은 빈 코드로 보고 아래에서 거절한다.
  }

  const expected = await makeAccessToken(code);
  const ok =
    input.length > 0 &&
    input.length <= 200 &&
    safeEqual(await makeAccessToken(input), expected);

  if (!ok) {
    await new Promise((resolve) => setTimeout(resolve, WRONG_CODE_DELAY_MS));
    return NextResponse.json({ error: "코드가 맞지 않아요." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ACCESS_COOKIE,
    value: expected,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_COOKIE_MAX_AGE,
  });
  return response;
}
