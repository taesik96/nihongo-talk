import "server-only";

/** 접속 코드를 통과했다는 표시를 담는 쿠키 이름 */
export const ACCESS_COOKIE = "nt_access";
/** 한 번 입력하면 이 브라우저에서는 180일 동안 다시 묻지 않는다 */
export const ACCESS_COOKIE_MAX_AGE = 60 * 60 * 24 * 180;

const TOKEN_LABEL = "nihongo-talk:access:v1";

/** 배포 환경(실제 서비스 모드)에서만 잠근다. npm run dev에서는 잠그지 않는다. */
export function isLockEnabled(): boolean {
  return process.env.NODE_ENV === "production";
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
  cookies: { get(name: string): { value: string } | undefined };
};

/** 잠금이 켜져 있으면 쿠키를 확인하고, 꺼져 있으면(개발 모드) 통과시킨다. */
export async function isRequestUnlocked(request: RequestWithCookies): Promise<boolean> {
  if (!isLockEnabled()) return true;
  return isAccessTokenValid(request.cookies.get(ACCESS_COOKIE)?.value);
}
