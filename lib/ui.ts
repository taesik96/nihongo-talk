// 여러 화면이 같이 쓰는 모양 (Tailwind 클래스). 버튼 높이는 min-h-12(약 54px) 이상.
// 2026-11-29 디자인: "천국의 하늘 + 금빛" 색의 부드러운 둥근 카드 (app/globals.css의 brand·gold·shadow-card).
// 누르면 살짝 들어가는 느낌(scale 0.98, 200ms). 움직임 줄이기 설정은 globals.css에서 끈다.

export const FOCUS_RING =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-500";

/** 누르면 살짝 들어가는 느낌 */
export const PRESS = "transition-transform duration-200 ease-out active:scale-[0.98]";

/** 부드러운 둥근 카드 (흰 바탕, 연한 하늘색 그림자) */
export const CARD = "rounded-3xl bg-white shadow-card";

/** 누르면 다음 화면으로 가는 카드 */
export const CARD_LINK = `flex min-h-24 w-full flex-col justify-center ${CARD} px-5 py-4 ${PRESS} active:bg-brand-50 ${FOCUS_RING}`;

/** 한 화면에 하나만 두는 주요 버튼 */
export const PRIMARY_BUTTON = `flex min-h-12 items-center justify-center rounded-2xl bg-brand-700 px-5 text-base font-bold text-white shadow-card ${PRESS} active:bg-brand-800 disabled:bg-slate-300 disabled:text-slate-600 disabled:shadow-none disabled:active:scale-100 ${FOCUS_RING}`;

/** 보조 버튼 */
export const SECONDARY_BUTTON = `flex min-h-12 items-center justify-center rounded-2xl border border-brand-200 bg-white px-5 text-base font-semibold text-brand-900 ${PRESS} active:bg-brand-50 disabled:text-slate-400 disabled:active:scale-100 disabled:active:bg-white ${FOCUS_RING}`;

/** 화면 위의 "← 돌아가기" 링크 */
export const BACK_LINK = `inline-flex min-h-12 items-center text-base font-semibold text-brand-800 ${FOCUS_RING}`;

/** 화면 아래에 붙어 있는 버튼 띠 (긴 카드에서도 스크롤 없이 누를 수 있게) */
/** 아래 탭 바로 위에 붙는다 (탭이 없는 화면에서는 맨 아래, 2026-12-01) */
export const BOTTOM_BAR =
  "sticky bottom-[var(--nav-h)] -mx-4 mt-6 grid grid-cols-2 gap-3 border-t border-brand-100 bg-background/95 px-4 pt-3 pb-[max(0.75rem,var(--bar-safe))] backdrop-blur";

/** 글자 입력칸 */
export const TEXT_INPUT = `min-h-12 rounded-2xl border border-brand-200 bg-white px-4 py-2 text-base text-brand-900 placeholder:text-slate-500 ${FOCUS_RING}`;

/** 화면 제목 아래의 작은 설명 글 */
export const MUTED_TEXT = "text-base text-slate-600";
