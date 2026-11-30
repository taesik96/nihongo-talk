"use client";

import { useEffect, useState } from "react";
import { gain } from "./heaven";
import { getBrowserClient, getMyUserId } from "./supabase/browser";

// 챕터 진도와 하루 학습 기록 (Step 5, 2026-11-29). 화면(브라우저)에서만 쓴다.
// Supabase의 progress·daily_activity 표에 이 사람(익명 사용자) 것만 저장한다 (RLS).
// Supabase 값이 없거나 저장이 안 되면 조용히 넘어간다 (학습은 그대로 할 수 있다).

export type ChapterProgress = {
  chapter_id: string;
  /** 배우기에서 마지막으로 본 카드 (0부터) */
  learn_index: number;
  learn_done: boolean;
  speak_done: boolean;
  talk_done: boolean;
};

type ProgressPatch = Partial<Omit<ChapterProgress, "chapter_id">>;

const EVENT = "nt-progress-change";
let cache: Record<string, ChapterProgress> | null = null;
let loading: Promise<Record<string, ChapterProgress>> | null = null;

/** 내 진도 전체 (챕터 id → 진도). 한 번 읽으면 이번 방문 동안 기억한다. */
export function loadProgress(): Promise<Record<string, ChapterProgress>> {
  if (cache) return Promise.resolve(cache);
  loading ??= (async () => {
    const supabase = getBrowserClient();
    const userId = await getMyUserId();
    if (!supabase || !userId) return {};
    const { data, error } = await supabase
      .from("progress")
      .select("chapter_id, learn_index, learn_done, speak_done, talk_done");
    if (error) {
      console.warn("[progress] 읽기 실패:", error.message);
      loading = null;
      return {};
    }
    const loaded: Record<string, ChapterProgress> = Object.fromEntries(
      (data ?? []).map((row) => [row.chapter_id, row as ChapterProgress]),
    );
    cache = loaded;
    return loaded;
  })();
  return loading;
}

/** 챕터 진도를 고친다. 끝낸 표시(done)는 한 번 켜지면 끄지 않는다. */
export async function saveProgress(chapterId: string, patch: ProgressPatch): Promise<void> {
  const supabase = getBrowserClient();
  const userId = await getMyUserId();
  if (!supabase || !userId) return;
  const current = (await loadProgress())[chapterId];
  const next: ChapterProgress = {
    chapter_id: chapterId,
    learn_index: patch.learn_index ?? current?.learn_index ?? 0,
    learn_done: Boolean(current?.learn_done || patch.learn_done),
    speak_done: Boolean(current?.speak_done || patch.speak_done),
    talk_done: Boolean(current?.talk_done || patch.talk_done),
  };
  if (
    current &&
    current.learn_index === next.learn_index &&
    current.learn_done === next.learn_done &&
    current.speak_done === next.speak_done &&
    current.talk_done === next.talk_done
  ) {
    return;
  }
  cache = { ...(cache ?? {}), [chapterId]: next };
  window.dispatchEvent(new Event(EVENT));
  const { error } = await supabase
    .from("progress")
    .upsert({ user_id: userId, ...next, updated_at: new Date().toISOString() }, { onConflict: "user_id,chapter_id" });
  if (error) console.warn("[progress] 저장 실패:", error.message);
}

/** 진도를 지켜보는 훅. 처음에는 null(읽는 중). */
export function useProgress(): Record<string, ChapterProgress> | null {
  const [value, setValue] = useState<Record<string, ChapterProgress> | null>(cache);
  useEffect(() => {
    let alive = true;
    const update = () => {
      void loadProgress().then((p) => {
        if (alive) setValue({ ...p });
      });
    };
    update();
    window.addEventListener(EVENT, update);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, update);
    };
  }, []);
  return value;
}

/* ---------------- 하루 학습 기록 ---------------- */

const pending = { cards: 0, speak: 0, talk: 0 };
let flushTimer: number | null = null;

async function flushActivity() {
  flushTimer = null;
  const batch = { ...pending };
  pending.cards = pending.speak = pending.talk = 0;
  if (!batch.cards && !batch.speak && !batch.talk) return;
  const supabase = getBrowserClient();
  const userId = await getMyUserId();
  if (!supabase || !userId) return;
  const { error } = await supabase.rpc("bump_activity", {
    p_cards: batch.cards,
    p_speak: batch.speak,
    p_talk: batch.talk,
  });
  if (error) console.warn("[activity] 저장 실패:", error.message);
}

/**
 * 오늘 한 일을 더한다 (본 카드 수, 말하기 통과 수, 대화에서 보낸 말 수).
 * 여러 번 불러도 몇 초씩 모아서 한 번에 보낸다. 화면을 떠날 때도 보낸다.
 */
export function recordActivity(kind: keyof typeof pending, count = 1) {
  if (typeof window === "undefined") return;
  // 천국의 집 데모 (2026-11-30): 공부한 만큼 경험치·포인트가 이 기기에 쌓인다
  gain(kind === "cards" ? "card" : kind, count);
  pending[kind] += count;
  if (flushTimer === null) flushTimer = window.setTimeout(() => void flushActivity(), 3000);
}

if (typeof window !== "undefined") {
  const flushNow = () => {
    if (flushTimer !== null) {
      window.clearTimeout(flushTimer);
      void flushActivity();
    }
  };
  window.addEventListener("pagehide", flushNow);
  // 휴대폰은 다른 앱으로 넘어갈 때 보내 둔다 (페이지가 아직 살아 있어서 보내기가 끝난다).
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushNow();
  });
}
