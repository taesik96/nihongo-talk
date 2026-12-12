"use client";

import Link from "next/link";
import { saveTalkSession } from "@/lib/records";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import JaRuby from "@/components/JaRuby";
import SaveWordButton from "@/components/SaveWordButton";
import { gain, josa, readHeaven, recordTripContact, recordTripInvite, recordTripMeet, tripStepOf } from "@/lib/heaven";
import { useBooleanPref, useChoicePref } from "@/lib/prefs";
import { recordActivity, saveProgress } from "@/lib/progress";
import { getMyUserId } from "@/lib/supabase/browser";
import type { JaDisplay, RubySegment } from "@/lib/ruby";
import { SPEAK_PASS_RATIO, TALK_RECENT_MESSAGES, TALK_TURNS_BEFORE_FINISH } from "@/lib/settings";
import { SPEECH_RATE_KEY, SPEECH_RATES, speakJa, speakJaQueued, stopSpeaking, useJapaneseVoice, useSpeaking, type SpeechRate } from "@/lib/speech";
import { HELP_LINES } from "@/lib/survival";
import { addRetry } from "@/lib/retry";
import { canRecord, fileNameFor, RecordError, startRecording, type RecordFailure } from "@/lib/recorder";
import { canRecognize, listenUntilStopped, type ListenFailure, type ListenLang } from "@/lib/speech-recognition";
import TripTalkScene from "@/components/trip/TripTalkScene";
import { findTripPerson, SPEECH_TOPICS, TRIP_STAGE_NOTE, tripHref, tripStageOfChapter, type TripPerson, type TripStage } from "@/lib/trip";
import { FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON, TEXT_INPUT } from "@/lib/ui";

// AI 대화 화면 (레슨 ③). AI 호출은 서버(/api/talk, /api/talk/check)에서만 한다.
// 대화 내용은 이 화면에만 있고 저장하지 않는다 (저장은 Step 5부터).
// 일본어는 모두 후리가나를 달고, 아래에 한글 발음과 뜻을 보여 준다 (2026-11-23 관리자 원칙).
// 2026-11-29 관리자 요청으로 맥스AI(AI 영어 회화 앱)를 본떠 바꿨다:
//  - 아래 가운데 큰 마이크, 왼쪽 [한국어], 오른쪽 [글자] 버튼
//  - 말하면 바로 보내고, 내 말 아래에 교정 카드(내가 말한 문장 / 고친 문장 / AI 피드백)
//  - "이렇게 대답해 보세요!" 힌트 카드, 위쪽 대화 목표(장면) 진행 막대, 보라색 포인트
//  - 한국어로 말하면 일본어로 옮겨 보내고, 그 일본어를 카드로 보여 준다

type Sentence = { ja: string; reading: string; ko: string };

type AiReply = {
  /** AI가 이번에 할 일 (화면에는 보이지 않는다) */
  plan_ko: string;
  reply_ja: string;
  reading: string;
  reply_ko: string;
  /** 답 예시 2개 */
  hints: { a: Sentence; b: Sentence };
  /** 지금 장면 번호 (진행 막대) */
  step: number;
  /** 대화 목표의 결과가 나와서 대화가 끝났으면 true */
  done: boolean;
  /** done일 때 상대가 부탁·권유를 받아들였는지 (전도 거리의 설득 반응에서 쓴다) */
  outcome: "none" | "accept" | "refuse";
};

/** 서버가 붙여 주는 후리가나·한글 발음 */
type AiDisplay = { reply: JaDisplay; a: JaDisplay; b: JaDisplay };

type Correction = { corrected: string; reason_ko: string };

type AiMessage = { id: number; role: "ai"; reply: AiReply; display: AiDisplay };

/** 지금 시각 (이벤트 처리에서만 부른다) */
function nowMs(): number {
  return Date.now();
}

type UserMessage = {
  id: number;
  role: "user";
  /** 내가 말한(적은) 그대로 */
  text: string;
  /**
   * AI에게 보내는 말. 고친 문장(한국어면 일본어로 옮긴 문장)이 있으면 그것을 보낸다.
   * 음성 인식이 잘못 들은 말을 그대로 보내면 AI가 "잘 모르겠어요"라고만 했다 (2026-11-29).
   */
  aiText: string;
  /** 한국어로 말했는지 */
  korean: boolean;
  display: JaDisplay | null;
  ko: string;
  correction: Correction | null;
  correctionDisplay: JaDisplay | null;
  /** 확인 중 / 끝 / 확인 실패 */
  status: "checking" | "done" | "failed";
  /** 고친 문장 따라 말하기 결과 */
  practice: { ratio: number } | null;
  /** 내 목소리 다시 듣기 (2026-12-01): 녹음해서 보낸 말이면 이 화면에만 있는 소리 주소. 저장하지 않는다 */
  voiceUrl?: string;
  /**
   * say: 상대에게 한 말 / ask: "~는 일본어로 뭐야?" 같은 한국어 질문 (2026-11-29 관리자 결정).
   * ask는 상대에게 보내지 않고 선생님 카드로 일본어를 알려 준다. AI에게 보내는 대화 기록에서도 뺀다.
   */
  kind: "say" | "ask";
  /**
   * 상대에게 보냈는지 (2026-11-29 관리자 요청: 교정된 말은 고친 문장으로 다시 말해서 보낼 수 있게).
   *  - sent: 상대에게 보냄
   *  - held: 고칠 곳이 있어 아직 안 보냄. [고친 문장으로 말하고 보내기] 또는 [그냥 보내기]를 기다린다
   *  - resent: 고친 문장을 다시 말해 따로 보냈다 (이 말 자체는 보내지 않음)
   */
  delivery: "sent" | "held" | "resent";
  /** 힌트·첫 문장·고친 문장 따라 말하기로 보낸 말 (혼자 만든 말이 아님). 내 기록의 "혼자 말한 비율"에 쓴다 (Step 8) */
  aided?: boolean;
};

/** 마무리 학습 리포트 (요약은 내 기록 talk_sessions에 한 번 저장한다, Step 8) */
type Report =
  | { status: "loading" }
  | { status: "failed"; message: string }
  | { status: "done"; summary: string[]; goodIds: number[]; tip: string };

const SPEED_LABEL: Record<SpeechRate, string> = { "0.75": "느리게", "0.9": "보통", "1.1": "빠르게" };

type Message = AiMessage | UserMessage;

/** persuade: 전도 거리에서 처음엔 망설이다 설득되면 수락 (2026-11-30) */
type Reaction = "accept" | "refuse" | "persuade";

/** 전도 거리에서 이 대화를 마친 결과 (마친 화면에서 다음 단계를 보여 준다) */
type TripResult = { stage: TripStage; accepted: boolean };

type Props = {
  chapterId: string;
  /**
   * 서버 음성 인식(OpenAI gpt-transcribe)을 쓸 수 있는지 (.env.local에 OPENAI_API_KEY가 있으면 true).
   * true면 한국어·일본어를 섞어 말해도 알아듣고 [한국어] 버튼이 없다. false면 브라우저 음성 인식을 쓴다.
   */
  serverStt: boolean;
  chapterTitle: string;
  backHref: string;
  backLabel: string;
  scenario: {
    description_ko: string;
    learner_role: string;
    ai_role: string;
    first_speaker: "ai" | "user";
    has_reactions: boolean;
    /** 장면 수 (진행 막대). 0이면 막대를 숨긴다. */
    steps_total: number;
  };
  /** 내가 먼저 말하는 상황극의 첫 문장 */
  opening: { ja: string; ko: string; display: JaDisplay } | null;
  /** 상대 글자 동그라미 (MATE 캐릭터는 자기 글자와 색, 챕터는 "日") */
  aiBadge?: AiBadge;
  /** MATE 자유 대화면 캐릭터 id (대화 기억을 저장한다, Step 5) */
  mateId?: string;
  /** 대화 기억을 저장할 수 있는지 (Supabase가 연결되어 있으면 true) */
  memoryEnabled?: boolean;
};

/** 상대 글자 동그라미 (아바타 없음 원칙: 그림 대신 글자) */
export type AiBadge = { letter: string; className: string };
const DEFAULT_BADGE: AiBadge = { letter: "日", className: "bg-brand-100 text-brand-800" };

function LetterCircle({ badge }: { badge: AiBadge }) {
  return (
    <span
      aria-hidden="true"
      lang="ja"
      className={`flex size-10 shrink-0 items-center justify-center rounded-full text-lg font-bold ${badge.className}`}
    >
      {badge.letter}
    </span>
  );
}

/**
 * 따라 말하기 목표.
 *  - send: 힌트나 첫 문장. 맞게 말하면 그 문장을 내 답으로 보낸다.
 *  - practice: 교정 카드의 고친 문장. 맞게 말하면 연습 성공만 표시한다 (보내지 않는다).
 */
type FollowTarget = {
  ja: string;
  ko: string;
  display: JaDisplay | null;
  label: string;
  mode: "send" | "practice";
  messageId?: number;
};

/** 마이크 상태: 쉼 / 듣는 중 / 따라 말하기 판정 중 */
/** 마이크 상태: 쉼 / 듣는 중(녹음 중) / 서버가 글자로 바꾸는 중 / 따라 말하기 판정 중 */
type MicPhase = "idle" | "listening" | "transcribing" | "checking";

const FAILURE_MESSAGE: Record<ListenFailure, string> = {
  "not-supported":
    "이 브라우저에서는 말하기(음성 인식)를 쓸 수 없어요. 크롬이나 사파리로 열어 주세요. 글자로 적어도 돼요.",
  "not-allowed":
    "마이크 사용이 막혀 있어요. 브라우저 설정에서 이 사이트의 마이크를 허용해 주세요. 글자로 적어도 돼요.",
  "no-speech": "소리가 들리지 않았어요. 마이크 버튼을 누른 뒤 소리 내어 말해 주세요.",
  "no-mic": "마이크를 찾지 못했어요. 마이크가 연결되어 있는지 확인해 주세요.",
  network: "인터넷 연결이 불안정해서 알아듣지 못했어요. 잠시 뒤 다시 해 주세요.",
  aborted: "말하기를 멈췄어요.",
  other: "알아듣지 못했어요. 다시 해 주세요.",
};

const PASS_PERCENT = Math.round(SPEAK_PASS_RATIO * 100);
const HANGUL = /[가-힣]/;

function subscribeNothing() {
  return () => {};
}

/**
 * MATE 대화 기억: 상대와 주고받은 말을 서버에 보내 짧은 요약으로 저장한다 (Step 5, 2026-11-29).
 * 내 말이 2번 넘게 오가야 보내고, 지난번 보낸 뒤로 새 말이 없으면 보내지 않는다.
 * 화면을 떠날 때도 보낼 수 있게 keepalive를 쓴다. 실패해도 대화에는 영향이 없다.
 */
function saveMateMemory(mateId: string, messages: Message[], savedTurns: { current: number }, keepalive: boolean) {
  const dialogue = messages.filter((m) => m.role === "ai" || (m.kind === "say" && m.delivery === "sent"));
  const turns = dialogue.filter((m) => m.role === "user").length;
  if (turns < 2 || turns === savedTurns.current) return;
  savedTurns.current = turns;
  const lines = dialogue.slice(-60).map((m) => ({
    role: m.role,
    text: (m.role === "ai" ? m.reply.reply_ja : m.aiText).slice(0, 300),
  }));
  void fetch("/api/mate/memory", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mate_id: mateId, lines }),
    keepalive,
  }).catch(() => {});
}

/** 연결이 끊기거나 서버가 잠시 실패했을 때 (한 번 다시 해 볼 만한 실패) */
class RetryableError extends Error {}

const NETWORK_MESSAGE = "인터넷 연결이 잠깐 끊겼어요. 다시 보내 주세요.";

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** 오류 응답의 한국어 문구 */
function errorMessageOf(data: unknown): string {
  return data && typeof data === "object" && "error" in data && typeof data.error === "string"
    ? data.error
    : "잠시 문제가 생겼어요. 다시 시도해 주세요.";
}

/**
 * JSON을 보내고 받는다. 연결이 끊기거나(Failed to fetch) 서버가 잠시 실패(502~504)하면 한 번만 자동으로 다시 한다 (2026-12-13).
 */
async function postJson(url: string, body: unknown): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data: unknown = await res.json().catch(() => null);
      if (res.ok) return data;
      if (res.status >= 502 && res.status <= 504) throw new RetryableError(errorMessageOf(data));
      throw new Error(errorMessageOf(data));
    } catch (error) {
      const retryable = error instanceof TypeError || error instanceof RetryableError;
      if (!retryable) throw error;
      if (attempt >= 2) throw new Error(error instanceof TypeError ? NETWORK_MESSAGE : error.message);
      await wait(700);
    }
  }
}

type TalkEvent =
  | { type: "text"; reply_ja: string }
  | { type: "speak"; text: string }
  | { type: "reset" }
  | { type: "done"; reply: AiReply; display: AiDisplay; ms: number }
  | { type: "error"; error: string; status?: number };

/**
 * 상대 답(/api/talk)을 스트리밍으로 받는다 (2026-12-13). 줄마다 온 소식(text·speak·reset)을 onEvent로 알리고 마지막 답을 돌려준다.
 * 연결이 끊기거나 서버가 잠시 실패하면 한 번만 자동으로 다시 한다 (먼저 보여 준 것은 reset으로 지운다).
 */
async function streamTalk(
  body: unknown,
  onEvent: (event: TalkEvent) => void,
  signal: AbortSignal,
): Promise<{ reply: AiReply; display: AiDisplay }> {
  for (let attempt = 1; ; attempt++) {
    let shown = false;
    try {
      const res = await fetch("/api/talk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal,
      });
      if (!res.ok || !res.body || !(res.headers.get("content-type") ?? "").includes("ndjson")) {
        const data: unknown = await res.json().catch(() => null);
        if (res.status >= 502 && res.status <= 504) throw new RetryableError(errorMessageOf(data));
        throw new Error(errorMessageOf(data));
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (value) buffer += decoder.decode(value, { stream: true });
        let newline: number;
        while ((newline = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, newline).trim();
          buffer = buffer.slice(newline + 1);
          if (!line) continue;
          const event = JSON.parse(line) as TalkEvent;
          if (event.type === "done") return { reply: event.reply, display: event.display };
          if (event.type === "error") {
            if (event.status && event.status >= 502) throw new RetryableError(event.error);
            throw new Error(event.error);
          }
          shown = true;
          onEvent(event);
        }
        if (done) break;
      }
      throw new RetryableError(NETWORK_MESSAGE); // 끝(done)을 받기 전에 끊겼다
    } catch (error) {
      if (signal.aborted) throw error;
      const retryable = error instanceof TypeError || error instanceof RetryableError;
      if (!retryable) throw error;
      if (shown) onEvent({ type: "reset" });
      if (attempt >= 2) throw new Error(error instanceof TypeError ? NETWORK_MESSAGE : error.message);
      await wait(700);
    }
  }
}

/** 시작해 둔 상대 답 요청. 열기(open) 전에 온 소식은 모아 두었다가 열 때 한꺼번에 보여 준다 */
type TalkHandle = {
  promise: Promise<{ reply: AiReply; display: AiDisplay }>;
  open: () => void;
  abort: () => void;
  /** 받은 문장을 읽어 주기 시작했는지 */
  spoke: boolean;
};

/* ---------------- 작은 그림(아이콘) ---------------- */

function Icon({ children, className = "size-6" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}
const ArrowLeftIcon = () => (
  <Icon className="size-7">
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Icon>
);
const SettingsIcon = () => (
  <Icon className="size-7">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Icon>
);
const MicIcon = ({ className = "size-9" }: { className?: string }) => (
  <Icon className={className}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </Icon>
);
const StopIcon = () => (
  <Icon className="size-8">
    <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
  </Icon>
);
const KeyboardIcon = () => (
  <Icon>
    <rect x="2.5" y="6" width="19" height="12" rx="2" />
    <path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7.5 14h9" />
  </Icon>
);
const SpeakerIcon = () => (
  <Icon className="size-5">
    <path d="M4 10v4h4l5 4V6L8 10H4z" />
    <path d="M16.5 8.5a5 5 0 0 1 0 7" />
  </Icon>
);
const TranslateIcon = () => (
  <Icon className="size-5">
    <path d="M4 5h8M8 3v2M6 5c0 4 2.5 7 6 8M10 5c-.5 3.5-3 6.5-6 7.5" />
    <path d="M13 21l4-9 4 9M14.5 18h5" />
  </Icon>
);
const BulbIcon = () => (
  <Icon className="size-5">
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
  </Icon>
);
const CheckIcon = () => (
  <Icon className="size-5">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
);
const RetryIcon = () => (
  <Icon>
    <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5" />
  </Icon>
);
const CloseIcon = () => (
  <Icon>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

/* ---------------- 작은 조각 ---------------- */

/** 후리가나 단 일본어 + (켜져 있으면) 한글 발음 + 뜻 */
function JaBlock({
  display,
  fallback,
  ko,
  showPron,
  // 2026-11-30 관리자: 대화 화면은 글씨가 커서 한 번 주고받을 때마다 스크롤해야 했다. 일본어 18px, 발음·뜻 16px로 한 단계 줄였다.
  size = "text-base",
}: {
  display: JaDisplay | null;
  fallback: string;
  ko?: string;
  showPron: boolean;
  size?: string;
}) {
  return (
    <>
      <p className={`font-bold ${size}`}>
        {display ? <JaRuby segments={display.ruby} /> : <span lang="ja" className="break-words">{fallback}</span>}
      </p>
      {showPron && display?.pron && <p className="mt-0.5 text-sm">{display.pron}</p>}
      {ko && <p className="mt-0.5 text-sm text-slate-600">{ko}</p>}
    </>
  );
}

/** 카드 안의 작은 제목표 */
function Chip({ tone, children }: { tone: "dark" | "violet"; children: ReactNode }) {
  return (
    <span
      className={`inline-block rounded-lg px-2 py-0.5 text-sm font-bold ${
        tone === "dark" ? "bg-brand-900 text-white" : "bg-brand-600 text-white"
      }`}
    >
      {children}
    </span>
  );
}

/** 말풍선 아래의 작은 버튼 (아이콘 + 글자, 높이 48px 이상) */
function PillButton({
  icon,
  label,
  pressed,
  disabled,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`flex min-h-12 items-center gap-1 rounded-full border px-3 text-sm font-semibold disabled:text-slate-400 ${FOCUS_RING} ${
        pressed
          ? "border-brand-600 bg-brand-600 text-white"
          : "border-brand-200 bg-white text-slate-800 active:bg-brand-50"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function ToggleButton({ label, on, onChange }: { label: string; on: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={`flex min-h-12 items-center justify-center rounded-xl border px-3 text-base font-semibold ${FOCUS_RING} ${
        on ? "border-brand-600 bg-brand-600 text-white" : "border-brand-200 bg-white text-slate-600"
      }`}
    >
      {label} {on ? "켜짐" : "꺼짐"}
    </button>
  );
}

/* ---------------- 화면 ---------------- */

// 링크나 전도 거리 [말 걸기]로 들어올 때마다 새 대화로 시작한다 (2026-11-30 관리자: 가토 씨와 대화를 마치고
// 야마모토 씨에게 말을 걸었는데 가토 씨 대화의 "대화를 마쳤어요"가 그대로 나왔다).
// Next.js(cacheComponents)는 다녀간 화면의 상태를 그대로 되살리는데, bfcacheId를 key로 주면
// 새로 들어올 때는 처음부터, 뒤로 가기로 돌아올 때만 하던 대화가 남는다 (use-router.md bfcacheId).
export default function TalkClient(props: Props) {
  const { bfcacheId } = useRouter();
  return <TalkSession key={bfcacheId} {...props} />;
}

function TalkSession({
  chapterId,
  serverStt,
  chapterTitle,
  backHref,
  backLabel,
  scenario,
  opening,
  aiBadge = DEFAULT_BADGE,
  mateId,
  memoryEnabled = false,
}: Props) {
  const recognitionSupported = useSyncExternalStore(subscribeNothing, serverStt ? canRecord : canRecognize, () => null);
  const typedOnly = recognitionSupported === false;
  const voice = useJapaneseVoice();
  const [showPron, setShowPron] = useBooleanPref("nt_talk_pron", true);
  const [autoListen, setAutoListen] = useBooleanPref("nt_talk_autoplay", true);
  // 듣기 연습 (2026-12-04 관리자: 듣고 알아듣는 연습). 켜면 상대 말의 글자를 가려 두고 [자막 보기]로 연다
  const [listenMode, setListenMode] = useBooleanPref("nt_talk_listen", false);
  const [revealed, setRevealed] = useState<number[]>([]);

  // 전도 여행 데모 (2026-11-30): /trip에서 사람을 눌러 들어오면 ?trip=사람&reaction=수락/거절이 붙는다.
  // 상대 반응은 그 사람의 성격으로 이미 정해져 있어서 고르지 않고, 대화 목표를 이루면 결과를 천국의 집에 기록한다.
  const search = useSyncExternalStore(subscribeNothing, () => window.location.search, () => "");
  const searchParams = new URLSearchParams(search);
  const tripPerson = mateId ? null : findTripPerson(searchParams.get("trip"));
  const reactionParam = searchParams.get("reaction");
  const tripReaction: Reaction = reactionParam === "refuse" ? "refuse" : reactionParam === "persuade" ? "persuade" : "accept";
  // 거절·망설임 이유 (2026-12-01 관리자: 다양한 거절을 듣게). 서버가 목록에 있는 것만 쓴다
  const tripReason = tripPerson ? searchParams.get("reason") : null;
  /** 전도 거리의 어느 단계 대화인지 (첫 만남, 유월절 이야기(초대), 라인 교환) */
  const tripStage = tripPerson ? tripStageOfChapter(chapterId) : null;
  const [tripResult, setTripResult] = useState<TripResult | null>(null);
  const back = tripPerson ? { href: "/trip", label: "전도 거리" } : { href: backHref, label: backLabel };
  const [stage, setStage] = useState<"intro" | "talk" | "finished">("intro");
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [waiting, setWaiting] = useState(false);
  /** AI 호출이 실패했을 때 다시 보낼 내용 */
  // 스트리밍으로 먼저 받은 상대 말 (다 받기 전에 보여 준다, 2026-12-13)
  const [streamText, setStreamText] = useState<string | null>(null);
  const [failedSend, setFailedSend] = useState<{ text: string; history: Message[]; original?: string } | null>(null);
  const [speechRate, setSpeechRate] = useChoicePref<SpeechRate>(SPEECH_RATE_KEY, SPEECH_RATES, "0.9");
  const speaking = useSpeaking();
  const [report, setReport] = useState<Report | null>(null);
  const sessionSavedRef = useRef(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [openKo, setOpenKo] = useState<number[]>([]);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [follow, setFollow] = useState<FollowTarget | null>(null);
  const [followResult, setFollowResult] = useState<{ ratio: number; heard: string } | null>(null);
  const [mic, setMic] = useState<MicPhase>("idle");
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  /** 한국어로 말하기: 한국어로 듣고 일본어로 옮겨 보낸다 (2026-11-29 관리자 요청) */
  const [koreanMode, setKoreanMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const nextId = useRef(1);
  /** 지금 듣는(녹음하는) 것을 끝내거나 취소하는 함수 */
  const captureRef = useRef<{ stop: () => void; cancel: () => void } | null>(null);
  /** [다시]를 눌렀다: 취소한 뒤 바로 다시 듣는다 */
  const restartRef = useRef(false);
  /** 방금 녹음한 내 목소리 (다음에 만드는 내 말풍선에 붙인다). 화면을 떠나면 모두 버린다 */
  const lastVoiceRef = useRef<{ url: string; at: number } | null>(null);
  const voiceUrlsRef = useRef<string[]>([]);
  useEffect(() => {
    const urls = voiceUrlsRef.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, []);
  /** 20초 안에 녹음한 목소리가 있으면 꺼내 준다 (한 번만) */
  function takeVoice(): string | undefined {
    const voice = lastVoiceRef.current;
    lastVoiceRef.current = null;
    return voice && nowMs() - voice.at < 20_000 ? voice.url : undefined;
  }
  const bottomRef = useRef<HTMLDivElement>(null);
  /** 대화 기억: 화면을 떠날 때 보낼 최신 대화와, 지난번 보낸 내 말 수 */
  const messagesRef = useRef<Message[]>([]);
  const memorySavedTurns = useRef(0);

  /** 상대에게 한 말 수 (한국어 질문은 세지 않는다) */
  const userTurns = messages.filter((m) => m.role === "user" && m.kind === "say").length;
  const lastAi = [...messages].reverse().find((m): m is AiMessage => m.role === "ai");
  /** AI가 대화 목표의 결과가 나왔다고 알렸다 */
  const goalReached = lastAi?.reply.done === true;
  const canFinish = goalReached || userTurns >= TALK_TURNS_BEFORE_FINISH;
  const checkingUser = messages.some((m) => m.role === "user" && m.status === "checking");
  const busy = waiting || checkingUser || mic !== "idle";
  const typedMode = typedOnly || typing;
  const stepsTotal = scenario.steps_total;
  const currentStep = goalReached
    ? stepsTotal
    : Math.min(stepsTotal, Math.max(0, ...messages.map((m) => (m.role === "ai" ? m.reply.step : 0))));

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // MATE: 화면을 떠나거나 앱을 닫을 때 대화 기억을 저장한다 (Step 5).
  useEffect(() => {
    if (!mateId || !memoryEnabled) return;
    const savedTurns = memorySavedTurns;
    // 처음 온 사람도 대화 전에 로그인(익명 사용자) 쿠키가 생기게 한다. 없으면 기억 저장 API가 이 사람을 모른다.
    void getMyUserId();
    const onHide = () => saveMateMemory(mateId, messagesRef.current, savedTurns, true);
    // 휴대폰은 다른 앱으로 넘어갈 때(화면이 가려질 때) 저장해야 놓치지 않는다. 그대로 꺼지면 pagehide가 오지 않기도 한다.
    const onVisibility = () => {
      if (document.visibilityState === "hidden") onHide();
    };
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVisibility);
      onHide();
    };
  }, [mateId, memoryEnabled]);

  // 화면을 떠나면 듣기와 읽어 주기를 멈춘다.
  useEffect(
    () => () => {
      captureRef.current?.cancel();
      stopSpeaking();
    },
    [],
  );

  // 새 말, 힌트, 안내가 나오면 아래 버튼 띠에 가리지 않게 맨 아래로 옮긴다.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages, waiting, hintsOpen, follow, followResult, mic, notice, failedSend, typing]);

  function newId() {
    return nextId.current++;
  }

  function resetInput() {
    setHintsOpen(false);
    setFollow(null);
    setFollowResult(null);
    setMic("idle");
    setTyped("");
  }

  /** /api/talk에 보낼 내용. history는 이번 말을 넣기 전까지의 대화다. */
  function talkBody(text: string, history: Message[], chosen: Reaction | null, original?: string) {
    // 한국어 질문(선생님 카드)은 상대와 나눈 말이 아니라서 대화 기록에서 뺀다.
    const dialogue = history.filter((m) => m.role === "ai" || (m.kind === "say" && m.delivery === "sent"));
    const recent = dialogue.slice(-TALK_RECENT_MESSAGES).map((m) => ({
      role: m.role,
      text: (m.role === "ai" ? m.reply.reply_ja : m.aiText).slice(0, 300),
    }));
    return {
      chapter_id: chapterId,
      reaction: chosen,
      ...(tripReason ? { reason: tripReason.slice(0, 30) } : {}),
      recent_messages: recent,
      user_text: text,
      // 내가 실제로 한 말 (고친 문장을 보낼 때만). 자연스러울 때만 상대가 메아리처럼 바르게 되받아 말한다.
      ...(original && original !== text ? { user_original: original.slice(0, 200) } : {}),
    };
  }

  /**
   * 상대 답 요청을 시작한다. live가 아니면 열(open) 때까지 화면에 보이지 않는다.
   * (내 말 확인과 상대 답을 함께 보내 두었다가, 고칠 곳이 없을 때만 연다. 2026-12-13)
   */
  function startTalk(body: unknown, live: boolean): TalkHandle {
    const controller = new AbortController();
    const queue: TalkEvent[] = [];
    let isOpen = live;
    const speak = autoListen;
    const handle: TalkHandle = {
      promise: Promise.resolve(null as never),
      open: () => {
        isOpen = true;
        for (const event of queue.splice(0)) apply(event);
      },
      abort: () => controller.abort(),
      spoke: false,
    };
    function apply(event: TalkEvent) {
      if (event.type === "text") {
        setStreamText(event.reply_ja);
      } else if (event.type === "speak") {
        // 문장이 끝날 때마다 읽는다. 첫 문장은 앞의 소리를 끊고, 다음 문장은 이어서 읽는다.
        if (speak) speakJaQueued(event.text, !handle.spoke);
        if (speak) handle.spoke = true;
      } else if (event.type === "reset") {
        if (handle.spoke) stopSpeaking();
        handle.spoke = false;
        setStreamText(null);
      }
    }
    handle.promise = streamTalk(body, (event) => (isOpen ? apply(event) : queue.push(event)), controller.signal);
    handle.promise.catch(() => {}); // 버린 요청의 실패는 화면에 알리지 않는다
    return handle;
  }

  /** AI에게 보낸다. history는 이번 말을 넣기 전까지의 대화다. pre는 미리 시작해 둔 같은 요청. */
  async function requestReply(text: string, history: Message[], chosen: Reaction | null, original?: string, pre?: TalkHandle) {
    setWaiting(true);
    setFailedSend(null);
    setNotice(null);
    const handle = pre ?? startTalk(talkBody(text, history, chosen, original), true);
    handle.open();
    try {
      const { reply, display } = await handle.promise;
      setStreamText(null);
      setMessages((current) => [...current, { id: newId(), role: "ai", reply, display }]);
      // 오늘 대화에서 보낸 말 수, 챕터 대화 목표를 이뤘는지 저장한다 (Step 5).
      if (text) recordActivity("talk");
      if (reply.done && !mateId) {
        void saveProgress(chapterId, { talk_done: true });
        gain("goal"); // 천국의 집 데모: 대화 목표 달성 보상
        if (tripPerson && tripStage) {
          // 설득 반응은 AI가 알려 준 결과로, 나머지는 정해 둔 반응으로 기록한다
          const accepted = chosen === "persuade" ? reply.outcome === "accept" : chosen === "accept";
          // 이미 기록한 단계(같은 대화를 다시 열었을 때)는 다시 기록하지 않는다
          const before = tripStepOf(readHeaven(), tripPerson.id);
          if (tripStage === "meet") recordTripMeet(tripPerson, accepted);
          else if (tripStage === "invite") recordTripInvite(tripPerson, accepted);
          else if (tripStage === "contact") recordTripContact(tripPerson, accepted);
          if (before === tripStage) setTripResult({ stage: tripStage, accepted });
        }
      }
      // 힌트 카드는 접어 둔다 (2026-11-30 관리자: 펼쳐 두면 화면 절반을 차지해 상대 말이 밀려 올라갔다).
      // 마이크 위 [힌트 보기] 띠를 누르면 펼친다.
      setHintsOpen(false);
      // 스트리밍으로 이미 읽기 시작했으면 다시 읽지 않는다
      if (autoListen && !handle.spoke) speakJa(reply.reply_ja, display.reply.ruby);
    } catch (error) {
      setStreamText(null);
      setFailedSend({ text, history, original });
      setNotice(error instanceof Error ? error.message : "잠시 문제가 생겼어요. 다시 시도해 주세요.");
    } finally {
      setWaiting(false);
    }
  }

  function start(chosen: Reaction | null) {
    setReaction(chosen);
    setStage("talk");
    if (scenario.first_speaker === "ai") void requestReply("", [], chosen);
  }

  /** 이미 맞는 문장(힌트, 첫 문장)을 보낸다. 확인 없이 바로 보낸다. */
  function sendKnown(text: string, display: JaDisplay | null, ko: string) {
    const clean = text.trim().slice(0, 200);
    if (!clean || waiting) return;
    stopSpeaking();
    const history = messages;
    setMessages([
      ...history,
      {
        id: newId(),
        role: "user",
        text: clean,
        aiText: clean,
        korean: false,
        display,
        ko,
        correction: null,
        correctionDisplay: null,
        status: "done",
        practice: null,
        kind: "say",
        delivery: "sent",
        voiceUrl: takeVoice(),
        aided: true,
      },
    ]);
    resetInput();
    void requestReply(clean, history, reaction);
  }

  /**
   * 말하거나 적은 말을 바로 보낸다 (맥스AI처럼).
   * 먼저 확인(/api/talk/check)으로 뜻·고친 문장(한국어면 일본어로 옮긴 문장)을 받아 내 말 아래에 보여 주고,
   * AI에게는 고친 문장을 보낸다.
   */
  async function sendSpoken(raw: string) {
    const clean = raw.trim().slice(0, 200);
    if (!clean) return;
    stopSpeaking();
    const korean = HANGUL.test(clean);
    const id = newId();
    const history = messages;
    const previousAi = lastAi ? lastAi.reply.reply_ja.slice(0, 300) : "";
    const pending: UserMessage = {
      id,
      role: "user",
      text: clean,
      aiText: clean,
      korean,
      display: null,
      ko: "",
      correction: null,
      correctionDisplay: null,
      status: "checking",
      practice: null,
      kind: "say",
      delivery: "sent",
      voiceUrl: korean ? undefined : takeVoice(),
    };
    setMessages([...history, pending]);
    resetInput();
    setNotice(null);

    // 일본어로 말했으면 내 말 확인과 상대 답을 함께 보낸다 (2026-12-13 관리자: 답이 느리다).
    // 고칠 곳이 없으면 미리 받은 답을 그대로 쓰고, 고칠 곳이 있으면 버린다.
    const early = korean ? null : startTalk(talkBody(clean, history, reaction), false);

    const [described, checked] = await Promise.allSettled([
      korean ? Promise.resolve(null) : postJson("/api/describe", { text: clean }),
      postJson("/api/talk/check", { chapter_id: chapterId, previous_ai: previousAi, user_text: clean }),
    ]);
    const finished: UserMessage = { ...pending, status: "failed" };
    if (described.status === "fulfilled" && described.value) finished.display = described.value as JaDisplay;
    if (checked.status === "fulfilled") {
      const { reply, display } = checked.value as {
        reply: { kind?: "say" | "ask"; user_ko: string; correction: Correction | null };
        display: { correction: JaDisplay | null };
      };
      finished.status = "done";
      finished.ko = reply.user_ko;
      finished.correction = reply.correction;
      finished.correctionDisplay = display.correction;
      finished.aiText = (reply.correction?.corrected.trim() || clean).slice(0, 200);
      // 한국어 질문이고 알려 줄 일본어가 있으면 상대에게 보내지 않는다 (선생님 카드).
      if (reply.kind === "ask" && reply.correction) finished.kind = "ask";
    }
    // 일본어로 말했는데 고칠 곳이 있으면 바로 보내지 않고 기다린다 (2026-11-29 관리자 요청).
    // 한국어를 일본어로 옮긴 말은 관리자 결정대로 바로 보낸다.
    if (finished.kind === "say" && finished.correction && !korean) {
      finished.delivery = "held";
      // 틀린 문장 다시 말하기 (2026-12-01): 고친 문장을 모아 두고 다음 날 다시 말해 본다
      void addRetry([
        {
          ja: finished.correction.corrected,
          ko: finished.ko ?? "",
          display: finished.correctionDisplay,
          said: clean,
          source: "talk",
          from: chapterTitle,
        },
      ]);
    }
    setMessages((current) => current.map((m) => (m.id === id ? finished : m)));
    const useEarly = early && finished.kind === "say" && finished.delivery === "sent" && finished.aiText === clean;
    if (!useEarly) early?.abort();
    if (finished.kind === "ask" && finished.correction) {
      // 선생님 카드: 알려 준 말을 바로 따라 말하게 한다. 맞게 말하면 상대에게 보낸다.
      setHintsOpen(false);
      chooseFollow({
        ja: finished.correction.corrected,
        ko: "",
        display: finished.correctionDisplay,
        label: "배운 말로 대답하기",
        mode: "send",
      });
      return;
    }
    if (finished.delivery === "held") {
      setHintsOpen(false);
      return;
    }
    await requestReply(finished.aiText, history, reaction, finished.correction ? clean : undefined, useEarly ? early : undefined);
  }

  /** 고칠 곳이 있어 기다리던 말을 그대로 보낸다 (AI에게는 고친 뜻을 보내고, 메아리용으로 원래 말도 보낸다). */
  function sendHeldAsIs(id: number) {
    const index = messages.findIndex((m) => m.id === id);
    const held = messages[index];
    if (!held || held.role !== "user" || held.delivery !== "held" || waiting) return;
    stopSpeaking();
    setFollow(null);
    setFollowResult(null);
    setMessages((current) => current.map((m) => (m.id === id && m.role === "user" ? { ...m, delivery: "sent" } : m)));
    void requestReply(held.aiText, messages.slice(0, index), reaction, held.correction ? held.text : undefined);
  }

  /** 잘못 알아들은 말 취소 (2026-11-30 관리자 요청): 기다리던 내 말을 지우고 처음부터 다시 말한다 */
  function cancelHeld(id: number) {
    if (waiting) return;
    stopSpeaking();
    setFollow(null);
    setFollowResult(null);
    setMessages((current) => current.filter((m) => m.id !== id));
    setNotice("방금 말은 지웠어요. 마이크를 누르고 다시 말해 주세요.");
  }

  /**
   * 따라 말한 것이 고친 문장·힌트와 달라도 들린 그대로 보낸다 (2026-11-30 관리자 요청).
   * 기다리던 원래 말은 보내지 않은 채로 둔다.
   */
  function sendHeard() {
    if (!follow || !followResult) return;
    const target = follow;
    const heard = followResult.heard;
    if (target.messageId !== undefined) {
      setMessages((current) =>
        current.map((m) => (m.id === target.messageId && m.role === "user" ? { ...m, delivery: "resent" } : m)),
      );
    }
    setFollow(null);
    setFollowResult(null);
    void sendSpokenDirect(heard);
  }

  /** 확인(교정) 없이 들린 말을 바로 보낸다. 뜻은 확인 API로 받아 보여 주기만 한다 */
  async function sendSpokenDirect(raw: string) {
    const clean = raw.trim().slice(0, 200);
    if (!clean) return;
    const display = HANGUL.test(clean) ? null : ((await postJson("/api/describe", { text: clean }).catch(() => null)) as JaDisplay | null);
    sendKnown(clean, display, "");
  }

  /**
   * 누르면 듣기 시작해서, 가운데 버튼을 다시 누를 때까지 듣는다 (잠깐 쉬어도 끊기지 않는다).
   * 서버 음성 인식이 있으면 녹음해서 /api/transcribe로 글자를 받고, 없으면 브라우저 음성 인식을 쓴다.
   * 취소했거나 실패하면 null. [다시]를 누르면 restartRef가 켜진 채로 null을 돌려준다.
   */
  async function capture(lang: ListenLang): Promise<string[] | null> {
    stopSpeaking(); // 읽어 주던 소리가 마이크에 들어가지 않게
    setNotice(null);
    setMic("listening");

    if (serverStt) {
      let session;
      try {
        session = await startRecording();
      } catch (error) {
        const reason: RecordFailure = error instanceof RecordError ? error.reason : "other";
        setMic("idle");
        if (reason === "not-supported" || reason === "not-allowed") setTyping(true);
        setNotice(FAILURE_MESSAGE[reason]);
        return null;
      }
      captureRef.current = { stop: session.stop, cancel: session.cancel };
      const blob = await session.result;
      captureRef.current = null;
      if (!blob) {
        setMic("idle");
        return null;
      }
      // 내 목소리 다시 듣기: 이 화면에서만 들을 수 있게 주소를 만들어 둔다 (서버에 보내 저장하지 않는다)
      const voiceUrl = URL.createObjectURL(blob);
      voiceUrlsRef.current.push(voiceUrl);
      lastVoiceRef.current = { url: voiceUrl, at: nowMs() };
      setMic("transcribing");
      try {
        const form = new FormData();
        form.append("file", blob, fileNameFor(blob));
        form.append("chapter_id", chapterId);
        const res = await fetch("/api/transcribe", { method: "POST", body: form });
        const data = (await res.json().catch(() => null)) as { text?: string; error?: string } | null;
        if (!res.ok) throw new Error(data?.error ?? "말을 글자로 바꾸지 못했어요. 다시 말해 주세요.");
        const text = data?.text?.trim() ?? "";
        if (!text) {
          setMic("idle");
          setNotice(FAILURE_MESSAGE["no-speech"]);
          return null;
        }
        return [text];
      } catch (error) {
        setMic("idle");
        setNotice(error instanceof Error ? error.message : "말을 글자로 바꾸지 못했어요. 다시 말해 주세요.");
        return null;
      }
    }

    const session = listenUntilStopped(lang);
    captureRef.current = { stop: session.stop, cancel: session.cancel };
    const outcome = await session.result;
    captureRef.current = null;
    if (outcome.ok) return outcome.candidates;
    setMic("idle");
    if (outcome.reason === "not-supported" || outcome.reason === "not-allowed") setTyping(true);
    if (outcome.reason !== "aborted") setNotice(FAILURE_MESSAGE[outcome.reason]);
    return null;
  }

  /** [다시]를 눌러 취소된 것이면 true를 돌려주고 표시를 지운다 */
  function takeRestart(): boolean {
    if (!restartRef.current) return false;
    restartRef.current = false;
    return true;
  }

  /** 마이크로 자유롭게 말하기 (한국어로 말하기가 켜져 있으면 한국어로 듣는다) */
  async function speakFree() {
    setHintsOpen(false);
    const candidates = await capture(koreanMode ? "ko-KR" : "ja-JP");
    if (!candidates) {
      if (takeRestart()) void speakFree();
      return;
    }
    setMic("idle");
    await sendSpoken(candidates[0]);
  }

  /** 힌트·첫 문장·고친 문장을 고른다: 들려주고 따라 말하게 한다. */
  function chooseFollow(target: FollowTarget) {
    stopSpeaking();
    setNotice(null);
    setFollowResult(null);
    setMic("idle");
    if (typedOnly) {
      // 마이크를 못 쓰면: 보낼 문장은 글자 칸에 넣어 주고, 연습은 듣기만 한다.
      if (target.mode === "send") {
        setTyped(target.ja);
        setTyping(true);
        setHintsOpen(false);
      } else {
        speakJa(target.ja, target.display?.ruby);
      }
      return;
    }
    setFollow(target);
    speakJa(target.ja, target.display?.ruby);
  }

  /** 따라 말하기: 목표 문장과 일치하면 보내거나(힌트) 연습 성공으로 표시한다(고친 문장). */
  async function speakFollow() {
    if (!follow) return;
    const target = follow;
    setFollowResult(null);
    const candidates = await capture("ja-JP");
    if (!candidates) {
      if (takeRestart()) void speakFollow();
      return;
    }
    setMic("checking");
    try {
      const result = (await postJson("/api/speak/check", {
        target_ja: target.ja,
        candidates,
      })) as { ratio: number; pass: boolean; heard: string };
      if (result.pass) {
        if (target.mode === "practice") {
          setMessages((current) =>
            current.map((m) =>
              m.id === target.messageId && m.role === "user" ? { ...m, practice: { ratio: result.ratio } } : m,
            ),
          );
          setFollow(null);
          setMic("idle");
          return;
        }
        if (target.messageId !== undefined) {
          // 고친 문장으로 다시 말해 보냈다: 원래 말은 보내지 않은 채로 둔다.
          setMessages((current) =>
            current.map((m) => (m.id === target.messageId && m.role === "user" ? { ...m, delivery: "resent" } : m)),
          );
        }
        sendKnown(target.ja, target.display, target.ko);
        return;
      }
      setFollowResult({ ratio: result.ratio, heard: result.heard });
      setMic("idle");
    } catch (error) {
      setMic("idle");
      setNotice(error instanceof Error ? error.message : "판정하지 못했어요. 다시 해 주세요.");
    }
  }

  function submitTyped(event: FormEvent<HTMLFormElement>) {
    lastVoiceRef.current = null; // 글자로 적은 말에는 목소리를 붙이지 않는다
    event.preventDefault();
    if (busy) return;
    const text = typed;
    if (!typedOnly) setTyping(false);
    void sendSpoken(text);
  }

  function finish() {
    captureRef.current?.cancel();
    stopSpeaking();
    setStage("finished");
    void loadReport();
  }

  function onMic() {
    if (mic === "listening") {
      captureRef.current?.stop(); // 다 말했어요
      return;
    }
    if (follow) void speakFollow();
    else void speakFree();
  }

  /** 마무리 학습 리포트를 받아 온다. 내 말 번호는 메시지 id를 쓴다. 처음 받을 때 내 기록에 한 줄 저장한다 (Step 8) */
  async function loadReport() {
    if (mateId && memoryEnabled) saveMateMemory(mateId, messages, memorySavedTurns, false);
    const said = messages.filter((m): m is UserMessage => m.role === "user" && m.kind === "say");
    if (said.length === 0) {
      setReport(null);
      return;
    }
    setReport({ status: "loading" });
    const lines = messages
      .filter((m) => m.role === "ai" || m.kind === "say")
      .slice(-60)
      .map((m) =>
        m.role === "ai"
          ? { role: "ai" as const, text: m.reply.reply_ja.slice(0, 300) }
          : {
              role: "user" as const,
              id: m.id,
              text: m.text.slice(0, 300),
              ...(m.correction ? { corrected: m.correction.corrected.slice(0, 300) } : {}),
            },
      );
    try {
      const data = (await postJson("/api/talk/report", {
        chapter_id: chapterId,
        goal_reached: goalReached,
        lines,
      })) as { reply: { summary_ko: string[]; good_ids: number[]; next_tip_ko: string } };
      setReport({
        status: "done",
        summary: data.reply.summary_ko,
        goodIds: data.reply.good_ids,
        tip: data.reply.next_tip_ko,
      });
      saveSessionOnce(said, data.reply.summary_ko, data.reply.next_tip_ko);
    } catch (error) {
      setReport({
        status: "failed",
        message: error instanceof Error ? error.message : "리포트를 만들지 못했어요.",
      });
      saveSessionOnce(said, [], "");
    }
  }

  /** 대화 기록 한 줄 (대화당 한 번만: 리포트를 다시 받아도 또 저장하지 않는다) */
  function saveSessionOnce(said: UserMessage[], summary: string[], tip: string) {
    if (sessionSavedRef.current) return;
    sessionSavedRef.current = true;
    const sent = said.filter((m) => m.delivery === "sent");
    void saveTalkSession({
      chapter_id: mateId ?? chapterId,
      title: chapterTitle,
      said: sent.length,
      unaided: sent.filter((m) => !m.aided && !m.korean).length,
      corrected: said.filter((m) => m.correction).length,
      goal_reached: goalReached,
      summary,
      tip,
    });
  }

  /** 말하다 실수했을 때: 들은 것을 버린다 */
  function onCancelCapture() {
    restartRef.current = false;
    captureRef.current?.cancel();
  }

  /** 말하다 실수했을 때: 들은 것을 버리고 처음부터 다시 듣는다 */
  function onRetryCapture() {
    restartRef.current = true;
    captureRef.current?.cancel();
  }

  /* ---------------- 위쪽 띠: 뒤로, 제목, 설정, 진행 막대 ---------------- */
  const header = (
    <header className="sticky top-0 z-20 -mx-4 bg-background/95 px-4 pt-2 pb-3 backdrop-blur">
      <div className="grid grid-cols-[3rem_1fr_3rem] items-center">
        <Link
          href={back.href}
          prefetch
          aria-label={`${back.label}(으)로 돌아가기`}
          className={`flex size-12 items-center justify-center rounded-full active:bg-slate-200 ${FOCUS_RING}`}
        >
          <ArrowLeftIcon />
        </Link>
        <h1 className="truncate text-center text-xl font-bold">{chapterTitle}</h1>
        <button
          type="button"
          aria-label="보기 설정"
          aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen((open) => !open)}
          className={`flex size-12 items-center justify-center rounded-full ${FOCUS_RING} ${
            settingsOpen ? "bg-brand-100 text-brand-800" : "active:bg-slate-200"
          }`}
        >
          <SettingsIcon />
        </button>
      </div>
      {settingsOpen && (
        <div className="mt-2 grid grid-cols-2 gap-3">
          <ToggleButton label="한글 발음" on={showPron} onChange={setShowPron} />
          <ToggleButton label="자동 듣기" on={autoListen} onChange={setAutoListen} />
          <div className="col-span-2">
            <ToggleButton label="듣기 연습 (자막 가리기)" on={listenMode} onChange={setListenMode} />
            <p className="mt-1 text-base text-slate-600">상대 말을 소리로 먼저 듣고, 모르면 [자막 보기]를 눌러요.</p>
          </div>
          <div className="col-span-2">
            <p className="text-base font-semibold text-slate-600">듣기 속도</p>
            <div className="mt-1 grid grid-cols-3 gap-2" role="group" aria-label="듣기 속도">
              {SPEECH_RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  aria-pressed={speechRate === rate}
                  onClick={() => setSpeechRate(rate)}
                  className={`flex min-h-12 items-center justify-center rounded-2xl border px-2 text-base font-semibold ${FOCUS_RING} ${
                    speechRate === rate
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-brand-200 bg-white text-slate-600"
                  }`}
                >
                  {SPEED_LABEL[rate]} {rate}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {stage !== "intro" && stepsTotal > 0 && (
        <div className="mt-2">
          <div
            role="progressbar"
            aria-label="대화 목표 진행"
            aria-valuemin={0}
            aria-valuemax={stepsTotal}
            aria-valuenow={currentStep}
            className="h-2.5 overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className="h-full rounded-full bg-brand-500 transition-[width] duration-500"
              style={{ width: `${(currentStep / stepsTotal) * 100}%` }}
            />
          </div>
          <p className={`mt-1 text-base font-semibold ${goalReached ? "text-brand-700" : "text-slate-600"}`}>
            {goalReached ? "대화 목표 달성!" : `대화 목표 장면 ${Math.max(1, currentStep)} / ${stepsTotal}`}
          </p>
        </div>
      )}
    </header>
  );

  /* ---------------- 시작 화면 ---------------- */
  if (stage === "intro") {
    return (
      <>
        {header}
        {tripPerson && <TripTalkScene person={tripPerson} note={tripStage ? TRIP_STAGE_NOTE[tripStage] : undefined} />}
        <section className={`mt-2 rounded-3xl bg-white px-5 py-4 shadow-card ${tripPerson ? "hidden" : ""}`}>
          <span className="rounded-full bg-brand-100 px-3 py-1 text-base font-semibold text-brand-900">
            AI 대화
          </span>
          <p className="mt-4 text-lg">{scenario.description_ko}</p>
          <dl className="mt-4 flex flex-col gap-3 border-t border-brand-100 pt-3">
            <div>
              <dt className="text-base font-semibold text-slate-500">나</dt>
              <dd className="mt-1 text-lg">{scenario.learner_role}</dd>
            </div>
            <div>
              <dt className="text-base font-semibold text-slate-500">상대 (AI)</dt>
              <dd className="mt-1 text-lg">{scenario.ai_role}</dd>
            </div>
            <div>
              <dt className="text-base font-semibold text-slate-500">먼저 말하는 사람</dt>
              <dd className="mt-1 text-lg">{scenario.first_speaker === "user" ? "나" : "상대"}</dd>
            </div>
          </dl>
        </section>

        {tripPerson ? (
          <>
            <section className="mt-4 rounded-3xl border border-gold-200 bg-gold-50 px-5 py-4">
              <p className="text-base font-bold text-gold-800">전도 여행</p>
              <p className="mt-1 text-lg font-bold">
                {tripPerson.name} <span lang="ja" className="text-base font-normal text-slate-600">{tripPerson.nameJa}</span>
              </p>
              <p className="mt-1 text-base text-slate-700">{tripPerson.about}</p>
              <TripIntro stage={tripStage} />
            </section>
            <div className="sticky bottom-[var(--nav-h)] -mx-4 mt-6 border-t border-brand-100 bg-background px-4 pt-3 pb-[max(0.75rem,var(--bar-safe))]">
              <button type="button" onClick={() => start(tripReaction)} className={`w-full ${PRIMARY_BUTTON}`}>
                {tripStage === "invite" ? "발표 소감 묻기" : tripStage === "contact" ? "이야기 시작" : "말 걸기"}
              </button>
            </div>
          </>
        ) : scenario.has_reactions ? (
          <>
            <p className="mt-6 text-lg font-semibold">상대가 어떻게 답할지 골라 주세요</p>
            <div className="mt-3 flex flex-col gap-3 pb-8">
              <button type="button" onClick={() => start("accept")} className={`w-full ${SECONDARY_BUTTON}`}>
                상대가 수락해요
              </button>
              <button type="button" onClick={() => start("refuse")} className={`w-full ${SECONDARY_BUTTON}`}>
                상대가 거절해요
              </button>
            </div>
          </>
        ) : (
          <div className="sticky bottom-[var(--nav-h)] -mx-4 mt-6 border-t border-brand-100 bg-background px-4 pt-3 pb-[max(0.75rem,var(--bar-safe))]">
            <button type="button" onClick={() => start(null)} className={`w-full ${PRIMARY_BUTTON}`}>
              대화 시작
            </button>
          </div>
        )}
        {mateId && memoryEnabled && (
          <p className="mt-4 rounded-2xl bg-gold-50 px-4 py-3 text-base text-slate-700">
            대화가 끝나면 나눈 이야기를 짧게 요약해 저장해요. 다음에 만나면 {scenario.ai_role.split(" · ")[0]}가 그
            이야기를 이어서 해요. 이름·연락처는 요약에 넣지 않고, MY에서 언제든 지울 수 있어요.
          </p>
        )}
        <p className="mt-4 pb-6 text-base text-slate-500">
          {mateId && memoryEnabled ? "대화 전문" : "대화 내용"}과 말한 소리는 저장하지 않아요.{" "}
          {serverStt
            ? "말한 소리는 OpenAI가 글자로 바꾸는 데만 쓰고 바로 버려요."
            : "음성 인식은 브라우저(구글·애플)가 처리해요."}
        </p>
      </>
    );
  }

  /* ---------------- 마친 화면 ---------------- */
  if (stage === "finished") {
    return (
      <>
        {header}
        <section className="mt-4 rounded-3xl bg-white px-5 py-6 text-center shadow-card">
          <p className="text-2xl font-bold">대화를 마쳤어요</p>
          {goalReached && <p className="mt-2 text-lg font-semibold text-brand-700">대화 목표를 이뤘어요!</p>}
          <p className="mt-2 text-lg text-slate-700">내 말 {userTurns}번</p>
        </section>
        {/* 전도 거리: 결과와 다음 단계(발표 주제 고르기 등)를 리포트보다 먼저 보여 준다 */}
        {tripPerson && <TripNext person={tripPerson} result={tripResult} part="card" />}
        <FinishReport
          report={report}
          messages={messages}
          showPron={showPron}
          canListen={voice === "ok"}
          onRetry={() => void loadReport()}
        />
        {tripPerson ? (
          <TripNext person={tripPerson} result={tripResult} part="bar" />
        ) : (
          <div className="sticky bottom-[var(--nav-h)] -mx-4 mt-6 border-t border-brand-100 bg-background px-4 pt-3 pb-[max(0.75rem,var(--bar-safe))]">
            <Link href={back.href} prefetch className={`w-full ${PRIMARY_BUTTON}`}>
              챕터 목록으로
            </Link>
          </div>
        )}
      </>
    );
  }

  /* ---------------- 대화 화면 ---------------- */
  const waitingForFirstUserLine = scenario.first_speaker === "user" && messages.length === 0;
  const showHintCard = lastAi && hintsOpen && !busy && !follow && !goalReached;
  // 힌트 띠는 상대가 마지막으로 말했을 때만 (내 말이 교정 카드에서 기다리는 중이면 숨긴다)
  const canOpenHints = messages[messages.length - 1]?.role === "ai" && !hintsOpen && !busy && !follow && !goalReached && !typing && mic === "idle";

  let status: string;
  if (waiting) status = "상대가 말하는 중…";
  else if (checkingUser) status = "내 말을 확인하는 중…";
  else if (mic === "listening") status = "다 말하면 가운데 버튼을 눌러 주세요. 쉬어도 계속 들어요.";
  else if (mic === "transcribing") status = "알아듣는 중…";
  else if (mic === "checking") status = "판정하는 중…";
  else if (follow) status = "버튼을 누르고 따라 말해 보세요";
  else if (serverStt) status = "버튼을 누르고 말하세요 (한국어를 섞어도 돼요)";
  else if (koreanMode) status = "버튼을 누르고 한국어로 말하세요";
  else status = "버튼을 누르고 일본어로 대답하세요";

  return (
    <>
      {header}
      {tripPerson && (
        <TripTalkScene person={tripPerson} compact={messages.length > 2} note={tripStage ? TRIP_STAGE_NOTE[tripStage] : undefined} />
      )}
      {voice === "none" && (
        <p role="status" className="mt-2 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
          이 기기에는 일본어 읽어 주기 음성이 없어서 소리를 들려 드릴 수 없어요. 자막을 보고 대화해 주세요.
        </p>
      )}

      <ol className="mt-3 flex flex-col gap-3" aria-live="polite">
        {waitingForFirstUserLine && opening && (
          <li className="rounded-2xl border border-dashed border-brand-300 bg-white px-5 py-4">
            <p className="mb-1 text-base font-semibold text-brand-800">먼저 말을 걸어 보세요</p>
            <JaBlock display={opening.display} fallback={opening.ja} ko={opening.ko} showPron={showPron} />
            <button
              type="button"
              disabled={busy}
              onClick={() => chooseFollow({ ...opening, label: "첫 마디", mode: "send" })}
              className={`mt-3 w-full ${SECONDARY_BUTTON}`}
            >
              이 문장 따라 말하기
            </button>
          </li>
        )}

        {messages.map((message) =>
          message.role === "ai" ? (
            <AiBubble
              key={message.id}
              message={message}
              aiName={scenario.ai_role}
              badge={aiBadge}
              from={chapterTitle}
              showPron={showPron}
              hidden={listenMode && !revealed.includes(message.id)}
              onReveal={() => setRevealed((ids) => [...ids, message.id])}
              koOpen={openKo.includes(message.id)}
              onToggleKo={() =>
                setOpenKo((ids) =>
                  ids.includes(message.id) ? ids.filter((id) => id !== message.id) : [...ids, message.id],
                )
              }
              canListen={voice === "ok"}
              showHintButton={message === lastAi && !hintsOpen && !busy && !goalReached}
              state={message === lastAi ? (speaking ? "speaking" : mic === "listening" ? "listening" : null) : null}
              onOpenHints={() => setHintsOpen(true)}
            />
          ) : (
            <UserBubble
              key={message.id}
              message={message}
              from={chapterTitle}
              showPron={showPron}
              canListen={voice === "ok"}
              disabled={busy}
              practicing={follow?.messageId === message.id}
              onSendAsIs={() => sendHeldAsIs(message.id)}
              onCancel={() => cancelHeld(message.id)}
              onPractice={() =>
                message.correction &&
                chooseFollow(
                  message.kind === "ask"
                    ? {
                        // 배운 말로 바로 대화를 이어 간다: 맞게 말하면 상대에게 보낸다.
                        ja: message.correction.corrected,
                        ko: "",
                        display: message.correctionDisplay,
                        label: "배운 말로 대답하기",
                        mode: "send",
                      }
                    : message.delivery === "held"
                      ? {
                          // 고친 문장으로 말하면 그 말을 상대에게 보낸다.
                          ja: message.correction.corrected,
                          ko: message.ko,
                          display: message.correctionDisplay,
                          label: "고친 문장으로 말하고 보내기",
                          mode: "send",
                          messageId: message.id,
                        }
                      : {
                          ja: message.correction.corrected,
                          ko: message.ko,
                          display: message.correctionDisplay,
                          label: message.korean ? "일본어로 말하기" : "고친 문장",
                          mode: "practice",
                          messageId: message.id,
                        },
                )
              }
            />
          ),
        )}

        {waiting && (
          <li role="status" className="mr-4">
            <div className="flex items-center gap-2">
              <LetterCircle badge={aiBadge} />
              <StateBadge state={streamText ? "speaking" : "thinking"} />
            </div>
            {/* 다 받기 전에 먼저 온 상대 말 (후리가나는 다 받으면 붙는다) */}
            {streamText && !listenMode && (
              <p lang="ja" className="mt-1.5 rounded-2xl rounded-tl-md bg-white px-4 py-3 text-base break-words text-slate-900 shadow-card">
                {streamText}
              </p>
            )}
          </li>
        )}
      </ol>

      {/* 이렇게 대답해 보세요! (힌트 카드: AI 답과 함께 미리 받아 둔 것이라 바로 뜬다) */}
      {showHintCard && lastAi && (
        <section className="mt-3 rounded-3xl border border-brand-200 bg-brand-50 px-4 pt-1 pb-3">
          <div className="flex items-center justify-between">
            <p className="text-base font-bold text-brand-900">
              이렇게 대답해 보세요! <span className="text-sm font-normal text-slate-600">누르면 따라 말해요</span>
            </p>
            <button
              type="button"
              aria-label="힌트 닫기"
              onClick={() => setHintsOpen(false)}
              className={`-mr-3 flex size-12 items-center justify-center rounded-full text-slate-500 active:bg-brand-100 ${FOCUS_RING}`}
            >
              <CloseIcon />
            </button>
          </div>
          <div className="flex flex-col gap-2">
            {(
              [
                ["답 예시 1", lastAi.reply.hints.a, lastAi.display.a],
                ["답 예시 2", lastAi.reply.hints.b, lastAi.display.b],
              ] as const
            ).map(([label, hint, hintDisplay]) => (
              <button
                key={label}
                type="button"
                onClick={() => chooseFollow({ ja: hint.ja, ko: hint.ko, display: hintDisplay, label, mode: "send" })}
                className={`rounded-xl border border-brand-200 bg-white px-3 py-2 text-left active:bg-brand-100 ${FOCUS_RING}`}
              >
                <span className="block text-base font-bold">
                  <JaRuby segments={hintDisplay.ruby} />
                </span>
                {showPron && <span className="block text-sm">{hintDisplay.pron}</span>}
                <span className="block text-sm text-slate-600">{hint.ko}</span>
              </button>
            ))}
          </div>
          {/* 왕초보 생존 문장 (2026-12-01 관리자): 상대 말을 못 알아들었을 때. 누르면 따라 말하고 보낸다 */}
          <p className="mt-3 text-base font-bold text-brand-900">못 알아들었으면</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {HELP_LINES.map((line) => (
              <button
                key={line.ja}
                type="button"
                onClick={() => chooseFollow({ ja: line.ja, ko: line.ko, display: line.display, label: "도움 문장", mode: "send" })}
                className={`min-h-12 rounded-xl border border-brand-200 bg-white px-3 py-1.5 text-left active:bg-brand-100 ${FOCUS_RING}`}
              >
                <span className="block text-base font-semibold">
                  <JaRuby segments={line.display.ruby} />
                </span>
                <span className="block text-sm text-slate-600">{line.ko}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 따라 말하기 */}
      {follow && (
        <section className="mt-3 rounded-3xl border-2 border-brand-300 bg-white px-4 pt-1 pb-3 shadow-card">
          <div className="flex items-center justify-between">
            <p className="text-base font-bold text-brand-800">따라 말하기 · {follow.label}</p>
            <button
              type="button"
              aria-label="따라 말하기 그만하기"
              disabled={mic !== "idle"}
              onClick={() => {
                setFollow(null);
                setFollowResult(null);
              }}
              className={`-mr-3 flex size-12 items-center justify-center rounded-full text-slate-500 active:bg-brand-50 ${FOCUS_RING}`}
            >
              <CloseIcon />
            </button>
          </div>
          <JaBlock display={follow.display} fallback={follow.ja} ko={follow.ko} showPron={showPron} />
          <button
            type="button"
            disabled={mic !== "idle" || voice !== "ok"}
            onClick={() => speakJa(follow.ja, follow.display?.ruby)}
            className={`mt-3 w-full gap-2 ${SECONDARY_BUTTON}`}
          >
            <SpeakerIcon />한 번 더 듣기
          </button>
          {follow.mode === "practice" && (
            <p className="mt-2 text-base text-slate-600">연습이라서 맞게 말해도 보내지 않아요.</p>
          )}
          {followResult && (
            <div role="status" className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
              <p>
                조금 달라요. 일치율 {Math.round(followResult.ratio * 100)}% (통과 기준 {PASS_PERCENT}%)
                <br />
                들린 말: <span lang="ja">{followResult.heard}</span>
              </p>
              {follow.mode === "send" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={sendHeard}
                  className={`mt-2 w-full ${SECONDARY_BUTTON}`}
                >
                  달라도 방금 말한 대로 보내기
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {goalReached && !waiting && (
        <p role="status" className="mt-5 rounded-xl bg-brand-100 px-4 py-3 text-base font-semibold text-brand-900">
          대화 목표를 이뤘어요! [마무리]를 눌러 대화를 마쳐 주세요.
        </p>
      )}

      {notice && (
        <div role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
          <p>{notice}</p>
          {failedSend && (
            <button
              type="button"
              onClick={() => void requestReply(failedSend.text, failedSend.history, reaction, failedSend.original)}
              className={`mt-3 w-full ${SECONDARY_BUTTON}`}
            >
              다시 시도
            </button>
          )}
        </div>
      )}

      <div ref={bottomRef} className="scroll-mb-56" />
      <div className="flex-1" />

      {/* ---------------- 아래 띠: 한국어 · 마이크 · 글자 ---------------- */}
      <div className="sticky bottom-[var(--nav-h)] z-20 -mx-4 mt-4 border-t border-brand-100 bg-background px-4 pt-2 pb-[max(0.5rem,var(--bar-safe))]">
        {/* 접어 둔 힌트를 여는 띠 (2026-11-30): 스크롤하지 않아도 늘 마이크 위에 있다 */}
        {canOpenHints && (
          <button
            type="button"
            onClick={() => setHintsOpen(true)}
            className={`mb-2 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-2xl border border-brand-200 bg-brand-50 px-4 text-base font-semibold text-brand-800 active:bg-brand-100 ${FOCUS_RING}`}
          >
            <BulbIcon />
            힌트 보기 · 못 알아들었을 때 쓰는 말
          </button>
        )}
        {typedMode ? (
          <form onSubmit={submitTyped}>
            {typedOnly && (
              <p className="mb-2 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
                이 브라우저에서는 말하기(음성 인식)를 쓸 수 없어요. 크롬이나 사파리로 열어 주세요. 지금은 글자로
                대화할 수 있어요.
              </p>
            )}
            <label className="block text-base font-semibold" htmlFor="talk-typed">
              일본어나 한국어로 적어 주세요
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="talk-typed"
                value={typed}
                maxLength={200}
                autoComplete="off"
                onChange={(event) => setTyped(event.target.value)}
                className={`min-w-0 flex-1 ${TEXT_INPUT}`}
              />
              <button type="submit" disabled={busy || typed.trim() === ""} className={PRIMARY_BUTTON}>
                보내기
              </button>
            </div>
            <div className="mt-2 flex justify-between">
              {!typedOnly ? (
                <button
                  type="button"
                  onClick={() => setTyping(false)}
                  className={`min-h-12 text-base font-semibold text-slate-600 underline ${FOCUS_RING}`}
                >
                  말하기로 돌아가기
                </button>
              ) : (
                <span />
              )}
              {canFinish && (
                <button
                  type="button"
                  onClick={finish}
                  className={`min-h-12 text-base font-semibold text-brand-700 underline ${FOCUS_RING}`}
                >
                  마무리
                </button>
              )}
            </div>
          </form>
        ) : goalReached && mic === "idle" && !follow ? (
          <div className="grid grid-cols-[auto_1fr] items-center gap-3">
            <button
              type="button"
              aria-label="더 말하기"
              disabled={busy || recognitionSupported === null}
              onClick={onMic}
              className={`flex size-14 items-center justify-center rounded-full border border-brand-200 bg-white active:bg-brand-50 disabled:text-slate-400 ${FOCUS_RING}`}
            >
              <MicIcon className="size-7" />
            </button>
            <button
              type="button"
              onClick={finish}
              className={`flex min-h-14 items-center justify-center rounded-xl bg-brand-700 px-5 text-lg font-bold text-white active:bg-brand-800 ${FOCUS_RING}`}
            >
              마무리
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div className="flex justify-start">
                {mic === "listening" ? (
                  <button
                    type="button"
                    onClick={onCancelCapture}
                    className={`flex min-h-12 items-center gap-1 rounded-full border border-brand-200 bg-white px-4 text-base font-bold text-slate-700 active:bg-brand-50 ${FOCUS_RING}`}
                  >
                    <CloseIcon />
                    취소
                  </button>
                ) : !follow && !serverStt && (
                  <button
                    type="button"
                    aria-pressed={koreanMode}
                    disabled={busy}
                    onClick={() => setKoreanMode((on) => !on)}
                    className={`flex min-h-12 items-center rounded-full border px-4 text-base font-bold disabled:opacity-50 ${FOCUS_RING} ${
                      koreanMode
                        ? "border-brand-600 bg-brand-600 text-white"
                        : "border-brand-200 bg-white text-slate-700 active:bg-brand-50"
                    }`}
                  >
                    한국어
                  </button>
                )}
              </div>
              <button
                type="button"
                aria-label={mic === "listening" ? "다 말했어요" : follow ? "따라 말하기" : koreanMode ? "한국어로 말하기" : "말하기"}
                disabled={(busy && mic !== "listening") || recognitionSupported === null}
                onClick={onMic}
                className={`flex size-16 items-center justify-center rounded-full text-white shadow-lg disabled:bg-slate-400 ${FOCUS_RING} ${
                  mic === "listening"
                    ? "animate-pulse bg-red-600"
                    : follow
                      ? "bg-brand-700 active:bg-brand-800"
                      : "bg-brand-700 active:bg-brand-800"
                }`}
              >
                {mic === "listening" ? <StopIcon /> : <MicIcon />}
              </button>
              <div className="flex justify-end">
                {mic === "listening" ? (
                  <button
                    type="button"
                    onClick={onRetryCapture}
                    className={`flex min-h-12 items-center gap-1 rounded-full border border-brand-200 bg-white px-4 text-base font-bold text-slate-700 active:bg-brand-50 ${FOCUS_RING}`}
                  >
                    <RetryIcon />
                    다시
                  </button>
                ) : !follow && (
                  <button
                    type="button"
                    aria-label="글자로 적기"
                    disabled={busy}
                    onClick={() => setTyping(true)}
                    className={`flex min-h-12 items-center gap-1.5 rounded-full border border-brand-200 bg-white px-4 text-base font-bold text-slate-700 active:bg-brand-50 disabled:opacity-50 ${FOCUS_RING}`}
                  >
                    <KeyboardIcon />
                    글자
                  </button>
                )}
              </div>
            </div>
            <p role="status" className="mt-1 text-center text-sm font-semibold text-slate-700">
              {status}
            </p>
            {canFinish && !goalReached && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={finish}
                  disabled={mic !== "idle"}
                  className={`min-h-12 text-base font-semibold text-brand-700 underline ${FOCUS_RING}`}
                >
                  마무리하기
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

/* ---------------- 상대 말풍선 ---------------- */

function AiBubble(props: {
  message: AiMessage;
  aiName: string;
  badge: AiBadge;
  /** 단어장에 남길 "담은 곳" 이름 */
  from: string;
  showPron: boolean;
  /** 듣기 연습: 글자를 가려 둔다 (2026-12-04) */
  hidden: boolean;
  onReveal: () => void;
  koOpen: boolean;
  onToggleKo: () => void;
  canListen: boolean;
  showHintButton: boolean;
  onOpenHints: () => void;
  /** 글자 동그라미 옆 상태: 말하는 중 / 듣고 있어요 (2026-11-29 관리자 결정) */
  state: "speaking" | "listening" | null;
}) {
  const { reply, display } = props.message;
  return (
    <li className="mr-4">
      <div className="flex items-center gap-2">
        <LetterCircle badge={props.badge} />
        <span className="text-sm font-semibold text-slate-700">{props.aiName}</span>
        {props.state && <StateBadge state={props.state} />}
      </div>
      <div className="mt-1 rounded-3xl rounded-tl-md bg-white px-4 py-3 shadow-card">
        {props.hidden ? (
          <div className="flex flex-col items-start gap-2">
            <p className="text-base text-slate-600">듣기 연습 중이에요. 소리를 듣고 무슨 말인지 생각해 봐요.</p>
            <button
              type="button"
              onClick={props.onReveal}
              className="min-h-12 rounded-2xl border border-brand-200 bg-white px-4 text-base font-semibold text-brand-900 active:bg-brand-50"
            >
              자막 보기
            </button>
          </div>
        ) : (
          <JaBlock display={display.reply} fallback={reply.reply_ja} showPron={props.showPron} />
        )}
        {props.koOpen && <p className="mt-1.5 rounded-xl bg-brand-50 px-3 py-1.5 text-sm">{reply.reply_ko}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5 border-t border-brand-100 pt-2">
          <PillButton icon={<TranslateIcon />} label="해석" pressed={props.koOpen} onClick={props.onToggleKo} />
          <PillButton
            icon={<SpeakerIcon />}
            label="듣기"
            disabled={!props.canListen}
            onClick={() => speakJa(reply.reply_ja, display.reply.ruby)}
          />
          {/* ★ 상대가 한 말을 단어장에 담기 (2026-11-29) */}
          <SaveWordButton
            compact
            word={{ ja: reply.reply_ja, ko: reply.reply_ko, display: display.reply, source: "ai", from: props.from }}
          />
        </div>
      </div>
    </li>
  );
}

/* ---------------- 내 말풍선 + 교정 카드 ---------------- */

function UserBubble(props: {
  message: UserMessage;
  /** 단어장에 남길 "담은 곳" 이름 */
  from: string;
  showPron: boolean;
  canListen: boolean;
  disabled: boolean;
  practicing: boolean;
  onPractice: () => void;
  /** 고칠 곳이 있어 기다리던 말을 그대로 보내기 */
  onSendAsIs: () => void;
  /** 잘못 알아들었을 때: 이 말을 지우고 다시 말하기 */
  onCancel: () => void;
}) {
  const { text, korean, display, ko, correction, correctionDisplay, status, practice, kind, delivery, voiceUrl } = props.message;
  const held = delivery === "held";
  const asked = kind === "ask";
  return (
    <li className="ml-8 flex flex-col items-end">
      <div className="w-full rounded-3xl rounded-tr-md bg-brand-100 px-4 py-3 text-brand-900">
        <p className="text-base">
          {display ? (
            <JaRuby segments={display.ruby} />
          ) : (
            <span lang={korean ? "ko" : "ja"} className="break-words">
              {text}
            </span>
          )}
        </p>
        {props.showPron && display?.pron && <p className="mt-0.5 text-sm text-slate-700">{display.pron}</p>}
        {!korean && ko && <p className="mt-0.5 text-sm text-slate-600">{ko}</p>}
        {voiceUrl && (
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              void new Audio(voiceUrl).play().catch(() => {});
            }}
            className={`mt-1.5 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-brand-300 bg-white px-3 text-sm font-semibold text-brand-800 active:bg-brand-50 ${FOCUS_RING}`}
          >
            <SpeakerIcon />내 목소리 듣기
          </button>
        )}
        <div className="mt-2 border-t border-brand-200 pt-1.5 text-sm font-semibold">
          {status === "checking" && (
            <p className="text-slate-600">{korean ? "일본어로 옮기는 중…" : "확인하는 중…"}</p>
          )}
          {status === "failed" && <p className="text-slate-600">확인하지 못했어요. 그대로 보냈어요.</p>}
          {status === "done" && !correction && (
            <p className="flex items-center gap-1.5 text-brand-700">
              <CheckIcon />
              교정할 내용이 없어요.
            </p>
          )}
          {status === "done" && correction && (
            <p className="text-brand-700">
              {asked
                ? "선생님이 알려 준 말을 따라 말하면 상대에게 보내져요."
                : korean
                  ? "일본어로 옮겨서 보냈어요."
                  : held
                    ? "아직 보내지 않았어요. 아래 고친 문장으로 말해 보내 보세요."
                    : delivery === "resent"
                      ? "고친 문장으로 다시 말해 보냈어요."
                      : "아래에 고친 문장이 있어요."}
            </p>
          )}
        </div>
      </div>

      {correction && (
        <div className="mt-2 w-full rounded-3xl border border-brand-200 bg-brand-50 px-4 py-3">
          {asked ? (
            <>
              <Chip tone="dark">선생님</Chip>
              <p className="mt-2 text-base text-slate-600">이렇게 말해요</p>
              <div className="mt-1">
                <JaBlock display={correctionDisplay} fallback={correction.corrected} showPron={props.showPron} />
              </div>
              <p className="mt-1.5 text-sm">{correction.reason_ko}</p>
            </>
          ) : korean ? (
            <>
              <Chip tone="violet">일본어로는 이렇게 말해요</Chip>
              <div className="mt-2">
                <JaBlock display={correctionDisplay} fallback={correction.corrected} ko={ko} showPron={props.showPron} />
              </div>
            </>
          ) : (
            <>
              <Chip tone="dark">내가 말한 문장</Chip>
              <p lang="ja" className="mt-1 text-base break-words text-slate-700">
                {text}
              </p>
              <div className="mt-3">
                <Chip tone="violet">고친 문장</Chip>
              </div>
              <div className="mt-1">
                <JaBlock display={correctionDisplay} fallback={correction.corrected} showPron={props.showPron} />
              </div>
              <div className="mt-3">
                <Chip tone="violet">AI 피드백</Chip>
              </div>
              <p className="mt-1 text-sm">{correction.reason_ko}</p>
            </>
          )}

          <div className={`mt-3 grid gap-2 ${held ? "grid-cols-[1fr_auto]" : "grid-cols-[auto_1fr_auto]"}`}>
            <button
              type="button"
              disabled={!props.canListen}
              onClick={() => speakJa(correction.corrected, correctionDisplay?.ruby)}
              className={`flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-white px-4 text-base font-semibold whitespace-nowrap active:bg-brand-50 disabled:text-slate-400 ${FOCUS_RING}`}
            >
              <SpeakerIcon />
              듣기
            </button>
            {!held && (
              <button
                type="button"
                disabled={props.disabled}
                onClick={props.onPractice}
                className={`flex min-h-12 items-center justify-center gap-1.5 rounded-xl border px-3 text-base font-semibold whitespace-nowrap disabled:text-slate-400 ${FOCUS_RING} ${
                  props.practicing
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-brand-300 bg-white text-brand-800 active:bg-brand-100"
                }`}
              >
                <MicIcon className="size-5" />
                따라 말하기
              </button>
            )}
            {/* ★ 고친 문장·선생님 표현을 단어장에 담기 (2026-11-29) */}
            <SaveWordButton
              compact
              word={{
                ja: correction.corrected,
                ko: asked ? correction.reason_ko : ko || correction.reason_ko,
                display: correctionDisplay,
                source: asked ? "teacher" : "correction",
                from: props.from,
              }}
            />
          </div>
          {held && (
            // 고친 문장을 따라 말하면 그 말이 상대에게 보내진다 (2026-11-29 관리자 요청).
            <button
              type="button"
              disabled={props.disabled}
              onClick={props.onPractice}
              className={`mt-2 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl px-3 text-base font-bold disabled:bg-slate-300 ${FOCUS_RING} ${
                props.practicing ? "bg-brand-800 text-white" : "bg-brand-600 text-white active:bg-brand-700"
              }`}
            >
              <MicIcon className="size-5" />
              고친 문장으로 말하고 보내기
            </button>
          )}
          {held && (
            // 고친 문장으로 말하기 어려우면 내 말 그대로 보낼 수도 있다.
            <button
              type="button"
              disabled={props.disabled}
              onClick={props.onSendAsIs}
              className={`mt-2 min-h-12 w-full rounded-xl px-3 text-base font-semibold text-slate-600 underline underline-offset-4 active:bg-brand-100 disabled:text-slate-400 ${FOCUS_RING}`}
            >
              고치지 않고 내 말 그대로 보내기
            </button>
          )}
          {held && (
            // 잘못 알아들은 말이면 지우고 처음부터 다시 말한다 (2026-11-30 관리자 요청)
            <button
              type="button"
              disabled={props.disabled}
              onClick={props.onCancel}
              className={`mt-1 min-h-12 w-full rounded-xl px-3 text-base font-semibold text-slate-600 underline underline-offset-4 active:bg-brand-100 disabled:text-slate-400 ${FOCUS_RING}`}
            >
              잘못 알아들었어요. 지우고 다시 말하기
            </button>
          )}
          {practice && (
            <p role="status" className="mt-3 flex items-center gap-1.5 text-base font-semibold text-emerald-800">
              <CheckIcon />
              잘했어요! 따라 말하기 성공 (일치율 {Math.round(practice.ratio * 100)}%)
            </p>
          )}
        </div>
      )}
    </li>
  );
}

/* ---------------- 상대 상태 표시 (생각 중 / 말하는 중 / 듣고 있어요) ---------------- */

function StateBadge({ state }: { state: "thinking" | "speaking" | "listening" }) {
  const label = state === "thinking" ? "생각하는 중…" : state === "speaking" ? "말하는 중" : "듣고 있어요";
  return (
    <span
      role="status"
      className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-2.5 py-0.5 text-sm font-semibold text-brand-800"
    >
      <span aria-hidden="true" className="flex gap-0.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-1.5 animate-pulse rounded-full bg-brand-600"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </span>
      {label}
    </span>
  );
}

/* ---------------- 마무리 학습 리포트 (저장하지 않는다) ---------------- */

function FinishReport(props: {
  report: Report | null;
  messages: Message[];
  showPron: boolean;
  canListen: boolean;
  onRetry: () => void;
}) {
  const { report } = props;
  const said = props.messages.filter((m): m is UserMessage => m.role === "user" && m.kind === "say");
  const reviews = said.filter((m) => m.correction);
  if (!report && reviews.length === 0) return null;

  const good = report?.status === "done" ? said.filter((m) => report.goodIds.includes(m.id) && !m.correction) : [];
  const listenButton = (ja: string, ruby?: RubySegment[] | null) => (
    <button
      type="button"
      disabled={!props.canListen}
      onClick={() => speakJa(ja, ruby)}
      className={`mt-2 flex min-h-12 items-center gap-1.5 rounded-xl border border-brand-200 bg-white px-4 text-base font-semibold active:bg-brand-50 disabled:text-slate-400 ${FOCUS_RING}`}
    >
      <SpeakerIcon />
      듣기
    </button>
  );

  return (
    <div className="mt-4 flex flex-col gap-4 pb-4">
      {report?.status === "loading" && (
        <p role="status" className="rounded-2xl bg-brand-50 px-5 py-4 text-base font-semibold text-brand-800">
          학습 리포트를 만드는 중…
        </p>
      )}
      {report?.status === "failed" && (
        <div role="status" className="rounded-2xl bg-amber-50 px-5 py-4 text-base text-amber-900">
          <p>{report.message}</p>
          <button type="button" onClick={props.onRetry} className={`mt-3 w-full ${SECONDARY_BUTTON}`}>
            다시 시도
          </button>
        </div>
      )}
      {report?.status === "done" && (
        <section className="rounded-3xl border border-brand-200 bg-brand-50 px-5 py-4">
          <Chip tone="violet">AI 총평</Chip>
          <ul className="mt-2 flex flex-col gap-1.5">
            {report.summary.map((line) => (
              <li key={line} className="text-lg">
                {line}
              </li>
            ))}
          </ul>
        </section>
      )}

      {good.length > 0 && (
        <section className="rounded-3xl bg-white px-5 py-4 shadow-card">
          <Chip tone="dark">잘한 표현</Chip>
          <ul className="mt-2 flex flex-col gap-4">
            {good.map((m) => (
              <li key={m.id}>
                <JaBlock display={m.display} fallback={m.text} ko={m.ko} showPron={props.showPron} size="text-lg" />
                {listenButton(m.text, m.display?.ruby)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="rounded-3xl bg-white px-5 py-4 shadow-card">
          <Chip tone="dark">다시 말해 볼 문장</Chip>
          <ul className="mt-2 flex flex-col gap-5">
            {reviews.map((m) => (
              <li key={m.id} className="border-t border-brand-100 pt-3 first:border-t-0 first:pt-0">
                <p lang={m.korean ? "ko" : "ja"} className="text-base break-words text-slate-500">
                  내가 한 말: {m.text}
                </p>
                <div className="mt-1">
                  <JaBlock
                    display={m.correctionDisplay}
                    fallback={m.correction!.corrected}
                    showPron={props.showPron}
                    size="text-lg"
                  />
                </div>
                <p className="mt-1 text-base">{m.correction!.reason_ko}</p>
                {listenButton(m.correction!.corrected, m.correctionDisplay?.ruby)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {report?.status === "done" && report.tip && (
        <section className="rounded-3xl bg-white px-5 py-4 shadow-card">
          <Chip tone="dark">다음에 해 볼 것</Chip>
          <p className="mt-2 text-lg">{report.tip}</p>
        </section>
      )}
      <p className="text-base text-slate-500">리포트는 저장하지 않아요. 화면을 나가면 사라져요.</p>
    </div>
  );
}

/* ---------------- 전도 거리: 단계 안내와 다음 단계 (데모 3차, 2026-11-30) ---------------- */

/** 시작 화면의 단계 안내 */
function TripIntro({ stage }: { stage: TripStage | null }) {
  if (stage === "invite") {
    return (
      <>
        <p className="mt-2 text-base text-slate-700">
          방금 발표를 들어 준 분이에요. 발표가 어땠는지 묻고, 유월절을 함께 지키자고 교회에 초대해 보세요.
        </p>
        <p className="mt-2 rounded-2xl bg-white/80 px-3 py-2 text-base text-slate-700">
          망설이면 이렇게 권해 보세요: <b>한국 문화 체험</b>(한복 입고 사진, 투호·딱지·팽이) · <b>떡볶이와 한국 과자</b> ·{" "}
          <b>교회는 걸어서 5분</b>. 두 가지 이상 말하면 마음이 바뀔 수 있어요.
        </p>
      </>
    );
  }
  if (stage === "contact") {
    return (
      <p className="mt-2 text-base text-slate-700">
        오늘은 시간이 없다고 한 분이에요. 지금이 아니어도 괜찮다고 하고 라인을 교환해 보세요.
      </p>
    );
  }
  return (
    <p className="mt-2 text-base text-slate-600">
      발표를 들어 달라고 부탁해 보세요. 들어 주면 발표로 이어지고, 거절당해도 끝까지 인사하면 +100이에요.
    </p>
  );
}

/** 마친 화면: 이번 결과와 다음 단계 버튼 */
function TripNext({ person, result, part }: { person: TripPerson; result: TripResult | null; part: "card" | "bar" }) {
  const router = useRouter();
  const name = person.name;
  const toStreet = (
    <Link href="/trip" prefetch className={`w-full ${result?.stage === "meet" && result.accepted ? SECONDARY_BUTTON : PRIMARY_BUTTON}`}>
      전도 거리로 돌아가기
    </Link>
  );
  let title = "";
  let body: ReactNode = null;
  let action: ReactNode = toStreet;
  if (!result) {
    body = "대화 목표까지 가지 못했어요. 전도 거리에서 다시 말을 걸면 이어서 할 수 있어요.";
  } else if (result.stage === "meet" && result.accepted) {
    title = `${josa(name, "이가")} 발표를 들어 주기로 했어요!`;
    body = (
      <>
        <span>발표할 주제를 골라 주세요.</span>
        <span className="mt-3 flex flex-col gap-2">
          {SPEECH_TOPICS.map((topic) => (
            <Link key={topic.id} href={tripHref(person, "present", topic.id)} prefetch className={`w-full ${SECONDARY_BUTTON}`}>
              {topic.label}
            </Link>
          ))}
        </span>
      </>
    );
  } else if (result.stage === "meet") {
    title = "용기를 냈어요! +100";
    body = "오늘은 바빠서 듣지 못했대요. 다른 분에게 말을 걸어 보세요.";
  } else if (result.stage === "invite" && result.accepted) {
    title = `${josa(name, "이가")} 교회에 오기로 했어요! +500`;
    body = "전도 수첩의 인도한 분에 들어갔어요.";
  } else if (result.stage === "invite") {
    title = "다음을 약속했어요 +100";
    body = "오늘은 시간이 없대요. 라인을 교환해 두면 다음에 만날 수 있어요.";
    action = (
      <button type="button" onClick={() => router.push(tripHref(person, "contact"))} className={`w-full ${PRIMARY_BUTTON}`}>
        라인 교환하러 가기
      </button>
    );
  } else if (result.accepted) {
    title = "라인을 교환했어요! +300";
    body = "가기 전에 연락해서 다시 만나요.";
  } else {
    title = "용기를 냈어요";
    body = "연락처 교환은 어렵대요. 공손하게 인사하고 헤어졌어요.";
  }
  if (part === "card") {
    return (
      <section className="mt-4 rounded-3xl border border-gold-200 bg-gold-50 px-5 py-4">
        <p className="text-base font-bold text-gold-800">전도 여행</p>
        {title && <p className="mt-1 text-xl font-bold text-slate-900">{title}</p>}
        <p className="mt-1 flex flex-col text-base text-slate-700">{body}</p>
      </section>
    );
  }
  return (
    <div className="sticky bottom-[var(--nav-h)] -mx-4 mt-6 flex flex-col gap-2 border-t border-brand-100 bg-background px-4 pt-3 pb-[max(0.75rem,var(--bar-safe))]">
      {action}
      {action !== toStreet && toStreet}
    </div>
  );
}
