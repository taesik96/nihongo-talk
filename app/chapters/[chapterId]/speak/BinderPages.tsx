"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import BinderFigure from "@/components/BinderFigure";
import { BINDER_H, BINDER_W, type BinderFigureData } from "@/lib/binder";
import { loadProgress, saveProgress } from "@/lib/progress";
import type { ItemView } from "@/lib/ruby";
import { useBooleanPref, useChoicePref } from "@/lib/prefs";
import { primeSpeech } from "@/lib/speech";
import { BOTTOM_BAR, CARD, PRESS, PRIMARY_BUTTON, SECONDARY_BUTTON, FOCUS_RING } from "@/lib/ui";
import BinderQuiz, { QUIZ_SIZE, readQuizBest } from "./BinderQuiz";
import BinderWords from "./BinderWords";
import SpeakPractice from "./SpeakPractice";

// 바인더 쪽별 연습 (2026-12-05 관리자: "54문장이 한꺼번에 있으니까 힘들어. 페이지별로 공부할 수 있게").
// 쪽 목록 → 그 쪽 전체 그림 보기 → 확대한 부분을 보며 한 문장씩 ① 한글 발음 보며 따라 읽기 ② 한글 발음 없이 읽기 → 쪽 끝.
// 끝낸 쪽은 이 기기에 기억하고(nt_binder_pages_v1), 모든 쪽을 끝내면 배우기·말하기 끝으로 저장한다.
// 쪽마다 주요 낱말과 퀴즈 (2026-12-06 관리자): 쪽 연습을 마치면 [이 쪽 퀴즈], 쪽 목록에도 [퀴즈].
// 공부 방법 고르기 (2026-12-18 관리자): 쪽 전체 화면에서 [낱말부터 하나씩](BinderWords) 또는 [문장 바로 읽기]를 고른다.
// 고른 방법은 이 기기에 기억해 다음 쪽에서 먼저 보여 준다(nt_binder_mode). 낱말·문장이 나오면 저절로 들려준다(nt_binder_autoplay).

export type BinderPage = {
  /** 쪽 번호 (그림이 없는 마무리 인사는 "end") */
  key: string;
  name: string;
  /** 쪽 전체 그림 (마무리 인사는 없음) */
  full: BinderFigureData | null;
  items: ItemView[];
  figures: (BinderFigureData | null)[];
  /** 이 쪽 주요 낱말 */
  words: ItemView[];
};

const STORE_KEY = "nt_binder_pages_v1";
const MODES = ["words", "sentences"] as const;

function readDone(chapterId: string): string[] {
  try {
    const all = JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") as Record<string, unknown>;
    const list = all[chapterId];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeDone(chapterId: string, done: string[]) {
  try {
    const all = JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") as Record<string, unknown>;
    all[chapterId] = done;
    localStorage.setItem(STORE_KEY, JSON.stringify(all));
  } catch {
    // 저장이 막힌 브라우저면 이번 방문만 기억한다.
  }
}

type View =
  | { kind: "list" }
  | { kind: "overview"; page: number }
  | { kind: "words"; page: number }
  | { kind: "practice"; page: number }
  | { kind: "quiz"; page: number };

export default function BinderPages({
  chapterId,
  pages,
  allWords,
  allSentences,
  intro,
  backHref,
  presentHref,
}: {
  chapterId: string;
  pages: BinderPage[];
  /** 퀴즈 보기(틀린 뜻)를 고를 챕터 전체 낱말·문장 */
  allWords: ItemView[];
  allSentences: ItemView[];
  /** 쪽 목록 위에 보여 줄 것 (안내, 낱말) */
  intro?: ReactNode;
  backHref: string;
  /** 모든 쪽을 끝낸 뒤 [발표 연습하기] 주소 */
  presentHref?: string;
}) {
  const [view, setView] = useState<View>({ kind: "list" });
  const [done, setDone] = useState<string[]>([]);
  /** 이 챕터를 예전에(쪽별 연습 전에) 끝까지 했나 */
  const [finishedBefore, setFinishedBefore] = useState(false);
  /** 연습을 다시 열 때마다 새로 시작하게 */
  const [run, setRun] = useState(0);
  /** 쪽마다 퀴즈 최고 점수 (이 기기) */
  const [quizBest, setQuizBest] = useState<Record<string, number>>({});
  /** 지난번에 고른 공부 방법 (낱말부터 / 문장 바로) */
  const [mode, setMode] = useChoicePref("nt_binder_mode", MODES, "words");
  /** 낱말·문장이 나오면 저절로 들려주기 */
  const [autoplay, setAutoplay] = useBooleanPref("nt_binder_autoplay", true);

  useEffect(() => {
    // 이 기기에 기억한 끝낸 쪽 (화면을 그린 뒤에 읽는다: 서버에는 localStorage가 없다)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소는 화면을 그린 뒤에만 읽을 수 있다
    setDone(readDone(chapterId));
    let alive = true;
    void loadProgress().then((all) => {
      const saved = all[chapterId];
      if (alive && saved?.learn_done && saved.speak_done) setFinishedBefore(true);
    });
    return () => {
      alive = false;
    };
  }, [chapterId]);

  // 화면이 바뀌면 맨 위부터 보이게. 퀴즈를 마치고 돌아오면 최고 점수를 다시 읽는다.
  useEffect(() => {
    window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소는 화면을 그린 뒤에만 읽을 수 있다
    if (view.kind === "list") setQuizBest(readQuizBest(chapterId));
  }, [view, chapterId]);

  /** 이 쪽 다음에 갈 곳 (퀴즈 결과 화면의 큰 버튼) */
  function nextAction(k: number) {
    if (k < pages.length - 1) {
      return (
        <button type="button" onClick={() => setView({ kind: "overview", page: k + 1 })} className={PRIMARY_BUTTON}>
          다음 쪽
        </button>
      );
    }
    return (
      <Link href={presentHref ?? backHref} prefetch className={PRIMARY_BUTTON}>
        {presentHref ? "발표 연습하기" : "챕터 목록"}
      </Link>
    );
  }

  function finishPage(k: number) {
    const key = pages[k].key;
    const next = done.includes(key) ? done : [...done, key];
    setDone(next);
    writeDone(chapterId, next);
    // 진도: 아직 안 끝낸 첫 쪽의 첫 문장 자리. 모두 끝내면 배우기·말하기 끝.
    const firstLeft = pages.findIndex((p) => !next.includes(p.key));
    if (firstLeft < 0) {
      void saveProgress(chapterId, { learn_done: true, speak_done: true, learn_index: 0 });
    } else {
      const index = pages.slice(0, firstLeft).reduce((sum, p) => sum + p.items.length, 0);
      void saveProgress(chapterId, { learn_index: index });
    }
  }

  const nextTodo = pages.findIndex((p) => !done.includes(p.key));

  /** 이 쪽 문장 읽기 시작 (누른 순간에 소리를 허락받아 둔다: 확대가 끝난 뒤 저절로 들려주려고) */
  function startSentences(k: number) {
    primeSpeech();
    setRun((n) => n + 1);
    setView({ kind: "practice", page: k });
  }

  function startWords(k: number) {
    primeSpeech();
    setRun((n) => n + 1);
    setView({ kind: "words", page: k });
  }

  if (view.kind === "overview") {
    const page = pages[view.page];
    return (
      <div className="mt-4">
        <PageNav
          pageIndex={view.page}
          pages={pages}
          onList={() => setView({ kind: "list" })}
          onPage={(to) => setView({ kind: "overview", page: to })}
        />
        <section className={`${CARD} mt-3 px-4 py-4`}>
          <p className="text-xl font-bold">{page.name}</p>
          {page.full ? (
            <>
              <p className="mt-1 text-base text-slate-700">먼저 이 쪽 전체를 봐요. 그림을 누르면 크게 보여요.</p>
              <div className="mt-3">
                <BinderFigure figure={page.full} maxVh={58} />
              </div>
            </>
          ) : (
            <p className="mt-1 text-base text-slate-700">발표를 마치며 하는 인사예요. 그림 없이 글자만 보며 읽어요.</p>
          )}
          <p className="mt-5 text-lg font-bold">어떻게 공부할까요?</p>
          <div className="mt-2 flex flex-col gap-3">
            {page.words.length > 0 && (
              <ModeButton
                title="낱말부터 하나씩"
                detail={`낱말 ${page.words.length}개를 하나씩 보고 들은 뒤, 문장을 읽어요`}
                last={mode === "words"}
                onClick={() => {
                  setMode("words");
                  startWords(view.page);
                }}
              />
            )}
            <ModeButton
              title="문장 바로 읽기"
              detail={`문장 ${page.items.length}개를 그림을 보며 ① 한글 발음 보고 ② 발음 없이 읽어요`}
              last={mode === "sentences" || page.words.length === 0}
              onClick={() => {
                if (page.words.length > 0) setMode("sentences");
                startSentences(view.page);
              }}
            />
          </div>
          <AutoplaySwitch on={autoplay} onChange={setAutoplay} />
          <p className="mt-3 text-base text-slate-600">다 읽으면 이 쪽 퀴즈 {QUIZ_SIZE}문제를 풀 수 있어요.</p>
        </section>
        <div className={BOTTOM_BAR}>
          <button type="button" onClick={() => setView({ kind: "list" })} className={SECONDARY_BUTTON}>
            쪽 목록
          </button>
        </div>
      </div>
    );
  }

  if (view.kind === "words") {
    const k = view.page;
    const page = pages[k];
    return (
      <div className="mt-4">
        <PageNav
          pageIndex={k}
          pages={pages}
          onList={() => setView({ kind: "list" })}
          onPage={(to) => (pages[to].words.length > 0 ? startWords(to) : setView({ kind: "overview", page: to }))}
        />
        <BinderWords
          key={`${k}-${run}`}
          words={page.words}
          sentences={page.items}
          pageName={page.name}
          autoplay={autoplay}
          doneActions={
            <>
              <button
                type="button"
                onClick={() => {
                  setRun((n) => n + 1);
                  setView({ kind: "quiz", page: k });
                }}
                className={SECONDARY_BUTTON}
              >
                이 쪽 퀴즈
              </button>
              <button type="button" onClick={() => startSentences(k)} className={PRIMARY_BUTTON}>
                문장 읽기
              </button>
            </>
          }
        />
      </div>
    );
  }

  if (view.kind === "practice") {
    const k = view.page;
    const page = pages[k];
    const allDone = pages.every((p, i) => i === k || done.includes(p.key));
    return (
      <div className="mt-4">
        <PageNav
          pageIndex={k}
          pages={pages}
          onList={() => setView({ kind: "list" })}
          onPage={(to) => {
            setRun((n) => n + 1);
            setView({ kind: "practice", page: to });
          }}
        />
        <SpeakPractice
          key={`${k}-${run}`}
          chapterId={chapterId}
          items={page.items}
          backHref={backHref}
          binder={{ figures: page.figures, lastLabel: "이 쪽 끝내기", autoplay }}
          finishedTitle={allDone ? "모든 쪽을 마쳤어요" : `${page.name} 연습을 마쳤어요`}
          onFinished={() => finishPage(k)}
          finishedActions={
            <>
              <button type="button" onClick={() => setView({ kind: "list" })} className={SECONDARY_BUTTON}>
                쪽 목록
              </button>
              <button type="button" onClick={() => setView({ kind: "quiz", page: k })} className={PRIMARY_BUTTON}>
                이 쪽 퀴즈
              </button>
            </>
          }
        />
      </div>
    );
  }

  if (view.kind === "quiz") {
    const k = view.page;
    const page = pages[k];
    return (
      <div className="mt-4">
        <PageNav
          pageIndex={k}
          pages={pages}
          onList={() => setView({ kind: "list" })}
          onPage={(to) => {
            setRun((n) => n + 1);
            setView({ kind: "quiz", page: to });
          }}
        />
        <p className="mt-2 text-xl font-bold">{page.name} 퀴즈</p>
        <BinderQuiz
          key={`${k}-${run}`}
          chapterId={chapterId}
          pageKey={page.key}
          pageName={page.name}
          words={page.words}
          sentences={page.items}
          allWords={allWords}
          allSentences={allSentences}
          finishedActions={
            <>
              <button type="button" onClick={() => setView({ kind: "list" })} className={SECONDARY_BUTTON}>
                쪽 목록
              </button>
              {nextAction(k)}
            </>
          }
        />
      </div>
    );
  }

  // 쪽 목록
  return (
    <div className="mt-4">
      {intro}
      {finishedBefore && done.length === 0 && (
        <p className="mb-3 rounded-2xl bg-gold-50 px-4 py-3 text-base text-gold-900">
          이 발표는 끝까지 연습했어요. 이제 쪽마다 다시 연습할 수 있어요.
        </p>
      )}
      <p className="mb-3 text-base text-slate-700">
        쪽을 골라 연습해요. 끝낸 쪽 {done.filter((key) => pages.some((p) => p.key === key)).length} / {pages.length}
      </p>
      <ul className="flex flex-col gap-3">
        {pages.map((page, k) => {
          const isDone = done.includes(page.key);
          const isNext = k === nextTodo;
          return (
            <li key={page.key} className={`flex items-stretch ${CARD} ${isNext ? "ring-2 ring-gold-400" : ""}`}>
              <button
                type="button"
                onClick={() => setView({ kind: "overview", page: k })}
                className={`flex min-w-0 flex-1 items-center gap-4 rounded-3xl px-4 py-3 text-left ${PRESS} active:bg-brand-50 ${FOCUS_RING}`}
              >
                <PageThumb page={page} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-lg font-bold">{page.name}</span>
                  <span className="text-base text-slate-600">
                    문장 {page.items.length}개{page.words.length > 0 ? ` · 낱말 ${page.words.length}개` : ""}
                  </span>
                  {isDone ? (
                    <span className="mt-1 w-fit rounded-full bg-gold-100 px-2.5 py-0.5 text-base font-semibold text-gold-800">끝냄</span>
                  ) : isNext ? (
                    <span className="mt-1 w-fit rounded-full bg-brand-100 px-2.5 py-0.5 text-base font-semibold text-brand-900">이번에 할 쪽</span>
                  ) : null}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRun((n) => n + 1);
                  setView({ kind: "quiz", page: k });
                }}
                aria-label={`${page.name} 퀴즈`}
                className={`flex w-20 shrink-0 flex-col items-center justify-center gap-0.5 rounded-r-3xl border-l border-brand-100 px-2 text-base font-semibold text-brand-800 active:bg-brand-50 ${FOCUS_RING}`}
              >
                퀴즈
                {quizBest[page.key] !== undefined && (
                  <span className="text-sm font-normal text-slate-600">
                    최고 {quizBest[page.key]}/{QUIZ_SIZE}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** 쪽 목록의 작은 그림 */
function PageThumb({ page }: { page: BinderPage }) {
  if (!page.full) {
    return (
      <span aria-hidden="true" className="flex h-24 w-[68px] shrink-0 items-center justify-center rounded-xl bg-brand-50 text-base font-bold text-brand-700">
        인사
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 작은 미리 보기
    <img
      src={page.full.src}
      alt=""
      width={68}
      height={Math.round((68 * BINDER_H) / BINDER_W)}
      className="h-24 w-[68px] shrink-0 rounded-xl border border-brand-100 object-cover"
    />
  );
}

/** 연습 화면 위: 쪽 목록으로 가기, 이전·다음 쪽으로 바로 옮기기 (2026-12-11 관리자: 순서를 마음대로 오가게) */
function PageNav({
  pageIndex,
  pages,
  onList,
  onPage,
}: {
  pageIndex: number;
  pages: BinderPage[];
  onList: () => void;
  onPage: (page: number) => void;
}) {
  const arrow = `flex min-h-12 min-w-12 items-center justify-center rounded-full px-2 text-base font-semibold whitespace-nowrap text-brand-800 active:bg-brand-50 disabled:text-slate-400 ${FOCUS_RING}`;
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" onClick={onList} className={`min-h-12 text-base font-semibold whitespace-nowrap text-brand-800 ${FOCUS_RING}`}>
        ← 목록
      </button>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => onPage(pageIndex - 1)} disabled={pageIndex === 0} className={arrow}>
          ‹ 앞 쪽
        </button>
        <span className="text-base font-semibold whitespace-nowrap text-slate-600">
          {pageIndex + 1}/{pages.length}
        </span>
        <button type="button" onClick={() => onPage(pageIndex + 1)} disabled={pageIndex === pages.length - 1} className={arrow}>
          뒤 쪽 ›
        </button>
      </div>
    </div>
  );
}

/** 쪽 전체 화면의 공부 방법 버튼. last면 지난번에 고른 방법이라 금빛 테두리 */
function ModeButton({ title, detail, last, onClick }: { title: string; detail: string; last: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-20 w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left ${
        last ? "border-gold-400 bg-gold-50" : "border-brand-200 bg-white"
      } ${PRESS} active:bg-brand-50 ${FOCUS_RING}`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-lg font-bold text-brand-900">
          {title}
          {last && <span className="ml-2 rounded-full bg-gold-100 px-2 py-0.5 text-sm font-semibold text-gold-800">지난번 방법</span>}
        </span>
        <span className="text-base text-slate-700">{detail}</span>
      </span>
      <span aria-hidden="true" className="text-2xl text-brand-700">
        ›
      </span>
    </button>
  );
}

/** 낱말·문장이 나오면 저절로 들려주기 켜고 끄기 */
function AutoplaySwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`mt-4 flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl bg-brand-50 px-4 py-2 text-left text-base text-brand-900 ${FOCUS_RING}`}
    >
      <span>낱말·문장이 나오면 바로 들려주기</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-brand-600" : "bg-slate-300"}`}>
        <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-6" : "translate-x-1"}`} />
      </span>
    </button>
  );
}
