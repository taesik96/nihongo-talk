import { useSyncExternalStore } from "react";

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

/** 입문자용으로 조금 느리게 읽는다 */
const SPEECH_RATE = 0.9;

let jaVoice: SpeechSynthesisVoice | null = null;
let ready = false;
let started = false;
const listeners = new Set<() => void>();

function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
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
  const found =
    voices.find((v) => v.lang?.replace("_", "-").toLowerCase() === "ja-jp") ??
    voices.find((v) => v.lang?.toLowerCase().startsWith("ja")) ??
    null;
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

/** 일본어를 읽는다. 일본어 음성이 없으면 아무 소리도 내지 않고 false를 돌려준다. */
export function speakJa(text: string): boolean {
  if (!canSpeak() || !text || !jaVoice) return false;
  window.speechSynthesis.cancel(); // 앞의 소리와 겹치지 않게
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = jaVoice;
  utterance.lang = jaVoice.lang || "ja-JP";
  utterance.rate = SPEECH_RATE;
  window.speechSynthesis.speak(utterance);
  return true;
}

/** 읽던 소리를 멈춘다 */
export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}
