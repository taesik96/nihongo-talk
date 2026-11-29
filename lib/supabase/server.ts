import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";

/**
 * API 라우트에서 "지금 이 사람"으로 DB를 쓰는 연결. 브라우저의 로그인 쿠키를 읽는다.
 * RLS 때문에 그 사람의 기록만 읽고 쓸 수 있다.
 */
export async function createUserClient() {
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없다. 로그인 유지는 proxy.ts가 한다.
        }
      },
    },
  });
}

/** 지금 이 사람의 id (로그인 확인은 getClaims로 한다: 공식 안내). 없으면 null. */
export async function getUserId(supabase: Awaited<ReturnType<typeof createUserClient>>): Promise<string | null> {
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return data.claims.sub;
}
