"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Field, FormError } from "@/components/auth/AuthFields";
import { INVITE_CODE_MIN, PASSWORD_MAX, PASSWORD_MIN } from "@/lib/login-id";
import { PUBLIC_ORIGIN, inviteLink, shareOrigin } from "@/lib/invite-link";
import { getBrowserClient } from "@/lib/supabase/browser";
import { CARD, PRIMARY_BUTTON, SECONDARY_BUTTON, TEXT_INPUT } from "@/lib/ui";

type Member = { user_id: string; login_id: string; nickname: string; joined_at: string };

const DAY = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Seoul" });

/**
 * 관리자: 초대 링크·가입 코드 바꾸기, 회원 목록, 비밀번호 새로 정해 주기 (Step 7, 2026-12-01).
 * 모두 DB 함수(docs/sql/004_members.sql)가 관리자인지 다시 확인한다. 비밀 키는 쓰지 않는다.
 * 2026-12-26 관리자("초대코드 보내는게 안 보여"): 초대 링크는 관리자 화면 맨 위(InvitePanel, #invite), 회원 목록은 맨 아래(MembersPanel).
 */
export default function MembersPanel() {
  return <Members />;
}

export function InvitePanel() {
  return <InviteCode />;
}

function InviteCode() {
  const [updatedAt, setUpdatedAt] = useState<string | null | undefined>(undefined);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  // MY의 관리자 카드(/admin#invite)로 오면 이 칸으로 내린다 (화면이 늦게 그려져 브라우저가 스스로 못 내릴 수 있다)
  useEffect(() => {
    if (window.location.hash === "#invite") document.getElementById("invite")?.scrollIntoView({ block: "start" });
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const supabase = getBrowserClient();
      if (!supabase) return;
      const { data, error: rpcError } = await supabase.rpc("admin_invite_code_updated_at");
      if (!alive) return;
      if (rpcError) {
        setError("가입 코드를 읽지 못했어요. docs/sql/004_members.sql을 실행했는지 확인해 주세요.");
        setUpdatedAt(null);
        return;
      }
      setUpdatedAt((data as string | null) ?? null);
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next = code.trim();
    if (next.length < INVITE_CODE_MIN || next.length > 40) return setError(`가입 코드는 ${INVITE_CODE_MIN}~40자로 정해 주세요.`);
    if (!window.confirm(`가입 코드를 "${next}"(으)로 바꿀까요? 이전 코드로는 더 가입할 수 없어요. 이미 가입한 사람은 그대로예요.`)) return;
    const supabase = getBrowserClient();
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: rpcError } = await supabase.rpc("admin_set_invite_code", { p_code: next });
    setBusy(false);
    if (rpcError) return setError("가입 코드를 바꾸지 못했어요. 잠시 뒤 다시 해 주세요.");
    setSaved(next);
    setCode("");
    setUpdatedAt(new Date().toISOString());
  }

  return (
    <section id="invite" className="mt-8 scroll-mt-4">
      <h2 className="text-2xl font-bold">초대 링크 보내기</h2>
      <div className={`mt-3 ${CARD} px-5 py-4 ring-2 ring-brand-200`}>
        {saved ? (
          <>
            <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-base font-semibold text-emerald-800">
              새 가입 코드: {saved}
            </p>
            <InviteLinkBox code={saved} />
          </>
        ) : (
          <MakeInviteLink />
        )}
        <details className="mt-6 border-t border-slate-200 pt-4">
          <summary className={`flex min-h-12 cursor-pointer items-center text-lg font-bold text-brand-800`}>
            가입 코드 바꾸기 (지금 코드를 잊었을 때)
          </summary>
          <p className="mt-2 text-base text-slate-700">
            {updatedAt === undefined
              ? "불러오는 중…"
              : updatedAt
                ? `지금 코드는 ${DAY.format(new Date(updatedAt))}에 정했어요. 코드는 안전하게 바꿔서 저장해서 다시 볼 수 없어요. 잊었으면 새로 정해 주세요. 정하면 그 코드로 된 초대 링크가 바로 나와요.`
                : "아직 가입 코드가 없어요. 코드를 정해야 회원이 가입할 수 있어요."}
          </p>
          <form onSubmit={submit} className="mt-4 flex flex-col gap-3" noValidate>
            <Field label="새 가입 코드" help={`${INVITE_CODE_MIN}~40자. 대문자·소문자는 가리지 않아요.`}>
              {({ id, describedBy }) => (
                <input
                  id={id}
                  aria-describedby={describedBy}
                  type="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="off"
                  maxLength={40}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className={TEXT_INPUT}
                />
              )}
            </Field>
            <FormError message={error} />
            <button type="submit" disabled={busy || !code.trim()} className={SECONDARY_BUTTON}>
              {busy ? "바꾸는 중…" : "가입 코드 바꾸기"}
            </button>
          </form>
        </details>
      </div>
    </section>
  );
}

/** 지금 가입 코드로 초대 링크 만들기 (코드는 해시만 저장해 화면이 다시 읽을 수 없어서 관리자가 넣는다) */
function MakeInviteLink() {
  const [code, setCode] = useState("");
  const ready = code.trim().length >= INVITE_CODE_MIN;
  return (
    <div>
      <p className="text-base text-slate-700">
        지금 가입 코드를 넣으면 <b>누르기만 하면 코드 없이 가입되는 링크</b>가 나와요. 그 링크를 [카톡 등으로 보내기]로 보내 주세요.
      </p>
      <Field label="지금 가입 코드">
        {({ id, describedBy }) => (
          <input
            id={id}
            aria-describedby={describedBy}
            type="text"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="off"
            maxLength={40}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={`mt-2 ${TEXT_INPUT}`}
          />
        )}
      </Field>
      {ready && <InviteLinkBox code={code} />}
    </div>
  );
}

/** 초대 링크와 [링크 복사]·[보내기] (카톡 등) */
function InviteLinkBox({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const link = inviteLink(window.location.origin, code);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
      window.prompt("아래 링크를 길게 눌러 복사해 주세요.", link);
    }
  }

  async function share() {
    try {
      await navigator.share({ title: "니혼고 토크 초대", text: "니혼고 토크 가입 링크예요. 누르고 아이디·닉네임·비밀번호만 정하면 돼요.", url: link });
    } catch {
      // 보내기 창을 닫은 것
    }
  }

  return (
    <div className="mt-4 rounded-2xl bg-brand-50 px-4 py-4">
      <p className="text-base font-semibold text-brand-900">초대 링크</p>
      <p className="mt-1 break-all font-mono text-base text-slate-800">{link}</p>
      {shareOrigin(window.location.origin) !== window.location.origin && window.location.origin !== PUBLIC_ORIGIN && (
        <p className="mt-2 text-base text-gold-800">
          지금 연 주소({window.location.host})는 Vercel 회원만 열 수 있어서, 링크는 누구나 열 수 있는 공개 주소로 만들었어요. 앱도 이 공개 주소로 여는 게 좋아요.
        </p>
      )}
      <div className="mt-3 flex flex-col gap-2">
        {canShare && (
          <button type="button" onClick={share} className={PRIMARY_BUTTON}>
            카톡 등으로 보내기
          </button>
        )}
        <button type="button" onClick={copy} className={canShare ? SECONDARY_BUTTON : PRIMARY_BUTTON}>
          {copied ? "복사했어요 ✓" : "링크 복사"}
        </button>
      </div>
      <p className="mt-3 text-base text-slate-600">
        링크를 받은 사람은 누구나 가입할 수 있어요. 다 가입한 뒤나 링크가 퍼졌을 때는 아래 [가입 코드 바꾸기]로 코드를 바꾸면 이 링크는 더 쓸 수 없어요. 코드를 틀리게 넣으면 링크로 가입이 안 되니, 새 코드를 정해서 나온 링크를 쓰는 게 가장 확실해요.
      </p>
    </div>
  );
}

function Members() {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [resetting, setResetting] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const supabase = getBrowserClient();
      if (!supabase) return;
      const { data, error } = await supabase
        .from("members")
        .select("user_id, login_id, nickname, joined_at")
        .order("joined_at", { ascending: true });
      if (!alive) return;
      if (error) setFailed(true);
      setMembers((data as Member[] | null) ?? []);
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold">회원 {members ? `${members.length}명` : ""}</h2>
      <p className="mt-1 text-base text-slate-600">비밀번호를 잊은 회원에게 새 비밀번호를 정해 줄 수 있어요.</p>
      {failed && <p className="mt-3 text-base text-red-700">회원 목록을 읽지 못했어요. docs/sql/004_members.sql을 실행했는지 확인해 주세요.</p>}
      <ul className="mt-3 flex flex-col gap-3">
        {members === null && <li className="text-base text-slate-600">불러오는 중…</li>}
        {members?.length === 0 && !failed && <li className={`${CARD} px-5 py-4 text-base text-slate-600`}>아직 가입한 회원이 없어요.</li>}
        {members?.map((m) => (
          <li key={m.user_id} className={`${CARD} px-5 py-4`}>
            <p className="text-xl font-bold">{m.nickname}</p>
            <p className="mt-1 text-base text-slate-600">
              아이디 <b className="break-all text-slate-800">{m.login_id}</b> · {DAY.format(new Date(m.joined_at))} 가입
            </p>
            {resetting === m.user_id ? (
              <ResetPassword member={m} onDone={() => setResetting(null)} />
            ) : (
              <button type="button" onClick={() => setResetting(m.user_id)} className={`mt-3 w-full ${SECONDARY_BUTTON}`}>
                비밀번호 새로 정하기
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ResetPassword({ member, onDone }: { member: Member; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
      return setError(`비밀번호는 ${PASSWORD_MIN}~${PASSWORD_MAX}자로 정해 주세요.`);
    }
    if (!window.confirm(`${member.nickname}(${member.login_id})의 비밀번호를 바꿀까요? 그 회원은 모든 기기에서 다시 로그인해야 해요.`)) return;
    const supabase = getBrowserClient();
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: rpcError } = await supabase.rpc("admin_set_member_password", { p_user: member.user_id, p_password: password });
    setBusy(false);
    if (rpcError) return setError("비밀번호를 바꾸지 못했어요. 잠시 뒤 다시 해 주세요.");
    setDone(password);
    setPassword("");
  }

  if (done) {
    return (
      <div className="mt-3 flex flex-col gap-3">
        <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-base font-semibold text-emerald-800">
          새 비밀번호: {done} — 회원에게 알려 주고, 로그인한 뒤 MY에서 바꾸라고 해 주세요.
        </p>
        <button type="button" onClick={onDone} className={SECONDARY_BUTTON}>
          닫기
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-3" noValidate>
      <Field label="새 비밀번호" help={`${PASSWORD_MIN}자 이상. 회원에게 직접 알려 주세요.`}>
        {({ id, describedBy }) => (
          <input
            id={id}
            aria-describedby={describedBy}
            type="text"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="off"
            maxLength={PASSWORD_MAX}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={TEXT_INPUT}
          />
        )}
      </Field>
      <FormError message={error} />
      <button type="submit" disabled={busy || !password} className={PRIMARY_BUTTON}>
        {busy ? "바꾸는 중…" : "이 비밀번호로 정하기"}
      </button>
      <button type="button" onClick={onDone} className={SECONDARY_BUTTON}>
        그만두기
      </button>
    </form>
  );
}
