import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, isAccessTokenValid, isLockEnabled } from "@/lib/access";
import { refreshSession } from "@/lib/supabase/proxy-session";

/** 잠그지 않는 경로: 접속 코드 입력 화면과 그 확인 API */
const OPEN_PATHS = new Set(["/unlock", "/api/unlock"]);

/**
 * 모든 화면과 API 앞에서 접속 코드를 먼저 확인하는 문지기 (Next.js 16의 Proxy).
 * 배포 환경에서만 동작하고, 코드가 없으면 화면은 코드 입력 화면으로 보내고 API는 거부한다.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!isLockEnabled() || OPEN_PATHS.has(pathname)) return refreshSession(request);

  if (await isAccessTokenValid(request.cookies.get(ACCESS_COOKIE)?.value)) {
    // 통과하면 Supabase 로그인(익명 사용자) 토큰도 새로 고쳐 준다 (Step 5).
    return refreshSession(request);
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "접속 코드가 필요해요." }, { status: 401 });
  }

  const unlockUrl = new URL("/unlock", request.url);
  unlockUrl.searchParams.set("next", pathname + search);
  return NextResponse.redirect(unlockUrl);
}

export const config = {
  // 정적 파일(_next/static, _next/image)과 파비콘만 빼고 모든 화면과 API를 확인한다.
  // 게임 그림(/game/, 2026-11-30)도 뺀다: 한 화면에 그림이 50장쯤이라 그림마다 로그인 토큰을 새로 고치지 않게. 비밀이 아닌 그림이다.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|game/).*)"],
};
