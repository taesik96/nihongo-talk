"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Field, FormError, LoginIdInput, PasswordInput, ShowPassword } from "@/components/auth/AuthFields";
import { signupErrorMessage } from "@/lib/auth-messages";
import {
  INVITE_CODE_MIN,
  LOGIN_ID_PATTERN,
  NICKNAME_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  loginEmail,
  normalizeLoginId,
  safeNextPath,
} from "@/lib/login-id";
import { readInviteCode, subscribeInviteCode } from "@/lib/invite-link";
import { getBrowserClient } from "@/lib/supabase/browser";
import { BACK_LINK, PRIMARY_BUTTON, TEXT_INPUT } from "@/lib/ui";

/** 화면에서 먼저 확인한다 (DB도 같은 규칙으로 한 번 더 확인한다). 문제가 없으면 빈 글자 */
function checkForm(f: { code: string; loginId: string; nickname: string; password: string; again: string }): string {
  if (f.code.trim().length < INVITE_CODE_MIN) return "관리자에게 받은 가입 코드를 넣어 주세요.";
  if (!LOGIN_ID_PATTERN.test(normalizeLoginId(f.loginId))) return "아이디는 영어 소문자와 숫자로 4~20자예요.";
  const nick = f.nickname.trim();
  if (nick.length < 1 || nick.length > NICKNAME_MAX) return `닉네임은 1~${NICKNAME_MAX}자로 정해 주세요.`;
  if (f.password.length < PASSWORD_MIN) return `비밀번호는 ${PASSWORD_MIN}자 이상으로 정해 주세요.`;
  if (f.password.length > PASSWORD_MAX) return `비밀번호는 ${PASSWORD_MAX}자까지예요.`;
  if (f.password !== f.again) return "비밀번호 두 칸이 서로 달라요. 같게 넣어 주세요.";
  return "";
}

export default function SignupForm() {
  const next = safeNextPath(useSearchParams().get("next"));
  const [code, setCode] = useState("");
  // 초대 링크(#code=…)로 들어오면 가입 코드 칸을 숨기고 링크의 코드를 쓴다. 코드가 틀리면 칸을 다시 보여 준다.
  const linkCode = useSyncExternalStore(subscribeInviteCode, readInviteCode, () => "");
  const [linkFailed, setLinkFailed] = useState(false);
  const fromLink = linkCode !== "" && !linkFailed;
  const inviteCode = fromLink ? linkCode : code;
  const [loginId, setLoginId] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const supabase = getBrowserClient();
    if (!supabase) return;
    const problem = checkForm({ code: inviteCode, loginId, nickname, password, again });
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: loginEmail(loginId),
      password,
      // 가입 코드는 DB가 확인하고 저장하지 않는다. 닉네임은 회원 표에 들어간다.
      options: { data: { invite_code: inviteCode.trim(), nickname: nickname.trim() } },
    });
    if (signUpError) {
      setBusy(false);
      const message = signupErrorMessage(signUpError);
      if (fromLink && message.startsWith("가입 코드")) {
        setLinkFailed(true);
        setError("초대 링크의 가입 코드가 맞지 않아요. 관리자에게 새 링크를 받거나 가입 코드를 넣어 주세요.");
        return;
      }
      setError(message);
      return;
    }
    if (!data.session) {
      // 대시보드에서 Confirm email이 켜져 있으면 로그인 표시가 오지 않는다 (받을 수 없는 주소라 확인 메일도 못 받는다)
      setBusy(false);
      setError("가입은 됐지만 로그인하지 못했어요. 관리자에게 'Supabase의 Confirm email 끄기'를 확인해 달라고 말해 주세요.");
      return;
    }
    // 화면 전체를 새로 열어 새 계정으로 다시 읽는다. 이 휴대폰의 단어장은 처음 열 때 새 계정으로 옮겨진다.
    window.location.replace(next);
  }

  return (
    <>
      <Link href="/login" className={`mt-1 ${BACK_LINK}`}>
        ← 이미 가입했어요 (로그인)
      </Link>
      <p className="mt-2 text-base text-slate-600">이름·이메일·전화번호는 받지 않아요. 아이디와 비밀번호를 잊지 않게 적어 두세요.</p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-5" noValidate>
        {fromLink ? (
          <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-base font-semibold text-emerald-800">
            초대 링크로 들어왔어요. 가입 코드는 넣지 않아도 돼요.
          </p>
        ) : (
        <Field label="가입 코드" help="관리자(교회 모임)에게 받은 코드예요.">
          {({ id, describedBy }) => (
            <input
              id={id}
              aria-describedby={describedBy}
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="off"
              required
              maxLength={40}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={TEXT_INPUT}
            />
          )}
        </Field>
        )}
        <Field label="아이디" help="영어 소문자와 숫자로 4~20자 (예: hana2026)">
          {({ id, describedBy }) => (
            <LoginIdInput id={id} describedBy={describedBy} value={loginId} onChange={setLoginId} autoComplete="username" />
          )}
        </Field>
        <Field label="닉네임" help={`모임 친구들에게 보이는 이름이에요. 한글로 ${NICKNAME_MAX}자까지 (실명이 아니어도 돼요)`}>
          {({ id, describedBy }) => (
            <input
              id={id}
              aria-describedby={describedBy}
              type="text"
              autoComplete="nickname"
              required
              maxLength={NICKNAME_MAX}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className={TEXT_INPUT}
            />
          )}
        </Field>
        <Field label="비밀번호" help={`${PASSWORD_MIN}자 이상`}>
          {({ id, describedBy }) => (
            <PasswordInput id={id} describedBy={describedBy} value={password} onChange={setPassword} autoComplete="new-password" show={show} />
          )}
        </Field>
        <Field label="비밀번호 한 번 더">
          {({ id, describedBy }) => (
            <PasswordInput id={id} describedBy={describedBy} value={again} onChange={setAgain} autoComplete="new-password" show={show} />
          )}
        </Field>
        <ShowPassword checked={show} onChange={setShow} />
        <FormError message={error} />
        <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>
          {busy ? "가입하는 중…" : "가입하기"}
        </button>
      </form>
    </>
  );
}
