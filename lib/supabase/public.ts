import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";

/**
 * 로그인 없이 콘텐츠(테마·챕터·카드·상황극)만 읽는 서버용 연결.
 * 쿠키를 쓰지 않아서 결과를 캐시(use cache)에 담을 수 있다. 사람마다 다른 데이터는 이걸로 읽지 않는다.
 */
export function createPublicClient() {
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
