"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import JaRuby from "@/components/JaRuby";
import { gain } from "@/lib/heaven";
import type { ItemView } from "@/lib/ruby";
import { speakJa, stopSpeaking, useJapaneseVoice } from "@/lib/speech";
import { canRecognize, listenUntilStopped } from "@/lib/speech-recognition";
import { BOTTOM_BAR, CARD, FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

// 바인더 쪽 퀴즈 (2026-12-06 관리자: "단어나 문장 들려주고 뜻을 맞추는 것, 일본어만 보고 따라 읽는 간단한 퀴즈를 페이지별로").
// 한 번에 5문제: 낱말 듣고 뜻 고르기 2 → 낱말 보고 읽기 1 → 문장 듣고 뜻 고르기 1 → 문장 보고 읽기 1.
// 음성 인식을 못 쓰는 브라우저면 읽기 문제 대신 듣기 문제를 낸다. 틀린 문제는 끝에 한 번 더 나온다 (점수는 처음 푼 것만).
// 끝내면 천국 포인트 +50, 이 쪽 최고 점수는 이 기기에 기억한다 (nt_binder_quiz_v1).

export const QUIZ_SIZE = 5;
const STORE_KEY = "nt_binder_quiz_v1";
/** 따라 읽기 문제로 내는 문장의 최대 글자 수 (성경 구절처럼 긴 문장은 듣기 문제로만) */
const READ_MAX_CHARS = 30;

type Question = {
  kind: "listen" | "read";
  item: ItemView;
  /** 듣기 문제의 보기 4개 (뜻) */
  options: string[];
  /** 틀려서 끝에 다시 나온 문제 */
  again?: boolean;
};

type Reading =
  | { state: "idle" }
  | { state: "listening" }
  | { state: "checking" }
  | { state: "done"; pass: boolean; ratio: number; heard: string }
  | { state: "error"; message: string };

function shuffle<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** 정답 뜻 + 같은 종류(낱말/문장)의 다른 뜻 3개 */
function optionsFor(item: ItemView, pool: ItemView[]): string[] {
  const others = [...new Set(pool.map((p) => p.meaning_ko))].filter((m) => m !== item.meaning_ko);
  return shuffle([item.meaning_ko, ...shuffle(others).slice(0, 3)]);
}

function makeQuestions(words: ItemView[], sentences: ItemView[], allWords: ItemView[], allSentences: ItemView[], canSay: boolean): Question[] {
  const used = new Set<string>();
  /** 후보에서 아직 안 쓴 것 하나 (없으면 null) */
  const take = (list: ItemView[], ok: (item: ItemView) => boolean = () => true) => {
    const item = shuffle(list).find((x) => !used.has(x.id) && ok(x)) ?? null;
    if (item) used.add(item.id);
    return item;
  };
  const shortEnough = (item: ItemView) => [...item.ja].length <= READ_MAX_CHARS;
  const plan: { kind: "listen" | "read"; from: "word" | "sentence" }[] = [
    { kind: "listen", from: "word" },
    { kind: "listen", from: "word" },
    { kind: "read", from: "word" },
    { kind: "listen", from: "sentence" },
    { kind: "read", from: "sentence" },
  ];
  const questions: Question[] = [];
  for (const step of plan) {
    const kind = step.kind === "read" && !canSay ? "listen" : step.kind;
    const first = step.from === "word" ? words : sentences;
    const second = step.from === "word" ? sentences : words;
    const filter = kind === "read" ? shortEnough : undefined;
    // 이 쪽에 낱말·문장이 모자라면 다른 쪽(문장 ↔ 낱말)에서 채운다
    const item = take(first, filter) ?? take(second, filter) ?? take(first) ?? take(second);
    if (!item) continue;
    const pool = item.kind === "word" ? allWords : allSentences;
    questions.push({ kind, item, options: kind === "listen" ? optionsFor(item, pool) : [] });
  }
  return questions;
}

/** 이 쪽 퀴즈 최고 점수 (이 기기) */
export function readQuizBest(chapterId: string): Record<string, number> {
  try {
    const all = JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") as Record<string, Record<string, unknown>>;
    const mine = all[chapterId] ?? {};
    return Object.fromEntries(Object.entries(mine).filter((e): e is [string, number] => typeof e[1] === "number"));
  } catch {
    return {};
  }
}

function saveQuizBest(chapterId: string, pageKey: string, score: number) {
  try {
    const all = JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") as Record<string, Record<string, number>>;
    const mine = all[chapterId] ?? {};
    mine[pageKey] = Math.max(mine[pageKey] ?? 0, score);
    all[chapterId] = mine;
    localStorage.setItem(STORE_KEY, JSON.stringify(all));
  } catch {
    // 저장이 막힌 브라우저면 기억하지 않는다.
  }
}

function subscribeNothing() {
  return () => {};
}

export default function BinderQuiz({
  chapterId,
  pageKey,
  pageName,
  words,
  sentences,
  allWords,
  allSentences,
  finishedActions,
}: {
  chapterId: string;
  pageKey: string;
  pageName: string;
  /** 이 쪽 낱말·문장 */
  words: ItemView[];
  sentences: ItemView[];
  /** 보기(틀린 뜻)를 고를 챕터 전체 낱말·문장 */
  allWords: ItemView[];
  allSentences: ItemView[];
  /** 결과 화면 아래 버튼 (다시 풀기 옆) */
  finishedActions: ReactNode;
}) {
  const voice = useJapaneseVoice();
  const recognition = useSyncExternalStore(subscribeNothing, canRecognize, () => null);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  /** 처음 푼 문제 중 맞힌 수 */
  const [right, setRight] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [showText, setShowText] = useState(false);
  const [reading, setReading] = useState<Reading>({ state: "idle" });
  /** 읽기 문제를 한 번이라도 틀렸나 (다시 말해 맞혀도 점수는 처음 것) */
  const [missed, setMissed] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);

  // 음성 인식을 쓸 수 있는지 안 뒤에 문제를 만든다 (서버에서는 알 수 없다)
  useEffect(() => {
    if (recognition === null || questions !== null) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 기능을 확인한 뒤에 문제를 만든다
    setQuestions(makeQuestions(words, sentences, allWords, allSentences, recognition));
  }, [recognition, questions, words, sentences, allWords, allSentences]);

  useEffect(() => () => stopRef.current?.(), []);

  const question = questions?.[index] ?? null;
  const firstCount = questions?.filter((q) => !q.again).length ?? 0;
  const finished = questions !== null && index >= questions.length;

  // 듣기 문제가 나오면 들려준다
  useEffect(() => {
    if (question?.kind === "listen" && voice === "ok") speakJa(question.item.ja, question.item.ruby);
  }, [question, voice]);

  function restart() {
    stopRef.current?.();
    stopSpeaking();
    setQuestions(makeQuestions(words, sentences, allWords, allSentences, recognition === true));
    setIndex(0);
    setRight(0);
    resetQuestion();
  }

  function resetQuestion() {
    setChosen(null);
    setShowText(false);
    setReading({ state: "idle" });
    setMissed(false);
  }

  /** 답을 정한다: 처음 푼 문제면 점수에 넣고, 틀렸으면 끝에 한 번 더 낸다 */
  function settle(correct: boolean): Question[] | null {
    if (!question || !questions) return questions;
    if (!question.again && correct) setRight((n) => n + 1);
    if (!correct && !question.again) {
      const retry: Question = { ...question, again: true, options: question.kind === "listen" ? shuffle(question.options) : [] };
      const longer = [...questions, retry];
      setQuestions(longer);
      return longer;
    }
    return questions;
  }

  function choose(option: string) {
    if (!question || chosen) return;
    setChosen(option);
    settle(option === question.item.meaning_ko);
  }

  /** list: 방금 문제를 더한 목록 (상태가 아직 바뀌기 전이라 넘겨받는다) */
  function next(list: Question[] | null = questions) {
    if (!list) return;
    stopRef.current?.();
    stopSpeaking();
    const nextIndex = index + 1;
    setIndex(nextIndex);
    resetQuestion();
    if (nextIndex >= list.length) {
      gain("binderQuiz");
      saveQuizBest(chapterId, pageKey, right);
    }
  }

  async function say() {
    if (!question) return;
    if (reading.state === "listening") {
      stopRef.current?.();
      return;
    }
    stopSpeaking();
    setReading({ state: "listening" });
    const session = listenUntilStopped("ja-JP");
    stopRef.current = session.stop;
    const outcome = await session.result;
    stopRef.current = null;
    if (!outcome.ok) {
      setReading(
        outcome.reason === "aborted"
          ? { state: "idle" }
          : { state: "error", message: "알아듣지 못했어요. 마이크를 허용했는지 확인하고 다시 해 주세요." },
      );
      return;
    }
    setReading({ state: "checking" });
    try {
      const res = await fetch("/api/speak/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item_id: question.item.id, candidates: outcome.candidates }),
      });
      const data = (await res.json()) as { ratio: number; pass: boolean; heard: string; error?: string };
      if (!res.ok) throw new Error(data.error);
      setReading({ state: "done", pass: data.pass, ratio: data.ratio, heard: data.heard });
      if (data.pass) {
        if (!missed) settle(true);
      } else if (!missed) {
        setMissed(true);
        settle(false);
      }
    } catch {
      setReading({ state: "error", message: "판정하지 못했어요. 다시 해 주세요." });
    }
  }

  /** 읽기 문제를 못 하고 넘어간다 (틀린 것으로) */
  function skipRead() {
    next(missed ? questions : settle(false));
  }

  if (questions === null) return <p className="mt-10 text-center text-base text-slate-600">문제를 만드는 중…</p>;

  if (questions.length === 0) {
    return (
      <div className="mt-4">
        <p className={`${CARD} px-5 py-5 text-base text-slate-700`}>이 쪽에는 아직 퀴즈로 낼 낱말이나 문장이 없어요.</p>
        <div className={BOTTOM_BAR}>{finishedActions}</div>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="mt-4">
        <section className={`${CARD} px-5 py-6 text-center`}>
          <p className="text-base text-slate-600">{pageName} 퀴즈 결과</p>
          <p className="mt-1 text-3xl font-bold">
            {firstCount}문제 중 {right}개 맞았어요
          </p>
          <p className="mt-2 text-base text-gold-800">+50 포인트</p>
          <button type="button" onClick={restart} className={`mt-4 w-full ${SECONDARY_BUTTON}`}>
            다시 풀기
          </button>
        </section>
        <h2 className="mt-6 text-lg font-bold">이번 퀴즈에 나온 말</h2>
        <ul className="mt-2 flex flex-col gap-2">
          {[...new Map(questions.map((q) => [q.item.id, q.item])).values()].map((item) => (
            <li key={item.id}>
              <button
                type="button"
                disabled={voice !== "ok"}
                onClick={() => speakJa(item.ja, item.ruby)}
                className={`w-full ${CARD} px-4 py-3 text-left active:bg-brand-50 ${FOCUS_RING}`}
              >
                <span lang="ja" className="block text-lg font-bold">
                  <JaRuby segments={item.ruby} />
                </span>
                <span className="block text-base text-brand-800">{item.pron_ko}</span>
                <span className="block text-base text-slate-600">{item.meaning_ko}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={BOTTOM_BAR}>{finishedActions}</div>
      </div>
    );
  }

  if (!question) return null;
  const item = question.item;
  const isWord = item.kind === "word";
  const header = (
    <div className="flex items-center justify-between">
      <p className="text-base font-semibold text-brand-700">
        {question.again ? "다시 풀기" : `${index + 1} / ${firstCount}`}
      </p>
      <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-800">
        {isWord ? "낱말" : "문장"} · {question.kind === "listen" ? "듣고 뜻 고르기" : "보고 읽기"}
      </span>
    </div>
  );

  if (question.kind === "read") {
    const passed = reading.state === "done" && reading.pass;
    const showHelp = missed || passed;
    return (
      <div className="mt-3">
        {header}
        <section aria-live="polite" className={`mt-2 ${CARD} px-5 py-5`}>
          <p className="text-base text-slate-600">소리 내어 읽어 보세요.</p>
          <p lang="ja" className={`mt-2 font-bold ${isWord ? "text-4xl" : [...item.ja].length > 14 ? "text-2xl" : "text-3xl"}`}>
            <JaRuby segments={item.ruby} />
          </p>
          {showHelp && (
            <>
              <p className="mt-2 text-base text-brand-800">{item.pron_ko}</p>
              <p className="text-base text-slate-600">{item.meaning_ko}</p>
              <button
                type="button"
                disabled={voice !== "ok" || reading.state === "listening"}
                onClick={() => speakJa(item.ja, item.ruby)}
                className={`mt-3 w-full ${SECONDARY_BUTTON}`}
              >
                듣기
              </button>
            </>
          )}
        </section>

        {reading.state === "done" && (
          <p
            role="status"
            className={`mt-4 rounded-2xl px-4 py-3 text-base ${reading.pass ? "bg-emerald-50 font-semibold text-emerald-900" : "bg-amber-50 text-amber-900"}`}
          >
            {reading.pass
              ? missed
                ? "이번엔 맞게 읽었어요!"
                : "맞았어요! 잘 읽었어요."
              : `조금 달라요. 일치율 ${Math.round(reading.ratio * 100)}%. 발음을 듣고 한 번 더 해 봐요.`}
            {!reading.pass && (
              <>
                <br />
                들린 말: <span lang="ja">{reading.heard}</span>
              </>
            )}
          </p>
        )}
        {reading.state === "error" && (
          <p role="status" className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-base text-amber-900">
            {reading.message}
          </p>
        )}
        {!passed && (
          <button
            type="button"
            onClick={skipRead}
            disabled={reading.state === "listening" || reading.state === "checking"}
            className={`mt-3 min-h-12 w-full rounded-xl px-4 text-base font-semibold text-slate-600 underline underline-offset-4 ${FOCUS_RING}`}
          >
            이 문제 넘어가기 →
          </button>
        )}

        <div className={BOTTOM_BAR}>
          {passed ? (
            <button type="button" onClick={() => next()} className={`col-span-2 ${PRIMARY_BUTTON}`}>
              {index + 1 >= questions.length ? "결과 보기" : "다음 문제"}
            </button>
          ) : (
            <button
              type="button"
              disabled={reading.state === "checking"}
              onClick={() => void say()}
              className={`col-span-2 ${PRIMARY_BUTTON}`}
            >
              {reading.state === "listening" ? "■ 다 말했어요" : reading.state === "checking" ? "확인하는 중…" : missed ? "다시 말하기" : "말하기"}
            </button>
          )}
        </div>
      </div>
    );
  }

  const correct = chosen !== null && chosen === item.meaning_ko;
  return (
    <div className="mt-3">
      {header}
      <section className={`mt-2 ${CARD} px-5 py-4`}>
        <p className="text-base text-slate-600">이 말은 무슨 뜻일까요?</p>
        {showText || chosen || voice === "none" ? (
          <p lang="ja" className={`mt-2 font-bold ${isWord ? "text-3xl" : "text-2xl"}`}>
            <JaRuby segments={item.ruby} />
          </p>
        ) : (
          <button type="button" onClick={() => setShowText(true)} className={`mt-2 min-h-12 text-base font-semibold text-brand-700 underline ${FOCUS_RING}`}>
            글자로 보기
          </button>
        )}
        {chosen && <p className="text-base text-brand-800">{item.pron_ko}</p>}
        {voice === "none" && (
          <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-base text-amber-900">이 기기에는 일본어 음성이 없어요. 글자를 보고 풀어 주세요.</p>
        )}
        <button type="button" disabled={voice !== "ok"} onClick={() => speakJa(item.ja, item.ruby)} className={`mt-3 w-full ${SECONDARY_BUTTON}`}>
          한 번 더 듣기
        </button>
      </section>

      <div className="mt-4 flex flex-col gap-2">
        {question.options.map((option) => {
          const isAnswer = option === item.meaning_ko;
          const picked = option === chosen;
          const tone = !chosen
            ? "border-brand-200 bg-white active:bg-brand-50"
            : isAnswer
              ? "border-emerald-500 bg-emerald-50"
              : picked
                ? "border-red-400 bg-red-50"
                : "border-slate-200 bg-white text-slate-500";
          return (
            <button
              key={option}
              type="button"
              disabled={chosen !== null}
              onClick={() => choose(option)}
              className={`min-h-14 rounded-2xl border-2 px-4 py-2 text-left text-lg font-semibold ${tone} ${FOCUS_RING}`}
            >
              {chosen && isAnswer ? "✓ " : chosen && picked ? "✗ " : ""}
              {option}
            </button>
          );
        })}
      </div>

      {chosen && (
        <p role="status" className={`mt-4 rounded-2xl px-4 py-3 text-base font-semibold ${correct ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
          {correct ? "맞았어요!" : question.again ? "아쉬워요. 뜻을 한 번 더 봐 두세요." : "아쉬워요. 이 문제는 끝에 한 번 더 나와요."}
        </p>
      )}

      {chosen && (
        <div className={BOTTOM_BAR}>
          <button type="button" onClick={() => next()} className={`col-span-2 ${PRIMARY_BUTTON}`}>
            {index + 1 >= questions.length ? "결과 보기" : "다음 문제"}
          </button>
        </div>
      )}
    </div>
  );
}
