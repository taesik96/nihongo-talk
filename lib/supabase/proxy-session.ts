import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { WELCOME_DONE_KEY } from "@/lib/welcome-key";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, isSupabaseConfigured } from "./config";

/**
 * proxy.ts에서 부른다. 로그인 토큰이 곧 끝나면 새로 받아 쿠키에 다시 써 준다.
 * 공식 안내대로 getClaims()를 부르고, setAll이 마지막으로 만든 응답을 그대로 돌려준다.
 * signedIn: 아이디로 로그인한 사람인가 (익명 사용자는 아니다. Step 7, 2026-12-01)
 * welcomeDone: 처음 안내를 마쳤거나 건너뛰었나 (2026-12-11, user_metadata.welcome_done. lib/welcome.ts)
 */
export async function refreshSession(
  request: NextRequest,
): Promise<{ response: NextResponse; signedIn: boolean; welcomeDone: boolean }> {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured()) return { response, signedIn: false, welcomeDone: true };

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
  let signedIn = false;
  let welcomeDone = true;
  try {
    const { data, error } = await supabase.auth.getClaims();
    signedIn = !error && Boolean(data?.claims?.sub) && data?.claims?.is_anonymous !== true;
    const meta = data?.claims?.user_metadata as Record<string, unknown> | undefined;
    welcomeDone = meta?.[WELCOME_DONE_KEY] === true;
  } catch {
    // Supabase에 닿지 않으면 로그인하지 않은 것으로 본다 (로그인 화면이 안내한다).
  }
  return { response, signedIn, welcomeDone };
}
