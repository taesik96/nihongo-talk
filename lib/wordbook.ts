import { useSyncExternalStore } from "react";
import { nextReview } from "./review";
import type { JaDisplay } from "./ruby";
import { getBrowserClient, getMyUserId } from "./supabase/browser";

// 단어장 (2026-11-29 관리자 결정, Step 4.5). 화면(클라이언트)에서만 쓴다.
// Step 5(2026-11-29)부터 Supabase words 표에 이 사람(익명 사용자) 것으로 저장한다 (RLS: 자기 것만).
//  - 화면이 바로 바뀌게 이 기기(localStorage)에도 그대로 두고, 바꿀 때마다 DB에도 보낸다.
//  - 처음 열 때 DB 목록을 받아 합친다. 이 기기에만 있던 단어(Step 4.5에 담은 것)는 그때 DB로 옮긴다.
//  - Supabase 값이 없거나 연결이 안 되면 전처럼 이 기기에만 저장한다.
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
  /** 복습 단계 (0~5, lib/review.ts. 2026-12-04) */
  stage?: number;
  /** 다음 복습 날 (ms). 없으면 지금 */
  dueAt?: number;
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

/**
 * 로그아웃할 때 (Step 7, 2026-12-01): 이 기기에 남은 단어장 사본을 지운다.
 * 같은 휴대폰에서 다른 사람이 로그인했을 때 앞사람 단어가 그 사람 계정으로 옮겨지지 않게. 단어는 계정(DB)에 남아 있다.
 */
export function forgetLocalWords() {
  memory = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // 막혀 있으면 그대로 둔다
  }
}

/* ---------------- Supabase 맞추기 (Step 5) ---------------- */

type WordRow = {
  id: string;
  ja: string;
  ko: string;
  display: JaDisplay | null;
  source: WordSource;
  from_label: string;
  status: WordEntry["status"];
  reviews: number;
  added_at: string;
  review_stage: number | null;
  due_at: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // 아주 오래된 브라우저: 모양만 맞춘 id
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16),
  );
}

function toRow(w: WordEntry, userId: string) {
  return {
    id: w.id,
    user_id: userId,
    ja: w.ja.slice(0, 200),
    ko: w.ko.slice(0, 200),
    display: w.display,
    source: w.source,
    from_label: w.from.slice(0, 100),
    status: w.status,
    reviews: w.reviews,
    added_at: new Date(w.addedAt).toISOString(),
    review_stage: w.stage ?? 0,
    due_at: new Date(w.dueAt ?? Date.now()).toISOString(),
  };
}

function fromRow(r: WordRow): WordEntry {
  return {
    id: r.id,
    ja: r.ja,
    ko: r.ko,
    display: r.display,
    source: r.source,
    from: r.from_label,
    addedAt: Date.parse(r.added_at) || Date.now(),
    status: r.status,
    reviews: r.reviews,
    stage: r.review_stage ?? 0,
    dueAt: r.due_at ? Date.parse(r.due_at) : undefined,
  };
}

/** DB에 보내기. 실패해도 이 기기에는 남아 있다. */
async function remote(run: (userId: string) => PromiseLike<{ error: { message: string } | null }>) {
  const supabase = getBrowserClient();
  const userId = await getMyUserId();
  if (!supabase || !userId) return;
  const { error } = await run(userId);
  if (error) console.warn("[wordbook] 저장 실패:", error.message);
}

let synced: Promise<void> | null = null;

/** 처음 한 번: DB 목록과 이 기기 목록을 합친다. 이 기기에만 있는 단어는 DB로 옮긴다. */
function syncOnce(): Promise<void> {
  synced ??= (async () => {
    const supabase = getBrowserClient();
    const userId = await getMyUserId();
    if (!supabase || !userId) return;
    const { data, error } = await supabase
      .from("words")
      .select("id, ja, ko, display, source, from_label, status, reviews, added_at, review_stage, due_at")
      .order("added_at", { ascending: false })
      .limit(MAX_WORDS);
    if (error) {
      console.warn("[wordbook] 읽기 실패:", error.message);
      synced = null; // 다음에 다시 시도
      return;
    }
    const fromDb = (data as WordRow[]).map(fromRow);
    const local = readWords();
    // 이 기기에만 있는 단어 (DB에 같은 말이 없는 것). 옛 id는 DB 모양(uuid)으로 바꾼다.
    let onlyLocal = local
      .filter((w) => !findWord(fromDb, w.ja))
      .map((w) => (UUID.test(w.id) ? w : { ...w, id: newId() }));
    if (onlyLocal.length) {
      const { error: upErr } = await supabase.from("words").upsert(onlyLocal.map((w) => toRow(w, userId)));
      if (upErr) {
        // 같은 id가 이전 익명 사용자 것으로 DB에 남아 있으면(쿠키가 지워져 새 사용자가 된 경우) RLS가 막는다.
        // 새 id로 한 번 더 넣는다.
        onlyLocal = onlyLocal.map((w) => ({ ...w, id: newId() }));
        const { error: retryErr } = await supabase.from("words").insert(onlyLocal.map((w) => toRow(w, userId)));
        if (retryErr) console.warn("[wordbook] 옮기기 실패:", retryErr.message);
      }
    }
    const merged = [...fromDb, ...onlyLocal].sort((a, b) => b.addedAt - a.addedAt);
    writeWords(merged);
  })();
  return synced;
}

function subscribe(listener: () => void) {
  void syncOnce();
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
    id: newId(),
    addedAt: Date.now(),
    status: "learning",
    reviews: 0,
    // 담은 다음 날 처음 복습한다 (2026-12-04)
    stage: 0,
    dueAt: Date.now() + 86_400_000,
  };
  writeWords([entry, ...list]);
  void remote((userId) => getBrowserClient()!.from("words").insert(toRow(entry, userId)));
  return true;
}

export function removeWord(id: string) {
  writeWords(readWords().filter((w) => w.id !== id));
  if (UUID.test(id)) void remote(() => getBrowserClient()!.from("words").delete().eq("id", id));
}

export function setWordStatus(id: string, status: WordEntry["status"]) {
  const list = readWords().map((w) => (w.id === id ? { ...w, status, reviews: w.reviews + 1 } : w));
  writeWords(list);
  const word = list.find((w) => w.id === id);
  if (word && UUID.test(id)) {
    void remote(() =>
      getBrowserClient()!.from("words").update({ status: word.status, reviews: word.reviews }).eq("id", id),
    );
  }
}

/**
 * 복습 한 번 (2026-12-04): 알았으면 다음 단계·날짜로, 몰랐으면 처음 단계로 내일 다시.
 * 다섯 단계를 다 지나면 "외웠어요". 돌려주는 값은 다음 복습 날 (ms)
 */
export function reviewWord(id: string, correct: boolean): number | null {
  const now = Date.now();
  let result: ReturnType<typeof nextReview> | null = null;
  const list = readWords().map((w) => {
    if (w.id !== id) return w;
    result = nextReview(w.stage ?? 0, w.dueAt ?? now, correct, now);
    return { ...w, stage: result.stage, dueAt: result.dueAt, status: result.finished ? ("known" as const) : ("learning" as const), reviews: w.reviews + 1 };
  });
  writeWords(list);
  const word = list.find((w) => w.id === id);
  if (word && UUID.test(id)) {
    void remote(() =>
      getBrowserClient()!
        .from("words")
        .update({ status: word.status, reviews: word.reviews, review_stage: word.stage ?? 0, due_at: new Date(word.dueAt ?? now).toISOString() })
        .eq("id", id),
    );
  }
  return word?.dueAt ?? null;
}
