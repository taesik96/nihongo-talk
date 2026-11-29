// 글자 크기 설정 (2026-11-29 관리자 요청, 원래 Step 9 계획을 앞당김).
// 모든 글씨와 간격이 rem 단위라서 html 기본 글씨 하나만 바꾸면 화면 전체가 함께 커진다.
// 값은 이 기기(localStorage)에만 기억한다. 크기는 app/globals.css의 html[data-font-size]에서 정한다.

export const FONT_SIZE_KEY = "nt_font_size";
export const FONT_SIZES = ["md", "lg", "xl"] as const;
export type FontSize = (typeof FONT_SIZES)[number];

export const FONT_SIZE_LABEL: Record<FontSize, { name: string; px: number }> = {
  md: { name: "보통", px: 18 },
  lg: { name: "크게", px: 20 },
  xl: { name: "아주 크게", px: 22 },
};

/** 화면에 바로 적용한다 (새로고침 없이). */
export function applyFontSize(size: FontSize) {
  if (typeof document === "undefined") return;
  if (size === "md") delete document.documentElement.dataset.fontSize;
  else document.documentElement.dataset.fontSize = size;
}

/**
 * 화면이 그려지기 전에 저장된 크기를 붙이는 짧은 스크립트 (app/layout.tsx의 head).
 * 이게 없으면 열 때마다 보통 크기로 잠깐 보였다가 커진다.
 */
export const FONT_SIZE_BOOT_SCRIPT = `try{var s=localStorage.getItem(${JSON.stringify(FONT_SIZE_KEY)});if(s==="lg"||s==="xl")document.documentElement.dataset.fontSize=s}catch(e){}`;
