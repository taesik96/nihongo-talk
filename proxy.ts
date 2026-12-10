import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, isAccessTokenValid, isLockEnabled, isLoginRequired } from "@/lib/access";
import { safeNextPath } from "@/lib/login-id";
import { refreshSession } from "@/lib/supabase/proxy-session";
import { WELCOME_COOKIE, WELCOME_PATH } from "@/lib/welcome-key";

/** 접속 코드 잠금에서 열어 두는 곳: 접속 코드 입력 화면과 그 확인 API */
const OPEN_FOR_CODE = new Set(["/unlock", "/api/unlock"]);
/** 아이디 로그인에서 열어 두는 곳: 로그인·가입 화면 */
const OPEN_FOR_LOGIN = new Set(["/login", "/signup"]);

/**
 * 모든 화면과 API 앞의 문지기 (Next.js 16의 Proxy).
 * - Supabase가 연결되어 있으면 (Step 7, 2026-12-01): 아이디로 로그인한 회원만. 아니면 화면은 로그인 화면으로, API는 거부.
 * - 연결 전에는: 배포 환경에서만 접속 코드를 확인한다.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isLoginRequired()) {
    const { response, signedIn, welcomeDone } = await refreshSession(request);
    if (OPEN_FOR_LOGIN.has(pathname)) {
      // 이미 로그인했으면 로그인·가입 화면 대신 가려던 곳(없으면 홈)으로
      if (!signedIn) return response;
      const target = new URL(safeNextPath(request.nextUrl.searchParams.get("next")), request.url);
      return withCookies(NextResponse.redirect(target), response);
    }
    if (signedIn) {
      // 처음 로그인한 회원은 처음 안내(글자 크기·소리·마이크·앱 소개)부터 (2026-12-11 관리자). 화면 주소만, 그림·API는 그대로.
      if (!welcomeDone && !request.cookies.has(WELCOME_COOKIE) && pathname !== WELCOME_PATH && request.method === "GET" && isPagePath(pathname)) {
        const welcomeUrl = new URL(WELCOME_PATH, request.url);
        if (pathname !== "/") welcomeUrl.searchParams.set("next", pathname + search);
        return withCookies(NextResponse.redirect(welcomeUrl), response);
      }
      return response;
    }
    if (pathname.startsWith("/api/")) {
      return withCookies(NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 }), response);
    }
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") loginUrl.searchParams.set("next", pathname + search);
    return withCookies(NextResponse.redirect(loginUrl), response);
  }

  if (!isLockEnabled() || OPEN_FOR_CODE.has(pathname)) return (await refreshSession(request)).response;

  if (await isAccessTokenValid(request.cookies.get(ACCESS_COOKIE)?.value)) {
    return (await refreshSession(request)).response;
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "접속 코드가 필요해요." }, { status: 401 });
  }

  const unlockUrl = new URL("/unlock", request.url);
  unlockUrl.searchParams.set("next", pathname + search);
  return NextResponse.redirect(unlockUrl);
}

/** 화면 주소인가 (API, 점이 든 파일 주소는 아니다) */
function isPagePath(pathname: string): boolean {
  return !pathname.startsWith("/api/") && !/\.[a-z0-9]+$/i.test(pathname);
}

/** 토큰을 새로 고치며 바뀐 로그인 쿠키(지워진 것 포함)를 다른 응답에도 옮긴다 */
function withCookies(target: NextResponse, from: NextResponse): NextResponse {
  for (const cookie of from.cookies.getAll()) target.cookies.set(cookie);
  return target;
}

export const config = {
  // 정적 파일(_next/static, _next/image)과 파비콘만 빼고 모든 화면과 API를 확인한다.
  // 게임 그림(/game/, 2026-11-30)도 뺀다: 한 화면에 그림이 50장쯤이라 그림마다 로그인 토큰을 새로 고치지 않게. 비밀이 아닌 그림이다.
  // 앱 아이콘(icon.png, apple-icon.png, 2026-12-04)도 뺀다: 로그인 전 홈 화면 추가·탭 아이콘에도 보여야 한다
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|game/).*)"],
};
