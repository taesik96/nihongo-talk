"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { BINDER_H, BINDER_W, type BinderFigureData } from "@/lib/binder";
import { loadProgress, saveProgress } from "@/lib/progress";
import type { ItemView } from "@/lib/ruby";
import { useChoicePref } from "@/lib/prefs";
import AutoplaySwitch, { useCardAutoplay } from "@/components/AutoplaySwitch";
import { primeSpeech, stopSpeaking } from "@/lib/speech";
import { stopClip } from "@/lib/human-audio";
import { CARD, CARD_LINK, PRESS, PRIMARY_BUTTON, SECONDARY_BUTTON, FOCUS_RING } from "@/lib/ui";
import { Test, type Card } from "../drill/DrillClient";
import BinderQuiz, { QUIZ_SIZE, readQuizBest } from "./BinderQuiz";
import BinderWords from "./BinderWords";
import SpeakPractice from "./SpeakPractice";

// 바인더 쪽별 연습 (2026-12-05 관리자: "54문장이 한꺼번에 있으니까 힘들어. 페이지별로 공부할 수 있게").
// 쪽 목록 → 쪽을 누르면 그 쪽 공부. 확대한 부분을 보며 한 문장씩 ① 한글 발음 보며 따라 읽기 ② 한글 발음 없이 읽기 → 쪽 끝.
// 끝낸 쪽은 이 기기에 기억하고(nt_binder_pages_v1), 모든 쪽을 끝내면 배우기·말하기 끝으로 저장한다.
// 쪽마다 주요 낱말과 퀴즈 (2026-12-06 관리자): 쪽 연습을 마치면 [이 쪽 퀴즈], 쪽 목록에도 [퀴즈].
// 쪽 화면 맨 위에서 고르기 (2026-12-26 관리자: "챕터 첫 화면 없애고, 쪽에 들어가면 그 위에 단어·문장, 공부·시험을 눌러서"):
// [단어 | 문장] × [공부 | 시험]. 단어 공부는 낱말 하나씩(BinderWords), 문장 공부는 그림을 보며 ①② 읽기(SpeakPractice),
// 시험은 챕터 첫 화면에 있던 것과 같다(drill/DrillClient Test: 한국어 뜻을 보고 일본어로 말하기, 그 쪽 카드에서 10문제까지).
// 고른 단어/문장은 이 기기에 기억해 다음 쪽에서도 먼저 보여 준다(nt_binder_mode). 낱말·문장이 나오면 저절로 들려준다
// (nt_card_autoplay, 일반 배우기 카드와 같은 설정, 쪽 목록 위 스위치).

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

type Part = "word" | "sentence";
type Act = "study" | "test";

type View =
  | { kind: "list" }
  | { kind: "page"; page: number; part: Part; act: Act }
  | { kind: "quiz"; page: number };

export default function BinderPages({
  chapterId,
  chapterTitle,
  pages,
  allWords,
  allSentences,
  intro,
  backHref,
  presentHref,
}: {
  chapterId: string;
  /** 단어장에 "어디서 담았는지"로 적는 챕터 이름 */
  chapterTitle: string;
  pages: BinderPage[];
  /** 퀴즈 보기(틀린 뜻)를 고를 챕터 전체 낱말·문장 */
  allWords: ItemView[];
  allSentences: ItemView[];
  /** 쪽 목록 위에 보여 줄 것 (안내) */
  intro?: ReactNode;
  backHref: string;
  /** 발표 연습 주소 (쪽 목록 아래, 모든 쪽을 끝낸 뒤) */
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
  /** 지난번에 고른 것 (단어 / 문장) */
  const [mode, setMode] = useChoicePref("nt_binder_mode", MODES, "words");
  /** 낱말·문장이 나오면 저절로 들려주기 */
  const [autoplay, setAutoplay] = useCardAutoplay();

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

  /** 쪽 화면 열기. 단어가 없는 쪽(마무리 인사 등)은 문장으로 */
  function openPage(k: number, part?: Part, act: Act = "study") {
    primeSpeech();
    stopSpeaking();
    stopClip();
    const wanted: Part = part ?? (mode === "words" ? "word" : "sentence");
    const usable: Part = wanted === "word" && pages[k].words.length === 0 ? "sentence" : wanted;
    setRun((n) => n + 1);
    setView({ kind: "page", page: k, part: usable, act });
  }

  function openQuiz(k: number) {
    setRun((n) => n + 1);
    setView({ kind: "quiz", page: k });
  }

  /** 이 쪽 다음에 갈 곳 (문장 연습·퀴즈를 마친 뒤 큰 버튼) */
  function nextAction(k: number) {
    if (k < pages.length - 1) {
      return (
        <button type="button" onClick={() => openPage(k + 1)} className={PRIMARY_BUTTON}>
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

  if (view.kind === "page") {
    const { page: k, part, act } = view;
    const page = pages[k];
    const allDone = pages.every((p, i) => i === k || done.includes(p.key));
    const testCards: Card[] = (part === "word" ? page.words : page.items).map((item) => ({
      id: item.id,
      kind: item.kind,
      ja: item.ja,
      ruby: item.ruby,
      pron_ko: item.pron_ko,
      meaning_ko: item.meaning_ko,
      step: "",
      chapterTitle,
    }));
    return (
      <div className="mt-4">
        <PageNav pageIndex={k} pages={pages} onList={() => setView({ kind: "list" })} onPage={(to) => openPage(to, part, act)} />
        <p className="mt-1 text-xl font-bold">{page.name}</p>
        <PageModes
          part={part}
          act={act}
          wordCount={page.words.length}
          sentenceCount={page.items.length}
          onPart={(p) => {
            setMode(p === "word" ? "words" : "sentences");
            openPage(k, p, act);
          }}
          onAct={(a) => openPage(k, part, a)}
        />

        {act === "test" ? (
          <Test
            key={`${k}-${part}-${run}`}
            cards={testCards}
            title={`${part === "word" ? "단어" : "문장"} 시험`}
            onExit={() => openPage(k, part, "study")}
            exitLabel={`${part === "word" ? "단어" : "문장"} 공부`}
          />
        ) : part === "word" ? (
          <BinderWords
            key={`${k}-${run}`}
            words={page.words}
            sentences={page.items}
            pageName={page.name}
            autoplay={autoplay}
            doneActions={
              <>
                <button type="button" onClick={() => openPage(k, "word", "test")} className={SECONDARY_BUTTON}>
                  단어 시험
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("sentences");
                    openPage(k, "sentence", "study");
                  }}
                  className={PRIMARY_BUTTON}
                >
                  문장 공부
                </button>
              </>
            }
          />
        ) : (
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
                <button type="button" onClick={() => openPage(k, "sentence", "test")} className={SECONDARY_BUTTON}>
                  문장 시험
                </button>
                {nextAction(k)}
              </>
            }
          />
        )}
      </div>
    );
  }

  if (view.kind === "quiz") {
    const k = view.page;
    const page = pages[k];
    return (
      <div className="mt-4">
        <PageNav pageIndex={k} pages={pages} onList={() => setView({ kind: "list" })} onPage={openQuiz} />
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
                onClick={() => openPage(k)}
                className={`flex min-w-0 flex-1 items-center gap-4 rounded-3xl px-4 py-3 text-left ${PRESS} active:bg-brand-50 ${FOCUS_RING}`}
              >
                <PageThumb page={page} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-lg font-bold">{page.name}</span>
                  <span className="text-base text-slate-600">
                    {page.words.length > 0 ? `단어 ${page.words.length}개 · ` : ""}문장 {page.items.length}개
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
                onClick={() => openQuiz(k)}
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
      <AutoplaySwitch on={autoplay} onChange={setAutoplay} />
      {presentHref && (
        <Link href={presentHref} prefetch className={`mt-6 ${CARD_LINK}`}>
          <span className="text-lg font-bold">발표 연습</span>
          <span className="mt-1 text-base text-slate-600">원고를 보며 처음부터 끝까지 발표해 보고 고칠 곳을 받아요</span>
        </Link>
      )}
    </div>
  );
}

/** 쪽 화면 맨 위: [단어 | 문장] × [공부 | 시험] (2026-12-26 관리자) */
function PageModes({
  part,
  act,
  wordCount,
  sentenceCount,
  onPart,
  onAct,
}: {
  part: Part;
  act: Act;
  wordCount: number;
  sentenceCount: number;
  onPart: (part: Part) => void;
  onAct: (act: Act) => void;
}) {
  const parts: { id: Part; label: string; count: number }[] = [
    { id: "word", label: "단어", count: wordCount },
    { id: "sentence", label: "문장", count: sentenceCount },
  ];
  const acts: { id: Act; label: string }[] = [
    { id: "study", label: "공부" },
    { id: "test", label: "시험" },
  ];
  const segment = (on: boolean) =>
    `flex min-h-12 flex-1 items-center justify-center gap-1 rounded-xl px-1 text-base font-bold whitespace-nowrap disabled:opacity-40 ${FOCUS_RING} ${
      on ? "bg-brand-700 text-white shadow-card" : "text-brand-900 active:bg-white"
    }`;
  return (
    <div className="mt-2 grid grid-cols-2 gap-2">
      <div role="radiogroup" aria-label="단어 또는 문장" className="flex gap-1 rounded-2xl bg-brand-100 p-1">
        {parts.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={p.id === part}
            disabled={p.count === 0}
            onClick={() => p.id !== part && onPart(p.id)}
            className={segment(p.id === part)}
          >
            {p.label}
            <span className={`text-sm font-semibold ${p.id === part ? "text-brand-100" : "text-slate-600"}`}>{p.count}</span>
          </button>
        ))}
      </div>
      <div role="radiogroup" aria-label="공부 또는 시험" className="flex gap-1 rounded-2xl bg-gold-100 p-1">
        {acts.map((a) => (
          <button
            key={a.id}
            type="button"
            role="radio"
            aria-checked={a.id === act}
            onClick={() => a.id !== act && onAct(a.id)}
            className={`flex min-h-12 flex-1 items-center justify-center rounded-xl px-1 text-base font-bold whitespace-nowrap ${FOCUS_RING} ${
              a.id === act ? "bg-gold-600 text-white shadow-card" : "text-gold-800 active:bg-white"
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>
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

/** 쪽 화면 위: 쪽 목록으로 가기, 이전·다음 쪽으로 바로 옮기기 (2026-12-11 관리자: 순서를 마음대로 오가게) */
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
        ← 쪽 목록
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
