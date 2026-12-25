"use client";

import { listenItem, stopClip } from "@/lib/human-audio";
import { clipOf } from "@/lib/recordings";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import BinderFigure from "@/components/BinderFigure";
import type { BinderFigureData } from "@/lib/binder";
import { recordActivity, saveProgress } from "@/lib/progress";
import { recordSpeakScore } from "@/lib/records";
import JaRuby from "@/components/JaRuby";
import ListenControl from "@/components/ListenControl";
import type { ItemView } from "@/lib/ruby";
import { SPEAK_FAILS_BEFORE_SKIP, SPEAK_PASS_RATIO } from "@/lib/settings";
import { stopSpeaking as stopVoice, useJapaneseVoice } from "@/lib/speech";
import { canRecognize, listenUntilStopped, type ListenFailure } from "@/lib/speech-recognition";
import { BOTTOM_BAR, FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON, TEXT_INPUT } from "@/lib/ui";

/** 읽어 주던 소리(브라우저 음성·발표 녹음)를 멈춘다 */
function stopSpeaking() {
  stopVoice();
  stopClip();
}

type Judgement = {
  heard: string;
  heardReading: string;
  targetReading: string;
  ratio: number;
  pass: boolean;
};

type Phase = "ready" | "listening" | "checking" | "passed" | "failed";

const FAILURE_MESSAGE: Record<ListenFailure, string> = {
  "not-supported":
    "이 브라우저에서는 말하기(음성 인식)를 쓸 수 없어요. 크롬이나 사파리로 열어 주세요. 아래 칸에 글자로 적어도 돼요.",
  "not-allowed":
    "마이크 사용이 막혀 있어요. 브라우저 설정에서 이 사이트의 마이크를 허용해 주세요. 아래 칸에 글자로 적어도 돼요.",
  "no-speech": "소리가 들리지 않았어요. 마이크 버튼을 누르고 문장을 소리 내어 말한 뒤, 한 번 더 눌러 주세요.",
  "no-mic": "마이크를 찾지 못했어요. 마이크가 연결되어 있는지 확인해 주세요.",
  network: "인터넷 연결이 불안정해서 알아듣지 못했어요. 잠시 뒤 다시 해 주세요.",
  aborted: "말하기를 멈췄어요.",
  other: "알아듣지 못했어요. 다시 해 주세요.",
};

const PASS_PERCENT = Math.round(SPEAK_PASS_RATIO * 100);

function subscribeNothing() {
  return () => {};
}

type Props = {
  /** 진도 저장용 챕터 id */
  chapterId: string;
  /** 연습할 문장들 */
  items: ItemView[];
  /** 끝난 뒤 돌아갈 챕터 목록 주소 */
  backHref: string;
  /** 끝난 뒤 이어 갈 AI 대화 주소. 상황극이 없는 챕터(5분 스피치)는 없다. */
  talkHref?: string;
  /**
   * 발표 화면의 "한 문장씩 따라 읽기"(2026-11-30): 끝까지 하면 부른다 (보상 기록).
   * passed는 통과한 문장 id (바인더처럼 두 번 읽으면 "id#0"·"id#1"). HOME 오늘의 한 문장이 마스터인지 본다.
   */
  onFinished?: (passed: string[]) => void;
  /** 끝난 화면의 버튼 띠를 바꾼다 (발표 화면에서 다음 단계로) */
  finishedActions?: ReactNode;
  /** 끝난 화면 제목 */
  finishedTitle?: string;
  /**
   * 바인더 연습 (2026-12-05 관리자: 배우기+말하기를 하나로): 문장마다 바인더 그림을 확대해 보여 주고,
   * 한글 발음을 보며 따라 읽은 뒤(1회째) 한글 발음 없이 한 번 더 읽고(2회째) 다음 문장으로 간다.
   * 바인더 한 쪽씩 연습한다 (BinderPages가 쪽을 고르고 진도를 저장한다).
   */
  binder?: {
    /** items와 같은 순서의 확대 그림 (그림이 없는 문장은 null) */
    figures: (BinderFigureData | null)[];
    /** 마지막 문장의 [끝내기] 글자 (예: "이 쪽 끝내기") */
    lastLabel?: string;
    /** 문장이 나타나면 ① 단계에서 저절로 한 번 들려준다 (2026-12-18 관리자: "처음 듣기 안 눌러도 소리 나오게") */
    autoplay?: boolean;
    /** false면 [② 건너뛰고 …]를 숨긴다 (HOME 오늘의 한 문장: ②까지 통과해야 마스터) */
    skipSecond?: boolean;
  };
};

/** 말하기: 듣기 → 마이크 → 인식 결과 → 일치 표시. 3번 실패하면 [넘어가기]가 나온다. */
export default function SpeakPractice({ chapterId, items, backHref, talkHref, onFinished, finishedActions, finishedTitle, binder }: Props) {
  // 서버에서 그릴 때는 모름(null). 화면에서는 이 브라우저가 음성 인식을 쓸 수 있는지.
  const recognitionSupported = useSyncExternalStore(subscribeNothing, canRecognize, () => null);
  const voice = useJapaneseVoice();

  const [index, setIndex] = useState(0);
  /** 바인더 연습: 0 = 한글 발음 보며 따라 읽기, 1 = 한글 발음 없이 읽기 */
  const [round, setRound] = useState<0 | 1>(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [fails, setFails] = useState(0);
  const [judgement, setJudgement] = useState<Judgement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [typedFallback, setTypedFallback] = useState(false);
  const [typed, setTyped] = useState("");
  /** 통과한 문장 id (같은 문장을 다시 말해 통과해도 한 번만 센다) */
  const [passedIds, setPassedIds] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  /** 지금 듣고 있는 것 (stop: 들은 것으로 판정, cancel: 버림) */
  const listeningRef = useRef<{ stop: () => void; cancel: () => void } | null>(null);
  /** 듣기를 시작할 때마다 하나씩 늘린다. [다시]로 버린 앞 듣기의 결과는 무시한다 */
  const listenIdRef = useRef(0);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);

  const item = items[index];
  const twoRounds = Boolean(binder);
  /** 이 문장의 마지막 단계인가 (바인더 연습의 1회째는 아직 2회째가 남았다) */
  const lastStep = !twoRounds || round === 1;
  const isLast = index === items.length - 1 && lastStep;
  const showPron = !(twoRounds && round === 1);
  const figure = binder?.figures[index] ?? null;
  /** 바인더: 확대가 끝난 문장 id (끝나기 전에는 읽을 문장을 숨긴다) */
  const [zoomedId, setZoomedId] = useState<string | null>(null);
  const textHidden = Boolean(figure) && zoomedId !== item.id;
  /** 통과 기록은 문장과 단계별로 */
  const passKey = twoRounds ? `${item.id}#${round}` : item.id;
  const typedOnly = recognitionSupported === false; // 음성 인식을 못 쓰는 브라우저 (카카오톡 안 등)
  const showTyped = typedOnly || typedFallback;
  /** 이 문장을 한 번이라도 통과했나 (통과한 뒤 다시 말하다 틀려도 다음으로 갈 수 있게) */
  const passedThis = passedIds.includes(passKey);
  // 통과하면 [다시 말하기]를, 3번 틀렸거나 전에 통과한 문장이면 [넘어가기]/[다음 문장]을 옆에 둔다.
  const canRetryAfterPass = phase === "passed" && !typedOnly;
  const canSkip = (fails >= SPEAK_FAILS_BEFORE_SKIP || passedThis) && phase !== "passed";
  const hasSecondButton = canRetryAfterPass || canSkip;
  /** 마이크 띠를 보여 줄 때 (통과한 뒤와 음성 인식이 없는 브라우저는 버튼 두 개) */
  const micMode = !typedOnly && phase !== "passed";
  const skipLabel = passedThis
    ? isLast
      ? (binder?.lastLabel ?? "말하기 끝내기")
      : twoRounds && round === 0
        ? "발음 없이 읽기"
        : "다음 문장"
    : "넘어가기";
  const busy = phase === "listening" || phase === "checking";
  /** 바인더 연습: ② 한글 발음 없이 읽기를 건너뛰는 버튼 (①을 통과한 뒤, 또는 ②를 아직 통과하지 않았을 때) */
  const canSkipSecond =
    twoRounds && binder?.skipSecond !== false && !busy && ((round === 0 && passedThis) || (round === 1 && !passedThis && !canSkip));
  const skipSecondLabel =
    index === items.length - 1
      ? `② 건너뛰고 ${binder?.lastLabel ?? "끝내기"}`
      : "② 건너뛰고 다음 문장으로";

  // 화면을 떠나면 듣기와 읽어 주기를 멈춘다.
  useEffect(
    () => () => {
      listeningRef.current?.cancel();
      stopSpeaking();
    },
    [],
  );

  // 바인더 연습: 문장을 넘길 때마다 오늘 본 카드 수를 센다 (진도는 BinderPages가 쪽마다 저장한다).
  const seenRef = useRef(new Set<number>());
  useEffect(() => {
    if (!binder) return;
    if (!seenRef.current.has(index)) {
      seenRef.current.add(index);
      recordActivity("cards");
    }
  }, [binder, index]);

  // 바인더 연습: 문장·단계가 바뀌면 카드 맨 위(그림)부터 보이게 올린다 (앞 문장의 결과를 보느라 아래로 내려가 있어서)
  const firstView = useRef(true);
  useEffect(() => {
    if (!binder) return;
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    cardRef.current?.scrollIntoView({ block: "start" });
  }, [binder, index, round]);

  // 바인더 연습: 확대가 끝나 문장이 나타나면 ① 단계에서 한 번 저절로 들려준다 (② 한글 발음 없이 읽기에서는 들려주지 않는다).
  const autoplayedRef = useRef<string | null>(null);
  const autoplay = Boolean(binder?.autoplay);
  useEffect(() => {
    if (!autoplay || round !== 0 || textHidden || busy) return;
    if (autoplayedRef.current === item.id) return;
    if (voice !== "ok" && !clipOf(item.id)) return; // 음성이 준비되면 다시 본다
    autoplayedRef.current = item.id;
    void listenItem(item);
  }, [autoplay, round, textHidden, busy, item, voice]);

  // 판정 결과나 안내가 나오면, 아래 버튼 띠에 가리지 않게 그 자리로 화면을 옮긴다.
  useEffect(() => {
    // 부드럽게 움직이기(smooth)는 기기에 따라 멈추는 일이 있어 바로 이동한다.
    if (judgement || notice) feedbackRef.current?.scrollIntoView({ block: "nearest" });
  }, [judgement, notice]);

  async function check(candidates: string[]) {
    setPhase("checking");
    setNotice(null);
    try {
      const res = await fetch("/api/speak/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item_id: item.id, candidates }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok || !data || typeof data !== "object" || !("ratio" in data)) {
        const message =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "판정하지 못했어요. 다시 해 주세요.";
        throw new Error(message);
      }
      const result = data as Judgement;
      setJudgement(result);
      recordSpeakScore(result.ratio); // 내 기록의 말하기 일치율 (Step 8)
      if (result.pass) {
        setPhase("passed");
        if (!passedIds.includes(passKey)) recordActivity("speak"); // 오늘 말하기 통과 수 (Step 5)
        setPassedIds((ids) => (ids.includes(passKey) ? ids : [...ids, passKey]));
      } else {
        setPhase("failed");
        setFails((count) => count + 1);
      }
    } catch (error) {
      setPhase("ready");
      setNotice(error instanceof Error ? error.message : "판정하지 못했어요. 다시 해 주세요.");
    }
  }

  /**
   * 마이크 버튼을 누르면 듣기 시작, 한 번 더 누르면 끝 (2026-12-06 관리자: 대화 화면처럼 시간 제한 없이).
   * 말하다 잠깐 쉬어도 끊기지 않는다.
   */
  async function startListening() {
    stopSpeaking(); // 읽어 주던 소리가 마이크에 들어가지 않게
    setNotice(null);
    setJudgement(null);
    setPhase("listening");
    const myId = ++listenIdRef.current;
    const session = listenUntilStopped("ja-JP", { maxMs: null });
    listeningRef.current = session;
    const outcome = await session.result;
    if (myId !== listenIdRef.current) return; // [다시]를 눌러 새로 듣는 중
    listeningRef.current = null;

    if (outcome.ok) {
      await check(outcome.candidates);
      return;
    }
    // 소리를 못 들은 경우 등은 실패 횟수에 넣지 않는다.
    setPhase("ready");
    if (outcome.reason === "not-supported" || outcome.reason === "not-allowed") setTypedFallback(true);
    if (outcome.reason !== "aborted") setNotice(FAILURE_MESSAGE[outcome.reason]);
  }

  /** [취소]: 들은 것을 버리고 처음 상태로 */
  function cancelListening() {
    listeningRef.current?.cancel();
  }

  /** [다시]: 들은 것을 버리고 바로 처음부터 다시 듣는다 (버튼을 누른 순간 안에서 마이크를 켜야 해서 바로 부른다) */
  function restartListening() {
    const old = listeningRef.current;
    listenIdRef.current++; // 앞 듣기의 결과는 무시
    old?.cancel();
    void startListening();
  }

  function submitTyped(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = typed.trim();
    if (!text || busy) return;
    void check([text]);
  }

  /** skipSecond: 바인더 연습에서 ② 한글 발음 없이 읽기를 건너뛰고 다음 문장으로 (2026-12-05 관리자) */
  function goNext(skipSecond = false) {
    stopSpeaking();
    if (isLast || (skipSecond && index === items.length - 1)) {
      setFinished(true);
      // 끝까지 하면 말하기 끝 (Step 5). 바인더 연습은 쪽마다 BinderPages가 저장한다.
      if (!binder) void saveProgress(chapterId, { speak_done: true });
      onFinished?.(passedIds);
      return;
    }
    if (twoRounds && round === 0 && !skipSecond) {
      setRound(1);
    } else {
      setIndex(index + 1);
      setRound(0);
    }
    setPhase("ready");
    setFails(0);
    setJudgement(null);
    setNotice(null);
    setTyped("");
  }

  /**
   * 바인더 연습: 문장과 ①·② 단계를 마음대로 오간다 (2026-12-11 관리자: "순서 왔다갔다 하면서 옮겨갈 수 있게").
   * 통과하지 않아도 옮길 수 있다. 듣는 중이면 들은 것을 버린다.
   */
  function goTo(nextIndex: number, nextRound: 0 | 1 = 0) {
    if (phase === "checking") return;
    if (nextIndex < 0 || nextIndex >= items.length) return;
    listenIdRef.current++; // 듣던 결과는 무시
    listeningRef.current?.cancel();
    listeningRef.current = null;
    stopSpeaking();
    setIndex(nextIndex);
    setRound(nextRound);
    setPhase("ready");
    setFails(0);
    setJudgement(null);
    setNotice(null);
    setTyped("");
  }

  if (finished) {
    return (
      <div className="mt-4">
        <section className="rounded-3xl bg-white px-5 py-6 text-center shadow-card">
          <p className="text-2xl font-bold">{finishedTitle ?? "말하기를 마쳤어요"}</p>
          <p className="mt-2 text-lg text-slate-700">
            통과 {passedIds.length} / {items.length * (twoRounds ? 2 : 1)}
          </p>
        </section>
        <div className={BOTTOM_BAR}>
          {finishedActions ? (
            finishedActions
          ) : talkHref ? (
            <>
              <Link href={backHref} prefetch className={SECONDARY_BUTTON}>
                챕터 목록
              </Link>
              <Link href={talkHref} prefetch className={PRIMARY_BUTTON}>
                AI와 대화하기
              </Link>
            </>
          ) : (
            <Link href={backHref} prefetch className={PRIMARY_BUTTON}>
              챕터 목록으로
            </Link>
          )}
        </div>
      </div>
    );
  }

  const percent = judgement ? Math.round(judgement.ratio * 100) : 0;

  return (
    <div className="mt-4">
      <section
        ref={cardRef}
        aria-live="polite"
        aria-label={`문장 ${index + 1} / ${items.length}`}
        className="scroll-mt-3 rounded-3xl bg-white px-5 py-4 shadow-card"
      >
        {twoRounds ? (
          <BinderStepNav
            index={index}
            total={items.length}
            round={round}
            disabled={phase === "checking"}
            onGo={goTo}
          />
        ) : (
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-full bg-brand-100 px-3 py-1 text-base font-semibold text-brand-900">말하기</span>
            <span className="text-base text-slate-600">
              {index + 1} / {items.length}
            </span>
          </div>
        )}

        {figure && (
          <div className="mt-3">
            {/* 문장마다 쪽 전체에서 그 부분으로 확대해 들어간다 (2회째 읽기는 같은 그림 그대로) */}
            <BinderFigure key={item.id} figure={figure} zoomIn onZoomed={() => setZoomedId(item.id)} />
          </div>
        )}

        {/* 바인더: 확대가 끝나면 읽을 문장이 나타난다 */}
        <div
          className={`transition-opacity duration-500 motion-reduce:transition-none ${textHidden ? "opacity-0" : "opacity-100"}`}
          aria-hidden={textHidden || undefined}
        >
        {/* 바인더의 긴 성경 구절은 한 단계 작게 (휴대폰 한 화면에 그림과 함께 들어오게) */}
        <p className={`mt-3 font-bold ${twoRounds && item.ja.length > 30 ? "text-xl" : "text-2xl"}`}>
          <JaRuby segments={item.ruby} />
        </p>
        {showPron ? (
          <p className="mt-2 text-lg">{item.pron_ko}</p>
        ) : (
          <p className="mt-2 rounded-xl bg-gold-50 px-3 py-2 text-base text-gold-900">
            이번에는 한글 발음 없이 읽어 보세요. 막히면 [듣기]로 들어 봐요.
          </p>
        )}
        <p className="mt-1 text-base text-slate-600">{item.meaning_ko}</p>

        <ListenControl state={voice} onListen={() => listenItem(item)} human={Boolean(clipOf(item.id))} disabled={busy} />
        </div>

        {phase === "listening" && (
          <p
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-base font-semibold text-red-800"
          >
            <span aria-hidden="true" className="size-3 shrink-0 animate-pulse rounded-full bg-red-600" />
            듣고 있어요. 다 말하면 아래 버튼을 한 번 더 눌러 주세요.
          </p>
        )}

        {phase === "checking" && (
          <p role="status" className="mt-4 rounded-xl bg-brand-50 px-4 py-3 text-base">
            판정하는 중…
          </p>
        )}

        {/* 결과·안내 자리. scroll-mb는 아래 버튼 띠 높이만큼 여유를 둔다. */}
        <div ref={feedbackRef} className="scroll-mb-28">
        {judgement && (phase === "passed" || phase === "failed") && (
          <div
            role="status"
            className={`mt-4 rounded-xl px-4 py-3 ${
              judgement.pass ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"
            }`}
          >
            <p className="text-lg font-bold">
              {judgement.pass
                ? `통과! 일치율 ${percent}%`
                : `조금 달라요. 일치율 ${percent}% (통과 기준 ${PASS_PERCENT}%)`}
            </p>
            <p className="mt-1 text-base">
              들린 말: <span lang="ja">{judgement.heard}</span>
            </p>
            {!judgement.pass && (
              <p className="mt-1 text-base">
                {passedThis
                  ? "앞에서 이미 통과했어요. [다음 문장]으로 가도 괜찮아요."
                  : canSkip
                    ? "어려우면 [넘어가기]를 눌러도 괜찮아요."
                    : "[듣기]로 한 번 더 듣고 따라 말해 보세요."}
              </p>
            )}
          </div>
        )}

        {notice && (
          <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
            {notice}
          </p>
        )}
        </div>

        {showTyped && phase !== "passed" && (
          <form id="typed-answer" onSubmit={submitTyped} className="mt-4 flex flex-col gap-2">
            {typedOnly && (
              <p className="rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
                이 브라우저에서는 말하기(음성 인식)를 쓸 수 없어요. 크롬이나 사파리로 열어 주세요.
                지금은 아래 칸에 일본어로 적어서 확인할 수 있어요.
              </p>
            )}
            <label className="flex flex-col gap-2">
              <span className="text-base font-semibold">글자로 적기</span>
              <input
                lang="ja"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                className={TEXT_INPUT}
              />
            </label>
            {!typedOnly && (
              <button type="submit" disabled={busy || typed.trim() === ""} className={SECONDARY_BUTTON}>
                글자로 확인
              </button>
            )}
          </form>
        )}

        {canSkipSecond && (
          <button
            type="button"
            onClick={() => goNext(true)}
            className={`mt-4 min-h-12 w-full rounded-xl px-4 text-base font-semibold text-brand-800 underline underline-offset-4 active:bg-brand-50 ${FOCUS_RING}`}
          >
            {skipSecondLabel} →
          </button>
        )}
      </section>

      {!typedOnly && (
        <p className="mt-3 text-base text-slate-500">
          말한 소리는 저장하지 않아요. 음성 인식은 브라우저(구글·애플)가 처리해요.
        </p>
      )}

      <div className={BOTTOM_BAR}>
        {micMode ? (
          <MicBar
            phase={phase}
            disabled={recognitionSupported === null}
            onListen={startListening}
            onStop={() => listeningRef.current?.stop()}
            onCancel={cancelListening}
            onRestart={restartListening}
            skipButton={
              canSkip ? (
                <button
                  type="button"
                  onClick={() => goNext()}
                  disabled={busy}
                  className={`flex min-h-12 items-center rounded-full border border-brand-200 bg-white px-4 text-center text-base leading-tight font-bold text-slate-700 active:bg-brand-50 disabled:opacity-50 ${FOCUS_RING}`}
                >
                  {skipLabel}
                </button>
              ) : null
            }
          />
        ) : (
          <>
            {canRetryAfterPass && (
              <button type="button" onClick={startListening} className={SECONDARY_BUTTON}>
                다시 말하기
              </button>
            )}
            {canSkip && (
              <button type="button" onClick={() => goNext()} disabled={busy} className={SECONDARY_BUTTON}>
                {skipLabel}
              </button>
            )}
            <PrimaryAction
              className={hasSecondButton ? "" : "col-span-2"}
              phase={phase}
              isLast={isLast}
              lastLabel={binder?.lastLabel}
              nextLabel={twoRounds && round === 0 ? "발음 없이 읽기" : undefined}
              typedEmpty={typed.trim() === ""}
              onNext={() => goNext()}
            />
          </>
        )}
      </div>
    </div>
  );
}

/**
 * 바인더 연습 카드 맨 위: [‹ 이전] 문장 번호 [다음 ›], 그 아래 ①·② 단계 고르기.
 * 통과하지 않아도 마음대로 옮길 수 있다 (2026-12-11 관리자).
 */
function BinderStepNav({
  index,
  total,
  round,
  disabled,
  onGo,
}: {
  index: number;
  total: number;
  round: 0 | 1;
  disabled: boolean;
  onGo: (index: number, round?: 0 | 1) => void;
}) {
  const arrow = `flex min-h-12 min-w-12 shrink-0 items-center justify-center gap-1 rounded-full border border-brand-200 bg-white px-3 text-base font-bold whitespace-nowrap text-brand-800 active:bg-brand-50 disabled:border-slate-200 disabled:text-slate-400 ${FOCUS_RING}`;
  const step = (on: boolean) =>
    `min-h-12 flex-1 rounded-full px-2 text-base font-semibold whitespace-nowrap ${FOCUS_RING} ${
      on ? "bg-brand-700 text-white" : "bg-brand-50 text-brand-900 active:bg-brand-100"
    }`;
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onGo(index - 1)}
          disabled={disabled || index === 0}
          aria-label="이전 문장"
          className={arrow}
        >
          <span aria-hidden="true">‹</span> 이전
        </button>
        <span className="text-lg font-bold whitespace-nowrap text-slate-700">
          {index + 1} / {total}
        </span>
        <button
          type="button"
          onClick={() => onGo(index + 1)}
          disabled={disabled || index === total - 1}
          aria-label="다음 문장"
          className={arrow}
        >
          다음 <span aria-hidden="true">›</span>
        </button>
      </div>
      <div role="group" aria-label="읽는 방법" className="mt-2 flex gap-2">
        <button type="button" aria-pressed={round === 0} disabled={disabled} onClick={() => onGo(index, 0)} className={step(round === 0)}>
          ① 따라 읽기
        </button>
        <button type="button" aria-pressed={round === 1} disabled={disabled} onClick={() => onGo(index, 1)} className={step(round === 1)}>
          ② 발음 없이
        </button>
      </div>
    </div>
  );
}

const MicIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);
const StopIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
  </svg>
);
const SMALL_PILL = `flex min-h-12 items-center gap-1 rounded-full border border-brand-200 bg-white px-4 text-base font-bold text-slate-700 active:bg-brand-50 ${FOCUS_RING}`;

/**
 * 대화 화면과 같은 마이크 띠 (2026-12-06 관리자): 가운데 큰 마이크를 누르면 듣기 시작, 한 번 더 누르면 끝.
 * 시간 제한이 없고 잠깐 쉬어도 끊기지 않는다.
 * 듣는 동안 왼쪽 [취소](버림), 오른쪽 [다시](버리고 처음부터). 듣지 않을 때 오른쪽은 [넘어가기]/[다음 문장].
 */
function MicBar({
  phase,
  disabled,
  onListen,
  onStop,
  onCancel,
  onRestart,
  skipButton,
}: {
  phase: Phase;
  /** 음성 인식을 쓸 수 있는지 아직 모를 때 */
  disabled: boolean;
  onListen: () => void;
  onStop: () => void;
  onCancel: () => void;
  onRestart: () => void;
  skipButton: ReactNode;
}) {
  const listening = phase === "listening";
  const checking = phase === "checking";
  let status: string;
  if (listening) status = "다 말하면 가운데 버튼을 한 번 더 눌러 주세요. 쉬어도 계속 들어요.";
  else if (checking) status = "판정하는 중…";
  else if (phase === "failed") status = "버튼을 누르고 다시 말해 보세요";
  else status = "버튼을 누르고 문장을 말하세요";

  return (
    <div className="col-span-2">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex justify-start">
          {listening && (
            <button type="button" onClick={onCancel} className={SMALL_PILL}>
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              취소
            </button>
          )}
        </div>
        <button
          type="button"
          aria-label={listening ? "다 말했어요" : "말하기"}
          disabled={disabled || checking}
          onClick={listening ? onStop : onListen}
          className={`flex size-16 items-center justify-center rounded-full text-white shadow-lg disabled:bg-slate-400 ${FOCUS_RING} ${
            listening ? "animate-pulse bg-red-600" : "bg-brand-700 active:bg-brand-800"
          }`}
        >
          {listening ? <StopIcon /> : <MicIcon />}
        </button>
        <div className="flex justify-end">
          {listening ? (
            <button type="button" onClick={onRestart} className={SMALL_PILL}>
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5" />
              </svg>
              다시
            </button>
          ) : (
            !checking && skipButton
          )}
        </div>
      </div>
      <p role="status" className="mt-1 text-center text-sm font-semibold text-slate-700">
        {status}
      </p>
    </div>
  );
}

/** 통과했을 때의 [다음 문장], 음성 인식이 없는 브라우저의 [확인] */
function PrimaryAction({
  className,
  phase,
  isLast,
  lastLabel,
  nextLabel,
  typedEmpty,
  onNext,
}: {
  className: string;
  phase: Phase;
  isLast: boolean;
  /** 마지막 문장의 [끝내기] 글 */
  lastLabel?: string;
  /** 통과한 뒤 [다음 문장] 대신 쓸 글 (바인더 연습 1회째: 발음 없이 읽기) */
  nextLabel?: string;
  typedEmpty: boolean;
  onNext: () => void;
}) {
  const style = `${className} ${PRIMARY_BUTTON}`;

  if (phase === "passed") {
    return (
      <button type="button" onClick={onNext} className={style}>
        {isLast ? (lastLabel ?? "말하기 끝내기") : (nextLabel ?? "다음 문장")}
      </button>
    );
  }
  if (phase === "checking") {
    return (
      <button type="button" disabled className={style}>
        판정하는 중…
      </button>
    );
  }
  return (
    <button type="submit" form="typed-answer" disabled={typedEmpty} className={style}>
      확인
    </button>
  );
}
