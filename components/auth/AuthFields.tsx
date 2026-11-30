"use client";

import { useId, type ReactNode } from "react";
import { TEXT_INPUT } from "@/lib/ui";

// 로그인·가입·비밀번호 바꾸기 화면이 함께 쓰는 입력칸 (Step 7, 2026-12-01).
// 40대 입문자가 쓰기 쉽게: 이름표는 항상 보이고, 도움말은 입력칸 바로 아래, 글씨 18px 이상, 칸 높이 48px 이상.

export function Field({
  label,
  help,
  children,
}: {
  label: string;
  help?: string;
  children: (props: { id: string; describedBy?: string }) => ReactNode;
}) {
  const id = useId();
  const helpId = help ? `${id}-help` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-base font-semibold">
        {label}
      </label>
      {children({ id, describedBy: helpId })}
      {help && (
        <p id={helpId} className="text-base text-slate-600">
          {help}
        </p>
      )}
    </div>
  );
}

/** 아이디 입력칸: 대문자·빈칸이 들어가도 소문자로 바꿔 보여 준다 */
export function LoginIdInput({
  id,
  describedBy,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  describedBy?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "username";
}) {
  return (
    <input
      id={id}
      aria-describedby={describedBy}
      type="text"
      inputMode="text"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      autoComplete={autoComplete}
      required
      maxLength={20}
      value={value}
      onChange={(e) => onChange(e.target.value.toLowerCase().replace(/\s/g, ""))}
      className={TEXT_INPUT}
    />
  );
}

export function PasswordInput({
  id,
  describedBy,
  value,
  onChange,
  autoComplete,
  show,
}: {
  id: string;
  describedBy?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  show: boolean;
}) {
  return (
    <input
      id={id}
      aria-describedby={describedBy}
      type={show ? "text" : "password"}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      autoComplete={autoComplete}
      required
      maxLength={72}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={TEXT_INPUT}
    />
  );
}

/** 비밀번호 보이기 (작은 휴대폰 자판에서 잘못 눌렀는지 확인할 수 있게) */
export function ShowPassword({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-12 items-center gap-3 text-base text-slate-700">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-6 accent-brand-700" />
      비밀번호 보이기
    </label>
  );
}

export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-base font-semibold text-red-800">
      {message}
    </p>
  );
}
