"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import JaRuby from "@/components/JaRuby";
import { useBooleanPref } from "@/lib/prefs";
import { SPEAK_PASS_RATIO } from "@/lib/settings";
import { speakJa, stopSpeaking, useJapaneseVoice } from "@/lib/speech";
import { canRecognize, listenUntilStopped } from "@/lib/speech-recognition";
import { BOTTOM_BAR, CARD, FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";
import { dueLabel, isDue } from "@/lib/review";
import { readWords, reviewWord, SOURCE_LABEL, useWords, type WordEntry } from "@/lib/wordbook";

// 카드로 외우기: 앞면 일본어 → [뜻 보기]로 뒤집으면 후리가나·발음·뜻.
// [듣기], [따라 말하기](말하기 Step 3 판정 /api/speak/check 재사용), [다시 볼래요 / 외웠어요].
// 외우는 중인 말을 먼저 보여 주고, 모두 외웠으면 전체를 다시 본다.

const PASS_PERCENT = Math.round(SPEAK_PASS_RATIO * 100);

function subscribeNothing() {
  return () => {};
}

type Practice =
  | { state: "idle" }
  | { state: "listening" }
  | { state: "checking" }
  | { state: "done"; pass: boolean; ratio: number; heard: string }
  | { state: "error"; message: string };

export default function ReviewClient() {
  const words = useWords();
  const voice = useJapaneseVoice();
  const recognition = useSyncExternalStore(subscribeNothing, canRecognize, () => null);
  const [showPron] = useBooleanPref("nt_talk_pron", true);

  /** 이번에 볼 카드 (처음 열었을 때 한 번 정한다: 외우는 중 → 없으면 전체) */
  const [queue, setQueue] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [practice, setPractice] = useState<Practice>({ state: "idle" });
  const [knownCount, setKnownCount] = useState(0);
  const stopRef = useRef<(() => void) | null>(null);

  /** 복습할 날이 된 말이 없을 때 [그래도 외우는 중인 말 모두 보기]를 눌렀는지 */
  const [all, setAll] = useState(false);

  useEffect(() => {
    if (queue !== null) return;
    const list = readWords();
    if (list.length === 0) return;
    // 복습 일정 (2026-12-04): 오늘 복습할 날이 된 말만, 날이 오래 지난 것부터. 없으면 빈 목록 (아래에서 안내)
    const now = Date.now();
    const pick = all
      ? list.filter((w) => w.status === "learning").sort((a, b) => a.addedAt - b.addedAt)
      : list.filter((w) => w.status === "learning" && isDue(w.dueAt, now)).sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 이 기기 저장소를 처음 한 번 읽는다
    setQueue(pick.map((w) => w.id));
  }, [queue, words, all]);

  useEffect(
    () => () => {
      stopRef.current?.();
      stopSpeaking();
    },
    [],
  );

  if (words.length === 0) {
    return (
      <div className="mt-8">
        <p className={`${CARD} px-5 py-6 text-lg`}>
          단어장이 비어 있어요. 배우기 카드나 AI 대화에서 ★를 눌러 담아 주세요.
        </p>
        <Link href="/words" prefetch className={`mt-6 w-full ${PRIMARY_BUTTON}`}>
          단어장으로
        </Link>
      </div>
    );
  }
  if (!queue) return <p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>;

  if (queue.length === 0) {
    const learning = words.filter((w) => w.status === "learning");
    const nextDue = learning.reduce<number | null>((min, w) => (w.dueAt && (min === null || w.dueAt < min) ? w.dueAt : min), null);
    return (
      <div className="mt-6">
        <section className={`${CARD} px-5 py-8 text-center`}>
          <p className="text-2xl font-bold">오늘 복습은 끝났어요</p>
          <p className="mt-2 text-lg text-slate-700">
            {nextDue ? `다음 복습은 ${dueLabel(nextDue)}예요.` : "외우는 중인 말이 없어요."} 날짜에 맞춰 다시 보면 오래 기억해요.
          </p>
        </section>
        <div className="mt-6 flex flex-col gap-3">
          {learning.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setAll(true);
                setQueue(null);
              }}
              className={`w-full ${SECONDARY_BUTTON}`}
            >
              그래도 외우는 중인 말 모두 보기 ({learning.length})
            </button>
          )}
          <Link href="/words" prefetch className={`w-full ${PRIMARY_BUTTON}`}>
            단어장으로
          </Link>
        </div>
      </div>
    );
  }

  const finished = index >= queue.length;
  if (finished) {
    return (
      <div className="mt-6">
        <section className={`${CARD} px-5 py-8 text-center`}>
          <p className="text-2xl font-bold">다 봤어요!</p>
          <p className="mt-2 text-lg text-slate-700">
            {queue.length}장 중 <span className="font-bold text-gold-700">{knownCount}장</span>을 알았어요.
          </p>
          <p className="mt-2 text-base text-slate-600">알았던 말은 며칠 뒤, 몰랐던 말은 내일 다시 나와요.</p>
        </section>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              setQueue(null);
              setIndex(0);
              setKnownCount(0);
              setFlipped(false);
            }}
            className={`w-full ${PRIMARY_BUTTON}`}
          >
            남은 복습 확인
          </button>
          <Link href="/words" prefetch className={`w-full ${SECONDARY_BUTTON}`}>
            단어장으로
          </Link>
        </div>
      </div>
    );
  }

  const word: WordEntry | undefined = words.find((w) => w.id === queue[index]);

  /** 알았어요(맞힘) / 다시 볼래요(몰랐음): 복습 일정에 따라 다음 날짜를 정한다 (lib/review.ts) */
  function next(correct: boolean) {
    if (word) reviewWord(word.id, correct);
    if (correct) setKnownCount((n) => n + 1);
    stopRef.current?.();
    stopSpeaking();
    setPractice({ state: "idle" });
    setFlipped(false);
    setIndex((i) => i + 1);
  }

  async function follow() {
    if (!word) return;
    if (practice.state === "listening") {
      stopRef.current?.();
      return;
    }
    stopSpeaking();
    setPractice({ state: "listening" });
    const session = listenUntilStopped("ja-JP");
    stopRef.current = session.stop;
    const outcome = await session.result;
    stopRef.current = null;
    if (!outcome.ok) {
      setPractice(
        outcome.reason === "aborted"
          ? { state: "idle" }
          : { state: "error", message: "알아듣지 못했어요. 마이크를 허용했는지 확인하고 다시 해 주세요." },
      );
      return;
    }
    setPractice({ state: "checking" });
    try {
      const res = await fetch("/api/speak/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_ja: word.ja, candidates: outcome.candidates }),
      });
      const data = (await res.json()) as { ratio: number; pass: boolean; heard: string; error?: string };
      if (!res.ok) throw new Error(data.error);
      setPractice({ state: "done", pass: data.pass, ratio: data.ratio, heard: data.heard });
    } catch {
      setPractice({ state: "error", message: "판정하지 못했어요. 다시 해 주세요." });
    }
  }

  // 지운 카드는 건너뛴다.
  if (!word) {
    return (
      <button type="button" onClick={() => setIndex((i) => i + 1)} className={`mt-8 w-full ${PRIMARY_BUTTON}`}>
        다음 카드
      </button>
    );
  }

  return (
    <div className="mt-4 flex flex-1 flex-col">
      {/* 진행 막대 */}
      <div className="flex items-center gap-3">
        <div
          role="progressbar"
          aria-label="카드 진행"
          aria-valuemin={0}
          aria-valuemax={queue.length}
          aria-valuenow={index}
          className="h-2.5 flex-1 overflow-hidden rounded-full bg-brand-100"
        >
          <div className="h-full rounded-full bg-brand-500" style={{ width: `${(index / queue.length) * 100}%` }} />
        </div>
        <span className="text-base font-semibold text-slate-600">
          {index + 1} / {queue.length}
        </span>
      </div>

      <section aria-live="polite" className={`mt-4 ${CARD} px-5 py-6`}>
        <p className="text-sm text-slate-500">
          {SOURCE_LABEL[word.source]}
          {word.from ? ` · ${word.from}` : ""}
        </p>
        <p className={`mt-2 text-center font-bold ${word.ja.length > 12 ? "text-2xl" : "text-4xl"}`}>
          {word.display ? (
            <JaRuby segments={word.display.ruby} />
          ) : (
            <span lang="ja" className="break-words">
              {word.ja}
            </span>
          )}
        </p>

        {flipped ? (
          <div className="mt-5 border-t border-brand-100 pt-4 text-center">
            {showPron && word.display?.pron && <p className="text-lg text-slate-700">{word.display.pron}</p>}
            <p className="mt-1 text-xl font-semibold">{word.ko}</p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setFlipped(true)}
            className={`mt-5 w-full rounded-2xl border-2 border-dashed border-brand-200 py-4 text-lg font-semibold text-brand-700 active:bg-brand-50 ${FOCUS_RING}`}
          >
            뜻 보기
          </button>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={voice !== "ok"}
            onClick={() => speakJa(word.ja, word.display?.ruby)}
            className={SECONDARY_BUTTON}
          >
            듣기
          </button>
          <button
            type="button"
            disabled={recognition !== true || practice.state === "checking"}
            onClick={() => void follow()}
            className={`flex min-h-12 items-center justify-center rounded-2xl border px-3 text-base font-semibold ${FOCUS_RING} ${
              practice.state === "listening"
                ? "animate-pulse border-red-600 bg-red-600 text-white"
                : "border-brand-300 bg-white text-brand-800 active:bg-brand-50 disabled:text-slate-400"
            }`}
          >
            {practice.state === "listening" ? "다 말했어요" : practice.state === "checking" ? "판정 중…" : "따라 말하기"}
          </button>
        </div>
        {recognition === false && (
          <p className="mt-2 text-base text-slate-600">이 브라우저에서는 따라 말하기를 쓸 수 없어요. 크롬이나 사파리로 열어 주세요.</p>
        )}
        {practice.state === "done" && (
          <p
            role="status"
            className={`mt-3 rounded-xl px-4 py-3 text-base ${
              practice.pass ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"
            }`}
          >
            {practice.pass ? "잘했어요! " : "조금 달라요. "}일치율 {Math.round(practice.ratio * 100)}% (통과 기준{" "}
            {PASS_PERCENT}%)
            {!practice.pass && (
              <>
                <br />
                들린 말: <span lang="ja">{practice.heard}</span>
              </>
            )}
          </p>
        )}
        {practice.state === "error" && (
          <p role="status" className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
            {practice.message}
          </p>
        )}
      </section>

      <div className="flex-1" />
      <div className={BOTTOM_BAR}>
        <button type="button" onClick={() => next(false)} className={SECONDARY_BUTTON}>
          몰랐어요 (내일 다시)
        </button>
        <button type="button" onClick={() => next(true)} className={PRIMARY_BUTTON}>
          알았어요
        </button>
      </div>
    </div>
  );
}
