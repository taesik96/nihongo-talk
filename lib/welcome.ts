"use client";

// 처음 안내를 마쳤다고 적는다 (2026-12-11). 이름은 lib/welcome-key.ts.
import { getBrowserClient } from "@/lib/supabase/browser";
import { WELCOME_COOKIE, WELCOME_DONE_KEY } from "@/lib/welcome-key";

/**
 * 계정(user_metadata)과 이 휴대폰(쿠키) 두 곳에 적는다.
 * 계정에 적고 로그인 토큰을 새로 받아야 proxy가 바로 알아서, 실패해도 쿠키가 있으면 다시 안내로 보내지 않는다.
 */
export async function markWelcomeDone(): Promise<void> {
  document.cookie = `${WELCOME_COOKIE}=1; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
  const supabase = getBrowserClient();
  if (!supabase) return;
  try {
    const { error } = await supabase.auth.updateUser({ data: { [WELCOME_DONE_KEY]: true } });
    if (!error) await supabase.auth.refreshSession();
  } catch {
    // 쿠키가 있으니 이 휴대폰에서는 다시 나오지 않는다
  }
}
