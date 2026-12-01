// 전도 거리 사람들의 거절·망설임 이유 (2026-12-01 관리자: 현장에서 "일하는 중이에요", "아르바이트 가야 돼요",
// "바빠요"처럼 다양한 거절을 들었다. 다양한 거절을 듣고 알아듣는 연습이 중요하다).
// 사람마다 성격에 맞는 이유 몇 개를 정해 두고(lib/trip.ts reasons), 말을 걸 때 하나를 골라 AI에게 알려 준다.
// 예문은 AI가 그대로 쓰지 않아도 된다. 거절 듣기 퀴즈(lib/refusals.ts)에도 같은 표현이 들어 있다. Claude 초안.

export type RefusalReason = {
  /** AI에게 알려 주는 이유 (한국어) */
  ko: string;
  /** 예문 */
  ja: string;
};

export const REFUSAL_REASONS = {
  work: { ko: "지금 일하는 중이다", ja: "今、仕事中なんです。" },
  goingWork: { ko: "일하러 가는 길이다", ja: "仕事に行くところです。" },
  parttime: { ko: "이제 아르바이트에 가야 한다", ja: "これからバイトに行かないといけないので。" },
  busy: { ko: "바쁘다", ja: "忙しいので、すみません。" },
  train: { ko: "전철 시간이 있다", ja: "電車の時間があるので。" },
  promise: { ko: "친구와 약속이 있다", ja: "友達と約束があるので。" },
  pickup: { ko: "아이를 데리러 가야 한다", ja: "子どもを迎えに行かないといけないんです。" },
  school: { ko: "이제 학교에 간다", ja: "これから学校なんです。" },
  shopping: { ko: "장 보는 중이다", ja: "買い物の途中なので。" },
  lunch: { ko: "점심시간이 곧 끝난다", ja: "昼休みがもう終わるので。" },
  waiting: { ko: "사람을 기다리고 있다", ja: "人を待っているので。" },
  tired: { ko: "오늘은 피곤하다", ja: "今日は疲れているので。" },
  religion: { ko: "종교 이야기는 부담스럽다", ja: "宗教はちょっと…。" },
  baby: { ko: "아기가 있어서 오늘은 어렵다", ja: "赤ちゃんがいるので、今日はちょっと…。" },
  dinner: { ko: "저녁 준비를 해야 한다", ja: "夕飯の準備があるので。" },
  shop: { ko: "가게 일을 해야 한다", ja: "お店の仕事があるので。" },
} satisfies Record<string, RefusalReason>;

export type RefusalReasonId = keyof typeof REFUSAL_REASONS;

export function isRefusalReason(id: unknown): id is RefusalReasonId {
  return typeof id === "string" && Object.hasOwn(REFUSAL_REASONS, id);
}
