// 복습 일정 (2026-12-04 관리자: 배운 말을 잊지 않게). docs/sql/008_review.sql의 review_stage·due_at을 계산한다.
// 맞히면 다음 단계로: 1일 → 3일 → 7일 → 14일 → 30일 뒤. 다섯 번 다 맞히면 끝 (단어는 "외웠어요", 틀린 문장은 done_at).
// 틀리면 처음 단계로 돌리고 내일 다시 본다. 그날 안에 몇 번 맞혀도 한 단계만 오른다 (아직 날이 안 된 것은 단계를 올리지 않는다).

const DAY = 86_400_000;
/** 단계마다 다음 복습까지 날 수 (단계 1부터) */
export const REVIEW_DAYS = [1, 3, 7, 14, 30] as const;
export const LAST_STAGE = REVIEW_DAYS.length;

export type ReviewNext = { stage: number; dueAt: number; finished: boolean };

/**
 * 복습 한 번의 결과로 다음 단계와 날짜를 정한다.
 * - due 전에 다시 본 것(예: 같은 날 여러 번)은 맞혀도 단계를 올리지 않는다.
 */
export function nextReview(stage: number, dueAt: number, correct: boolean, now = Date.now()): ReviewNext {
  if (!correct) return { stage: 0, dueAt: now + DAY, finished: false };
  if (dueAt > now) return { stage, dueAt, finished: false };
  const next = Math.min(stage + 1, LAST_STAGE);
  return { stage: next, dueAt: now + REVIEW_DAYS[next - 1] * DAY, finished: next >= LAST_STAGE };
}

/** 복습할 날이 됐는지 */
export function isDue(dueAt: number | undefined, now = Date.now()): boolean {
  return dueAt === undefined || dueAt <= now;
}

/** 화면에 보여 줄 다음 복습 날 ("내일", "3일 뒤") */
export function dueLabel(dueAt: number, now = Date.now()): string {
  const days = Math.round((dueAt - now) / DAY);
  if (days <= 0) return "오늘";
  if (days === 1) return "내일";
  return `${days}일 뒤`;
}
