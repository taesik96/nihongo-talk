"use client";

import { useSyncExternalStore } from "react";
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

export type Stage = { id: string; name: string; ja: string; reading: string; from: number; image: string | null };

/** 집 단계 (docs/heaven-items.md). 그림은 그림체를 고른 뒤 단계마다 만든다. 지금은 초가집 시안만 있다. */
export const STAGES: Stage[] = [
  { id: "thatched", name: "초가집", ja: "藁葺きの家", reading: "わらぶきのいえ", from: 1, image: "/heaven/samples/openai-pastel.jpg" },
  { id: "tiled", name: "기와집", ja: "瓦屋根の家", reading: "かわらやねのいえ", from: 6, image: null },
  { id: "garden", name: "정원이 있는 큰 집", ja: "庭のある大きな家", reading: "にわのあるおおきないえ", from: 11, image: null },
  { id: "village", name: "마을", ja: "村", reading: "むら", from: 16, image: null },
  { id: "city", name: "도시", ja: "町", reading: "まち", from: 26, image: null },
  { id: "country", name: "나라", ja: "国", reading: "くに", from: 36, image: null },
  { id: "planet", name: "행성", ja: "惑星", reading: "わくせい", from: 46, image: null },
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
  { id: "A1", name: "튤립 화단", ja: "花壇", reading: "かだん", ruby: [{ t: "花壇", r: "かだん" }], price: 30, level: 1, sprite: "tulip", width: 1.15 },
  { id: "A2", name: "화분", ja: "鉢植え", reading: "はちうえ", ruby: [{ t: "鉢", r: "はち" }, { t: "植", r: "う" }, { t: "え" }], price: 20, level: 1, sprite: "pot", width: 0.7 },
  { id: "C1", name: "흰 울타리", ja: "柵", reading: "さく", ruby: [{ t: "柵", r: "さく" }], price: 15, level: 1, sprite: "fence", width: 1 },
  { id: "C2", name: "꽃 덤불", ja: "茂み", reading: "しげみ", ruby: [{ t: "茂", r: "しげ" }, { t: "み" }], price: 20, level: 1, sprite: "bush", width: 0.95 },
  { id: "C3", name: "디딤돌", ja: "飛び石", reading: "とびいし", ruby: [{ t: "飛", r: "と" }, { t: "び" }, { t: "石", r: "いし" }], price: 10, level: 1, sprite: "stones", width: 1 },
  { id: "A3", name: "나무 벤치", ja: "木のベンチ", reading: "きのベンチ", ruby: [{ t: "木", r: "き" }, { t: "のベンチ" }], price: 50, level: 1, sprite: "bench", width: 1.15 },
  { id: "A5", name: "우편함", ja: "郵便受け", reading: "ゆうびんうけ", ruby: [{ t: "郵便", r: "ゆうびん" }, { t: "受", r: "う" }, { t: "け" }], price: 40, level: 2, sprite: "mailbox", width: 0.55 },
  { id: "C4", name: "가로등", ja: "街灯", reading: "がいとう", ruby: [{ t: "街灯", r: "がいとう" }], price: 60, level: 3, sprite: "lamp", width: 0.55 },
  { id: "A4", name: "우물", ja: "井戸", reading: "いど", ruby: [{ t: "井戸", r: "いど" }], price: 80, level: 4, sprite: "well", width: 1 },
  { id: "B4", name: "벚나무", ja: "桜の木", reading: "さくらのき", ruby: [{ t: "桜", r: "さくら" }, { t: "の" }, { t: "木", r: "き" }], price: 150, level: 6, sprite: "sakura", width: 1.9 },
  { id: "B2", name: "분수", ja: "噴水", reading: "ふんすい", ruby: [{ t: "噴水", r: "ふんすい" }], price: 200, level: 11, sprite: "fountain", width: 1.3 },
];

/* ---------------- 땅 ---------------- */

/**
 * 땅 크기 (2026-11-30 관리자: 레벨이 오르면 저절로 넓어지고, 포인트로 먼저 넓힐 수도 있다).
 * 칸 좌표는 땅 가운데가 0이다: 크기 n이면 -n/2 ~ n/2-1. 넓히면 둘레에 한 줄씩 붙는다.
 */
export const LANDS = [
  { size: 6, level: 1, price: 0 },
  { size: 8, level: 5, price: 300 },
  { size: 10, level: 10, price: 800 },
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

export type HeavenState = {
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
  /** 전도 여행: 말을 걸어 본 사람 id (거리에서 ✓로 보인다) */
  met: string[];
  /** 받은 보상 기록 (화면 아래 "최근에 받은 것", 10개까지) */
  log: { text: string; at: number }[];
};

const INITIAL: HeavenState = {
  xp: 0,
  points: 100, // 처음 들어오면 환영 포인트로 첫 아이템을 바로 사 볼 수 있게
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
  log: [],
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
  card: { xp: 1, points: 1, label: "배우기 카드" },
  speak: { xp: 5, points: 5, label: "말하기 통과" },
  talk: { xp: 3, points: 3, label: "AI 대화 한 마디" },
  goal: { xp: 20, points: 20, label: "대화 목표 달성" },
  pet: { xp: 2, points: 10, label: "펫 간식 (따라 말하기)" },
  led: { xp: 50, points: 50, label: "전도 여행: 인도 성공" },
  courage: { xp: 15, points: 15, label: "전도 여행: 용기 포인트" },
  demo: { xp: 200, points: 200, label: "데모 보너스" },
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
export function recordTrip(person: { id: string; name: string }, result: "led" | "courage") {
  update((s) => (s.met.includes(person.id) ? s : { ...s, met: [...s.met, person.id] }));
  if (result === "led") {
    update((s) =>
      s.led.some((p) => p.id === person.id) ? s : { ...s, led: [...s.led, { id: person.id, name: person.name, day: koreaDay() }] },
    );
    gain("led");
  } else {
    update((s) => ({ ...s, courage: s.courage + 1 }));
    gain("courage");
  }
}

export function resetHeaven() {
  write(INITIAL);
}
