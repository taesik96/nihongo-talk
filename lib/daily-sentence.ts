"use client";

import { useSyncExternalStore } from "react";
import { koreaDay } from "./heaven";

// HOME "오늘의 한 문장" (2026-12-25 관리자: "하루 한 문장 마스터할 수 있게 계속 보여주면 좋겠다", 사람마다 자기 순서로).
// 문장 순서는 HOME(page.tsx dailyPool)이 정한다: 전도 순서 챕터의 문장, 바인더 "재앙과 유월절"도 들어간다.
// 아직 마스터하지 않은 첫 문장이 오늘의 문장이다. 마스터한 날에는 그 문장을 "마스터 ✓"로 계속 보여 주고,
// 다음 날 다음 문장이 나온다. 하루를 쉬어도 문장을 건너뛰지 않는다. 이 기기에만 저장한다 (천국의 집 데모와 같이).

const KEY = "nt_daily_sentence_v1";
const EVENT = "nt-daily-sentence";

export type DailyState = {
  /** 마스터한 문장 id (마스터한 순서) */
  done: string[];
  /** 마지막으로 마스터한 날 (한국 날짜 YYYY-MM-DD)과 그 문장 */
  lastDay: string | null;
  lastId: string | null;
};

const EMPTY: DailyState = { done: [], lastDay: null, lastId: null };

let memory: string | null = null;
let cachedRaw: string | null | undefined;
let cachedState: DailyState = EMPTY;

function readRaw(): string | null {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): DailyState {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw) as Partial<DailyState>;
    return {
      done: Array.isArray(data.done) ? data.done.filter((id): id is string => typeof id === "string") : [],
      lastDay: typeof data.lastDay === "string" ? data.lastDay : null,
      lastId: typeof data.lastId === "string" ? data.lastId : null,
    };
  } catch {
    return EMPTY;
  }
}

function read(): DailyState {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedState = parse(raw);
  }
  return cachedState;
}

function write(next: DailyState) {
  const raw = JSON.stringify(next);
  memory = raw;
  try {
    window.localStorage.setItem(KEY, raw);
    memory = null;
  } catch {
    // 저장이 막혀 있으면 이번 방문 동안만 기억한다.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

/** 지금 상태. 서버에서 그릴 때는 null */
export function useDailySentence(): DailyState | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/**
 * 오늘의 문장. 오늘 이미 마스터했으면 그 문장(mastered true), 아니면 아직 마스터하지 않은 첫 문장.
 * 모두 마스터했으면 처음부터 다시 돈다 (복습).
 */
export function pickDaily(ids: string[], state: DailyState, today = koreaDay()): { id: string; mastered: boolean } | null {
  if (ids.length === 0) return null;
  if (state.lastDay === today && state.lastId && ids.includes(state.lastId)) return { id: state.lastId, mastered: true };
  const done = new Set(state.done);
  const next = ids.find((id) => !done.has(id));
  if (next) return { id: next, mastered: false };
  const last = state.lastId ? ids.indexOf(state.lastId) : -1;
  return { id: ids[(last + 1) % ids.length], mastered: false };
}

/** 마스터했다고 적는다. 처음 마스터한 문장이면 true (포인트는 한 번만) */
export function markDailyMastered(id: string): boolean {
  const state = read();
  const first = !state.done.includes(id);
  write({ done: first ? [...state.done, id] : state.done, lastDay: koreaDay(), lastId: id });
  return first;
}
