import "server-only";
import { connection } from "next/server";
import { CHAPTERS, ITEMS, SCENARIOS, THEMES } from "./sample-data";
import type { Chapter, Item, Scenario, Theme } from "./content";
import { describeJa } from "./furigana";
import { kanaToKorean } from "./korean-pron";
import { judgeSpeech } from "./reading";
import { isSupabaseConfigured } from "./supabase/config";
import { createUserClient } from "./supabase/server";

// 관리자 화면 (Step 6, 2026-11-30).
// 관리자 = Supabase 대시보드에서 직접 만든 이메일·비밀번호 계정 중 admins 표에 넣은 사람 (docs/sql/003_admin.sql).
// 비밀 키(secret key)는 쓰지 않는다. 화면, API, DB(RLS)가 세 번 확인한다.

export type AdminState =
  /** Supabase 값이 없다: 개발 모드에서는 샘플 데이터로 화면만 미리 본다 (저장 불가) */
  | { kind: "no-supabase" }
  /** 로그인하지 않았거나 익명 사용자 */
  | { kind: "signed-out" }
  /** 로그인했지만 admins 표에 없다 */
  | { kind: "not-admin"; email: string | null }
  | { kind: "admin"; userId: string; email: string | null };

export async function getAdminState(): Promise<AdminState> {
  // 관리자 화면은 미리 만들어 두지 않고 요청 때마다 그린다 (로그인 상태와 새 챕터 id가 매번 다르다)
  await connection();
  if (!isSupabaseConfigured()) return { kind: "no-supabase" };
  try {
    const supabase = await createUserClient();
    const { data, error } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (error || !claims?.sub || claims.is_anonymous) return { kind: "signed-out" };
    const email = typeof claims.email === "string" ? claims.email : null;
    const { data: isAdmin, error: rpcError } = await supabase.rpc("is_admin");
    if (rpcError) {
      console.warn("[admin] is_admin 확인 실패 (003_admin.sql을 실행했나요?):", rpcError.message);
      return { kind: "not-admin", email };
    }
    return isAdmin === true ? { kind: "admin", userId: claims.sub, email } : { kind: "not-admin", email };
  } catch (error) {
    console.warn("[admin] 로그인 확인 실패:", error instanceof Error ? error.message : error);
    return { kind: "signed-out" };
  }
}

/** 개발 모드에서 Supabase 없이 화면을 미리 볼 때 (저장은 막는다) */
export function isPreviewMode(state: AdminState): boolean {
  return state.kind === "no-supabase" && process.env.NODE_ENV !== "production";
}

/**
 * AI를 부르는 관리자 API(초안, 채우기)를 써도 되는가.
 * 관리자이거나, Supabase가 없는 개발 모드(미리 보기)일 때만.
 */
export async function checkAdminApi(): Promise<{ ok: true; state: AdminState } | { ok: false; status: number; error: string }> {
  const state = await getAdminState();
  if (state.kind === "admin" || isPreviewMode(state)) return { ok: true, state };
  if (state.kind === "no-supabase") return { ok: false, status: 501, error: "저장소가 아직 연결되지 않았어요." };
  return { ok: false, status: 403, error: "관리자만 쓸 수 있어요. 관리자 계정으로 로그인해 주세요." };
}

export type AdminContent = {
  themes: Theme[];
  chapters: Chapter[];
  items: Item[];
  scenarios: Scenario[];
  from: "supabase" | "sample";
};

function bySortOrder<T extends { sort_order: number }>(a: T, b: T): number {
  return a.sort_order - b.sort_order;
}

/**
 * 관리자 화면이 보는 콘텐츠. 캐시를 거치지 않고 지금 DB 값을 읽는다 (방금 저장한 것이 바로 보이게).
 * 미리 보기 모드면 샘플 데이터.
 */
export async function readAdminContent(state: AdminState): Promise<AdminContent> {
  if (state.kind !== "admin") {
    return { themes: THEMES, chapters: CHAPTERS, items: ITEMS, scenarios: SCENARIOS, from: "sample" };
  }
  const supabase = await createUserClient();
  const [themes, chapters, items, scenarios] = await Promise.all([
    supabase.from("themes").select("id, title, description, sort_order"),
    supabase.from("chapters").select("id, theme_id, title, description, sort_order, ai_locked"),
    supabase
      .from("items")
      .select("id, chapter_id, kind, ja, reading, pron_ko, meaning_ko, sort_order, source")
      .range(0, 4999),
    supabase
      .from("scenarios")
      .select(
        "id, chapter_id, description_ko, learner_role, ai_role, setting, first_speaker, opening_item_id, reactions, goal, steps",
      ),
  ]);
  const error = themes.error ?? chapters.error ?? items.error ?? scenarios.error;
  if (error) throw new Error(`콘텐츠를 읽지 못했어요: ${error.message}`);
  return {
    themes: (themes.data as Theme[]).sort(bySortOrder),
    chapters: (chapters.data as Chapter[]).sort(bySortOrder),
    items: (items.data as Item[]).sort(bySortOrder),
    scenarios: (scenarios.data ?? []).map((s) => ({ ...s, steps: Array.isArray(s.steps) ? s.steps : [] })) as Scenario[],
    from: "supabase",
  };
}

/* ---------------- 카드 검사 (AI 안 부름) ---------------- */

const HANGUL = /[가-힣]/;

/**
 * 카드를 저장하기 전에 볼 것 (경고만 하고 막지는 않는다).
 * - 말하기 판정: 문장을 사전이 읽은 소리와 적은 읽기가 100% 같아야, 그대로 말했을 때 통과한다 (CLAUDE.md Step 3 메모).
 * - 이 교회 예배는 토요일: 일요일 예배 표현
 */
export async function checkCard(card: { ja: string; reading: string; pron_ko: string; meaning_ko: string }): Promise<string[]> {
  const warnings: string[] = [];
  const ja = card.ja.trim();
  if (!ja) return ["일본어가 비어 있어요."];
  if (!card.reading.trim()) warnings.push("읽기(히라가나)가 비어 있어요.");
  if (!card.pron_ko.trim()) warnings.push("한글 발음이 비어 있어요.");
  if (!card.meaning_ko.trim()) warnings.push("뜻이 비어 있어요.");
  if (HANGUL.test(ja)) warnings.push("일본어 칸에 한글이 있어요.");
  if (/[0-9０-９]/.test(ja)) warnings.push("숫자는 한자나 가나로 적는 편이 읽기 판정에 안전해요.");
  if (/日曜/.test(ja) && /教会|礼拝/.test(ja)) warnings.push("이 교회 예배는 토요일이에요. 일요일 예배 표현이 있어요.");
  if (card.reading.trim()) {
    try {
      const judged = await judgeSpeech(card.reading, [ja]);
      if (judged.ratio < 1) {
        warnings.push(
          `말하기 판정에서 사전은 「${judged.heardReading}」로 읽어요 (적은 읽기와 ${Math.round(judged.ratio * 100)}% 일치). 그대로 말해도 통과하기 어려울 수 있으니 읽기를 확인하거나 Claude에게 사전 고치기를 부탁해 주세요.`,
        );
      }
    } catch (error) {
      console.warn("[admin] 읽기 검사 실패:", error instanceof Error ? error.message : error);
    }
  }
  return warnings;
}

/** 일본어만 적었을 때 읽기와 한글 발음을 사전으로 채운다 (AI 안 부름, 관리자가 확인한다) */
export async function fillReading(ja: string): Promise<{ reading: string; pron_ko: string }> {
  const display = await describeJa(ja);
  // 한자에만 읽기가 붙고, 가나(가타카나 포함)와 문장부호는 그대로 남는다 (카드 적는 법과 같다)
  // 사전은 「？」를 「?」로 바꿔서, 적은 문장과 같은 문장부호로 되돌린다
  let reading = display.ruby.map((seg) => seg.r ?? seg.t).join("").trim();
  if (ja.includes("？")) reading = reading.replace(/\?/g, "？");
  if (ja.includes("！")) reading = reading.replace(/!/g, "！");
  const pron = display.pron.trim();
  // 발음 줄은 「。」를 떼어 내서, 문장 카드처럼 「.」를 붙인다
  const pron_ko = /。$/.test(ja.trim()) && !/[.?!]$/.test(pron) ? `${pron}.` : pron;
  return { reading, pron_ko };
}

/** 저장되어 있는 챕터가 잠금(ai_locked)인가. 없는 챕터(새로 만드는 중)면 false */
export async function isStoredChapterLocked(state: AdminState, chapterId: string): Promise<boolean> {
  if (state.kind !== "admin") return CHAPTERS.find((c) => c.id === chapterId)?.ai_locked ?? false;
  const supabase = await createUserClient();
  const { data, error } = await supabase.from("chapters").select("ai_locked").eq("id", chapterId).maybeSingle();
  if (error) throw new Error(`챕터를 읽지 못했어요: ${error.message}`);
  return data?.ai_locked === true;
}

const KANJI = /[㐀-鿿]/;

/**
 * AI 초안 카드 다듬기 (2026-11-30 시험에서 본 것).
 * - 읽기에 한자가 남아 있으면 사전 읽기로 바꾼다 (「ここが教会です。」를 읽기에 그대로 적은 적이 있다).
 * - 단어 발음은 앱의 규칙(kanaToKorean)으로 만든다 (CLAUDE.md: 단어 한글 발음은 이 규칙). AI가 「病院」을 "보-인"으로 적은 적이 있다.
 * - 문장 발음 끝의 「。」「？」는 「.」「?」로 바꾼다 (카드 발음 줄 모양과 맞춘다).
 */
export async function tidyDraftCard(card: { kind: "word" | "sentence"; ja: string; reading: string; pron_ko: string; meaning_ko: string }) {
  const notes: string[] = [];
  let reading = card.reading.trim();
  if (!reading || KANJI.test(reading)) {
    reading = (await fillReading(card.ja)).reading;
    notes.push("AI가 적은 읽기에 한자가 남아 있어 사전 읽기로 바꿨어요. 맞는지 확인해 주세요.");
  }
  const pron_ko =
    card.kind === "word"
      ? kanaToKorean(reading.replace(/[、。？！?!\s]/g, ""))
      : card.pron_ko.trim().replace(/。/g, ".").replace(/？/g, "?").replace(/！/g, "!").replace(/、/g, ",");
  return { ...card, ja: card.ja.trim(), reading, pron_ko, meaning_ko: card.meaning_ko.trim(), notes };
}
