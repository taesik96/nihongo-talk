"use client";

import { getBrowserClient, getMyUserId } from "./supabase/browser";

// Step 8 마무리와 내 기록 (2026-12-01, docs/sql/007_records.sql).
// - AI 대화를 마치면 한 줄(talk_sessions): 보낸 말 수, 힌트 없이 혼자 말한 수, 교정 받은 수, 목표, AI 총평.
// - 말하기 판정 점수(0~100)를 날마다 더한다(daily_activity.speak_score_sum/count): 일치율이 늘었는지 본다.
// 대화 전문과 음성은 저장하지 않는다. 로그인하지 않았거나 Supabase가 없으면 아무것도 하지 않는다.

export type TalkSessionRow = {
  chapter_id: string;
  title: string;
  said: number;
  unaided: number;
  corrected: number;
  goal_reached: boolean;
  summary: string[];
  tip: string;
};

export type SavedTalkSession = TalkSessionRow & { id: string; created_at: string };

export type DayActivity = {
  day: string;
  cards_seen: number;
  speak_passed: number;
  talk_turns: number;
  speak_score_sum: number;
  speak_score_count: number;
};

export type RecentCorrection = { id: string; ja: string; ko: string; said: string; from_label: string; created_at: string; done_at: string | null };

const clamp = (n: number) => Math.max(0, Math.min(200, Math.round(n)));

/** 대화를 마친 기록을 저장한다 (대화당 한 번). 실패해도 화면은 그대로 둔다 */
export async function saveTalkSession(row: TalkSessionRow): Promise<void> {
  if (row.said <= 0) return;
  const supabase = getBrowserClient();
  const userId = await getMyUserId();
  if (!supabase || !userId) return;
  const said = clamp(row.said);
  const { error } = await supabase.from("talk_sessions").insert({
    user_id: userId,
    chapter_id: row.chapter_id.slice(0, 60),
    title: row.title.slice(0, 60),
    said,
    unaided: Math.min(clamp(row.unaided), said),
    corrected: clamp(row.corrected),
    goal_reached: row.goal_reached,
    summary: row.summary.slice(0, 5).map((s) => s.slice(0, 300)),
    tip: row.tip.slice(0, 300),
  });
  if (error) console.warn("[records] 대화 기록 저장 실패 (007_records.sql을 실행했나요?):", error.message);
}

/* ---------------- 말하기 일치율 ---------------- */

const pendingScore = { sum: 0, count: 0 };
let scoreTimer: number | null = null;

async function flushScore() {
  scoreTimer = null;
  const batch = { ...pendingScore };
  pendingScore.sum = pendingScore.count = 0;
  if (!batch.count) return;
  const supabase = getBrowserClient();
  const userId = await getMyUserId();
  if (!supabase || !userId) return;
  const { error } = await supabase.rpc("bump_speak_score", { p_sum: batch.sum, p_count: batch.count });
  if (error) console.warn("[records] 일치율 저장 실패 (007_records.sql을 실행했나요?):", error.message);
}

/** 말하기 판정 결과(0~1)를 더한다. 몇 초씩 모아서 보내고, 화면을 떠날 때도 보낸다 */
export function recordSpeakScore(ratio: number) {
  if (typeof window === "undefined" || !Number.isFinite(ratio)) return;
  pendingScore.sum += Math.round(Math.max(0, Math.min(1, ratio)) * 100);
  pendingScore.count += 1;
  if (scoreTimer === null) scoreTimer = window.setTimeout(() => void flushScore(), 3000);
}

if (typeof window !== "undefined") {
  const flushNow = () => {
    if (scoreTimer !== null) {
      window.clearTimeout(scoreTimer);
      void flushScore();
    }
  };
  window.addEventListener("pagehide", flushNow);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushNow();
  });
}

/* ---------------- 내 기록 읽기 ---------------- */

export type Records = {
  sessions: SavedTalkSession[];
  days: DayActivity[];
  corrections: RecentCorrection[];
  /** 로그인하지 않았거나 Supabase가 없으면 false */
  signedIn: boolean;
};

export async function loadRecords(): Promise<Records> {
  const supabase = getBrowserClient();
  const userId = await getMyUserId();
  if (!supabase || !userId) return { sessions: [], days: [], corrections: [], signedIn: false };
  const since = new Date(Date.now() - 56 * 86400000).toISOString().slice(0, 10);
  const [sessions, days, corrections] = await Promise.all([
    supabase
      .from("talk_sessions")
      .select("id, chapter_id, title, said, unaided, corrected, goal_reached, summary, tip, created_at")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase.from("daily_activity").select("*").gte("day", since).order("day", { ascending: true }),
    supabase
      .from("retry_sentences")
      .select("id, ja, ko, said, from_label, created_at, done_at")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);
  for (const r of [sessions, days, corrections]) if (r.error) console.warn("[records] 읽기 실패:", r.error.message);
  return {
    sessions: (sessions.data ?? []) as SavedTalkSession[],
    days: ((days.data ?? []) as Partial<DayActivity>[]).map((d) => ({
      day: String(d.day),
      cards_seen: d.cards_seen ?? 0,
      speak_passed: d.speak_passed ?? 0,
      talk_turns: d.talk_turns ?? 0,
      speak_score_sum: d.speak_score_sum ?? 0,
      speak_score_count: d.speak_score_count ?? 0,
    })),
    corrections: (corrections.data ?? []) as RecentCorrection[],
    signedIn: true,
  };
}

/** 대화 기록을 지운다 (내 기록 화면에서) */
export async function deleteTalkSession(id: string): Promise<boolean> {
  const supabase = getBrowserClient();
  if (!supabase) return false;
  const { error } = await supabase.from("talk_sessions").delete().eq("id", id);
  if (error) console.warn("[records] 지우기 실패:", error.message);
  return !error;
}
