import { useSyncExternalStore } from "react";

// 이 기기에만 기억하는 화면 설정 (읽기 줄 켜기, 자동 듣기, 듣기 속도 같은 것).
// 개인 정보는 넣지 않는다. 저장이 막힌 브라우저(사생활 보호 모드 등)에서는 기본값으로 동작한다.

const EVENT = "nt-pref-change";

/** 저장이 막힌 브라우저에서 이번 방문 동안만 기억하는 값 */
const memory = new Map<string, string>();

function readRaw(key: string): string | null {
  if (memory.has(key)) return memory.get(key)!;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string) {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, value);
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

/** 켜고 끄는 설정 하나. [값, 바꾸기] */
export function useBooleanPref(key: string, fallback: boolean): [boolean, (value: boolean) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      const raw = readRaw(key);
      return raw === null ? fallback : raw === "1";
    },
    () => fallback,
  );
  return [value, (next: boolean) => writeRaw(key, next ? "1" : "0")];
}

/** 정해진 몇 가지 중에서 고르는 설정의 지금 값 (화면 밖 코드에서도 읽는다) */
export function readChoicePref<T extends string>(key: string, choices: readonly T[], fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = readRaw(key);
  return raw !== null && (choices as readonly string[]).includes(raw) ? (raw as T) : fallback;
}

/** 정해진 몇 가지 중에서 고르는 설정 하나. [값, 바꾸기] */
export function useChoicePref<T extends string>(
  key: string,
  choices: readonly T[],
  fallback: T,
): [T, (value: T) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => readChoicePref(key, choices, fallback),
    () => fallback,
  );
  return [value, (next: T) => writeRaw(key, next)];
}
