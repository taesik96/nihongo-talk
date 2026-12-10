"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field, FormError, LoginIdInput, PasswordInput, ShowPassword } from "@/components/auth/AuthFields";
import { loginErrorMessage } from "@/lib/auth-messages";
import { LOGIN_ID_PATTERN, loginEmail, normalizeLoginId, safeNextPath } from "@/lib/login-id";
import { getBrowserClient } from "@/lib/supabase/browser";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

export default function LoginForm() {
  const next = safeNextPath(useSearchParams().get("next"));
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const supabase = getBrowserClient();
    if (!supabase) return;
    const id = normalizeLoginId(loginId);
    if (!LOGIN_ID_PATTERN.test(id)) {
      setError("아이디는 영어 소문자와 숫자 4~20자예요.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: loginEmail(id), password });
    if (signInError) {
      setBusy(false);
      setError(loginErrorMessage(signInError));
      return;
    }
    // 화면 전체를 새로 열어서, 로그인 전 기억해 둔 것(진도·단어장 캐시)을 모두 새 계정으로 다시 읽는다
    window.location.replace(next);
  }

  return (
    <>
      <div className="mt-5 rounded-2xl bg-brand-50 px-4 py-4">
        <p className="text-base font-semibold text-slate-800">처음이세요? 관리자에게 받은 가입 코드로 가입해요.</p>
        <Link href={next === "/" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`} className={`mt-3 ${SECONDARY_BUTTON}`}>
          가입하기
        </Link>
      </div>
      <p className="mt-6 text-base text-slate-600">이미 가입했으면 아이디와 비밀번호를 넣어 주세요.</p>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-4" noValidate>
        <Field label="아이디">
          {({ id, describedBy }) => (
            <LoginIdInput id={id} describedBy={describedBy} value={loginId} onChange={setLoginId} autoComplete="username" />
          )}
        </Field>
        <Field label="비밀번호">
          {({ id, describedBy }) => (
            <PasswordInput id={id} describedBy={describedBy} value={password} onChange={setPassword} autoComplete="current-password" show={show} />
          )}
        </Field>
        <ShowPassword checked={show} onChange={setShow} />
        <FormError message={error} />
        <button type="submit" disabled={busy || !loginId || !password} className={PRIMARY_BUTTON}>
          {busy ? "확인하는 중…" : "로그인"}
        </button>
      </form>
    </>
  );
}
