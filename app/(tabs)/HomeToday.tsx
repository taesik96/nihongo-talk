"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useProgress, type ChapterProgress } from "@/lib/progress";
import { useRetryDue } from "@/lib/retry";
import { isDue } from "@/lib/review";
import { useWords } from "@/lib/wordbook";
import { CARD, PRIMARY_BUTTON } from "@/lib/ui";

// HOME "오늘은 이것만" (2026-12-01 관리자: 왕초보가 무엇부터 할지 고민하지 않게, 할 일 하나만).
// 내 진도를 보고 다음에 할 챕터와 단계(배우기 → 말하기 → AI 대화) 하나를 고른다.
//  0) 어제까지 고친 문장이 남아 있으면 다시 말하기(/retry)
//  1) 하다 만 챕터가 있으면 그 챕터  2) 없으면 추천 순서(page.tsx)에서 아직 다 하지 않은 첫 챕터
// 모두 했으면 MATE 자유 대화를 권한다. 진도를 읽기 전(로그인 전)에는 첫 챕터의 배우기.

export type TodayChapter = { id: string; title: string; themeTitle: string; hasTalk: boolean };

type Step = "learn" | "speak" | "talk";

const STEP_TEXT: Record<Step, { label: string; how: string }> = {
  learn: { label: "배우기", how: "카드를 넘기며 듣고 따라 읽어요" },
  speak: { label: "말하기", how: "문장을 소리 내어 말해 봐요" },
  talk: { label: "AI 대화", how: "배운 말로 상황극 대화를 해요" },
};

function stepsOf(chapter: TodayChapter): Step[] {
  return chapter.hasTalk ? ["learn", "speak", "talk"] : ["learn", "speak"];
}

function isDone(step: Step, p: ChapterProgress | undefined): boolean {
  if (!p) return false;
  return step === "learn" ? p.learn_done : step === "speak" ? p.speak_done : p.talk_done;
}

function nextStep(chapter: TodayChapter, p: ChapterProgress | undefined): Step | null {
  return stepsOf(chapter).find((step) => !isDone(step, p)) ?? null;
}

function pick(chapters: TodayChapter[], progress: Record<string, ChapterProgress> | null) {
  const all = progress ?? {};
  const started = chapters.find((c) => {
    const p = all[c.id];
    const begun = p && (p.learn_index > 0 || p.learn_done || p.speak_done || p.talk_done);
    return begun && nextStep(c, p) !== null;
  });
  const chapter = started ?? chapters.find((c) => nextStep(c, all[c.id]) !== null) ?? null;
  return chapter ? { chapter, step: nextStep(chapter, all[chapter.id]) as Step, progress: all[chapter.id] } : null;
}

export default function HomeToday({ chapters }: { chapters: TodayChapter[] }) {
  const progress = useProgress();
  const retryDue = useRetryDue();
  // 미리 그릴 때(서버)는 단어 목록이 비어 있어 시각을 읽지 않는다 (Date.now()를 바로 부르면 Next.js가 빌드를 막는다)
  const words = useWords();
  const wordsDue = words.filter((w) => w.status === "learning" && isDue(w.dueAt)).length;

  // 어제까지 AI 대화·발표에서 고친 문장이 남아 있으면 그것부터 (2026-12-01 틀린 문장 다시 말하기)
  if (retryDue) {
    return (
      <Frame>
        <p className="text-xl font-bold">고친 문장 다시 말해 보기</p>
        <p className="mt-1 text-base text-slate-600">
          전에 AI 대화와 발표에서 고친 문장이 {retryDue}개 있어요. 듣고 다시 말해 봐요.
        </p>
        <Link href="/retry" prefetch className={`mt-4 w-full ${PRIMARY_BUTTON}`}>
          다시 말하기 시작
        </Link>
      </Frame>
    );
  }
  // 단어장 복습 (2026-12-04 복습 일정): 복습 날이 된 말이 있으면 그다음으로
  if (wordsDue > 0) {
    return (
      <Frame>
        <p className="text-xl font-bold">오늘 복습할 말 {wordsDue}개</p>
        <p className="mt-1 text-base text-slate-600">단어장에 담은 말을 날짜에 맞춰 다시 봐요. 1·3·7·14·30일 뒤에 다시 나와요.</p>
        <Link href="/words/review" prefetch className={`mt-4 w-full ${PRIMARY_BUTTON}`}>
          복습 시작
        </Link>
      </Frame>
    );
  }
  if (chapters.length === 0) return null;
  const today = pick(chapters, progress);

  if (!today) {
    return (
      <Frame>
        <p className="text-xl font-bold">모든 챕터를 끝냈어요! 🎉</p>
        <p className="mt-1 text-base text-slate-600">오늘은 MATE 친구와 자유롭게 이야기해 볼까요?</p>
        <Link href="/mate" prefetch className={`mt-4 w-full ${PRIMARY_BUTTON}`}>
          MATE와 이야기하기
        </Link>
      </Frame>
    );
  }

  const { chapter, step } = today;
  const steps = stepsOf(chapter);
  return (
    <Frame>
      <p className="text-base font-semibold text-brand-600">{chapter.themeTitle}</p>
      <p className="mt-0.5 text-xl font-bold">
        {chapter.title} · {STEP_TEXT[step].label}
      </p>
      <p className="mt-1 text-base text-slate-600">{STEP_TEXT[step].how}</p>
      {/* 이 챕터에서 어디까지 왔는지 */}
      <ol className="mt-3 flex gap-2" aria-label="이 챕터 진행">
        {steps.map((s) => {
          const done = isDone(s, today.progress);
          const now = s === step;
          return (
            <li
              key={s}
              className={`flex-1 rounded-full px-2 py-1 text-center text-sm font-semibold ${
                done ? "bg-emerald-100 text-emerald-800" : now ? "bg-brand-100 text-brand-800" : "bg-slate-100 text-slate-500"
              }`}
            >
              {done ? "✓ " : ""}
              {STEP_TEXT[s].label}
            </li>
          );
        })}
      </ol>
      <Link href={`/chapters/${chapter.id}/${step}`} prefetch className={`mt-4 w-full ${PRIMARY_BUTTON}`}>
        {STEP_TEXT[step].label} 시작하기
      </Link>
    </Frame>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <section className={`${CARD} mb-4 border-2 border-gold-300 px-5 py-4`}>
      <h2 className="text-base font-bold text-gold-800">오늘은 이것만</h2>
      <div className="mt-1">{children}</div>
    </section>
  );
}
