"use client";

import Link from "next/link";
import { useWords } from "@/lib/wordbook";
import { CARD, FOCUS_RING, PRESS } from "@/lib/ui";

/** HOME의 단어장 바로가기: 외우는 중인 말 수를 보여 준다 (이 기기에 저장된 단어장). */
export default function HomeWords() {
  const words = useWords();
  const learning = words.filter((w) => w.status === "learning").length;

  return (
    <Link
      href="/words"
      prefetch
      className={`flex min-h-32 flex-col justify-between ${CARD} px-5 py-4 ${PRESS} active:bg-brand-50 ${FOCUS_RING}`}
    >
      <span
        aria-hidden="true"
        className="flex size-11 items-center justify-center rounded-2xl bg-gold-100 text-gold-700"
      >
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
        </svg>
      </span>
      <span>
        <span className="block text-lg font-bold">단어장</span>
        <span className="block text-base text-slate-600">
          {learning > 0 ? `외우는 중 ${learning}개` : "외울 말 모으기"}
        </span>
      </span>
    </Link>
  );
}
