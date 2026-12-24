"use client";

import { useBooleanPref } from "@/lib/prefs";
import { FOCUS_RING } from "@/lib/ui";

// 카드가 나오면 저절로 들려주기 (2026-12-18 바인더, 2026-12-24 일반 배우기 카드도. 관리자 요청).
// 설정은 이 기기 하나(nt_card_autoplay)로 바인더 연습과 배우기 카드가 함께 쓴다.

/** 저절로 들려주기 설정 [켜짐, 바꾸기] (처음에는 켜짐) */
export function useCardAutoplay() {
  return useBooleanPref("nt_card_autoplay", true);
}

/** 낱말·문장이 나오면 저절로 들려주기 켜고 끄기 */
export default function AutoplaySwitch({
  on,
  onChange,
  label = "낱말·문장이 나오면 바로 들려주기",
  className = "mt-4",
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`${className} flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl bg-brand-50 px-4 py-2 text-left text-base text-brand-900 ${FOCUS_RING}`}
    >
      <span>{label}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-brand-600" : "bg-slate-300"}`}>
        <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-6" : "translate-x-1"}`} />
      </span>
    </button>
  );
}
