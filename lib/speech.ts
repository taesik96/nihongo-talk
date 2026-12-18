import { useSyncExternalStore } from "react";
import { readChoicePref } from "./prefs";
import type { RubySegment } from "./ruby";

// 일본어 읽어 주기 (브라우저 speechSynthesis). 화면(클라이언트 컴포넌트)에서만 쓴다.
//
// jlpt-n2-game의 src/engine/speech.js에서 배운 점을 그대로 옮겼다.
//  - "읽어 주기 기능이 있다"와 "일본어를 읽을 수 있다"는 다르다.
//    일본어 음성이 없는데 lang만 ja-JP로 주면 한국어 음성이 엉터리로 읽어서
//    틀린 발음을 외우게 된다. 그래서 일본어 음성이 없으면 아예 읽지 않고 안내만 한다.
//  - 음성 목록은 늦게 온다(크롬은 처음에 빈 목록을 준다). voiceschanged를 기다린다.
//  - 목록이 두 번에 나눠 오기도 해서, 일본어 음성을 새로 찾을 때마다 다시 알린다.
//  - voiceschanged를 안 쏘는 브라우저가 있어 잠시 뒤 한 번 더 보고,
//    그래도 목록이 안 오면 "없음"으로 정한다. 영영 기다리게 두지 않는다.

/** 일본어 음성 상태: 준비 중 / 있음 / 없음 */
export type VoiceState = "loading" | "ok" | "none";

/**
 * 듣기 속도. 입문자용으로 기본은 조금 느리게(0.9) 읽는다.
 * 2026-11-29 관리자 결정: 대화 화면 설정에서 느리게 0.75 / 보통 0.9 / 빠르게 1.1 중에 고른다 (이 기기에 기억).
 */
export const SPEECH_RATES = ["0.75", "0.9", "1.1"] as const;
export type SpeechRate = (typeof SPEECH_RATES)[number];
export const SPEECH_RATE_KEY = "nt_speech_rate";
const DEFAULT_RATE: SpeechRate = "0.9";

/** 지금 읽고 있는지 (대화 화면의 "말하는 중" 표시) */
let speaking = false;
const speakingListeners = new Set<() => void>();
function setSpeaking(next: boolean) {
  if (speaking === next) return;
  speaking = next;
  for (const listener of [...speakingListeners]) listener();
}

/** 읽어 주는 중인지 지켜보는 훅 */
export function useSpeaking(): boolean {
  return useSyncExternalStore(
    (listener) => {
      speakingListeners.add(listener);
      return () => {
        speakingListeners.delete(listener);
      };
    },
    () => speaking,
    () => false,
  );
}

let jaVoice: SpeechSynthesisVoice | null = null;
let ready = false;
let started = false;
const listeners = new Set<() => void>();

function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/**
 * 일본어 음성이 여러 개면 더 자연스러운 것을 고른다 (2026-11-23 관리자: 음성이 부자연스럽다).
 * 앞에 있는 이름일수록 먼저 고른다. 기기에 없으면 다음 것으로 넘어간다.
 *  - Google 日本語: 크롬(PC·안드로이드)의 온라인 음성. 윈도 기본 음성(Microsoft Haruka 등)보다 자연스럽다.
 *  - "Natural"/"Online": 엣지의 신경망 음성 (Microsoft Nanami Online (Natural) 등)
 *  - Kyoko·O-ren 등 "향상된/고급" 음성: 아이폰·맥 (설정에서 내려받은 경우)
 */
const PREFERRED_VOICES: RegExp[] = [/google/i, /natural|online/i, /(enhanced|premium|향상|고급)/i, /kyoko|o-ren|otoya/i];

function pickBestVoice(japanese: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  for (const preferred of PREFERRED_VOICES) {
    const voice = japanese.find((v) => preferred.test(v.name));
    if (voice) return voice;
  }
  return japanese.find((v) => v.lang?.replace("_", "-").toLowerCase() === "ja-jp") ?? japanese[0] ?? null;
}

function markReady() {
  ready = true;
  for (const listener of [...listeners]) listener();
}

function scan() {
  if (!canSpeak()) {
    markReady();
    return;
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return; // 아직 안 왔다
  // ja-JP, ja_JP, ja 를 모두 받는다. 기기마다 표기가 다르다.
  const japanese = voices.filter((v) => v.lang?.replace("_", "-").toLowerCase().startsWith("ja"));
  const found = pickBestVoice(japanese);
  const changed = found !== jaVoice;
  jaVoice = found;
  if (changed || !ready) markReady();
}

function start() {
  if (started) return;
  started = true;
  if (!canSpeak()) {
    markReady();
    return;
  }
  scan();
  window.speechSynthesis.addEventListener("voiceschanged", scan);
  window.setTimeout(scan, 300);
  window.setTimeout(() => {
    if (!ready) markReady();
  }, 2500);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
  };
}

function getVoiceState(): VoiceState {
  if (!canSpeak()) return "none";
  if (!ready) return "loading";
  return jaVoice ? "ok" : "none";
}

/** 일본어 음성 상태를 지켜보는 훅. 서버에서 그릴 때는 "준비 중"으로 둔다. */
export function useJapaneseVoice(): VoiceState {
  return useSyncExternalStore(subscribe, getVoiceState, () => "loading");
}

/**
 * 브라우저 음성이 틀리게 읽는 낱말. 읽기 전에 히라가나로 바꿔서 넘긴다.
 * 화면에 보이는 글자는 그대로 두고, 소리로 읽을 때만 바꾼다.
 * 過越祭: 2026-11-22 관리자가 "かこまつり"로 읽는다고 알려 줌 (바른 읽기 すぎこしさい).
 * 새로 찾으면 여기에 더한다.
 */
const SPEECH_FIXES: [RegExp, string][] = [
  [/過越祭/g, "すぎこしさい"],
  [/過越/g, "すぎこし"],
  // 避ける를 브라우저 음성이 「よける」로 읽었다 (2026-12-11 관리자, 바인더 표지 둘째 문장). 이 앱의 문장은 모두 さける.
  [/避け/g, "さけ"],
];

/**
 * 소리로 읽을 글 (2026-12-13 관리자: 「何」를 엉뚱하게 읽었다).
 * 후리가나(ruby)가 있으면 한자 대신 화면에 단 읽기(히라가나)를 넘긴다. 브라우저 음성이 한자 읽기를 스스로 고르지 않게 한다.
 * 후리가나가 없을 때만 틀리게 읽는 낱말(SPEECH_FIXES)을 바꾼다.
 */
export function toSpeechText(text: string, ruby?: RubySegment[] | null): string {
  if (ruby?.length) return ruby.map((segment) => segment.r || segment.t).join("");
  let out = text;
  for (const [pattern, reading] of SPEECH_FIXES) out = out.replace(pattern, reading);
  return out;
}

/**
 * 일본어를 읽는다. 일본어 음성이 없으면 아무 소리도 내지 않고 false를 돌려준다.
 * ruby(후리가나)를 주면 한자 대신 읽기로 읽는다. 언어는 늘 ja-JP, 음성은 고른 일본어 음성으로 고정한다.
 */
export function speakJa(text: string, ruby?: RubySegment[] | null): boolean {
  if (!canSpeak() || !text || !jaVoice) return false;
  window.speechSynthesis.cancel(); // 앞의 소리와 겹치지 않게
  const utterance = new SpeechSynthesisUtterance(toSpeechText(text, ruby));
  utterance.voice = jaVoice;
  utterance.lang = "ja-JP";
  utterance.rate = Number(readChoicePref(SPEECH_RATE_KEY, SPEECH_RATES, DEFAULT_RATE));
  utterance.onstart = () => setSpeaking(true);
  utterance.onend = () => setSpeaking(false);
  utterance.onerror = () => setSpeaking(false);
  window.speechSynthesis.speak(utterance);
  return true;
}

/**
 * 스트리밍으로 받은 문장을 이어서 읽는다 (2026-12-13). first면 앞의 소리를 끊고 읽기 시작한다.
 * 서버가 보내는 것은 읽기(히라가나)라 한자 읽기를 브라우저가 고르지 않는다.
 */
export function speakJaQueued(text: string, first: boolean): boolean {
  if (!canSpeak() || !text || !jaVoice) return false;
  if (first) window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(toSpeechText(text));
  utterance.voice = jaVoice;
  utterance.lang = "ja-JP";
  utterance.rate = Number(readChoicePref(SPEECH_RATE_KEY, SPEECH_RATES, DEFAULT_RATE));
  utterance.onstart = () => setSpeaking(true);
  utterance.onend = () => {
    if (!window.speechSynthesis.pending) setSpeaking(false);
  };
  utterance.onerror = () => setSpeaking(false);
  window.speechSynthesis.speak(utterance);
  return true;
}

/**
 * 버튼을 누른 순간에 부른다: 조금 뒤(확대가 끝난 뒤 등) 저절로 읽을 소리를 휴대폰이 막지 않게,
 * 누른 순간 안에서 소리 없는 읽기를 한 번 해 둔다 (아이폰 사파리는 처음 읽기를 누른 순간 안에서만 허락한다).
 */
export function primeSpeech() {
  if (!canSpeak()) return;
  const utterance = new SpeechSynthesisUtterance(" ");
  utterance.volume = 0;
  window.speechSynthesis.speak(utterance);
}

/** 읽던 소리를 멈춘다 */
export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
  setSpeaking(false);
}
