// 아이디·비밀번호 가입 (Step 7, 2026-12-01 관리자 결정). 화면과 서버가 함께 쓴다 (비밀값 없음).
// Supabase 로그인은 이메일이 있어야 해서, 아이디를 받을 수 없는 주소 "아이디@nihongo-talk.local"로 바꿔 넘긴다.
// 진짜 이메일은 받지 않는다. 대시보드에서 Confirm email을 꺼서 이 주소로 메일을 보내지 않는다.
// 도메인을 바꾸면 docs/sql/004_members.sql의 트리거(nt_check_new_user)도 같이 바꾼다.

export const LOGIN_EMAIL_DOMAIN = "nihongo-talk.local";

/** 아이디: 영어 소문자와 숫자 4~20자 */
export const LOGIN_ID_PATTERN = /^[a-z0-9]{4,20}$/;
export const NICKNAME_MAX = 12;
/** Supabase 기본 최소 길이(6)와 bcrypt가 읽는 최대 길이(72) */
export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 72;
export const INVITE_CODE_MIN = 4;

/** 휴대폰 자판에서 첫 글자가 대문자가 되거나 빈칸이 붙어도 같은 아이디로 */
export function normalizeLoginId(raw: string): string {
  return raw.trim().toLowerCase();
}

export function loginEmail(loginId: string): string {
  return `${normalizeLoginId(loginId)}@${LOGIN_EMAIL_DOMAIN}`;
}

/** 로그인 정보의 이메일에서 아이디만. 앱 주소가 아니면(대시보드에서 만든 계정) 이메일 그대로 */
export function loginIdFromEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const suffix = `@${LOGIN_EMAIL_DOMAIN}`;
  return email.endsWith(suffix) ? email.slice(0, -suffix.length) : email;
}

/** 로그인 뒤 돌아갈 주소. 이 앱 안의 주소만 (다른 사이트로 보내지 않게) */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (next.startsWith("/login") || next.startsWith("/signup")) return "/";
  return next;
}
