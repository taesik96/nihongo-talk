"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import AutoplaySwitch, { useCardAutoplay } from "@/components/AutoplaySwitch";
import JaRuby from "@/components/JaRuby";
import SaveWordButton from "@/components/SaveWordButton";
import { gain } from "@/lib/heaven";
import { listenItem, stopClip } from "@/lib/human-audio";
import { useChoicePref } from "@/lib/prefs";
import type { RubySegment } from "@/lib/ruby";
import { primeSpeech, stopSpeaking, useJapaneseVoice } from "@/lib/speech";
import { canRecognize, listenUntilStopped } from "@/lib/speech-recognition";
import { BOTTOM_BAR, CARD, FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";


// 챕터 안 단어·문장 공부와 시험 (2026-12-26 관리자: 처음엔 선교 일본어 전체를 한 화면에 모았다가,
// "따로 빼지 말고 챕터를 누르면 안에서, 바인더는 페이지별로"로 바꿨다).
// ① 단어 / 문장 고르기 ② (바인더는 쪽, 발표는 부분) 고르기 ③ [공부하기] 카드 한 장씩 보기 / [시험 보기] 한국어 뜻을 보고 일본어로 말하기.
// 시험 판정은 말하기와 같은 /api/speak/check (카드 문장과 80% 넘게 같으면 통과). 점수는 처음 말한 것만,
// 힌트(한글 발음)를 보고 맞힌 것은 따로 센다. 음성 인식이 안 되는 브라우저는 정답을 보고 스스로 채점한다.
// 고른 것(단어/문장, 쪽·부분)은 이 기기에 기억한다. 점수는 저장하지 않는다.

export type DrillCard = {
  id: string;
  kind: "word" | "sentence";
  ja: string;
  ruby: RubySegment[];
  pron_ko: string;
  meaning_ko: string;
};

/** 카드 묶음: 바인더는 쪽 하나, 발표는 부분 하나(1부·2부…), 다른 챕터는 챕터 전체 하나 */
export type DrillGroup = { id: string; label: string; cards: DrillCard[] };

/** 묶음을 고르는 칸의 제목과 "전체" 이름 (바인더 쪽, 발표 부분). 없으면 고르는 칸을 숨긴다 */
export type DrillChooser = { heading: string; all: string };

/** 화면에서 쓰는 카드: 바인더면 어느 쪽 카드인지(step), 단어장에 적을 챕터 이름을 붙인다 */
export type Card = DrillCard & { step: string; chapterTitle: string };

type Part = "word" | "sentence";
const PARTS: readonly Part[] = ["word", "sentence"];
const PART_LABEL: Record<Part, string> = { word: "단어", sentence: "문장" };
/** 한 번 시험에 내는 문제 수 (범위에 이보다 적으면 모두) */
const TEST_SIZE = 10;

function shuffle<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function subscribeNothing() {
  return () => {};
}

export default function DrillClient({
  chapterId,
  chapterTitle,
  groups,
  chooser,
  more,
}: {
  chapterId: string;
  chapterTitle: string;
  groups: DrillGroup[];
  /** 바인더 쪽·발표 부분을 고르게 한다 (null이면 챕터 전체) */
  chooser: DrillChooser | null;
  /** 고르는 화면 아래 "다른 방법으로 공부하기" (순서대로 배우기, AI 대화 등) */
  more?: ReactNode;
}) {
  const byPage = chooser !== null;
  const [partPref, setPart] = useChoicePref<Part>("nt_drill_part", PARTS, "word");
  const rangeChoices = ["all", ...groups.map((g) => g.id)] as const;
  const [rangePref, setRange] = useChoicePref<string>(`nt_drill_range_${chapterId}`, rangeChoices, "all");
  const [mode, setMode] = useState<{ kind: "study" | "test"; round: number } | null>(null);

  const cardsOf = (kind: Part, groupId: string): Card[] =>
    groups
      .filter((g) => groupId === "all" || g.id === groupId)
      .flatMap((g) => g.cards.filter((card) => card.kind === kind).map((card) => ({ ...card, step: byPage ? g.label : "", chapterTitle })));

  // 이 챕터에 고른 종류 카드가 없으면 다른 종류로, 고른 쪽에 없으면 전체로
  const part: Part = cardsOf(partPref, "all").length === 0 && cardsOf(partPref === "word" ? "sentence" : "word", "all").length > 0
    ? (partPref === "word" ? "sentence" : "word")
    : partPref;
  const range = rangePref !== "all" && cardsOf(part, rangePref).length === 0 ? "all" : rangePref;
  const cards = cardsOf(part, range);
  const rangeName = !chooser ? "" : range === "all" ? ` · ${chooser.all}` : ` · ${groups.find((g) => g.id === range)?.label ?? ""}`;

  if (mode?.kind === "study") {
    return <Study key={mode.round} cards={cards} title={`${PART_LABEL[part]} 공부${rangeName}`} onExit={() => setMode(null)} onTest={() => setMode({ kind: "test", round: mode.round + 1 })} />;
  }
  if (mode?.kind === "test") {
    return <Test key={mode.round} cards={cards} title={`${PART_LABEL[part]} 시험${rangeName}`} onExit={() => setMode(null)} />;
  }

  return (
    <>
      <h1 className="mt-1 text-3xl font-bold">{chapterTitle}</h1>
      <p className="mt-2 text-base text-slate-600">
        단어와 문장을 골라 공부하거나, 한국어 뜻을 보고 일본어로 말하는 시험을 봐요.
      </p>

      <h2 className="mt-6 text-lg font-bold">① 무엇을 할까요?</h2>
      <div className="mt-2 grid grid-cols-2 gap-3" role="radiogroup" aria-label="단어 또는 문장">
        {PARTS.map((p) => {
          const on = p === part;
          const count = cardsOf(p, "all").length;
          return (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={count === 0}
              onClick={() => setPart(p)}
              className={`flex min-h-20 flex-col items-center justify-center rounded-3xl border-2 px-3 py-2 disabled:opacity-50 ${FOCUS_RING} ${
                on ? "border-brand-600 bg-brand-50 text-brand-900" : "border-brand-100 bg-white text-slate-700"
              }`}
            >
              <span className="text-xl font-bold">{on ? "✓ " : ""}{PART_LABEL[p]}</span>
              <span className="text-base">{count}개</span>
            </button>
          );
        })}
      </div>

      {chooser && (
        <>
          <h2 className="mt-6 text-lg font-bold">{chooser.heading}</h2>
          <div className="mt-2 flex flex-col gap-2" role="radiogroup" aria-label={chooser.heading.replace(/^② /, "")}>
            {[{ id: "all", label: chooser.all }, ...groups.map((g) => ({ id: g.id, label: g.label }))].map(({ id, label }) => {
              const count = cardsOf(part, id).length;
              if (count === 0) return null;
              const on = id === range;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setRange(id)}
                  className={`flex min-h-12 items-center justify-between gap-3 rounded-2xl border-2 px-4 py-2 text-left text-base ${FOCUS_RING} ${
                    on ? "border-brand-600 bg-brand-50 font-bold text-brand-900" : "border-brand-100 bg-white text-slate-700"
                  }`}
                >
                  <span>{on ? "✓ " : ""}{label}</span>
                  <span className="shrink-0 text-slate-600">{count}개</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {more}

      <div className={BOTTOM_BAR}>
        <button
          type="button"
          disabled={cards.length === 0}
          onClick={() => {
            primeSpeech();
            setMode({ kind: "study", round: 0 });
          }}
          className={SECONDARY_BUTTON}
        >
          공부하기
        </button>
        <button
          type="button"
          disabled={cards.length === 0}
          onClick={() => {
            primeSpeech();
            setMode({ kind: "test", round: 0 });
          }}
          className={PRIMARY_BUTTON}
        >
          시험 보기
        </button>
      </div>
    </>
  );
}

/* ---------------- 공부하기: 카드 한 장씩 ---------------- */

function Study({ cards, title, onExit, onTest }: { cards: Card[]; title: string; onExit: () => void; onTest: () => void }) {
  const voice = useJapaneseVoice();
  const [autoplay, setAutoplay] = useCardAutoplay();
  const [index, setIndex] = useState(0);
  const card = cards[index];
  const last = index >= cards.length - 1;

  // 카드가 나오면 한 번 들려준다 (설정을 끄면 안 함)
  useEffect(() => {
    if (autoplay && voice === "ok" && card) listenItem(card);
  }, [card, autoplay, voice]);

  useEffect(
    () => () => {
      stopSpeaking();
      stopClip();
    },
    [],
  );

  function go(next: number) {
    primeSpeech();
    stopSpeaking();
    stopClip();
    setIndex(next);
  }

  if (!card) return null;
  const isWord = card.kind === "word";
  return (
    <div className="mt-1">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{title}</h1>
        <button type="button" onClick={onExit} className={`min-h-12 shrink-0 px-2 text-base font-semibold text-brand-800 underline ${FOCUS_RING}`}>
          다시 고르기
        </button>
      </div>
      <p className="mt-1 text-base font-semibold text-brand-700">
        {index + 1} / {cards.length}
      </p>

      <section className={`mt-2 ${CARD} px-5 py-6`}>
        {card.step && <p className="text-sm font-semibold text-slate-500">{card.step}</p>}
        <p lang="ja" className={`mt-2 font-bold ${isWord ? "text-4xl" : [...card.ja].length > 16 ? "text-2xl" : "text-3xl"}`}>
          <JaRuby segments={card.ruby} />
        </p>
        <p className="mt-3 text-lg text-brand-800">{card.pron_ko}</p>
        <p className="mt-1 text-lg text-slate-700">{card.meaning_ko}</p>
        <div className="mt-4 flex gap-2">
          <button type="button" disabled={voice !== "ok"} onClick={() => listenItem(card)} className={`flex-1 ${SECONDARY_BUTTON}`}>
            {voice === "none" ? "일본어 음성이 없어요" : "듣기"}
          </button>
          <SaveWordButton
            compact
            word={{ ja: card.ja, ko: card.meaning_ko, display: { ruby: card.ruby, pron: card.pron_ko }, source: "card", from: card.chapterTitle }}
          />
        </div>
      </section>

      <AutoplaySwitch on={autoplay} onChange={setAutoplay} label="카드가 나오면 바로 들려주기" className="mt-3" />

      <div className={BOTTOM_BAR}>
        <button type="button" disabled={index === 0} onClick={() => go(index - 1)} className={SECONDARY_BUTTON}>
          이전
        </button>
        {last ? (
          <button type="button" onClick={() => { primeSpeech(); onTest(); }} className={PRIMARY_BUTTON}>
            다 봤어요 · 시험 보기
          </button>
        ) : (
          <button type="button" onClick={() => go(index + 1)} className={PRIMARY_BUTTON}>
            다음
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------------- 시험 보기: 한국어 뜻 → 일본어로 말하기 ---------------- */

/** 처음 답한 결과: 맞힘 / 힌트 보고 맞힘 / 틀림 */
type Outcome = "right" | "hint" | "wrong";

type Reading =
  | { state: "idle" }
  | { state: "listening" }
  | { state: "checking" }
  | { state: "done"; pass: boolean; ratio: number; heard: string }
  | { state: "error"; message: string };

/** 시험 화면. 바인더 쪽 화면(BinderPages)에서도 쓴다: exitLabel은 결과 화면에서 돌아가는 버튼 이름 */
export function Test({
  cards,
  title,
  onExit,
  exitLabel = "다시 고르기",
}: {
  cards: Card[];
  title: string;
  onExit: () => void;
  exitLabel?: string;
}) {
  const voice = useJapaneseVoice();
  const [autoplay] = useCardAutoplay();
  const recognition = useSyncExternalStore(subscribeNothing, canRecognize, () => null);
  const [questions, setQuestions] = useState<Card[]>(() => shuffle(cards).slice(0, TEST_SIZE));
  const [index, setIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [hint, setHint] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [reading, setReading] = useState<Reading>({ state: "idle" });
  const stopRef = useRef<(() => void) | null>(null);
  const rewarded = useRef(false);

  const question = questions[index] ?? null;
  const finished = index >= questions.length;
  const outcome = question ? outcomes[question.id] : undefined;

  useEffect(
    () => () => {
      stopRef.current?.();
      stopSpeaking();
      stopClip();
    },
    [],
  );

  // 다 풀면 한 번 +50
  useEffect(() => {
    if (finished && !rewarded.current) {
      rewarded.current = true;
      gain("drillTest");
    }
  }, [finished]);

  function decide(result: Outcome) {
    if (!question) return;
    setOutcomes((prev) => (question.id in prev ? prev : { ...prev, [question.id]: result }));
  }

  /** 정답을 보여 주고, 저절로 듣기를 켜 두었으면 들려준다 */
  function reveal() {
    setRevealed(true);
    if (autoplay && voice === "ok" && question) listenItem(question);
  }

  function next() {
    stopRef.current?.();
    stopSpeaking();
    stopClip();
    primeSpeech();
    setIndex((n) => n + 1);
    setHint(false);
    setRevealed(false);
    setReading({ state: "idle" });
  }

  function restart(list: Card[]) {
    rewarded.current = false;
    setQuestions(shuffle(list).slice(0, TEST_SIZE));
    setIndex(0);
    setOutcomes({});
    setHint(false);
    setRevealed(false);
    setReading({ state: "idle" });
  }

  async function say() {
    if (!question) return;
    if (reading.state === "listening") {
      stopRef.current?.();
      return;
    }
    stopSpeaking();
    stopClip();
    setReading({ state: "listening" });
    const session = listenUntilStopped("ja-JP", { maxMs: null });
    stopRef.current = session.stop;
    const result = await session.result;
    stopRef.current = null;
    if (!result.ok) {
      setReading(
        result.reason === "aborted"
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
        body: JSON.stringify({ item_id: question.id, candidates: result.candidates }),
      });
      const data = (await res.json()) as { ratio: number; pass: boolean; heard: string; error?: string };
      if (!res.ok) throw new Error(data.error);
      setReading({ state: "done", pass: data.pass, ratio: data.ratio, heard: data.heard });
      decide(data.pass ? (hint ? "hint" : "right") : "wrong");
      if (!revealed) reveal();
    } catch {
      setReading({ state: "error", message: "판정하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요." });
    }
  }

  function giveUp() {
    decide("wrong");
    reveal();
  }

  if (questions.length === 0) {
    return (
      <div className="mt-4">
        <p className={`${CARD} px-5 py-5 text-base text-slate-700`}>이 범위에는 시험에 낼 카드가 없어요.</p>
        <button type="button" onClick={onExit} className={`mt-4 w-full ${PRIMARY_BUTTON}`}>
          {exitLabel}
        </button>
      </div>
    );
  }

  if (finished) {
    const right = questions.filter((q) => outcomes[q.id] === "right").length;
    const hinted = questions.filter((q) => outcomes[q.id] === "hint").length;
    const missed = questions.filter((q) => outcomes[q.id] !== "right");
    return (
      <div className="mt-1">
        <h1 className="text-xl font-bold">{title}</h1>
        <section className={`mt-3 ${CARD} px-5 py-6 text-center`}>
          <p className="text-base text-slate-600">시험 결과</p>
          <p className="mt-1 text-2xl font-bold">
            {questions.length}문제 중 {right}개 맞았어요
          </p>
          {hinted > 0 && <p className="mt-1 text-base text-slate-600">힌트 보고 맞힌 것 {hinted}개</p>}
          <p className="mt-2 text-base text-gold-800">+50 포인트</p>
        </section>

        {missed.length > 0 && (
          <>
            <h2 className="mt-6 text-lg font-bold">한 번 더 봐 둘 말</h2>
            <ul className="mt-2 flex flex-col gap-2">
              {missed.map((item) => (
                <li key={item.id}>
                  <AnswerCard item={item} voice={voice} />
                </li>
              ))}
            </ul>
          </>
        )}

        <div className={BOTTOM_BAR}>
          <button type="button" onClick={onExit} className={SECONDARY_BUTTON}>
            {exitLabel}
          </button>
          {missed.length > 0 ? (
            <button type="button" onClick={() => restart(missed)} className={PRIMARY_BUTTON}>
              틀린 것만 다시
            </button>
          ) : (
            <button type="button" onClick={() => restart(cards)} className={PRIMARY_BUTTON}>
              새 문제로 다시
            </button>
          )}
        </div>
        {missed.length > 0 && (
          <button type="button" onClick={() => restart(cards)} className={`mt-3 w-full ${SECONDARY_BUTTON}`}>
            새 문제로 다시
          </button>
        )}
      </div>
    );
  }

  if (!question) return null;
  const isWord = question.kind === "word";
  const passed = reading.state === "done" && reading.pass;
  const busy = reading.state === "listening" || reading.state === "checking";
  const selfGrade = recognition === false;

  return (
    <div className="mt-1">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{title}</h1>
        <button type="button" onClick={onExit} disabled={busy} className={`min-h-12 shrink-0 px-2 text-base font-semibold text-brand-800 underline ${FOCUS_RING}`}>
          그만하기
        </button>
      </div>
      <p className="mt-1 text-base font-semibold text-brand-700">
        {index + 1} / {questions.length}
      </p>

      <section aria-live="polite" className={`mt-2 ${CARD} px-5 py-6`}>
        <p className="text-base text-slate-600">이 뜻을 일본어로 말해 보세요.</p>
        <p className={`mt-2 font-bold text-brand-950 ${isWord ? "text-3xl" : "text-2xl"}`}>{question.meaning_ko}</p>
        {question.step && <p className="mt-1 text-sm font-semibold text-slate-500">{question.step}</p>}
        {hint && !revealed && <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-lg text-brand-800">힌트: {question.pron_ko}</p>}
        {!hint && !revealed && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setHint(true)}
            className={`mt-3 min-h-12 text-base font-semibold text-brand-700 underline underline-offset-4 ${FOCUS_RING}`}
          >
            힌트 보기 (한글 발음)
          </button>
        )}
      </section>

      {revealed && (
        <div className="mt-3">
          <p className="mb-1 text-base font-semibold text-slate-600">정답</p>
          <AnswerCard item={question} voice={voice} />
        </div>
      )}

      {reading.state === "done" && (
        <p
          role="status"
          className={`mt-3 rounded-2xl px-4 py-3 text-base ${reading.pass ? "bg-emerald-50 font-semibold text-emerald-900" : "bg-amber-50 text-amber-900"}`}
        >
          {reading.pass
            ? outcome === "wrong"
              ? "이번엔 맞게 말했어요!"
              : "맞았어요! 잘 말했어요."
            : `조금 달라요. 일치율 ${Math.round(reading.ratio * 100)}%. 정답을 듣고 다시 말해 보세요.`}
          {!reading.pass && (
            <>
              <br />
              들린 말: <span lang="ja">{reading.heard}</span>
            </>
          )}
        </p>
      )}
      {reading.state === "error" && (
        <p role="status" className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-base text-amber-900">
          {reading.message}
        </p>
      )}
      {selfGrade && !revealed && (
        <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-base text-amber-900">
          이 브라우저는 음성 인식이 안 돼요. 소리 내어 말한 뒤 [정답 보기]를 눌러 스스로 채점해 주세요. 크롬이나 사파리로 열면 말해서 채점할 수 있어요.
        </p>
      )}

      {!revealed && !selfGrade && (
        <button
          type="button"
          disabled={busy}
          onClick={giveUp}
          className={`mt-3 min-h-12 w-full rounded-xl px-4 text-base font-semibold text-slate-600 underline underline-offset-4 ${FOCUS_RING}`}
        >
          모르겠어요 · 정답 보기
        </button>
      )}

      <div className={BOTTOM_BAR}>
        {selfGrade ? (
          !revealed ? (
            <button type="button" onClick={reveal} className={`col-span-2 ${PRIMARY_BUTTON}`}>
              정답 보기
            </button>
          ) : outcome ? (
            <button type="button" onClick={next} className={`col-span-2 ${PRIMARY_BUTTON}`}>
              {index + 1 >= questions.length ? "결과 보기" : "다음 문제"}
            </button>
          ) : (
            <>
              <button type="button" onClick={() => { decide("wrong"); next(); }} className={SECONDARY_BUTTON}>
                틀렸어요
              </button>
              <button type="button" onClick={() => { decide(hint ? "hint" : "right"); next(); }} className={PRIMARY_BUTTON}>
                맞혔어요
              </button>
            </>
          )
        ) : revealed && outcome && !busy ? (
          // 답이 정해진 뒤: 정답을 보고 연습으로 다시 말하거나 다음 문제로 (다시 말해도 점수는 처음 것)
          <>
            <button type="button" onClick={() => void say()} disabled={busy} className={SECONDARY_BUTTON}>
              {passed ? "한 번 더 말하기" : "다시 말하기"}
            </button>
            <button type="button" onClick={next} disabled={busy} className={PRIMARY_BUTTON}>
              {index + 1 >= questions.length ? "결과 보기" : "다음 문제"}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={reading.state === "checking" || recognition === null}
            onClick={() => void say()}
            className={`col-span-2 ${PRIMARY_BUTTON}`}
          >
            {reading.state === "listening" ? "■ 다 말했어요" : reading.state === "checking" ? "확인하는 중…" : "🎤 일본어로 말하기"}
          </button>
        )}
      </div>
    </div>
  );
}

/** 정답 카드: 일본어(후리가나), 한글 발음, 뜻, 듣기, ★단어장 */
function AnswerCard({ item, voice }: { item: Card; voice: ReturnType<typeof useJapaneseVoice> }) {
  return (
    <div className={`${CARD} px-5 py-4`}>
      <p lang="ja" className={`font-bold ${item.kind === "word" ? "text-3xl" : "text-2xl"}`}>
        <JaRuby segments={item.ruby} />
      </p>
      <p className="mt-1 text-base text-brand-800">{item.pron_ko}</p>
      <p className="text-base text-slate-600">{item.meaning_ko}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={voice !== "ok"} onClick={() => listenItem(item)} className={`flex-1 ${SECONDARY_BUTTON}`}>
          듣기
        </button>
        <SaveWordButton
          compact
          word={{ ja: item.ja, ko: item.meaning_ko, display: { ruby: item.ruby, pron: item.pron_ko }, source: "card", from: item.chapterTitle }}
        />
      </div>
    </div>
  );
}
