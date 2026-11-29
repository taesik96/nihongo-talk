"use client";

import { useProgress } from "@/lib/progress";

const STEPS = [
  { key: "learn_done", label: "배우기" },
  { key: "speak_done", label: "말하기" },
  { key: "talk_done", label: "대화" },
] as const;

/** 챕터 카드에 붙는 진도 표시: 끝낸 단계만 금빛으로 (Step 5). 읽는 중이거나 기록이 없으면 아무것도 안 그린다. */
export default function ChapterProgressBadges({ chapterId }: { chapterId: string }) {
  const progress = useProgress()?.[chapterId];
  if (!progress) return null;
  const done = STEPS.filter((step) => progress[step.key]);
  const started = done.length > 0 || progress.learn_index > 0;
  if (!started) return null;

  return (
    <span className="mt-2 flex flex-wrap gap-2" aria-label={`진도: ${done.map((s) => s.label).join(", ") || "배우는 중"}`}>
      {done.length === 0 ? (
        <span className="rounded-full bg-brand-50 px-3 py-1 text-base font-semibold text-brand-800">
          배우는 중 · {progress.learn_index + 1}번째 카드
        </span>
      ) : (
        STEPS.map((step) =>
          progress[step.key] ? (
            <span
              key={step.key}
              className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-3 py-1 text-base font-semibold text-gold-800"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 fill-current">
                <path d="M7.6 13.6 4.3 10.3l-1.4 1.4 4.7 4.7 9.5-9.5-1.4-1.4z" />
              </svg>
              {step.label}
            </span>
          ) : null,
        )
      )}
    </span>
  );
}
