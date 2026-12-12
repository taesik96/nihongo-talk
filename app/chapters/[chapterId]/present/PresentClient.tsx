"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReviewCard, ReviewResult } from "@/app/api/speech/review/route";
import JaRuby from "@/components/JaRuby";
import SaveWordButton from "@/components/SaveWordButton";
import { addRetry } from "@/lib/retry";
import TripTalkScene from "@/components/trip/TripTalkScene";
import { gain, josa, readHeaven, recordTripPresent, tripStepOf } from "@/lib/heaven";
import { canRecord, fileNameFor, RecordError, startRecording, type RecordFailure } from "@/lib/recorder";
import type { ItemView } from "@/lib/ruby";
import { speakJa, stopSpeaking, useJapaneseVoice } from "@/lib/speech";
import { canRecognize, listenOnce } from "@/lib/speech-recognition";
import { findTripPerson, PRESENT_MAX_MS, SPEECH_TOPICS, TRIP_STAGE_NOTE, tripHref } from "@/lib/trip";
import { FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";
import SpeakPractice from "../speak/SpeakPractice";

// 발표 화면 (2026-11-30 관리자 요청).
//  ① 녹음해서 발표: 원고를 보며(숨길 수도 있다) [발표 끝]을 누를 때까지 녹음(시간 제한 없음, 안전 한도 20분) → 서버 음성 인식 → AI가 원고와 맞춰 본다.
//     원고와 똑같지 않아도 뜻이 통하면 통과. 틀린 문장만 내 표현을 살려 고친 카드(듣기·따라 말하기·단어장). 점수는 없다.
//  ② 한 문장씩 따라 읽기: 말하기 화면(SpeakPractice)을 그대로 쓴다.
// 녹음과 받아쓴 글은 저장하지 않는다. 전도 거리(?trip=)에서는 끝나면 유월절 이야기(초대)로 간다.

type Props = {
  chapterId: string;
  topicLabel: string;
  items: ItemView[];
  serverStt: boolean;
  backHref: string;
  backLabel: string;
};

type Phase = "choose" | "ready" | "recording" | "transcribing" | "reviewing" | "result" | "read";

/** 긴 발표는 소리 품질을 낮춰 파일을 작게 한다 (6분 약 1.5MB, 배포 서버 한도 4.5MB) */
const PRESENT_BITS_PER_SECOND = 24_000; // 말소리는 이 정도로도 잘 알아듣는다 (20분 약 3.6MB)
/** 배포 서버가 받는 크기 한도 아래 (api/transcribe MAX_BYTES_LONG과 같게) */
const PRESENT_MAX_BYTES = 4 * 1024 * 1024;

const RECORD_FAILURE: Record<RecordFailure, string> = {
  "not-supported": "이 브라우저에서는 녹음할 수 없어요. 크롬이나 사파리로 열어 주세요.",
  "not-allowed": "마이크 사용이 막혀 있어요. 브라우저 설정에서 이 사이트의 마이크를 허용해 주세요.",
  "no-mic": "마이크를 찾지 못했어요. 마이크가 연결되어 있는지 확인해 주세요.",
  other: "녹음을 시작하지 못했어요. 다시 해 주세요.",
};

function subscribeNothing() {
  return () => {};
}

async function postJson(url: string, body: unknown): Promise<unknown> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data && typeof data.error === "string" ? data.error : "잠시 문제가 생겼어요. 다시 시도해 주세요.";
    throw new Error(message);
  }
  return data;
}

function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// 들어올 때마다(링크·router.push) 처음부터 시작한다 (대화 화면과 같은 이유, use-router.md bfcacheId)
export default function PresentClient(props: Props) {
  const { bfcacheId } = useRouter();
  return <PresentSession key={bfcacheId} {...props} />;
}

function PresentSession({ chapterId, topicLabel, items, serverStt, backHref, backLabel }: Props) {
  const router = useRouter();
  const search = useSyncExternalStore(subscribeNothing, () => window.location.search, () => "");
  const tripPerson = findTripPerson(new URLSearchParams(search).get("trip"));
  const recordable = useSyncExternalStore(subscribeNothing, () => serverStt && canRecord(), () => serverStt);
  const voice = useJapaneseVoice();

  const [phase, setPhase] = useState<Phase>("choose");
  const [showScript, setShowScript] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState<ReviewResult | null>(null);
  const sessionRef = useRef<{ stop: () => void; cancel: () => void } | null>(null);
  const rewarded = useRef(false);
  /** 내 발표 다시 듣기 (2026-12-01): 이 화면에서만 들을 수 있는 소리 주소. 저장하지 않는다 */
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!voiceUrl) return;
    return () => URL.revokeObjectURL(voiceUrl);
  }, [voiceUrl]);

  // 화면을 떠나면 녹음과 읽어 주기를 멈춘다.
  useEffect(
    () => () => {
      sessionRef.current?.cancel();
      stopSpeaking();
    },
    [],
  );

  // 녹음하는 동안 시간을 센다
  useEffect(() => {
    if (phase !== "recording") return;
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Date.now() - started), 500);
    return () => window.clearInterval(timer);
  }, [phase]);

  const back = tripPerson ? { href: "/trip", label: "전도 거리" } : { href: backHref, label: backLabel };

  /** 발표를 끝까지 했다: 전도 거리면 단계 기록(녹음 500 / 따라 읽기 300), PT면 발표 연습 +100 */
  function reward(mode: "record" | "read") {
    if (rewarded.current) return;
    rewarded.current = true;
    if (tripPerson && tripStepOf(readHeaven(), tripPerson.id) === "present") recordTripPresent(tripPerson, mode);
    else if (!tripPerson) gain("practice");
  }

  async function startPresenting() {
    stopSpeaking();
    setNotice(null);
    let session;
    try {
      session = await startRecording({ maxMs: PRESENT_MAX_MS, bitsPerSecond: PRESENT_BITS_PER_SECOND });
    } catch (error) {
      setNotice(RECORD_FAILURE[error instanceof RecordError ? error.reason : "other"]);
      return;
    }
    sessionRef.current = session;
    setElapsed(0);
    setPhase("recording");
    const blob = await session.result;
    sessionRef.current = null;
    if (!blob) {
      setPhase("ready");
      return;
    }
    setVoiceUrl(URL.createObjectURL(blob));
    // 브라우저가 낮은 품질을 따르지 않아 파일이 크면 서버가 받지 못한다. 미리 알려 준다.
    if (blob.size > PRESENT_MAX_BYTES) {
      setPhase("ready");
      setNotice("녹음이 너무 길어서 보낼 수 없어요. 발표를 나눠서 다시 녹음해 주세요.");
      return;
    }
    setPhase("transcribing");
    try {
      const form = new FormData();
      form.append("file", blob, fileNameFor(blob));
      form.append("chapter_id", chapterId);
      form.append("long", "1");
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      const data = (await res.json().catch(() => null)) as { text?: string; error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "말을 글자로 바꾸지 못했어요. 다시 해 주세요.");
      const text = data?.text?.trim() ?? "";
      if (!text) throw new Error("소리가 들리지 않았어요. 마이크 가까이에서 다시 발표해 주세요.");
      setTranscript(text);
      // 끝까지 발표했으면 검수가 실패해도 보상은 준다 (검수는 [다시 검수하기]로 다시 할 수 있다)
      reward("record");
      await review(text);
    } catch (error) {
      setPhase("ready");
      setNotice(error instanceof Error ? error.message : "말을 글자로 바꾸지 못했어요. 다시 해 주세요.");
    }
  }

  async function review(text: string) {
    setPhase("reviewing");
    setNotice(null);
    try {
      const data = (await postJson("/api/speech/review", { chapter_id: chapterId, transcript: text })) as ReviewResult;
      setResult(data);
      setPhase("result");
      // 틀린 문장 다시 말하기 (2026-12-01): 고친 문장과 원고 문장을 모아 두고 다음 날 다시 말해 본다
      void addRetry(
        data.cards.map((card) => ({ ja: card.ja, ko: card.ko, display: card.view, said: card.said, source: "present" as const, from: `발표 · ${topicLabel}` })),
      );
    } catch (error) {
      setPhase("result");
      setNotice(error instanceof Error ? error.message : "검수하지 못했어요. 다시 해 주세요.");
    }
  }

  /** 전도 거리: 발표가 끝나면 같은 사람에게 발표 소감을 묻고 초대한다 (반응은 그 사람 성격으로 누를 때 정한다) */
  const nextAction = tripPerson ? (
    <button type="button" onClick={() => router.push(tripHref(tripPerson, "invite"))} className={`w-full ${PRIMARY_BUTTON}`}>
      발표 소감 묻고 초대하기
    </button>
  ) : (
    <Link href={backHref} prefetch className={`w-full ${PRIMARY_BUTTON}`}>
      챕터 목록으로
    </Link>
  );

  const header = (
    <div className="sticky top-0 z-20 -mx-4 bg-background/95 px-4 pt-3 pb-2 backdrop-blur">
      <div className="flex items-center gap-2">
        <Link href={back.href} prefetch aria-label={`${back.label}로 돌아가기`} className={`flex size-12 shrink-0 items-center justify-center rounded-full ${FOCUS_RING}`}>
          <svg viewBox="0 0 24 24" className="size-7 text-brand-900" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
        </Link>
        <h1 className="flex-1 truncate text-center text-xl font-bold">발표 · {topicLabel}</h1>
        <span className="size-12 shrink-0" />
      </div>
      {/* 주제 바꾸기 (고르는 화면에서만) */}
      {phase === "choose" && (
        <div className="-mx-4 mt-1 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {SPEECH_TOPICS.map((topic) => (
            <Link
              key={topic.id}
              href={`/chapters/${topic.id}/present${search}`}
              replace
              className={`flex min-h-12 shrink-0 items-center rounded-full border px-4 text-base font-semibold whitespace-nowrap ${FOCUS_RING} ${
                topic.id === chapterId ? "border-brand-700 bg-brand-700 text-white" : "border-brand-200 bg-white text-brand-900"
              }`}
            >
              {topic.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  const scene = tripPerson && phase !== "read" && (
    <TripTalkScene person={tripPerson} compact={phase !== "choose"} note={TRIP_STAGE_NOTE.present} />
  );

  /* ---------------- 방식 고르기 ---------------- */
  if (phase === "choose") {
    return (
      <>
        {header}
        {scene}
        <p className="mt-4 text-lg font-semibold">어떻게 발표할까요?</p>
        <div className="mt-3 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setPhase("ready")}
            disabled={!recordable}
            className={`rounded-3xl bg-white px-5 py-4 text-left shadow-card transition-transform active:scale-[0.98] disabled:opacity-60 ${FOCUS_RING}`}
          >
            <span className="block text-xl font-bold text-brand-900">🎤 녹음해서 발표하기</span>
            <span className="mt-1 block text-base text-slate-700">
              원고를 보며(외워서도 돼요) 끝까지 발표하면, 틀린 문장을 고쳐 드려요. 원고와 똑같지 않아도 뜻이 통하면 괜찮아요. 시간 제한 없이 [발표 끝]을 누를 때까지 녹음해요.
            </span>
            {tripPerson && <span className="mt-1 block text-base font-bold text-gold-800">끝까지 하면 +500</span>}
            {!recordable && (
              <span className="mt-1 block text-base text-amber-800">
                {serverStt ? "이 브라우저에서는 녹음할 수 없어요. 크롬이나 사파리로 열어 주세요." : "서버 음성 인식(OpenAI 키)이 있어야 할 수 있어요."}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setPhase("read")}
            className={`rounded-3xl bg-white px-5 py-4 text-left shadow-card transition-transform active:scale-[0.98] ${FOCUS_RING}`}
          >
            <span className="block text-xl font-bold text-brand-900">📖 한 문장씩 따라 읽기</span>
            <span className="mt-1 block text-base text-slate-700">원고를 한 문장씩 듣고 따라 말해요. 처음 하는 주제라면 이것부터 해 보세요.</span>
            {tripPerson && <span className="mt-1 block text-base font-bold text-gold-800">끝까지 하면 +300</span>}
          </button>
        </div>
        <p className="mt-4 pb-6 text-base text-slate-500">
          녹음과 받아쓴 글은 저장하지 않아요. 녹음은 OpenAI가 글자로 바꾸는 데만 쓰고 바로 버려요.
        </p>
      </>
    );
  }

  /* ---------------- 한 문장씩 따라 읽기 ---------------- */
  if (phase === "read") {
    return (
      <>
        {header}
        <SpeakPractice
          chapterId={chapterId}
          items={items}
          backHref={back.href}
          onFinished={() => reward("read")}
          finishedTitle="발표를 마쳤어요"
          finishedActions={<div className="col-span-2">{nextAction}</div>}
        />
      </>
    );
  }

  /* ---------------- 검수 결과 ---------------- */
  if (phase === "result") {
    return (
      <>
        {header}
        <section className="mt-2 rounded-3xl bg-white px-5 py-5 text-center shadow-card">
          <p className="text-2xl font-bold">발표를 마쳤어요</p>
          {result && (
            <p className="mt-2 text-lg text-slate-700">
              뜻이 통한 문장 <b className="text-brand-700">{result.ok}</b> · 고쳐 볼 문장 <b className="text-violet-700">{result.cards.length}</b>
            </p>
          )}
          {tripPerson && result && <p className="mt-1 text-base font-bold text-gold-800">{josa(tripPerson.name, "이가")} 끝까지 들어 줬어요</p>}
          {voiceUrl && (
            <>
              <p className="mt-4 text-base font-semibold text-slate-700">내 발표 다시 듣기</p>
              {/* 녹음은 이 화면을 떠나면 사라져요 (저장하지 않아요) */}
              <audio controls src={voiceUrl} className="mt-2 w-full" />
            </>
          )}
        </section>
        {notice && (
          <div role="alert" className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-base text-amber-900">
            {notice}
            {!result && transcript && (
              <button type="button" onClick={() => void review(transcript)} className={`mt-2 w-full ${SECONDARY_BUTTON}`}>
                다시 검수하기
              </button>
            )}
          </div>
        )}
        {result && result.cards.length === 0 && (
          <p className="mt-4 rounded-2xl bg-brand-50 px-4 py-3 text-lg text-brand-900">고칠 문장이 없어요. 뜻이 잘 전해졌어요!</p>
        )}
        {result && result.cards.length > 0 && (
          <>
            <h2 className="mt-6 text-xl font-bold">고쳐 볼 문장</h2>
            <p className="mt-1 text-base text-slate-600">듣고 따라 말해 보세요. ☆을 누르면 단어장에 담겨요.</p>
            <ul className="mt-3 flex flex-col gap-3">
              {result.cards.map((card, i) => (
                <ReviewCardView key={i} card={card} chapterId={chapterId} topicLabel={topicLabel} serverStt={serverStt} canListen={voice === "ok"} />
              ))}
            </ul>
          </>
        )}
        {result && result.missing.length > 0 && (
          <details className="mt-4 rounded-2xl border border-brand-100 bg-white px-4 py-3">
            <summary className="min-h-12 cursor-pointer content-center text-base font-semibold text-slate-700">
              말하지 않은 원고 문장 {result.missing.length}개
            </summary>
            <ul className="mt-2 flex flex-col gap-3">
              {result.missing.map((m, i) => (
                <li key={i} className="border-t border-brand-100 pt-3">
                  <JaRuby segments={m.view.ruby} className="text-lg" />
                  <p className="text-base text-slate-600">{m.view.pron}</p>
                  <p className="text-base text-slate-700">{m.ko}</p>
                </li>
              ))}
            </ul>
          </details>
        )}
        {transcript && (
          <details className="mt-3 rounded-2xl border border-brand-100 bg-white px-4 py-3">
            <summary className="min-h-12 cursor-pointer content-center text-base font-semibold text-slate-700">내가 한 발표 (받아쓴 글)</summary>
            <p lang="ja" className="mt-2 text-base leading-relaxed text-slate-700">
              {transcript}
            </p>
          </details>
        )}
        <div className="sticky bottom-[var(--nav-h)] -mx-4 mt-6 flex flex-col gap-2 border-t border-brand-100 bg-background px-4 pt-3 pb-[max(0.75rem,var(--bar-safe))]">
          {nextAction}
          {!tripPerson && (
            <button type="button" onClick={() => { setResult(null); setTranscript(""); setNotice(null); setPhase("ready"); }} className={`w-full ${SECONDARY_BUTTON}`}>
              다시 발표하기
            </button>
          )}
        </div>
      </>
    );
  }

  /* ---------------- 녹음 발표 (준비·녹음·처리 중) ---------------- */
  const recording = phase === "recording";
  const working = phase === "transcribing" || phase === "reviewing";
  return (
    <>
      {header}
      {scene}
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-base font-semibold text-slate-700">원고 {items.length}문장</p>
        <button
          type="button"
          onClick={() => setShowScript((v) => !v)}
          className={`min-h-12 rounded-2xl border border-brand-200 bg-white px-4 text-base font-semibold text-brand-900 ${FOCUS_RING}`}
        >
          {showScript ? "원고 숨기기" : "원고 보기"}
        </button>
      </div>
      {showScript ? (
        <ol className="mt-2 flex flex-col gap-3 rounded-3xl bg-white px-5 py-4 shadow-card">
          {items.map((item, i) => (
            <li key={item.id} className="border-t border-brand-100 pt-3 first:border-t-0 first:pt-0">
              <span className="text-sm font-bold text-slate-400">{i + 1}</span>
              <JaRuby segments={item.ruby} className="text-lg" />
              <p className="text-base text-slate-600">{item.meaning_ko}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 rounded-3xl bg-white px-5 py-8 text-center text-lg text-slate-600 shadow-card">
          원고를 숨겼어요. 외운 대로 발표해 보세요.
        </p>
      )}
      {notice && (
        <p role="alert" className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-base text-amber-900">
          {notice}
        </p>
      )}
      <div className="sticky bottom-[var(--nav-h)] -mx-4 mt-6 border-t border-brand-100 bg-background px-4 pt-3 pb-[max(0.75rem,var(--bar-safe))]">
        <p className="mb-2 text-center text-base text-slate-700" role="status">
          {recording
            ? `녹음 중 ${clock(elapsed)} · 다 하면 [발표 끝]`
            : phase === "transcribing"
              ? "발표를 글자로 바꾸는 중… (조금 걸려요)"
              : phase === "reviewing"
                ? "문장을 하나씩 살펴보는 중… (30초쯤 걸려요)"
                : "준비되면 [발표 시작]을 누르고 일본어로 발표해 주세요"}
        </p>
        {recording ? (
          <div className="grid grid-cols-[1fr_2fr] gap-2">
            <button type="button" onClick={() => sessionRef.current?.cancel()} className={SECONDARY_BUTTON}>
              취소
            </button>
            <button type="button" onClick={() => sessionRef.current?.stop()} className={`${PRIMARY_BUTTON} bg-violet-600 active:bg-violet-700`}>
              ■ 발표 끝
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => void startPresenting()} disabled={working} className={`w-full ${PRIMARY_BUTTON}`}>
            {working ? "잠시만 기다려 주세요…" : "🎤 발표 시작"}
          </button>
        )}
      </div>
    </>
  );
}

/* ---------------- 고친 문장 카드 ---------------- */

type FollowState = { phase: "idle" | "listening" | "checking" } | { phase: "done"; ratio: number; pass: boolean; heard: string };

function ReviewCardView({
  card,
  chapterId,
  topicLabel,
  serverStt,
  canListen,
}: {
  card: ReviewCard;
  chapterId: string;
  topicLabel: string;
  serverStt: boolean;
  canListen: boolean;
}) {
  const [follow, setFollow] = useState<FollowState>({ phase: "idle" });
  const stopRef = useRef<(() => void) | null>(null);

  /** 따라 말하기: 서버 음성 인식이 있으면 녹음(다시 누르면 끝), 없으면 브라우저 인식으로 한 번 듣는다 */
  async function followAlong() {
    if (follow.phase === "listening") {
      stopRef.current?.();
      return;
    }
    stopSpeaking();
    setFollow({ phase: "listening" });
    let candidates: string[] | null = null;
    try {
      if (serverStt && canRecord()) {
        const session = await startRecording();
        stopRef.current = session.stop;
        const blob = await session.result;
        stopRef.current = null;
        if (blob) {
          setFollow({ phase: "checking" });
          const form = new FormData();
          form.append("file", blob, fileNameFor(blob));
          form.append("chapter_id", chapterId);
          const res = await fetch("/api/transcribe", { method: "POST", body: form });
          const data = (await res.json().catch(() => null)) as { text?: string } | null;
          if (res.ok && data?.text?.trim()) candidates = [data.text.trim()];
        }
      } else if (canRecognize()) {
        const session = listenOnce();
        stopRef.current = session.stop;
        const outcome = await session.result;
        stopRef.current = null;
        if (outcome.ok) candidates = outcome.candidates;
      }
      if (!candidates) {
        setFollow({ phase: "idle" });
        return;
      }
      setFollow({ phase: "checking" });
      const result = (await postJson("/api/speak/check", { target_ja: card.ja, candidates })) as { ratio: number; pass: boolean; heard: string };
      setFollow({ phase: "done", ...result });
    } catch {
      setFollow({ phase: "idle" });
    }
  }

  return (
    <li className="rounded-3xl bg-white px-5 py-4 shadow-card">
      <p className="text-sm font-bold text-slate-500">내가 말한 문장</p>
      <JaRuby segments={card.saidView.ruby} className="text-base text-slate-600" />
      <p className="mt-3 text-sm font-bold text-violet-700">{card.kind === "fix" ? "고친 문장" : "원고 문장"}</p>
      <JaRuby segments={card.view.ruby} className="text-xl font-bold text-slate-900" />
      <p className="text-base text-slate-600">{card.view.pron}</p>
      <p className="text-base text-slate-800">{card.ko}</p>
      {card.note && <p className="mt-2 rounded-2xl bg-violet-50 px-3 py-2 text-base text-violet-900">{card.note}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => speakJa(card.ja, card.view.ruby)} disabled={!canListen} className={`flex-1 ${SECONDARY_BUTTON}`}>
          듣기
        </button>
        <button
          type="button"
          onClick={() => void followAlong()}
          disabled={follow.phase === "checking"}
          className={`flex-1 ${follow.phase === "listening" ? `${PRIMARY_BUTTON} bg-violet-600` : SECONDARY_BUTTON}`}
        >
          {follow.phase === "listening" ? "■ 다 했어요" : follow.phase === "checking" ? "확인 중…" : "따라 말하기"}
        </button>
        <SaveWordButton word={{ ja: card.ja, ko: card.ko, display: card.view, source: "correction", from: `발표 · ${topicLabel}` }} compact />
      </div>
      {follow.phase === "done" && (
        <p role="status" className={`mt-2 rounded-2xl px-3 py-2 text-base ${follow.pass ? "bg-brand-50 text-brand-900" : "bg-amber-50 text-amber-900"}`}>
          {follow.pass ? `잘했어요! ${Math.round(follow.ratio * 100)}% 맞았어요.` : `${Math.round(follow.ratio * 100)}% 맞았어요. 한 번 더 해 볼까요? (들린 말: ${follow.heard})`}
        </p>
      )}
    </li>
  );
}

