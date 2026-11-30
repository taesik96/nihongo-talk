import "server-only";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, isSupabaseConfigured } from "./supabase/config";

// 앱 잠금 두 가지 (Step 7, 2026-12-01)
//  - Supabase가 연결되어 있으면: 아이디로 로그인한 회원만 (익명 사용자는 안 됨). 개발 서버에서도 같다.
//  - 연결 전에는 예전처럼: 배포 환경에서만 접속 코드(ACCESS_CODE)로 잠그고, 개발 서버는 열어 둔다.

/** 아이디 로그인을 쓰는가 (Supabase가 연결되어 있으면) */
export function isLoginRequired(): boolean {
  return isSupabaseConfigured();
}

/** 잠겨서 막혔을 때 API가 돌려주는 말 */
export function lockedMessage(): string {
  return isLoginRequired() ? "로그인이 필요해요." : "접속 코드가 필요해요.";
}

/** 접속 코드를 통과했다는 표시를 담는 쿠키 이름 */
export const ACCESS_COOKIE = "nt_access";
/** 한 번 입력하면 이 브라우저에서는 180일 동안 다시 묻지 않는다 */
export const ACCESS_COOKIE_MAX_AGE = 60 * 60 * 24 * 180;

const TOKEN_LABEL = "nihongo-talk:access:v1";

/** 접속 코드 잠금: Supabase 연결 전, 배포 환경(실제 서비스 모드)에서만. npm run dev에서는 잠그지 않는다. */
export function isLockEnabled(): boolean {
  return !isLoginRequired() && process.env.NODE_ENV === "production";
}

/** 설정된 접속 코드. 비어 있으면 undefined */
export function getAccessCode(): string | undefined {
  const code = process.env.ACCESS_CODE?.trim();
  return code ? code : undefined;
}

/** 브라우저에는 코드 자체가 아니라, 코드로 만든 확인값(HMAC-SHA256)만 저장한다. */
export async function makeAccessToken(code: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(code),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(TOKEN_LABEL));
  return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** 두 문자열을 걸리는 시간 차이 없이 비교한다. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** ACCESS_CODE가 비어 있으면 아무도 통과시키지 않는다 (설정 실수로 열리는 것 방지). */
export async function isAccessTokenValid(token: string | undefined): Promise<boolean> {
  const code = getAccessCode();
  if (!code || !token) return false;
  return safeEqual(token, await makeAccessToken(code));
}

type RequestWithCookies = {
  cookies: {
    get(name: string): { value: string } | undefined;
    getAll(): { name: string; value: string }[];
  };
};

/** 요청의 로그인 쿠키가 아이디로 로그인한 사람인가 (익명 사용자는 아니다). proxy.ts가 먼저 토큰을 새로 고친다. */
export async function isSignedInRequest(request: RequestWithCookies): Promise<boolean> {
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: () => {},
    },
  });
  try {
    const { data, error } = await supabase.auth.getClaims();
    return !error && Boolean(data?.claims?.sub) && data?.claims?.is_anonymous !== true;
  } catch {
    return false;
  }
}

/** API 라우트 안에서 다시 확인한다: 로그인 회원인가, 또는 접속 코드를 통과했는가 (잠금이 없으면 통과). */
export async function isRequestUnlocked(request: RequestWithCookies): Promise<boolean> {
  if (isLoginRequired()) return isSignedInRequest(request);
  if (!isLockEnabled()) return true;
  return isAccessTokenValid(request.cookies.get(ACCESS_COOKIE)?.value);
}
