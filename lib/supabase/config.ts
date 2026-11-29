// Supabase 연결 값 (Step 5, 2026-11-29).
// 두 값은 브라우저에 보여도 되는 값이다 (publishable key). 권한은 DB의 RLS가 지킨다.
// 모든 권한을 가진 비밀 키(secret key)는 이 앱에 넣지 않는다.
// 공식 안내: https://supabase.com/docs/guides/auth/server-side/nextjs

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** 값이 둘 다 들어 있어야 Supabase를 쓴다. 없으면 콘텐츠는 샘플 데이터, 기록은 이 기기에만 둔다. */
export function isSupabaseConfigured(): boolean {
  return SUPABASE_URL.startsWith("https://") && SUPABASE_PUBLISHABLE_KEY.length > 0;
}
