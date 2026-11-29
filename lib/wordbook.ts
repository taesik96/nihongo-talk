import { useSyncExternalStore } from "react";
import type { JaDisplay } from "./ruby";

// 단어장 (2026-11-29 관리자 결정, Step 4.5). 화면(클라이언트)에서만 쓴다.
// 지금은 이 기기(브라우저 localStorage)에만 저장한다. Step 5에서 저장소로 옮긴다.
// 아이폰 사파리는 7일 동안 안 쓰면 지울 수 있다. 저장이 막힌 브라우저에서는 이번 방문 동안만 기억한다.
// 단어와 문장만 담는다. 이름·연락처 같은 개인 정보는 넣지 않는다.

/** 어디서 담았는지: 배우기 카드 / 대화 교정 / 선생님 카드 / 상대 말 / 내가 적음 */
export type WordSource = "card" | "correction" | "teacher" | "ai" | "mine";

export type WordEntry = {
  id: string;
  /** 일본어 (단어나 문장) */
  ja: string;
  /** 한국어 뜻 */
  ko: string;
  /** 후리가나·한글 발음 (없으면 글자만 보여 준다) */
  display: JaDisplay | null;
  source: WordSource;
  /** 담은 곳 이름 (챕터나 캐릭터) */
  from: string;
  addedAt: number;
  /** 외우는 중 / 외웠어요 */
  status: "learning" | "known";
  /** 카드로 본 횟수 */
  reviews: number;
};

export type NewWord = Pick<WordEntry, "ja" | "ko" | "display" | "source" | "from">;

export const SOURCE_LABEL: Record<WordSource, string> = {
  card: "배우기 카드",
  correction: "대화 교정",
  teacher: "선생님 카드",
  ai: "상대가 한 말",
  mine: "내가 적음",
};

const KEY = "nt_wordbook_v1";
const EVENT = "nt-wordbook-change";
/** 너무 많이 쌓여 저장이 넘치지 않게 */
const MAX_WORDS = 500;
const EMPTY: WordEntry[] = [];

let memory: string | null = null;
let cachedRaw: string | null | undefined;
let cachedList: WordEntry[] = EMPTY;

function readRaw(): string | null {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): WordEntry[] {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return EMPTY;
    return data.filter(
      (w): w is WordEntry =>
        w && typeof w === "object" && typeof w.id === "string" && typeof w.ja === "string" && typeof w.ko === "string",
    );
  } catch {
    return EMPTY;
  }
}

/** 지금 단어장 (바뀌지 않았으면 같은 배열을 돌려준다) */
export function readWords(): WordEntry[] {
  if (typeof window === "undefined") return EMPTY;
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedList = parse(raw);
  }
  return cachedList;
}

function writeWords(list: WordEntry[]) {
  const raw = JSON.stringify(list.slice(0, MAX_WORDS));
  memory = raw;
  try {
    window.localStorage.setItem(KEY, raw);
    memory = null; // 저장되면 localStorage를 믿는다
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

/** 단어장을 지켜보는 훅. 서버에서 그릴 때는 빈 목록. */
export function useWords(): WordEntry[] {
  return useSyncExternalStore(subscribe, readWords, () => EMPTY);
}

/** 같은 말인지 비교할 때: 문장부호·띄어쓰기를 뺀다 */
export function wordKey(ja: string): string {
  return ja.normalize("NFKC").replace(/[\s、。，．,.!！?？…・「」『』（）()〜~]/g, "");
}

/** 이미 담은 말이면 그 항목 */
export function findWord(list: WordEntry[], ja: string): WordEntry | undefined {
  const key = wordKey(ja);
  return list.find((w) => wordKey(w.ja) === key);
}

/** 담기. 이미 있으면 담지 않고 false. */
export function addWord(word: NewWord): boolean {
  const list = readWords();
  if (!word.ja.trim() || findWord(list, word.ja)) return false;
  const entry: WordEntry = {
    ...word,
    ja: word.ja.trim().slice(0, 200),
    ko: word.ko.trim().slice(0, 200),
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    addedAt: Date.now(),
    status: "learning",
    reviews: 0,
  };
  writeWords([entry, ...list]);
  return true;
}

export function removeWord(id: string) {
  writeWords(readWords().filter((w) => w.id !== id));
}

export function setWordStatus(id: string, status: WordEntry["status"]) {
  writeWords(readWords().map((w) => (w.id === id ? { ...w, status, reviews: w.reviews + 1 } : w)));
}
