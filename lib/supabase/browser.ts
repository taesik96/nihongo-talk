"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, isSupabaseConfigured } from "./config";

// 화면(브라우저)에서 내 기록(진도·단어장·하루 기록)을 읽고 쓰는 연결 (Step 5, 2026-11-29).
// Step 7 (2026-12-01): 아이디·비밀번호로 로그인한 회원만 쓴다. 익명 사용자는 더 만들지 않는다
// (로그인하지 않으면 proxy.ts가 로그인 화면으로 보낸다). 실명·연락처는 받지 않는다.
// 로그인 표시는 쿠키에 저장된다 (API 라우트도 같은 사람으로 읽을 수 있게).

let client: SupabaseClient | null = null;
let userPromise: Promise<string | null> | null = null;

/** 값이 없으면 null (그때는 이 기기에만 저장한다). */
export function getBrowserClient(): SupabaseClient | null {
  if (typeof window === "undefined" || !isSupabaseConfigured()) return null;
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  return client;
}

async function signIn(supabase: SupabaseClient): Promise<string | null> {
  // 이 기기에 로그인 표시가 있으면 그대로 쓴다. 예전에 만든 익명 사용자는 쓰지 않는다.
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  return user && !user.is_anonymous ? user.id : null;
}

/**
 * 내 사용자 id. 로그인하지 않았으면 null (기록은 이 기기에만 남는다).
 * 여러 곳에서 동시에 불러도 한 번만 읽는다.
 */
export function getMyUserId(): Promise<string | null> {
  const supabase = getBrowserClient();
  if (!supabase) return Promise.resolve(null);
  userPromise ??= signIn(supabase).then((id) => {
    if (!id) userPromise = null; // 실패하면 다음에 다시 시도한다
    return id;
  });
  return userPromise;
}

/** 로그인·로그아웃 뒤에 부른다: 기억해 둔 사용자 id를 버리고 다음에 다시 읽게 한다 (Step 6). */
export function forgetMyUserId(): void {
  userPromise = null;
}
