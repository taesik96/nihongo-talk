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
let analyzerInstance: InstanceType<typeof KuromojiAnalyzer> | null = null;

/** 사전은 서버가 처음 판정할 때 한 번만 읽는다 (약 0.2초). */
function getKuroshiro() {
  if (!kuroshiroReady) {
    kuroshiroReady = (async () => {
      const kuroshiro = new Kuroshiro();
      const analyzer = new KuromojiAnalyzer();
      await kuroshiro.init(analyzer);
      analyzerInstance = analyzer;
      return kuroshiro;
    })();
    // 읽기에 실패하면 다음 요청에서 다시 시도한다.
    kuroshiroReady.catch(() => {
      kuroshiroReady = null;
    });
  }
  return kuroshiroReady;
}

/** 형태소 분석기 (후리가나·한글 발음을 만들 때 쓴다). 판정과 같은 사전을 쓴다. */
export async function getAnalyzer() {
  await getKuroshiro();
  return analyzerInstance!;
}

/** 비교할 때 무시하는 글자: 공백과 문장부호 */
const IGNORED = /[\s、。，．,.!！?？…・「」『』（）()〜~：:；;"'“”‘’]/g;

/** 가타카나를 히라가나로 바꾼다 (カード → かーど). 장음 기호 ー는 그대로 둔다. */
export function katakanaToHiragana(text: string): string {
  return text.replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

/**
 * 둘 다 맞는 읽기를 하나로 맞춘다 (목표 읽기와 들린 말 양쪽에 똑같이 쓴다).
 * 10분은 「じっぷん」과 「じゅっぷん」 둘 다 쓴다.
 */
const SAME_READINGS: [RegExp, string][] = [[/じっぷん/g, "じゅっぷん"]];

/** 비교용 읽기: 전각/반각을 맞추고, 가타카나를 히라가나로, 공백과 문장부호를 지운다. */
export function normalizeReading(text: string): string {
  let out = katakanaToHiragana(text.normalize("NFKC")).replace(IGNORED, "");
  for (const [pattern, replacement] of SAME_READINGS) out = out.replace(pattern, replacement);
  return out;
}

/**
 * 사전(IPADIC)이 이 앱의 문장에서 틀리게 읽는 낱말. 변환 전에 읽기로 바꿔 둔다.
 * 2026-11-22 선교 문장 35개를 검사해서 찾았다. 새 문장에서 또 나오면 여기에 더한다.
 */
const READING_FIXES: [RegExp, string][] = [
  [/過越祭/g, "すぎこしさい"], // 사전: かえつさい
  // 전도바인더 성경 구절 (2026-12-05)
  [/主の過越/g, "しゅのすぎこし"], // 사전: おもの
  [/出エジプト/g, "しゅつえじぷと"], // 사전: いずるえじぷと
  [/祝祭の都/g, "しゅくさいのみやこ"], // 사전: と
  [/一節/g, "いっせつ"], // 장·절의 절. 사전: いちせつ (十一節 → じゅういっせつ)
  [/八節/g, "はっせつ"],
  [/十節/g, "じゅっせつ"], // 사전: じゅうせつ (二十節 → にじゅっせつ)
  // 전도 순서 챕터 (2026-12-05)
  [/今お時間/g, "いまおじかん"], // 사전: こんおじかん
  [/明日車で/g, "あしたくるまで"], // 사전: しゃで
  // 음성 인식이 유월절을 모르는 말로 적는 경우 (2026-11-22 관리자가 「過ぎ越しサイン」으로 들린 것을 알려 줌)
  [/(過ぎ越し|過越し|すぎこし|スギコシ)(サイン|さいん|祭|際|さい|サイ)/g, "すぎこしさい"],
  [/過越/g, "すぎこし"],
  // 영생의 길 유월절 발표 녹음 (2026-12-18). 성경 말투에서 사전이 틀리게 읽는 말
  [/御言葉/g, "みことば"], // 사전: ごことば
  [/御心/g, "みこころ"], // 사전: ごこころ
  [/主(?=の祭り|よ)/g, "しゅ"], // 사전: おも
  [/世々/g, "よよ"], // 사전: せぜ
  [/の民/g, "のたみ"], // 사전: みん
  [/あなた方/g, "あなたがた"], // 사전: あなたかた
  [/(られた)方(?=[がはを])/g, "$1かた"], // 「命じられた方が」. 사전: ほう
  [/一章/g, "いっしょう"], // 二十一章. 사전: いちしょう
  // 천국 가족과 지상 가족 발표 (2026-12-24)
  [/聖所/g, "せいじょ"], // 사전: ひじりしょ
  [/相続人/g, "そうぞくにん"], // 사전: そうぞくじん
  [/八章/g, "はっしょう"], // 사전: はちしょう
  [/(?<=全能の)主/g, "しゅ"], // 사전: あるじ
  [/日本/g, "にほん"], // 사전: にっぽん (둘 다 맞지만 문장은 にほん으로 적는다)
  [/七日目/g, "なのかめ"], // 사전: ななにちめ
  [/何(です|でしょう)/g, "なん$1"], // 사전: なにです
  // 5분 스피치 카드 (2026-11-29)
  [/隕石/g, "いんせき"], // 사전: 隕せき
  [/箱舟/g, "はこぶね"], // 사전: はこふね
  [/の杯/g, "のさかずき"], // 사전: はい (유월절의 잔)
  [/お金/g, "おかね"], // 사전: おきん
  [/投壺/g, "とうこ"], // 사전에 없어 한자 그대로 남는다 (유월절 이야기 초대 문장, 2026-11-30)
  [/一週間/g, "いっしゅうかん"], // 사전: いちしゅうかん
  [/(ている|ていた)方(?=[がはをにも])/g, "$1かた"], // 사전: ほう (伝えている方がいたら)
  [/今日、(地球|水)/g, "こんにち、$1"], // 「오늘날」 뜻일 때. 사전: きょう
  // 숫자를 한자로 바꾼 뒤 사전이 소리 바뀜을 놓치는 것 (三千 さんせん, 八百 はちひゃく)
  [/三千/g, "さんぜん"],
  [/八千/g, "はっせん"],
  [/三百/g, "さんびゃく"],
  [/六百/g, "ろっぴゃく"],
  [/八百/g, "はっぴゃく"],
];

const KANA_DIGITS = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう"];
const MINUTE_ENDINGS = ["", "いっぷん", "にふん", "さんぷん", "よんぷん", "ごふん", "ろっぷん", "ななふん", "はっぷん", "きゅうふん"];

/** 「10分」처럼 숫자로 적힌 분을 읽기로 바꾼다. 한자로 바꾸면 「十分(じゅうぶん, 충분히)」으로 읽혀 버린다. */
function minutesReading(value: number): string | null {
  if (value <= 0 || value >= 100) return null;
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  const tensPart = tens === 0 ? "" : (tens === 1 ? "" : KANA_DIGITS[tens]) + (ones === 0 ? "じゅっぷん" : "じゅう");
  return tensPart + (ones === 0 ? "" : MINUTE_ENDINGS[ones]);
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
  let prepared = text
    .normalize("NFKC")
    .replace(/(\d),(?=\d{3})/g, "$1") // 「3,500」「7,800」의 쉼표를 뺀다 (빼지 않으면 3과 500으로 따로 읽는다)
    .replace(/(\d+)分/g, (whole, digits: string) => minutesReading(Number(digits)) ?? whole)
    .replace(/\d+/g, (digits) => toKanjiNumber(Number(digits)));
  for (const [pattern, replacement] of READING_FIXES) prepared = prepared.replace(pattern, replacement);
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
