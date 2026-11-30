"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { forgetMyUserId, getBrowserClient } from "@/lib/supabase/browser";
import { PRIMARY_BUTTON, TEXT_INPUT } from "@/lib/ui";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const supabase = getBrowserClient();
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (signInError) {
      // 비밀번호가 틀렸는지 계정이 없는지는 알려 주지 않는다 (Supabase도 같은 오류를 준다)
      setError("이메일이나 비밀번호가 맞지 않아요.");
      return;
    }
    setPassword("");
    // 이 기기에 기억해 둔 익명 사용자 대신 관리자 계정으로 모두 다시 읽게 한다
    forgetMyUserId();
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="text-base font-semibold">이메일</span>
        <input
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={TEXT_INPUT}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-base font-semibold">비밀번호</span>
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={TEXT_INPUT}
        />
      </label>
      {error && (
        <p role="alert" className="text-base font-semibold text-red-700">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>
        {busy ? "확인하는 중…" : "로그인"}
      </button>
      <p className="text-base text-slate-600">
        이 기기에서 로그인하면, 로그아웃할 때까지 학습 기록도 관리자 계정으로 남아요.
      </p>
    </form>
  );
}
