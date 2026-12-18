import { useSyncExternalStore } from "react";
import { clipOf, type Clip } from "./recordings";
import type { RubySegment } from "./ruby";
import { speakJa, stopSpeaking } from "./speech";

// 사람 녹음 구간 재생 (2026-12-18). 한 녹음 파일에서 [시작, 끝] 구간만 틀고 멈춘다.
// 화면 하나에 오디오 요소 하나만 쓴다 (휴대폰에서 소리가 겹치지 않게).

let audio: HTMLAudioElement | null = null;
let stopAt = 0;
let timer = 0;
let playingKey: string | null = null;
let finish: ((completed: boolean) => void) | null = null;
const listeners = new Set<() => void>();

function setPlaying(key: string | null) {
  if (playingKey === key) return;
  playingKey = key;
  for (const listener of [...listeners]) listener();
}

function keyOf(clip: Clip): string {
  return `${clip.src}#${clip.start}`;
}

function getAudio(src: string): HTMLAudioElement {
  if (!audio) {
    audio = new Audio();
    audio.preload = "auto";
  }
  if (!audio.src.endsWith(src)) audio.src = src;
  return audio;
}

function done(completed: boolean) {
  window.clearTimeout(timer);
  if (audio && !audio.paused) audio.pause();
  setPlaying(null);
  const callback = finish;
  finish = null;
  callback?.(completed);
}

/**
 * 끝 지점을 지켜본다. 화면 그리기 주기(requestAnimationFrame)는 화면이 가려지거나 꺼지면 멈춰서
 * 타이머로 본다: 남은 시간이 길면 그만큼 기다렸다가, 끝이 가까우면 짧게 자주 본다.
 */
function watch() {
  if (!audio || !finish) return;
  if (audio.currentTime >= stopAt || audio.ended) {
    done(true);
    return;
  }
  if (audio.paused) {
    // 다른 앱 소리, 이어폰 빼기 등으로 브라우저가 멈췄다
    done(false);
    return;
  }
  const left = ((stopAt - audio.currentTime) / (audio.playbackRate || 1)) * 1000;
  timer = window.setTimeout(watch, Math.max(20, Math.min(left - 40, 250)));
}

/** 미리 받아 두기 (화면을 열 때). 처음 누를 때 기다리지 않게 */
export function preloadRecording(src: string) {
  if (typeof window === "undefined") return;
  getAudio(src).load();
}

/**
 * 녹음 구간을 튼다. 끝까지 들으면 true, 중간에 멈추거나 다른 소리로 바뀌면 false.
 * rate: 재생 속도 (1 = 원래 빠르기). 음 높이는 그대로 둔다.
 */
export function playClip(clip: Clip, rate = 1): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  stopSpeaking();
  if (finish) done(false);
  const el = getAudio(clip.src);
  el.playbackRate = rate;
  el.preservesPitch = true;
  stopAt = clip.end;
  setPlaying(keyOf(clip));
  return new Promise<boolean>((resolve) => {
    finish = resolve;
    const start = () => {
      el.currentTime = clip.start;
      el.play().then(
        () => {
          timer = window.setTimeout(watch, 50);
        },
        () => done(false),
      );
    };
    if (el.readyState >= 1) start();
    else el.addEventListener("loadedmetadata", start, { once: true });
  });
}

/** 녹음 재생을 멈춘다 */
export function stopClip() {
  if (finish || playingKey) done(false);
}

/** 지금 이 구간을 틀고 있는지 (버튼 모양 바꾸기) */
export function useClipPlaying(clip: Clip | null): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => Boolean(clip) && playingKey === (clip ? keyOf(clip) : ""),
    () => false,
  );
}

/** 녹음이 있으면 사람 목소리로, 없으면 브라우저 음성으로 카드를 읽는다 */
export function listenItem(item: { id: string; ja: string; ruby?: RubySegment[] | null }): boolean {
  const clip = clipOf(item.id);
  if (clip) {
    void playClip(clip);
    return true;
  }
  return speakJa(item.ja, item.ruby);
}
