"use client";

import { addWord, findWord, removeWord, useWords, type NewWord } from "@/lib/wordbook";
import { FOCUS_RING } from "@/lib/ui";

// ★ 단어장에 담기 버튼. 배우기 카드, 대화 교정 카드, 선생님 카드, 상대 말에 붙인다 (2026-11-29).
// 한 번 누르면 담고, 다시 누르면 뺀다. 높이 48px 이상.

export default function SaveWordButton({ word, compact = false }: { word: NewWord; compact?: boolean }) {
  const words = useWords();
  const saved = findWord(words, word.ja);

  function toggle() {
    if (saved) removeWord(saved.id);
    else addWord(word);
  }

  return (
    <button
      type="button"
      aria-pressed={Boolean(saved)}
      aria-label={saved ? "단어장에서 빼기" : "단어장에 담기"}
      onClick={toggle}
      className={`flex min-h-12 items-center justify-center gap-1.5 rounded-full border text-base font-semibold whitespace-nowrap transition-colors duration-200 ${FOCUS_RING} ${
        compact ? "min-w-12 px-3" : "px-4"
      } ${
        saved
          ? "border-gold-400 bg-gold-100 text-gold-800"
          : "border-brand-200 bg-white text-brand-900 active:bg-brand-50"
      }`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" strokeWidth="2" strokeLinejoin="round">
        <path
          d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"
          fill={saved ? "#f59e0b" : "none"}
          stroke={saved ? "#b45309" : "currentColor"}
        />
      </svg>
      {!compact && (saved ? "담았어요" : "단어장")}
    </button>
  );
}
