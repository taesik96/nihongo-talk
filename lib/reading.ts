import "server-only";

import KuroshiroImport from "kuroshiro";
import KuromojiAnalyzerImport from "kuroshiro-analyzer-kuromoji";
import { SPEAK_PASS_RATIO } from "./settings";

// 말하기 판정: 음성 인식 결과(한자 섞인 문장)를 히라가나로 바꿔 목표 읽기와 비교한다.
// 한자/가나 표기 차이로 틀리지 않게 하려고 서버에서 읽기로 바꾼다 (kuroshiro + kuromoji, IPADIC 사전).

/** CommonJS 패키지라 불러오는 방식에 따라 default 안에 들어 있을 수 있다. */
function interopDefault<T>(mod: T): T {
  return (mod as unknown as { default?: T }).default ?? mod;
}

const Kuroshiro = interopDefault(KuroshiroImport);
const KuromojiAnalyzer = interopDefault(KuromojiAnalyzerImport);

let kuroshiroReady: Promise<InstanceType<typeof Kuroshiro>> | null = null;

/** 사전은 서버가 처음 판정할 때 한 번만 읽는다 (약 0.2초). */
function getKuroshiro() {
  if (!kuroshiroReady) {
    kuroshiroReady = (async () => {
      const kuroshiro = new Kuroshiro();
      await kuroshiro.init(new KuromojiAnalyzer());
      return kuroshiro;
    })();
    // 읽기에 실패하면 다음 요청에서 다시 시도한다.
    kuroshiroReady.catch(() => {
      kuroshiroReady = null;
    });
  }
  return kuroshiroReady;
}

/** 비교할 때 무시하는 글자: 공백과 문장부호 */
const IGNORED = /[\s、。，．,.!！?？…・「」『』（）()〜~：:；;"'“”‘’]/g;

/** 가타카나를 히라가나로 바꾼다 (カード → かーど). 장음 기호 ー는 그대로 둔다. */
export function katakanaToHiragana(text: string): string {
  return text.replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

/** 비교용 읽기: 전각/반각을 맞추고, 가타카나를 히라가나로, 공백과 문장부호를 지운다. */
export function normalizeReading(text: string): string {
  return katakanaToHiragana(text.normalize("NFKC")).replace(IGNORED, "");
}

const KANJI_DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

/** 숫자를 한자로 바꾼다 (10 → 十, 23 → 二十三). 음성 인식은 「十時」를 「10時」로 적기도 한다. */
function toKanjiNumber(value: number): string {
  if (value === 0) return "零";
  if (value >= 10000) return String(value);
  let rest = value;
  let out = "";
  for (const [unit, kanji] of [
    [1000, "千"],
    [100, "百"],
    [10, "十"],
  ] as const) {
    const digit = Math.floor(rest / unit);
    if (digit > 0) out += (digit === 1 ? "" : KANJI_DIGITS[digit]) + kanji;
    rest %= unit;
  }
  return out + KANJI_DIGITS[rest];
}

/** 인식된 문장을 비교용 히라가나 읽기로 바꾼다. */
export async function toHiragana(text: string): Promise<string> {
  const kuroshiro = await getKuroshiro();
  const prepared = text
    .normalize("NFKC")
    .replace(/\d+/g, (digits) => toKanjiNumber(Number(digits)));
  const converted = await kuroshiro.convert(prepared, { to: "hiragana" });
  return normalizeReading(converted);
}

/** 두 글자 줄 사이의 편집 거리 (글자를 몇 번 바꾸고 넣고 빼야 같아지는지) */
function editDistance(a: string[], b: string[]): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
}

/** 일치율 (0~1): 1 - 편집 거리 / 더 긴 쪽의 글자 수 */
export function similarity(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  const longest = Math.max(x.length, y.length);
  if (longest === 0) return 1;
  return 1 - editDistance(x, y) / longest;
}

export type SpeechJudgement = {
  /** 판정에 쓴 인식 결과 (후보 중 가장 비슷한 것) */
  heard: string;
  heardReading: string;
  targetReading: string;
  /** 일치율 (0~1, 소수 둘째 자리) */
  ratio: number;
  pass: boolean;
  passRatio: number;
};

/** 인식 후보들 중 목표 읽기와 가장 비슷한 것으로 판정한다. */
export async function judgeSpeech(targetReading: string, candidates: string[]): Promise<SpeechJudgement> {
  const target = normalizeReading(targetReading);
  let best = { heard: candidates[0] ?? "", heardReading: "", ratio: -1 };
  for (const heard of candidates) {
    const heardReading = await toHiragana(heard);
    const ratio = similarity(heardReading, target);
    if (ratio > best.ratio) best = { heard, heardReading, ratio };
  }
  const ratio = Math.max(0, best.ratio);
  return {
    heard: best.heard,
    heardReading: best.heardReading,
    targetReading: target,
    ratio: Math.round(ratio * 100) / 100,
    pass: ratio >= SPEAK_PASS_RATIO,
    passRatio: SPEAK_PASS_RATIO,
  };
}
