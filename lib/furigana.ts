import "server-only";

import type { KuromojiToken } from "kuroshiro-analyzer-kuromoji";
import { kanaToKorean } from "./korean-pron";
import { getAnalyzer } from "./reading";

// 후리가나(한자 위 작은 히라가나)와 한글 발음을 만든다. 서버에서만 쓴다.
// 원칙 (2026-11-23 관리자): 이 앱의 모든 한자에는 후리가나를 단다.
//  - 카드 문장: 사람이 적은 읽기(reading)를 한자에 나눠 붙인다. 사전보다 사람이 맞다.
//  - AI 대화처럼 읽기가 없는 문장: 형태소 분석(kuromoji)으로 만든다.

import type { Item } from "./content";
import type { ItemView, JaDisplay, RubySegment } from "./ruby";

export type { JaDisplay, RubySegment };

const PUNCT_CHARS = "\\s、。，．,.!！?？…・「」『』（）()〜~：:；;\"'“”‘’";
const PUNCT = new RegExp(`[${PUNCT_CHARS}]`);
/** 히라가나, 가타카나(ヶ 빼고), 장음 */
const KANA = /[\u3041-\u3096\u30a1-\u30f5\u30f7-\u30fa\u30fc]/;

function toHira(text: string): string {
  return text.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

/** 후리가나가 필요한 글자 (한자, 숫자, 々, ヶ 등) */
function needsRuby(char: string): boolean {
  return !KANA.test(char) && !PUNCT.test(char);
}

type Run = { kind: "ruby" | "kana" | "punct"; text: string };

function splitRuns(text: string): Run[] {
  const runs: Run[] = [];
  for (const char of text) {
    const kind = PUNCT.test(char) ? "punct" : needsRuby(char) ? "ruby" : "kana";
    const last = runs[runs.length - 1];
    if (last && last.kind === kind) last.text += char;
    else runs.push({ kind, text: char });
  }
  return runs;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * 글자와 그 읽기를 맞춰 한자 덩어리마다 후리가나를 나눈다.
 * 예: 待ち合わせ + まちあわせ → 待(ま)ち合(あ)わせ. 맞출 수 없으면 null.
 */
export function alignReading(surface: string, reading: string): RubySegment[] | null {
  const runs = splitRuns(surface);
  if (!runs.some((run) => run.kind === "ruby")) return runs.map((run) => ({ t: run.text }));
  // 문장부호는 글과 읽기 어느 쪽에 있든 없든 맞춘다. 후리가나에는 문장부호가 들어가지 않게 한다.
  const target = toHira(reading).normalize("NFKC");
  const anyPunct = `[${PUNCT_CHARS}]*`;
  const pattern = runs
    .map((run) =>
      // 한자 하나는 적어도 가나 한 글자로 읽는다 (七日目 → な 처럼 짧게 잘리지 않게)
      run.kind === "ruby"
        ? `([^${PUNCT_CHARS}]{${[...run.text].length},}?)`
        : run.kind === "kana"
          ? escapeRegExp(toHira(run.text))
          : "",
    )
    .join(anyPunct);
  const match = new RegExp(`^${anyPunct}${pattern}${anyPunct}$`).exec(target);
  if (!match) return null;
  let group = 1;
  return runs.map((run) => (run.kind === "ruby" ? { t: run.text, r: match[group++] } : { t: run.text }));
}

/**
 * 사전(IPADIC)이 틀리게 읽는 말. 후리가나·발음을 직접 정한다.
 * lib/reading.ts의 READING_FIXES와 같은 낱말이다 (판정용은 그쪽).
 */
const FIXED_WORDS: { pattern: RegExp; reading: (match: string) => string }[] = [
  { pattern: /過越祭/g, reading: () => "すぎこしさい" },
  { pattern: /日本語/g, reading: () => "にほんご" }, // 日本 + 語(かたり)로 나뉘어 읽혀서
  { pattern: /日本/g, reading: () => "にほん" },
  { pattern: /何(?=です|でしょう)/g, reading: () => "なん" },
  { pattern: /七日目/g, reading: () => "なのかめ" },
  // 성경 말투 (2026-12-18 영생의 길 유월절 발표): 사전은 ごことば·ごこころ·おも·かえつ·せぜ로 읽는다
  { pattern: /過越(?!祭)/g, reading: () => "すぎこし" },
  { pattern: /御言葉/g, reading: () => "みことば" },
  { pattern: /御心/g, reading: () => "みこころ" },
  { pattern: /主(?=の過越|の祭り|よ)/g, reading: () => "しゅ" },
  { pattern: /世々/g, reading: () => "よよ" },
  { pattern: /あなた方/g, reading: () => "あなたがた" },
  // 천국 가족과 지상 가족 발표 (2026-12-24): 사전은 ひじりしょ·そうぞくじん·あるじ로 읽는다
  { pattern: /聖所/g, reading: () => "せいじょ" },
  { pattern: /相続人/g, reading: () => "そうぞくにん" },
  { pattern: /(?<=全能の)主/g, reading: () => "しゅ" },
  { pattern: /投壺/g, reading: () => "とうこ" }, // 사전에 없는 낱말 (2026-11-30)
  { pattern: /\d+分/g, reading: (m) => minutesReading(Number(m.slice(0, -1))) ?? "" },
  // 사전은 通った를 늘 とおった(지나갔다)로 읽는다. 장소에 "다니다"면 かよう (2026-11-29, 「教会に通ったことある？」).
  {
    pattern: /(?<=(?:教会|学校|大学|会社|病院|塾|ジム|教室|幼稚園|保育園|日本語学校)に)通(?:って|った|っ|い|う|わ|え|お)/g,
    reading: (m) => "かよ" + m.slice(1),
  },
  // 사전은 辛い를 늘 つらい(괴롭다)로 읽는다. 음식·맛 이야기면 からい (2026-11-29).
  {
    pattern: /辛(?=い(?:もの|物|の|料理|ラーメン|チゲ|食べ物|です|けど|よ|ね)|すぎ|くて|くない|かった|そう|さ)/g,
    reading: () => "から",
  },
];

const KANA_DIGITS = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう"];
const MINUTE_ENDINGS = ["", "いっぷん", "にふん", "さんぷん", "よんぷん", "ごふん", "ろっぷん", "ななふん", "はっぷん", "きゅうふん"];

function minutesReading(value: number): string | null {
  if (!Number.isInteger(value) || value <= 0 || value >= 100) return null;
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  const tensPart = tens === 0 ? "" : (tens === 1 ? "" : KANA_DIGITS[tens]) + (ones === 0 ? "じゅっぷん" : "じゅう");
  return tensPart + (ones === 0 ? "" : MINUTE_ENDINGS[ones]);
}

/** 글을 "직접 정한 말"과 "나머지"로 나눈다 */
function splitFixed(text: string): { text: string; reading?: string }[] {
  const marks: { start: number; end: number; reading: string }[] = [];
  for (const fix of FIXED_WORDS) {
    for (const m of text.matchAll(fix.pattern)) {
      const reading = fix.reading(m[0]);
      if (!reading) continue;
      const start = m.index ?? 0;
      const end = start + m[0].length;
      if (!marks.some((mark) => start < mark.end && end > mark.start)) marks.push({ start, end, reading });
    }
  }
  marks.sort((a, b) => a.start - b.start);
  const parts: { text: string; reading?: string }[] = [];
  let at = 0;
  for (const mark of marks) {
    if (mark.start > at) parts.push({ text: text.slice(at, mark.start) });
    parts.push({ text: text.slice(mark.start, mark.end), reading: mark.reading });
    at = mark.end;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

type Piece = { surface: string; reading?: string; pron?: string; particle: boolean };

/** 형태소로 나눈다. 직접 정한 말은 한 덩어리로 둔다. */
async function toPieces(text: string): Promise<Piece[]> {
  const analyzer = await getAnalyzer();
  const pieces: Piece[] = [];
  for (const part of splitFixed(text.normalize("NFKC"))) {
    if (part.reading) {
      pieces.push({ surface: part.text, reading: part.reading, pron: part.reading, particle: false });
      continue;
    }
    if (!part.text) continue;
    const tokens: KuromojiToken[] = await analyzer.parse(part.text);
    for (const token of tokens) {
      pieces.push({
        surface: token.surface_form,
        reading: token.reading,
        pron: token.pronunciation ?? token.reading,
        particle: token.pos === "助詞",
      });
    }
  }
  return pieces;
}

function piecesToRuby(pieces: Piece[]): RubySegment[] {
  const segments: RubySegment[] = [];
  for (const piece of pieces) {
    const aligned = piece.reading ? alignReading(piece.surface, piece.reading) : null;
    for (const seg of aligned ?? [{ t: piece.surface }]) {
      const last = segments[segments.length - 1];
      // 후리가나 없는 조각은 이어 붙여 둔다 (화면 요소 수를 줄이려고)
      if (!seg.r && last && !last.r) last.t += seg.t;
      else segments.push({ ...seg });
    }
  }
  return segments;
}

/** 소리 나는 대로 한글 발음. 조사 뒤와 문장부호 뒤에서 띄어 쓴다. */
function piecesToPron(pieces: Piece[]): string {
  const words: string[] = [];
  let current = "";
  const flush = () => {
    if (current) words.push(kanaToKorean(current));
    current = "";
  };
  for (const piece of pieces) {
    if (PUNCT.test(piece.surface)) {
      flush();
      const mark = /[?？]/.test(piece.surface) ? "?" : /[!！]/.test(piece.surface) ? "!" : /[、。，．,.]/.test(piece.surface) ? "," : "";
      if (mark && words.length) words[words.length - 1] += mark;
      continue;
    }
    // 읽기가 없는 말(숫자, 모르는 말)은 가나면 그대로, 아니면 글자 그대로 둔다
    current += piece.pron ?? piece.surface;
    if (piece.particle) flush();
  }
  flush();
  return words.join(" ").replace(/,$/, "").trim();
}

/** 읽기를 모르는 일본어 (AI 말, 내 말): 형태소 분석으로 후리가나와 한글 발음을 만든다. */
export async function describeJa(text: string): Promise<JaDisplay> {
  const pieces = await toPieces(text);
  return { ruby: piecesToRuby(pieces), pron: piecesToPron(pieces) };
}

function plainReading(text: string): string {
  return toHira(text.normalize("NFKC")).replace(new RegExp(`[${PUNCT_CHARS}]`, "g"), "");
}

/**
 * AI가 적어 준 읽기(문맥을 안다)로 사전이 틀리게 읽은 낱말만 고친다 (2026-11-29).
 * 예: 「辛いの好き？」(매운 것 좋아해?) — 사전은 辛い를 つらい(괴롭다)로 읽지만 AI 읽기는 からい.
 * 1) 문장 전체를 AI 읽기와 맞춰 본다 (alignReading). 안 맞으면 사전 결과 그대로.
 * 2) 사전 낱말마다 AI 읽기와 다르면 그 낱말만 AI 읽기로 바꾼다. 나머지(장음 표기, 조사 발음 등)는 사전 것을 쓴다.
 * 過越祭처럼 직접 정한 말(FIXED_WORDS)은 바꾸지 않는다.
 */
function fixPiecesByReading(text: string, pieces: Piece[], reading: string): Piece[] {
  const normalized = text.normalize("NFKC");
  const aligned = alignReading(normalized, reading);
  if (!aligned) return pieces;

  // 글자 위치마다 읽기 조각: 한자 덩어리는 [시작, 끝, 읽기], 가나는 글자 그대로
  const spans: { start: number; end: number; reading: string }[] = [];
  let at = 0;
  for (const seg of aligned) {
    const length = seg.t.length;
    if (seg.r) spans.push({ start: at, end: at + length, reading: seg.r });
    else for (let i = 0; i < length; i++) spans.push({ start: at + i, end: at + i + 1, reading: toHira(seg.t[i]) });
    at += length;
  }

  const fixedSurfaces = new Set(splitFixed(normalized).filter((p) => p.reading).map((p) => p.text));
  let pos = 0;
  return pieces.map((piece) => {
    const start = pos;
    const end = pos + piece.surface.length;
    pos = end;
    if (fixedSurfaces.has(piece.surface) || !/[㐀-鿿]/.test(piece.surface)) return piece;
    const inside = spans.filter((span) => span.start < end && span.end > start);
    // 한자 덩어리가 낱말 경계를 넘으면 나눌 수 없으니 사전 것을 둔다.
    if (inside.some((span) => span.start < start || span.end > end)) return piece;
    const aiReading = inside.map((span) => span.reading).join("");
    if (!aiReading || toHira(aiReading) === toHira(piece.reading ?? "")) return piece;
    return { ...piece, reading: aiReading, pron: aiReading };
  });
}

/**
 * AI 말의 후리가나·한글 발음: 사전으로 만들되, AI가 적어 준 읽기로 사전이 틀린 낱말을 고친다.
 * 읽기가 없거나 문장과 안 맞으면 describeJa와 같다.
 */
export async function describeJaWithReading(text: string, reading: string): Promise<JaDisplay> {
  const pieces = await toPieces(text);
  const fixed = reading.trim() ? fixPiecesByReading(text, pieces, reading) : pieces;
  return { ruby: piecesToRuby(fixed), pron: piecesToPron(fixed) };
}

/**
 * 사람이 적은 읽기가 있는 카드 문장의 후리가나.
 * 1) 사전으로 낱말마다 나눈 후리가나가 사람이 적은 읽기와 똑같으면 그것을 쓴다 (낱말 경계가 정확하다).
 * 2) 다르면 사람이 적은 읽기를 한자 덩어리에 나눠 붙인다 (읽기는 사람이 맞다).
 */
export async function rubyFromReading(text: string, reading: string): Promise<RubySegment[]> {
  const byDictionary = piecesToRuby(await toPieces(text));
  const dictionaryReading = plainReading(byDictionary.map((seg) => seg.r ?? seg.t).join(""));
  if (dictionaryReading === plainReading(reading)) return byDictionary;
  return alignReading(text, reading) ?? byDictionary;
}

/** 카드들에 후리가나를 붙인다 (서버 화면에서 불러 화면 컴포넌트로 넘긴다) */
export async function withRuby(items: Item[]): Promise<ItemView[]> {
  return Promise.all(items.map(async (item) => ({ ...item, ruby: await rubyFromReading(item.ja, item.reading) })));
}
