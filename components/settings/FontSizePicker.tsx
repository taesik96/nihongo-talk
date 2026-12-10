"use client";

import { useEffect } from "react";
import { FONT_SIZES, FONT_SIZE_KEY, FONT_SIZE_LABEL, applyFontSize, type FontSize } from "@/lib/font-size";
import { useChoicePref } from "@/lib/prefs";
import { FOCUS_RING } from "@/lib/ui";

/**
 * 글자 크기 [보통 / 크게 / 아주 크게]. 누르면 새로고침 없이 앱 전체 글씨가 바로 바뀐다.
 * MY, 로그인·가입 화면, 처음 안내(2026-12-11)에서 함께 쓴다.
 */
export default function FontSizePicker({ compact = false }: { compact?: boolean }) {
  const [fontSize, setFontSize] = useChoicePref<FontSize>(FONT_SIZE_KEY, FONT_SIZES, "md");
  useEffect(() => applyFontSize(fontSize), [fontSize]);

  return (
    <div className={`grid grid-cols-3 gap-2 ${compact ? "" : "mt-3"}`} role="group" aria-label="글자 크기">
      {FONT_SIZES.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={fontSize === value}
          onClick={() => setFontSize(value)}
          className={`flex flex-col items-center justify-center rounded-2xl border px-1 font-semibold ${FOCUS_RING} ${
            compact ? "min-h-12" : "min-h-16"
          } ${
            fontSize === value
              ? "border-brand-700 bg-brand-700 text-white"
              : "border-brand-200 bg-white text-brand-900 active:bg-brand-50"
          }`}
        >
          {/* 고르기 전에도 크기 차이가 보이게 글자 "가"를 그 크기로 그린다 (지금 크기 기준이 아닌 px). */}
          <span aria-hidden="true" style={{ fontSize: `${FONT_SIZE_LABEL[value].px}px` }} className="leading-tight">
            가
          </span>
          <span className="text-sm font-normal whitespace-nowrap">{FONT_SIZE_LABEL[value].name}</span>
        </button>
      ))}
    </div>
  );
}
