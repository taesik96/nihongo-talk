"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Field, FormError, PasswordInput, ShowPassword } from "@/components/auth/AuthFields";
import { passwordChangeErrorMessage } from "@/lib/auth-messages";
import { PASSWORD_MAX, PASSWORD_MIN, loginIdFromEmail } from "@/lib/login-id";
import { forgetMyUserId, getBrowserClient } from "@/lib/supabase/browser";
import { CARD, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";
import { forgetLocalWords } from "@/lib/wordbook";

type Me = { loginId: string | null; nickname: string | null };

/**
 * MY의 내 계정 (Step 7, 2026-12-01): 아이디·닉네임, 비밀번호 바꾸기, 로그아웃.
 * 비밀번호를 잊으면 스스로 찾을 수 없어서(이메일이 없다) 관리자가 새로 정해 준다.
 */
export default function MyAccount() {
  const [me, setMe] = useState<Me | null>(null);
  const [changing, setChanging] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const supabase = getBrowserClient();
      if (!supabase) return;
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        if (alive) setMe({ loginId: null, nickname: null });
        return;
      }
      const { data: row } = await supabase.from("members").select("login_id, nickname").eq("user_id", user.id).maybeSingle();
      if (!alive) return;
      setMe({
        loginId: (row?.login_id as string | undefined) ?? loginIdFromEmail(user.email),
        nickname: (row?.nickname as string | undefined) ?? null,
      });
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function signOut() {
    if (!window.confirm("로그아웃할까요? 다시 쓰려면 아이디와 비밀번호를 넣어야 해요.")) return;
    setLeaving(true);
    await getBrowserClient()?.auth.signOut();
    forgetMyUserId();
    forgetLocalWords();
    window.location.replace("/login");
  }

  return (
    <section className="mt-8">
      <h2 className="text-2xl font-bold">내 계정</h2>
      <div className={`mt-3 ${CARD} px-5 py-4`}>
        {me === null ? (
          <p className="text-base text-slate-600">불러오는 중…</p>
        ) : me.loginId ? (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-base">
            <dt className="text-slate-600">아이디</dt>
            <dd className="font-semibold break-all">{me.loginId}</dd>
            {me.nickname && (
              <>
                <dt className="text-slate-600">닉네임</dt>
                <dd className="font-semibold">{me.nickname}</dd>
              </>
            )}
          </dl>
        ) : (
          <p className="text-base text-slate-600">로그인하지 않았어요.</p>
        )}
        {me?.loginId && !changing && (
          <div className="mt-4 flex flex-col gap-3">
            <button type="button" onClick={() => setChanging(true)} className={SECONDARY_BUTTON}>
              비밀번호 바꾸기
            </button>
            <button type="button" onClick={signOut} disabled={leaving} className={SECONDARY_BUTTON}>
              {leaving ? "나가는 중…" : "로그아웃"}
            </button>
          </div>
        )}
        {changing && <ChangePassword onDone={() => setChanging(false)} />}
      </div>
      <p className="mt-2 text-base text-slate-600">비밀번호를 잊으면 관리자에게 말해 주세요. 새 비밀번호를 정해 줘요.</p>
    </section>
  );
}

function ChangePassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password.length < PASSWORD_MIN) return setError(`비밀번호는 ${PASSWORD_MIN}자 이상으로 정해 주세요.`);
    if (password.length > PASSWORD_MAX) return setError(`비밀번호는 ${PASSWORD_MAX}자까지예요.`);
    if (password !== again) return setError("비밀번호 두 칸이 서로 달라요. 같게 넣어 주세요.");
    const supabase = getBrowserClient();
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) return setError(passwordChangeErrorMessage(updateError));
    setDone(true);
  }

  if (done) {
    return (
      <div className="mt-4 flex flex-col gap-3">
        <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-base font-semibold text-emerald-800">
          비밀번호를 바꿨어요. 다음 로그인부터 새 비밀번호를 써요.
        </p>
        <button type="button" onClick={onDone} className={SECONDARY_BUTTON}>
          닫기
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 flex flex-col gap-4" noValidate>
      <Field label="새 비밀번호" help={`${PASSWORD_MIN}자 이상`}>
        {({ id, describedBy }) => (
          <PasswordInput id={id} describedBy={describedBy} value={password} onChange={setPassword} autoComplete="new-password" show={show} />
        )}
      </Field>
      <Field label="새 비밀번호 한 번 더">
        {({ id, describedBy }) => (
          <PasswordInput id={id} describedBy={describedBy} value={again} onChange={setAgain} autoComplete="new-password" show={show} />
        )}
      </Field>
      <ShowPassword checked={show} onChange={setShow} />
      <FormError message={error} />
      <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>
        {busy ? "바꾸는 중…" : "비밀번호 바꾸기"}
      </button>
      <button type="button" onClick={onDone} className={SECONDARY_BUTTON}>
        그만두기
      </button>
    </form>
  );
}
