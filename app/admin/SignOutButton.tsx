"use client";

import { useState } from "react";
import { forgetMyUserId, getBrowserClient } from "@/lib/supabase/browser";
import { forgetLocalWords } from "@/lib/wordbook";
import { SECONDARY_BUTTON } from "@/lib/ui";

/** 관리자 로그아웃 (MY의 로그아웃과 같다). 나가면 로그인 화면으로 간다. */
export default function SignOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className={SECONDARY_BUTTON}
      onClick={async () => {
        setBusy(true);
        await getBrowserClient()?.auth.signOut();
        forgetMyUserId();
        forgetLocalWords();
        window.location.replace("/login");
      }}
    >
      {busy ? "나가는 중…" : "로그아웃"}
    </button>
  );
}
