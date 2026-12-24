// 전도 여행 게임 데모 (Step 11 데모, 2026-11-30). 모두 가상의 인물이다 (실제 사람·가게 이름을 쓰지 않는다).
// 2차 (2026-11-30 관리자가 예시 화면을 보고 확정): 장소 3곳(역 앞 사거리 → 상점가 → 교회 앞)을 조이스틱으로 걷는다.
// 좌표는 모두 배경 그림(1024×1536) 위의 점이다. 그림: public/game/trip/ (scripts/game-art/로 만든다).

import type { RefusalReasonId } from "./refusal-reasons";

export type Point = [number, number];

export type TripPlace = {
  id: string;
  name: string;
  nameJa: string;
  /** 배경 그림 (사람 없는 거리) */
  bg: string;
  /** 걸을 수 있는 곳 (다각형, 그림 좌표) */
  walk: Point[];
  /** 깊이: 그림 y에서 사람 키(그림 px). 멀수록(위) 작게 */
  depth: { y0: number; h0: number; y1: number; h1: number };
  /** 처음 들어올 때 서는 곳 */
  spawn: Point;
  /** 이 사각형 [x0,y0,x1,y1]에 들어가면 다른 장소로 간다 */
  exits: { to: string; rect: [number, number, number, number]; label: string; arrow: "up" | "down"; at: Point }[];
};

export const TRIP_W = 1024;
export const TRIP_H = 1536;

export const TRIP_PLACES: TripPlace[] = [
  {
    id: "station",
    name: "역 앞 사거리",
    nameJa: "駅前の交差点",
    bg: "/game/trip/bg-station.webp",
    walk: [
      [0, 735], [150, 650], [330, 572], [462, 448], [528, 448], [560, 508], [760, 610], [1024, 745],
      [1024, 925], [905, 955], [850, 1075], [1024, 1205], [1024, 1536], [0, 1536], [0, 1235], [168, 1085], [105, 965], [0, 925],
    ],
    depth: { y0: 450, h0: 150, y1: 1185, h1: 415 },
    spawn: [512, 1230],
    exits: [{ to: "shop", rect: [440, 430, 580, 470], label: "상점가", arrow: "up", at: [505, 470] }],
  },
  {
    id: "shop",
    name: "상점가",
    nameJa: "商店街",
    bg: "/game/trip/bg-shop.webp",
    walk: [
      [0, 745], [160, 655], [330, 575], [462, 448], [528, 448], [540, 500], [740, 615], [1024, 750],
      [1024, 925], [905, 955], [850, 1075], [1024, 1205], [1024, 1536], [0, 1536], [0, 1235], [168, 1085], [105, 965], [0, 925],
    ],
    depth: { y0: 450, h0: 150, y1: 1185, h1: 415 },
    spawn: [512, 1230],
    exits: [
      { to: "church", rect: [440, 430, 580, 470], label: "교회 앞", arrow: "up", at: [505, 470] },
      { to: "station", rect: [0, 1480, 1024, 1536], label: "역 앞 사거리", arrow: "down", at: [512, 1440] },
    ],
  },
  {
    id: "church",
    name: "교회 앞",
    nameJa: "教会の前",
    bg: "/game/trip/bg-church.webp",
    walk: [
      [0, 760], [200, 645], [340, 535], [405, 468], [765, 465], [700, 520], [790, 620], [1024, 765],
      [1024, 925], [905, 955], [850, 1075], [1024, 1205], [1024, 1536], [0, 1536], [0, 1235], [168, 1085], [105, 965], [0, 925],
    ],
    depth: { y0: 450, h0: 150, y1: 1185, h1: 415 },
    spawn: [512, 1230],
    exits: [{ to: "shop", rect: [0, 1480, 1024, 1536], label: "상점가", arrow: "down", at: [512, 1440] }],
  },
];

export type TripPerson = {
  id: string;
  /** 화면에 보이는 이름 (가상) */
  name: string;
  nameJa: string;
  /** 짧은 소개 */
  about: string;
  /** 발표를 들어 줄 가능성 (0~1). 말을 걸 때 이 확률로 수락/거절이 정해진다 */
  acceptRate: number;
  /** 거절하거나 망설일 때 이유 (lib/refusal-reasons.ts). 말을 걸 때 하나를 고른다 */
  reasons: RefusalReasonId[];
  place: string;
  /** 처음 서 있는 곳 (그림 좌표) */
  at: Point;
  /** 그림 이름: public/game/trip/p-<sprite>-front.webp, -side.webp */
  sprite: string;
  /** 그림이 사람 둘(엄마와 아이 등)이라 넓으면 */
  wide?: boolean;
};

export const TRIP_CHAPTER = "mission-evangelism";

export const TRIP_PEOPLE: TripPerson[] = [
  // 역 앞 사거리 (예시 그림의 다섯 사람)
  { id: "suzuki", name: "스즈키 할머니", nameJa: "鈴木さん", about: "역 앞에서 친구를 기다리는 친절한 할머니예요. 이야기 듣는 걸 좋아해요.", acceptRate: 0.85, reasons: ["waiting","tired","religion"], place: "station", at: [225, 690], sprite: "grandma" },
  { id: "yamada", name: "야마다 씨", nameJa: "山田さん", about: "역으로 바쁘게 걸어가는 회사원이에요. 시간이 없을 때가 많아요.", acceptRate: 0.3, reasons: ["goingWork","train","busy"], place: "station", at: [420, 610], sprite: "salaryman" },
  { id: "haruka", name: "하루카 씨", nameJa: "はるかさん", about: "한국 드라마를 좋아하는 대학생이에요. 궁금한 게 많아요.", acceptRate: 0.6, reasons: ["school","parttime","promise"], place: "station", at: [715, 670], sprite: "student" },
  { id: "tanaka", name: "다나카 씨", nameJa: "田中さん", about: "아들과 함께 장 보러 가는 엄마예요. 아이가 지루해하지 않으면 들어 줄지도 몰라요.", acceptRate: 0.5, reasons: ["shopping","pickup","dinner"], place: "station", at: [190, 945], sprite: "mother", wide: true },
  { id: "kimura", name: "기무라 할아버지", nameJa: "木村さん", about: "강아지와 산책하는 할아버지예요. 느긋하고 이야기를 좋아해요.", acceptRate: 0.7, reasons: ["tired","religion","promise"], place: "station", at: [820, 950], sprite: "grandpa", wide: true },
  // 상점가
  { id: "sato", name: "사토 씨", nameJa: "佐藤さん", about: "장바구니를 든 밝은 아주머니예요. 저녁 반찬을 고르는 중이에요.", acceptRate: 0.65, reasons: ["shopping","dinner","busy"], place: "shop", at: [300, 820], sprite: "shopper" },
  { id: "ito", name: "이토 씨", nameJa: "伊藤さん", about: "헤드폰을 목에 건 대학생이에요. 처음엔 쑥스러워해요.", acceptRate: 0.45, reasons: ["parttime","school","religion"], place: "shop", at: [700, 760], sprite: "boy" },
  { id: "kobayashi", name: "고바야시 씨", nameJa: "小林さん", about: "커피를 들고 회사로 돌아가는 직장인이에요. 점심시간이 얼마 안 남았어요.", acceptRate: 0.35, reasons: ["lunch","work","busy"], place: "shop", at: [520, 640], sprite: "officewoman" },
  { id: "watanabe", name: "와타나베 씨", nameJa: "渡辺さん", about: "생선 가게 주인 아저씨예요. 손님이 없을 때는 이야기를 잘 들어 줘요.", acceptRate: 0.55, reasons: ["shop","work","religion"], place: "shop", at: [820, 980], sprite: "shopkeeper" },
  // 교회 앞
  { id: "nakamura", name: "나카무라 씨", nameJa: "中村さん", about: "아침마다 달리기를 하는 사람이에요. 잠깐 쉬는 중이에요.", acceptRate: 0.4, reasons: ["tired","busy","promise"], place: "church", at: [330, 760], sprite: "jogger" },
  { id: "kato", name: "가토 씨", nameJa: "加藤さん", about: "자전거를 끌고 가는 회사원이에요. 이 동네에 이사 온 지 얼마 안 됐어요.", acceptRate: 0.5, reasons: ["goingWork","busy","religion"], place: "church", at: [740, 840], sprite: "cyclist", wide: true },
  { id: "yoshida", name: "요시다 씨", nameJa: "吉田さん", about: "유모차를 밀며 산책하는 엄마예요. 아기 이야기를 좋아해요.", acceptRate: 0.6, reasons: ["baby","shopping","dinner"], place: "church", at: [230, 1010], sprite: "stroller", wide: true },
  { id: "yamamoto", name: "야마모토 씨", nameJa: "山本さん", about: "아기를 안고 산책하는 아빠예요. 다정하고 호기심이 많아요.", acceptRate: 0.65, reasons: ["baby","promise","tired"], place: "church", at: [620, 660], sprite: "father" },
];

export function findTripPerson(id: string | null): TripPerson | null {
  return TRIP_PEOPLE.find((p) => p.id === id) ?? null;
}

export function findTripPlace(id: string | null | undefined): TripPlace {
  return TRIP_PLACES.find((p) => p.id === id) ?? TRIP_PLACES[0];
}

/** 이 y에서 사람 키 (그림 px) */
export function heightAt(place: TripPlace, y: number): number {
  const { y0, h0, y1, h1 } = place.depth;
  return h0 + ((y - y0) * (h1 - h0)) / (y1 - y0);
}

/** 점이 다각형 안에 있는지 */
export function inside(poly: Point[], [x, y]: Point): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/* ---------------- 발표와 초대 잇기 (데모 3차, 2026-11-30 관리자) ---------------- */

/** 발표 주제 = 5분 스피치 챕터 (원고). 전도 거리와 PT 스피치 챕터의 발표 화면에서 고른다 */
export const SPEECH_TOPICS: { id: string; label: string }[] = [
  // 전도바인더 기본판 (2026-12-05 관리자: 처음 발표하는 분은 이것으로. 전도 거리 발표의 기본 주제)
  { id: "mission-speech-basic", label: "1편 기본 (바인더)" },
  // 영생의 길 유월절 (2026-12-18, 실제 발표 녹음이 있는 원고)
  { id: "mission-speech-eternal", label: "영생의 길 유월절" },
  // 천국 가족과 지상 가족 (2026-12-24 관리자가 준 발표 원고)
  { id: "mission-heaven-family", label: "천국 가족과 지상 가족" },
  { id: "mission-speech-1", label: "1편 재앙과 유월절" },
  { id: "mission-speech-2", label: "2편 하나님의 존재" },
  { id: "mission-speech-3", label: "3편 침례" },
  { id: "mission-speech-closing", label: "마무리 멘트" },
];

export function isSpeechChapter(id: string): boolean {
  return SPEECH_TOPICS.some((topic) => topic.id === id);
}

/** 한 사람과 이어 가는 순서: 첫 만남 → 발표 → 유월절 이야기(초대) → (시간이 없으면) 라인 교환 */
export const TRIP_STEPS = {
  meet: "mission-evangelism",
  invite: "mission-passover",
  contact: "mission-contact",
} as const;

/**
 * 녹음 발표의 안전 한도. 화면에는 시간 제한을 보이지 않고 [발표 끝]을 누를 때까지 녹음한다 (2026-12-05 관리자).
 * 배포 서버가 받는 크기(4.5MB) 아래로 남게 20분에서 멈춘다 (24kbps로 20분 약 3.6MB). 5분 스피치는 닿지 않는다.
 */
export const PRESENT_MAX_MS = 20 * 60 * 1000;

/** 한 사람과 이어 가는 단계 (lib/heaven.ts TripStep에서 done을 뺀 것 + 처음 만남) */
export type TripStage = "meet" | "present" | "invite" | "contact";

/** 장면 위 보상 안내 */
export const TRIP_STAGE_NOTE: Record<TripStage, string> = {
  meet: "들어 주면 발표로 · 거절돼도 +100",
  present: "녹음 발표 +500 · 따라 읽기 +300",
  invite: "교회에 오면 +500 · 다음에라도 +100",
  contact: "라인을 받으면 +300",
};

/** 그 대화 챕터가 어느 단계인지 (전도 대화가 아니면 null) */
export function tripStageOfChapter(chapterId: string): TripStage | null {
  if (chapterId === TRIP_STEPS.meet) return "meet";
  if (chapterId === TRIP_STEPS.invite) return "invite";
  if (chapterId === TRIP_STEPS.contact) return "contact";
  return null;
}

/**
 * 그 단계로 가는 주소. 상대 반응은 그 사람 성격(acceptRate)으로 지금 정한다 (누를 때만 부른다).
 * 초대(유월절 이야기)는 수락 아니면 "설득": 처음엔 망설이다 초대 이유를 두 가지 이상 들으면 마음을 바꾼다 (2026-11-30 관리자: 성격 + 설득).
 */
export function tripHref(person: TripPerson, stage: TripStage, topic: string = SPEECH_TOPICS[0].id): string {
  if (stage === "present") return `/chapters/${topic}/present?trip=${person.id}`;
  const yes = Math.random() < person.acceptRate;
  const reaction = stage === "invite" ? (yes ? "accept" : "persuade") : yes ? "accept" : "refuse";
  // 거절·망설임이면 그 사람의 이유 하나를 골라 AI에게 알려 준다 (2026-12-01 관리자: 다양한 거절을 듣게)
  const reason = reaction === "accept" ? null : person.reasons[Math.floor(Math.random() * person.reasons.length)];
  return `/chapters/${TRIP_STEPS[stage]}/talk?trip=${person.id}&reaction=${reaction}${reason ? `&reason=${reason}` : ""}`;
}
