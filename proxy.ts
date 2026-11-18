import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, isAccessTokenValid, isLockEnabled } from "@/lib/access";

/** 잠그지 않는 경로: 접속 코드 입력 화면과 그 확인 API */
const OPEN_PATHS = new Set(["/unlock", "/api/unlock"]);

/**
 * 모든 화면과 API 앞에서 접속 코드를 먼저 확인하는 문지기 (Next.js 16의 Proxy).
 * 배포 환경에서만 동작하고, 코드가 없으면 화면은 코드 입력 화면으로 보내고 API는 거부한다.
 */
export async function proxy(request: NextRequest) {
  if (!isLockEnabled()) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (OPEN_PATHS.has(pathname)) return NextResponse.next();

  if (await isAccessTokenValid(request.cookies.get(ACCESS_COOKIE)?.value)) {
    return NextResponse.next();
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
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
