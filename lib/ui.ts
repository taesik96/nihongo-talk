// 여러 화면이 같이 쓰는 모양 (Tailwind 클래스). 버튼 높이는 min-h-12(약 54px) 이상.

export const FOCUS_RING =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600";

/** 누르면 다음 화면으로 가는 카드 */
export const CARD_LINK = `flex min-h-24 w-full flex-col justify-center rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-sm active:bg-stone-100 ${FOCUS_RING}`;

/** 한 화면에 하나만 두는 주요 버튼 */
export const PRIMARY_BUTTON = `flex min-h-12 items-center justify-center rounded-xl bg-stone-900 px-5 text-base font-bold text-white active:bg-stone-700 disabled:bg-stone-400 ${FOCUS_RING}`;

/** 보조 버튼 */
export const SECONDARY_BUTTON = `flex min-h-12 items-center justify-center rounded-xl border border-stone-300 bg-white px-5 text-base font-semibold active:bg-stone-100 disabled:text-stone-400 disabled:active:bg-white ${FOCUS_RING}`;

/** 화면 위의 "← 돌아가기" 링크 */
export const BACK_LINK = `inline-flex min-h-12 items-center text-base font-semibold text-stone-600 ${FOCUS_RING}`;

/** 화면 아래에 붙어 있는 버튼 띠 (긴 카드에서도 스크롤 없이 누를 수 있게) */
export const BOTTOM_BAR =
  "sticky bottom-0 -mx-4 mt-6 grid grid-cols-2 gap-3 border-t border-stone-200 bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]";

/** 글자 입력칸 */
export const TEXT_INPUT = `min-h-12 rounded-xl border border-stone-300 bg-white px-4 py-2 text-base ${FOCUS_RING}`;
