// Supabase 연결 값 (Step 5, 2026-11-29).
// 두 값은 브라우저에 보여도 되는 값이다 (publishable key). 권한은 DB의 RLS가 지킨다.
// 모든 권한을 가진 비밀 키(secret key)는 이 앱에 넣지 않는다.
// 공식 안내: https://supabase.com/docs/guides/auth/server-side/nextjs

/**
 * 프로젝트 주소는 "https://….supabase.co"까지만 쓴다. Data API 화면에서 복사하면 끝에 "/rest/v1/"가 붙어 와서
 * 표를 하나도 읽지 못한 적이 있다 (2026-12-01). 그래서 주소 뒤에 붙은 부분은 떼어 낸다.
 */
function projectOrigin(raw: string | undefined): string {
  const value = raw?.trim() ?? "";
  try {
    return value ? new URL(value).origin : "";
  } catch {
    return "";
  }
}

export const SUPABASE_URL = projectOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** 값이 둘 다 들어 있어야 Supabase를 쓴다. 없으면 콘텐츠는 샘플 데이터, 기록은 이 기기에만 둔다. */
export function isSupabaseConfigured(): boolean {
  return SUPABASE_URL.startsWith("https://") && SUPABASE_PUBLISHABLE_KEY.length > 0;
}
