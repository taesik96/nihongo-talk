import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, isSupabaseConfigured } from "./config";

/**
 * proxy.ts에서 부른다. 로그인(익명 사용자) 토큰이 곧 끝나면 새로 받아 쿠키에 다시 써 준다.
 * 공식 안내대로 getClaims()를 부르고, setAll이 마지막으로 만든 응답을 그대로 돌려준다.
 */
export async function refreshSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured()) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });
  try {
    await supabase.auth.getClaims();
  } catch {
    // Supabase에 닿지 않아도 화면은 열어 준다 (기록만 안 될 뿐).
  }
  return response;
}
