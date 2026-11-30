"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { forgetMyUserId, getBrowserClient } from "@/lib/supabase/browser";
import { SECONDARY_BUTTON } from "@/lib/ui";

/** 관리자 로그아웃. 나간 뒤 앱을 쓰면 이 기기에 익명 사용자가 새로 만들어진다. */
export default function SignOutButton() {
  const router = useRouter();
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
        router.replace("/admin");
        router.refresh();
        setBusy(false);
      }}
    >
      {busy ? "나가는 중…" : "로그아웃"}
    </button>
  );
}
