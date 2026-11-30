"use client";

import { useEffect, useState } from "react";
import { getBrowserClient } from "./supabase/browser";

/**
 * 지금 로그인한 사람이 관리자인가 (2026-12-01: HOME의 관리자 판을 관리자에게만 보이게).
 * 화면에서만 쓰는 표시용이다. 관리자 권한이 필요한 저장은 DB(is_admin, RLS)가 다시 확인한다.
 * Supabase가 없는 개발 서버(미리 보기)에서는 시험할 수 있게 true.
 */
export function useIsAdmin(): boolean {
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    let alive = true;
    const supabase = getBrowserClient();
    if (!supabase) {
      if (process.env.NODE_ENV !== "production") queueMicrotask(() => alive && setIsAdmin(true));
      return;
    }
    void supabase.rpc("is_admin").then(({ data }) => {
      if (alive) setIsAdmin(data === true);
    });
    return () => {
      alive = false;
    };
  }, []);
  return isAdmin;
}
