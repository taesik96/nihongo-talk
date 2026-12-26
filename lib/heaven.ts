"use client";

import { useSyncExternalStore } from "react";
import { AVATAR_PARTS, DEFAULT_LOOK, hatFits, type AvatarLook } from "./avatar";
import { kanaToKorean } from "./korean-pron";
import type { RubySegment } from "./ruby";
import { addWord } from "./wordbook";

// 천국의 집·펫·전도 여행 데모 (Step 10·11 데모, 2026-11-30 관리자가 먼저 보고 싶어 함).
// 데모라서 이 기기(localStorage)에만 저장한다. Supabase 저장은 정식으로 만들 때 붙인다.
// 경험치(레벨)는 줄지 않고 집 단계를 정한다. 포인트는 꾸미기·펫에 쓴다. 쉬어도 불이익은 없다.

const KEY = "nt_heaven_demo_v1";
const EVENT = "nt-heaven-change";

/* ---------------- 레벨과 집 단계 ---------------- */

export const MAX_LEVEL = 50;

/**
 * 레벨 n까지 모아야 하는 경험치 (처음에는 빨리, 갈수록 천천히).
 * 하루 15분쯤(약 60점) 공부하면 1년 반쯤에 레벨 50 (65 × 49^1.6 ≈ 33,000점).
 */
export function xpForLevel(level: number): number {
  return Math.round(65 * Math.pow(Math.max(0, level - 1), 1.6));
}

export function levelFromXp(xp: number): number {
  let level = 1;
  while (level < MAX_LEVEL && xp >= xpForLevel(level + 1)) level++;
  return level;
}

export type Stage = {
  id: string;
  name: string;
  ja: string;
  reading: string;
  from: number;
  /** 땅 위 집 자리 그림 (public/game/home/<sprite>.webp) */
  sprite: string;
  /** 땅 위에서 그림 가로 크기 (칸 수) */
  width: number;
};

/**
 * 집 단계 (docs/heaven-items.md). 2026-12-01 그림을 모두 만들었다 (scripts/game-art/gen.mjs의 STAGE_ART).
 * 레벨이 오르면 땅 위 집 자리 그림이 바뀌고, HOME에 한 번 크게 보여 준다.
 */
export const STAGES: Stage[] = [
  { id: "thatched", name: "초가집", ja: "藁葺きの家", reading: "わらぶきのいえ", from: 1, sprite: "house", width: 3.2 },
  { id: "tiled", name: "기와집", ja: "瓦屋根の家", reading: "かわらやねのいえ", from: 6, sprite: "stage-tiled", width: 3.3 },
  { id: "garden", name: "정원이 있는 큰 집", ja: "庭のある大きな家", reading: "にわのあるおおきないえ", from: 11, sprite: "stage-garden", width: 3.6 },
  { id: "village", name: "마을", ja: "村", reading: "むら", from: 16, sprite: "stage-village", width: 3.9 },
  { id: "city", name: "도시", ja: "町", reading: "まち", from: 26, sprite: "stage-city", width: 3.9 },
  { id: "country", name: "나라", ja: "国", reading: "くに", from: 36, sprite: "stage-country", width: 4.1 },
  { id: "planet", name: "행성", ja: "惑星", reading: "わくせい", from: 46, sprite: "stage-planet", width: 4 },
];

export function stageForLevel(level: number): Stage {
  return [...STAGES].reverse().find((s) => level >= s.from) ?? STAGES[0];
}

/* ---------------- 아이템 ---------------- */

export type HeavenItem = {
  id: string;
  name: string;
  ja: string;
  reading: string;
  ruby: RubySegment[];
  price: number;
  /** 이 레벨부터 살 수 있다 (집 단계와 같이 열린다) */
  level: number;
  /** 그림 (public/game/home/<sprite>.webp) */
  sprite: string;
  /** 땅 위에서 그림 가로 크기 (칸 수) */
  width: number;
};

/**
 * 집 밖에 놓는 물건 (2026-11-30 2차: 타일 땅에 한 칸씩 놓는다. 같은 물건을 여러 개 살 수 있다).
 * docs/heaven-items.md에서 골랐다. 관리자가 목록을 고르면 바꾼다.
 */
export const ITEMS: HeavenItem[] = [
  { id: "A1", name: "튤립 화단", ja: "花壇", reading: "かだん", ruby: [{ t: "花壇", r: "かだん" }], price: 300, level: 1, sprite: "tulip", width: 1.15 },
  { id: "A2", name: "화분", ja: "鉢植え", reading: "はちうえ", ruby: [{ t: "鉢", r: "はち" }, { t: "植", r: "う" }, { t: "え" }], price: 200, level: 1, sprite: "pot", width: 0.7 },
  { id: "C1", name: "흰 울타리", ja: "柵", reading: "さく", ruby: [{ t: "柵", r: "さく" }], price: 150, level: 1, sprite: "fence", width: 1 },
  { id: "C2", name: "꽃 덤불", ja: "茂み", reading: "しげみ", ruby: [{ t: "茂", r: "しげ" }, { t: "み" }], price: 200, level: 1, sprite: "bush", width: 0.95 },
  { id: "C3", name: "디딤돌", ja: "飛び石", reading: "とびいし", ruby: [{ t: "飛", r: "と" }, { t: "び" }, { t: "石", r: "いし" }], price: 100, level: 1, sprite: "stones", width: 1 },
  { id: "A3", name: "나무 벤치", ja: "木のベンチ", reading: "きのベンチ", ruby: [{ t: "木", r: "き" }, { t: "のベンチ" }], price: 500, level: 1, sprite: "bench", width: 1.15 },
  { id: "A5", name: "우편함", ja: "郵便受け", reading: "ゆうびんうけ", ruby: [{ t: "郵便", r: "ゆうびん" }, { t: "受", r: "う" }, { t: "け" }], price: 400, level: 2, sprite: "mailbox", width: 0.55 },
  { id: "C4", name: "가로등", ja: "街灯", reading: "がいとう", ruby: [{ t: "街灯", r: "がいとう" }], price: 600, level: 3, sprite: "lamp", width: 0.55 },
  { id: "A4", name: "우물", ja: "井戸", reading: "いど", ruby: [{ t: "井戸", r: "いど" }], price: 800, level: 4, sprite: "well", width: 1 },
  { id: "B4", name: "벚나무", ja: "桜の木", reading: "さくらのき", ruby: [{ t: "桜", r: "さくら" }, { t: "の" }, { t: "木", r: "き" }], price: 1500, level: 6, sprite: "sakura", width: 1.9 },
  { id: "B2", name: "분수", ja: "噴水", reading: "ふんすい", ruby: [{ t: "噴水", r: "ふんすい" }], price: 2500, level: 11, sprite: "fountain", width: 1.3 },
];

/* ---------------- 땅 ---------------- */

/**
 * 땅 크기 (2026-11-30 관리자: 레벨이 오르면 저절로 넓어지고, 포인트로 먼저 넓힐 수도 있다).
 * 칸 좌표는 땅 가운데가 0이다: 크기 n이면 -n/2 ~ n/2-1. 넓히면 둘레에 한 줄씩 붙는다.
 */
export const LANDS = [
  { size: 6, level: 1, price: 0 },
  { size: 8, level: 5, price: 3000 },
  { size: 10, level: 10, price: 8000 },
] as const;

/** 집 자리 (뒤쪽 가운데 2×2, 옮길 수 없다) */
export const HOUSE_CELLS: [number, number][] = [
  [-1, -3],
  [0, -3],
  [-1, -2],
  [0, -2],
];

export function landSizeOf(state: HeavenState): number {
  const level = levelFromXp(state.xp);
  const byLevel = [...LANDS].reverse().find((l) => level >= l.level)?.size ?? 6;
  return Math.max(byLevel, state.landSize);
}

export type Placed = { uid: number; item: string; x: number; y: number; flip: boolean };

/* ---------------- 펫 ---------------- */

export type PetKind = { id: string; name: string; ja: string; reading: string; ruby: RubySegment[] };

export const PETS: PetKind[] = [
  { id: "lamb", name: "어린 양", ja: "子羊", reading: "こひつじ", ruby: [{ t: "子羊", r: "こひつじ" }] },
  { id: "dove", name: "흰 비둘기", ja: "白い鳩", reading: "しろいはと", ruby: [{ t: "白", r: "しろ" }, { t: "い" }, { t: "鳩", r: "はと" }] },
  { id: "rabbit", name: "별 토끼", ja: "星ウサギ", reading: "ほしウサギ", ruby: [{ t: "星", r: "ほし" }, { t: "ウサギ" }] },
  // 2026-12-01 관리자: 백마와 귀여운 동물들
  { id: "horse", name: "백마", ja: "白馬", reading: "はくば", ruby: [{ t: "白馬", r: "はくば" }] },
  { id: "lion", name: "아기 사자", ja: "子ライオン", reading: "こライオン", ruby: [{ t: "子", r: "こ" }, { t: "ライオン" }] },
  { id: "fawn", name: "아기 사슴", ja: "子鹿", reading: "こじか", ruby: [{ t: "子鹿", r: "こじか" }] },
  { id: "puppy", name: "강아지", ja: "子犬", reading: "こいぬ", ruby: [{ t: "子犬", r: "こいぬ" }] },
  { id: "kitten", name: "아기 고양이", ja: "子猫", reading: "こねこ", ruby: [{ t: "子猫", r: "こねこ" }] },
];

/** 펫이 자라는 단계: 간식(따라 말하기 성공) 횟수로 */
export function petStage(growth: number): { name: string; scale: number; next: number | null } {
  if (growth >= 15) return { name: "다 큰", scale: 1.15, next: null };
  if (growth >= 5) return { name: "어린", scale: 1, next: 15 };
  return { name: "아기", scale: 0.85, next: 5 };
}

export type PetLine = { ja: string; ruby: RubySegment[]; pron: string; ko: string };

/** 펫의 "오늘의 한 문장" (요일마다 바뀐다) */
export const PET_LINES: PetLine[] = [
  { ja: "おはよう！", ruby: [{ t: "おはよう！" }], pron: "오하요-!", ko: "좋은 아침!" },
  { ja: "いっしょにがんばろう！", ruby: [{ t: "いっしょにがんばろう！" }], pron: "잇쇼니 감바로-!", ko: "같이 힘내자!" },
  { ja: "今日も会えてうれしい！", ruby: [{ t: "今日", r: "きょう" }, { t: "も" }, { t: "会", r: "あ" }, { t: "えてうれしい！" }], pron: "쿄-모 아에테 우레시이!", ko: "오늘도 만나서 기뻐!" },
  { ja: "ありがとう！", ruby: [{ t: "ありがとう！" }], pron: "아리가토-!", ko: "고마워!" },
  { ja: "いい天気だね！", ruby: [{ t: "いい" }, { t: "天気", r: "てんき" }, { t: "だね！" }], pron: "이이 텡키다네!", ko: "날씨 좋다!" },
  { ja: "日本語、上手になったね！", ruby: [{ t: "日本語", r: "にほんご" }, { t: "、" }, { t: "上手", r: "じょうず" }, { t: "になったね！" }], pron: "니홍고, 죠-즈니 낫타네!", ko: "일본어 잘하게 됐네!" },
  { ja: "また明日ね！", ruby: [{ t: "また" }, { t: "明日", r: "あした" }, { t: "ね！" }], pron: "마타 아시타네!", ko: "내일 또 봐!" },
];

/** 한국어 조사: 받침이 있으면 앞 것 (양+과, 비둘기+와) */
export function josa(word: string, pair: "과와" | "이가" | "을를"): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const batchim = code >= 0 && code <= 11171 && code % 28 !== 0;
  return word + (batchim ? pair[0] : pair[1]);
}

/* ---------------- 상태 ---------------- */

export type LedPerson = { id: string; name: string; day: string };

/**
 * 전도 거리에서 한 사람과 어디까지 왔는지 (데모 3차, 2026-11-30).
 * present: 첫 만남에서 발표를 들어 주겠다고 했다 → invite: 발표를 마쳤다 → contact: 오늘은 시간이 없다고 했다 → done
 */
export type TripStep = "present" | "invite" | "contact" | "done";

export type HeavenState = {
  /** 포인트 단위 버전. 2 = 2026-11-30에 포인트를 10배로 바꾼 뒤 */
  pv: number;
  xp: number;
  points: number;
  /** 한 번이라도 산 아이템 id (처음 살 때만 단어장에 넣는다) */
  owned: string[];
  /** 사 두고 아직 놓지 않은 것 (아이템 id → 개수) */
  inv: Record<string, number>;
  /** 땅에 놓은 것 */
  placed: Placed[];
  /** 포인트로 넓힌 땅 크기 (레벨로 열린 크기와 큰 쪽을 쓴다) */
  landSize: number;
  pet: { kind: string; growth: number } | null;
  /** 펫 간식을 마지막으로 받은 날 (한국 날짜) */
  petFedDay: string;
  /** 전도 여행: 인도한 사람 (가상 인물) */
  led: LedPerson[];
  /** 전도 여행: 거절당해도 말을 건 횟수 */
  courage: number;
  /** 전도 여행: 이야기를 끝낸 사람 id (거리에서 ✓로 보이고 12시간 동안 다시 말을 걸 수 없다) */
  met: string[];
  /** 전도 여행: 이야기를 끝낸 때 (사람 id → 시각 ms). 12시간이 지나면 다시 말을 걸 수 있다 (2026-12-01 관리자) */
  metAt: Record<string, number>;
  /** 전도 여행: 아직 끝나지 않은 사람과 어디까지 왔는지 (사람 id → 단계) */
  trips: Record<string, TripStep>;
  /** 받은 보상 기록 (화면 아래 "최근에 받은 것", 10개까지) */
  log: { text: string; at: number }[];
  /** 내 캐릭터 모습 (2026-12-01) */
  look: AvatarLook;
  /** 산 캐릭터 조각 id (값이 0인 조각은 처음부터 있다) */
  wardrobe: string[];
  /** HOME에서 "집이 자랐어요"를 보여 준 마지막 집 단계 */
  seenStage: string;
};

const INITIAL: HeavenState = {
  pv: 2,
  xp: 0,
  points: 300, // 처음 들어오면 환영 포인트로 첫 아이템을 바로 사 볼 수 있게
  owned: ["B4", "C3"],
  inv: {},
  // 처음 땅: 예시 그림처럼 집 옆 벚나무와 디딤돌
  placed: [
    { uid: 1, item: "B4", x: -3, y: -3, flip: false },
    { uid: 2, item: "C3", x: -1, y: -1, flip: false },
    { uid: 3, item: "C3", x: -1, y: 0, flip: false },
  ],
  landSize: 6,
  pet: null,
  petFedDay: "",
  led: [],
  courage: 0,
  met: [],
  metAt: {},
  trips: {},
  log: [],
  look: DEFAULT_LOOK,
  wardrobe: [],
  seenStage: "thatched",
};

let cachedRaw: string | null | undefined;
let cachedState: HeavenState = INITIAL;
let memory: string | null = null;

function readRaw(): string | null {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): HeavenState {
  if (!raw) return INITIAL;
  try {
    const data = JSON.parse(raw) as Partial<HeavenState> & { slots?: (string | null)[] };
    const state: HeavenState = { ...INITIAL, ...data };
    // 2026-11-30 포인트를 10배로 바꿨다 (관리자: 전도 포인트 100~1000에 상점 값을 맞춘다). 전에 모은 포인트도 한 번 10배로
    if (data.pv !== 2) {
      state.pv = 2;
      state.points = (data.points ?? INITIAL.points) * 10;
    }
    // 1차 데모(마당 자리 4개)에서 넘어오면: 놓았던 것은 땅에, 산 것은 가방에
    if (!data.placed) {
      const known = (id: string | null | undefined): id is string => !!id && ITEMS.some((i) => i.id === id);
      const old = (data.slots ?? []).filter(known);
      const spots: [number, number][] = [[-3, 0], [2, 0], [-2, 2], [1, 2]];
      state.placed = [...INITIAL.placed, ...old.map((item, i) => ({ uid: 10 + i, item, x: spots[i][0], y: spots[i][1], flip: false }))];
      state.inv = Object.fromEntries((data.owned ?? []).filter((id) => known(id) && !old.includes(id)).map((id) => [id, 1]));
      state.owned = [...new Set([...INITIAL.owned, ...(data.owned ?? []).filter(known)])];
    }
    return state;
  } catch {
    return INITIAL;
  }
}

export function readHeaven(): HeavenState {
  if (typeof window === "undefined") return INITIAL;
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedState = parse(raw);
  }
  return cachedState;
}

function write(next: HeavenState) {
  const raw = JSON.stringify(next);
  memory = raw;
  try {
    window.localStorage.setItem(KEY, raw);
    memory = null;
  } catch {
    // 저장이 막혀 있으면 이번 방문 동안만 기억한다.
  }
  window.dispatchEvent(new Event(EVENT));
}

function update(change: (state: HeavenState) => HeavenState) {
  write(change(readHeaven()));
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

/** 화면에서 쓰는 지금 상태. 서버에서 그릴 때는 null (화면이 "불러오는 중"을 그린다) */
export function useHeaven(): HeavenState | null {
  return useSyncExternalStore(subscribe, readHeaven, () => null);
}

export function koreaDay(time = Date.now()): string {
  return new Date(time + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/* ---------------- 보상 ---------------- */

/**
 * 공부하면 받는 것 (경험치 = 포인트). 소리 내어 말하는 공부를 높게 친다.
 * 데모라서 하루 상한은 아직 없다 (정식으로 만들 때 정한다).
 */
export const REWARDS = {
  // 2026-11-30 관리자: 전도 포인트(거절 100, 발표 500, 초대 수락 500, 라인 300)에 맞춰 포인트를 키우고
  // 상점 값도 10배로 했다. 경험치(레벨)는 그대로다.
  card: { xp: 1, points: 2, label: "배우기 카드" },
  speak: { xp: 5, points: 10, label: "말하기 통과" },
  talk: { xp: 3, points: 5, label: "AI 대화 한 마디" },
  goal: { xp: 20, points: 50, label: "대화 목표 달성" },
  pet: { xp: 2, points: 20, label: "펫 간식 (따라 말하기)" },
  practice: { xp: 20, points: 100, label: "발표 연습" },
  tripRefused: { xp: 15, points: 100, label: "전도: 거절당해도 끝까지 인사" },
  quiz: { xp: 10, points: 50, label: "거절 표현 듣기 퀴즈" },
  binderQuiz: { xp: 10, points: 50, label: "바인더 쪽 퀴즈" },
  daily: { xp: 10, points: 50, label: "오늘의 한 문장 마스터" },
  drillTest: { xp: 10, points: 50, label: "선교 일본어 단어·문장 시험" },
  tripIgnored: { xp: 15, points: 100, label: "전도: 지나가 버려도 말을 걸었어요" },
  tripPresent: { xp: 40, points: 500, label: "전도: 발표" },
  tripRead: { xp: 30, points: 300, label: "전도: 따라 읽기 발표" },
  tripInvite: { xp: 40, points: 500, label: "전도: 교회·유월절 초대 수락" },
  tripNoTime: { xp: 15, points: 100, label: "전도: 다음에 할게요" },
  tripLine: { xp: 25, points: 300, label: "전도: 라인 교환" },
  demo: { xp: 200, points: 2000, label: "데모 보너스" },
} as const;

export type RewardKind = keyof typeof REWARDS;

export function gain(kind: RewardKind, count = 1) {
  if (typeof window === "undefined" || count <= 0) return;
  const reward = REWARDS[kind];
  update((s) => ({
    ...s,
    xp: s.xp + reward.xp * count,
    points: s.points + reward.points * count,
    log: [{ text: `${reward.label}${count > 1 ? ` ×${count}` : ""} +${reward.points * count}`, at: Date.now() }, ...s.log].slice(0, 10),
  }));
}

/**
 * 관리자 시험용 (2026-12-01 관리자): 레벨·경험치·포인트를 바로 올린다. HOME의 관리자 판에서만 부른다.
 * levels만큼 다음 레벨까지 필요한 경험치를 채우고, 경험치·포인트를 더한다.
 */
export function adminBoost({ levels = 0, xp = 0, points = 0 }: { levels?: number; xp?: number; points?: number }) {
  if (typeof window === "undefined") return;
  update((s) => {
    let nextXp = s.xp + xp;
    for (let i = 0; i < levels; i++) {
      const level = levelFromXp(nextXp);
      if (level >= MAX_LEVEL) break;
      nextXp = xpForLevel(level + 1);
    }
    const parts = [levels ? `레벨 +${levels}` : "", xp ? `경험치 +${xp}` : "", points ? `포인트 +${points}` : ""].filter(Boolean);
    return {
      ...s,
      xp: nextXp,
      points: s.points + points,
      log: [{ text: `관리자: ${parts.join(", ")}`, at: Date.now() }, ...s.log].slice(0, 10),
    };
  });
}

/** 아이템 사기: 포인트를 쓰고 가방에 넣는다. 처음 사면 일본어 이름을 단어장에 넣는다. 성공하면 true */
export function buyItem(itemId: string): boolean {
  const item = ITEMS.find((i) => i.id === itemId);
  const state = readHeaven();
  if (!item || state.points < item.price) return false;
  if (levelFromXp(state.xp) < item.level) return false;
  const first = !state.owned.includes(itemId);
  update((s) => ({
    ...s,
    points: s.points - item.price,
    owned: first ? [...s.owned, itemId] : s.owned,
    inv: { ...s.inv, [itemId]: (s.inv[itemId] ?? 0) + 1 },
    log: [{ text: `${item.name} 샀어요 -${item.price}`, at: Date.now() }, ...s.log].slice(0, 10),
  }));
  if (first) {
    addWord({
      ja: item.ja,
      ko: item.name,
      display: { ruby: item.ruby, pron: kanaToKorean(item.reading) },
      source: "mine",
      from: "천국의 집",
    });
  }
  return true;
}

/** 칸이 비어 있는지 (땅 안, 집 자리 아님, 다른 물건 없음). except: 옮기는 중인 물건 */
export function cellFree(state: HeavenState, x: number, y: number, except?: number): boolean {
  const half = landSizeOf(state) / 2;
  if (x < -half || x >= half || y < -half || y >= half) return false;
  if (HOUSE_CELLS.some(([hx, hy]) => hx === x && hy === y)) return false;
  return !state.placed.some((p) => p.uid !== except && p.x === x && p.y === y);
}

/** 가방에서 꺼내 칸에 놓기 */
export function placeFromBag(itemId: string, x: number, y: number, flip: boolean): boolean {
  const state = readHeaven();
  if ((state.inv[itemId] ?? 0) <= 0 || !cellFree(state, x, y)) return false;
  update((s) => ({
    ...s,
    inv: { ...s.inv, [itemId]: (s.inv[itemId] ?? 0) - 1 },
    placed: [...s.placed, { uid: Math.max(0, ...s.placed.map((p) => p.uid)) + 1, item: itemId, x, y, flip }],
  }));
  return true;
}

/** 놓은 물건 옮기기·뒤집기 */
export function movePlaced(uid: number, x: number, y: number, flip: boolean): boolean {
  const state = readHeaven();
  if (!cellFree(state, x, y, uid)) return false;
  update((s) => ({ ...s, placed: s.placed.map((p) => (p.uid === uid ? { ...p, x, y, flip } : p)) }));
  return true;
}

/** 놓은 물건을 가방에 다시 넣기 */
export function storePlaced(uid: number) {
  update((s) => {
    const target = s.placed.find((p) => p.uid === uid);
    if (!target) return s;
    return { ...s, placed: s.placed.filter((p) => p.uid !== uid), inv: { ...s.inv, [target.item]: (s.inv[target.item] ?? 0) + 1 } };
  });
}

/** 포인트로 땅 넓히기 (다음 크기 하나). 성공하면 true */
export function expandLand(): boolean {
  const state = readHeaven();
  const now = landSizeOf(state);
  const next = LANDS.find((l) => l.size > now);
  if (!next || state.points < next.price) return false;
  update((s) => ({
    ...s,
    points: s.points - next.price,
    landSize: next.size,
    log: [{ text: `땅을 ${next.size}×${next.size}로 넓혔어요 -${next.price}`, at: Date.now() }, ...s.log].slice(0, 10),
  }));
  return true;
}

/* ---------------- 내 캐릭터 (2026-12-01) ---------------- */

export function ownsPart(state: HeavenState, id: string): boolean {
  const part = AVATAR_PARTS.find((p) => p.id === id);
  return !!part && (part.price === 0 || state.wardrobe.includes(id));
}

/** 캐릭터 조각 사기: 포인트를 쓰고 옷장에 넣고, 일본어 이름을 단어장에 넣는다. 성공하면 true */
export function buyAvatarPart(id: string): boolean {
  const part = AVATAR_PARTS.find((p) => p.id === id);
  const state = readHeaven();
  if (!part || ownsPart(state, id) || state.points < part.price) return false;
  update((s) => ({
    ...s,
    points: s.points - part.price,
    wardrobe: [...s.wardrobe, id],
    log: [{ text: `${part.name} 샀어요 -${part.price}`, at: Date.now() }, ...s.log].slice(0, 10),
  }));
  addWord({ ja: part.ja, ko: part.name, display: { ruby: part.ruby, pron: kanaToKorean(part.reading) }, source: "mine", from: "옷가게" });
  return true;
}

/** 가진 조각으로 모습 바꾸기 (올림머리로 바꾸면 모자는 벗는다) */
export function setLook(change: Partial<AvatarLook>) {
  update((s) => {
    const look = { ...s.look, ...change };
    if (look.hat && !hatFits(look.hair)) look.hat = null;
    return { ...s, look };
  });
}

/** HOME에서 집이 자란 것을 보여 줬다 */
export function markStageSeen(id: string) {
  update((s) => ({ ...s, seenStage: id }));
}

export function choosePet(kind: string) {
  update((s) => ({ ...s, pet: { kind, growth: s.pet?.growth ?? 0 } }));
}

/** 펫 간식: 하루 한 번 */
export function feedPet(): boolean {
  const state = readHeaven();
  if (!state.pet || state.petFedDay === koreaDay()) return false;
  update((s) => ({ ...s, petFedDay: koreaDay(), pet: s.pet ? { ...s.pet, growth: s.pet.growth + 1 } : null }));
  gain("pet");
  return true;
}

/** 데모: 펫 간식을 다시 받을 수 있게 */
export function demoResetPetDay() {
  update((s) => ({ ...s, petFedDay: "" }));
}

/** 전도 여행 결과 */
/* ---------------- 전도 거리: 한 사람과 이어 가기 (데모 3차, 2026-11-30) ---------------- */

type TripPerson = { id: string; name: string };

/** 전도 거리에서 이야기를 끝낸 사람은 12시간 뒤에 다시 만날 수 있다 (2026-12-01 관리자) */
export const TRIP_RESET_MS = 12 * 60 * 60 * 1000;

/** 지금 다시 말을 걸 수 없는 사람까지 남은 시간(ms). 다시 말을 걸 수 있으면 0. 예전 기록(시각 없음)은 이미 지난 것으로 본다 */
export function metWaitMs(state: HeavenState, id: string, now = Date.now()): number {
  if (!state.met.includes(id)) return 0;
  const at = state.metAt?.[id];
  if (!at) return 0;
  return Math.max(0, at + TRIP_RESET_MS - now);
}

/** 지금 ✓로 보이는(12시간이 안 지난) 사람들 */
export function metNow(state: HeavenState, now = Date.now()): string[] {
  return state.met.filter((id) => metWaitMs(state, id, now) > 0);
}

/** 이 사람과 다음에 할 것. 처음(또는 12시간이 지났으면) meet */
export function tripStepOf(state: HeavenState, id: string): TripStep | "meet" {
  if (metWaitMs(state, id) > 0) return "done";
  return state.trips[id] ?? "meet";
}

function finishTrip(s: HeavenState, id: string): HeavenState {
  const trips = { ...s.trips };
  delete trips[id];
  const now = Date.now();
  // 12시간이 지난 기록은 정리한다
  const met = [...metNow(s, now).filter((m) => m !== id), id];
  const metAt = Object.fromEntries(met.filter((m) => m !== id).map((m) => [m, s.metAt[m]]));
  metAt[id] = now;
  return { ...s, trips, met, metAt };
}

/** 첫 만남과 발표 부탁을 마쳤다. 들어 준다고 하면 발표로, 거절이면 여기서 끝 (용기 +100) */
export function recordTripMeet(person: TripPerson, accepted: boolean) {
  if (tripStepOf(readHeaven(), person.id) !== "meet") return;
  if (accepted) {
    update((s) => ({ ...s, trips: { ...s.trips, [person.id]: "present" } }));
    return;
  }
  update((s) => ({ ...finishTrip(s, person.id), courage: s.courage + 1 }));
  gain("tripRefused");
}

/** 말을 걸었는데 못 들은 척 지나가 버렸다 (아주 가끔, 2026-11-30 관리자). 거절처럼 용기 +1, +100 */
export function recordTripIgnored(person: TripPerson) {
  if (tripStepOf(readHeaven(), person.id) !== "meet") return;
  update((s) => ({ ...finishTrip(s, person.id), courage: s.courage + 1 }));
  gain("tripIgnored");
}

/** 발표를 끝까지 했다 (녹음 발표 500, 따라 읽기 300) → 유월절 이야기로 */
export function recordTripPresent(person: TripPerson, mode: "record" | "read") {
  if (tripStepOf(readHeaven(), person.id) !== "present") return;
  update((s) => ({ ...s, trips: { ...s.trips, [person.id]: "invite" } }));
  gain(mode === "record" ? "tripPresent" : "tripRead");
}

/** 유월절 이야기(초대)를 마쳤다. 교회·유월절에 오겠다면 인도 +500, 시간이 없으면 +100 → 라인 교환으로 */
export function recordTripInvite(person: TripPerson, accepted: boolean) {
  if (tripStepOf(readHeaven(), person.id) !== "invite") return;
  if (accepted) {
    update((s) => ({
      ...finishTrip(s, person.id),
      led: s.led.some((p) => p.id === person.id) ? s.led : [...s.led, { id: person.id, name: person.name, day: koreaDay() }],
    }));
    gain("tripInvite");
    return;
  }
  update((s) => ({ ...s, trips: { ...s.trips, [person.id]: "contact" } }));
  gain("tripNoTime");
}

/**
 * 라인 교환 이야기를 마쳤다. 라인을 받으면 +300, 거절당하면 용기 +1과 +100 (다른 거절과 같다).
 * 2026-12-01 관리자 확인 요청: 전에는 여기서 거절당하면 용기만 올라가고 포인트가 들어오지 않았다. 어느 쪽이든 이 사람과는 끝
 */
export function recordTripContact(person: TripPerson, gotLine: boolean) {
  if (tripStepOf(readHeaven(), person.id) !== "contact") return;
  update((s) => (gotLine ? finishTrip(s, person.id) : { ...finishTrip(s, person.id), courage: s.courage + 1 }));
  gain(gotLine ? "tripLine" : "tripRefused");
}

export function resetHeaven() {
  write(INITIAL);
}
