"use client";

import { useEffect, useState } from "react";
import type { JaDisplay } from "./ruby";
import { getBrowserClient, getMyUserId } from "./supabase/browser";

// 틀린 문장 다시 말하기 (2026-12-01 관리자: 고친 문장을 계정에 저장, docs/sql/005_retry.sql).
// AI 대화의 교정 카드와 발표 검수에서 고친 문장을 모아 두고, 다음 날 HOME "오늘은 이것만"과 /retry에서 다시 말해 본다.
// 음성은 저장하지 않는다. 로그인하지 않았거나 Supabase가 없으면 아무것도 하지 않는다.

export type RetryEntry = {
  ja: string;
  ko: string;
  display: JaDisplay | null;
  /** 내가 했던 말 (글자) */
  said: string;
  source: "talk" | "present";
  from: string;
};

export type RetryRow = RetryEntry & { id: string; created_at: string };

const EVENT = "nt-retry-change";
const clip = (text: string, max: number) => text.trim().slice(0, max);

/** 고친 문장을 모은다. 같은 문장은 한 번만 (이미 있으면 그대로) */
export async function addRetry(entries: RetryEntry[]): Promise<void> {
  const list = entries.filter((e) => e.ja.trim());
  if (!list.length) return;
  const supabase = getBrowserClient();
  const userId = await getMyUserId();
  if (!supabase || !userId) return;
  const rows = list.map((e) => ({
    user_id: userId,
    ja: clip(e.ja, 300),
    ko: clip(e.ko, 300),
    display: e.display,
    said: clip(e.said, 300),
    source: e.source,
    from_label: clip(e.from, 100),
  }));
  const { error } = await supabase.from("retry_sentences").upsert(rows, { onConflict: "user_id,ja", ignoreDuplicates: true });
  if (error) console.warn("[retry] 저장 실패 (005_retry.sql을 실행했나요?):", error.message);
  else window.dispatchEvent(new Event(EVENT));
}

/** 아직 다시 말하지 않은 문장 (오래된 것부터, 30개까지) */
export async function loadRetry(): Promise<RetryRow[]> {
  const supabase = getBrowserClient();
  const userId = await getMyUserId();
  if (!supabase || !userId) return [];
  const { data, error } = await supabase
    .from("retry_sentences")
    .select("id, ja, ko, display, said, source, from_label, created_at")
    .is("done_at", null)
    .order("created_at", { ascending: true })
    .limit(30);
  if (error) {
    console.warn("[retry] 읽기 실패:", error.message);
    return [];
  }
  return (data ?? []).map((r) => ({
    id: r.id as string,
    ja: r.ja as string,
    ko: r.ko as string,
    display: (r.display as JaDisplay | null) ?? null,
    said: r.said as string,
    source: r.source as "talk" | "present",
    from: r.from_label as string,
    created_at: r.created_at as string,
  }));
}

/** 맞게 다시 말했다 */
export async function markRetryDone(id: string): Promise<void> {
  const supabase = getBrowserClient();
  if (!supabase) return;
  const { error } = await supabase.from("retry_sentences").update({ done_at: new Date().toISOString() }).eq("id", id);
  if (error) console.warn("[retry] 표시 실패:", error.message);
  else window.dispatchEvent(new Event(EVENT));
}

/** 한국 날짜의 오늘 0시 (ms) */
function koreaTodayStart(): number {
  const kst = Date.now() + 9 * 60 * 60 * 1000;
  return kst - (kst % 86_400_000) - 9 * 60 * 60 * 1000;
}

/** HOME: 어제까지 고친 문장 중 아직 다시 말하지 않은 수. 읽기 전에는 null */
export function useRetryDue(): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      void loadRetry().then((rows) => {
        if (!alive) return;
        const start = koreaTodayStart();
        setCount(rows.filter((r) => Date.parse(r.created_at) < start).length);
      });
    };
    refresh();
    window.addEventListener(EVENT, refresh);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, refresh);
    };
  }, []);
  return count;
}
