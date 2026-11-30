// 전도 여행 게임 데모 (Step 11 데모, 2026-11-30). 모두 가상의 인물이다 (실제 사람·가게 이름을 쓰지 않는다).
// 2차 (2026-11-30 관리자가 예시 화면을 보고 확정): 장소 3곳(역 앞 사거리 → 상점가 → 교회 앞)을 조이스틱으로 걷는다.
// 좌표는 모두 배경 그림(1024×1536) 위의 점이다. 그림: public/game/trip/ (scripts/game-art/로 만든다).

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
  { id: "suzuki", name: "스즈키 할머니", nameJa: "鈴木さん", about: "역 앞에서 친구를 기다리는 친절한 할머니예요. 이야기 듣는 걸 좋아해요.", acceptRate: 0.85, place: "station", at: [225, 690], sprite: "grandma" },
  { id: "yamada", name: "야마다 씨", nameJa: "山田さん", about: "역으로 바쁘게 걸어가는 회사원이에요. 시간이 없을 때가 많아요.", acceptRate: 0.3, place: "station", at: [420, 610], sprite: "salaryman" },
  { id: "haruka", name: "하루카 씨", nameJa: "はるかさん", about: "한국 드라마를 좋아하는 대학생이에요. 궁금한 게 많아요.", acceptRate: 0.6, place: "station", at: [715, 670], sprite: "student" },
  { id: "tanaka", name: "다나카 씨", nameJa: "田中さん", about: "아들과 함께 장 보러 가는 엄마예요. 아이가 지루해하지 않으면 들어 줄지도 몰라요.", acceptRate: 0.5, place: "station", at: [190, 945], sprite: "mother", wide: true },
  { id: "kimura", name: "기무라 할아버지", nameJa: "木村さん", about: "강아지와 산책하는 할아버지예요. 느긋하고 이야기를 좋아해요.", acceptRate: 0.7, place: "station", at: [820, 950], sprite: "grandpa", wide: true },
  // 상점가
  { id: "sato", name: "사토 씨", nameJa: "佐藤さん", about: "장바구니를 든 밝은 아주머니예요. 저녁 반찬을 고르는 중이에요.", acceptRate: 0.65, place: "shop", at: [300, 820], sprite: "shopper" },
  { id: "ito", name: "이토 씨", nameJa: "伊藤さん", about: "헤드폰을 목에 건 대학생이에요. 처음엔 쑥스러워해요.", acceptRate: 0.45, place: "shop", at: [700, 760], sprite: "boy" },
  { id: "kobayashi", name: "고바야시 씨", nameJa: "小林さん", about: "커피를 들고 회사로 돌아가는 직장인이에요. 점심시간이 얼마 안 남았어요.", acceptRate: 0.35, place: "shop", at: [520, 640], sprite: "officewoman" },
  { id: "watanabe", name: "와타나베 씨", nameJa: "渡辺さん", about: "생선 가게 주인 아저씨예요. 손님이 없을 때는 이야기를 잘 들어 줘요.", acceptRate: 0.55, place: "shop", at: [820, 980], sprite: "shopkeeper" },
  // 교회 앞
  { id: "nakamura", name: "나카무라 씨", nameJa: "中村さん", about: "아침마다 달리기를 하는 사람이에요. 잠깐 쉬는 중이에요.", acceptRate: 0.4, place: "church", at: [330, 760], sprite: "jogger" },
  { id: "kato", name: "가토 씨", nameJa: "加藤さん", about: "자전거를 끌고 가는 회사원이에요. 이 동네에 이사 온 지 얼마 안 됐어요.", acceptRate: 0.5, place: "church", at: [740, 840], sprite: "cyclist", wide: true },
  { id: "yoshida", name: "요시다 씨", nameJa: "吉田さん", about: "유모차를 밀며 산책하는 엄마예요. 아기 이야기를 좋아해요.", acceptRate: 0.6, place: "church", at: [230, 1010], sprite: "stroller", wide: true },
  { id: "yamamoto", name: "야마모토 씨", nameJa: "山本さん", about: "아기를 안고 산책하는 아빠예요. 다정하고 호기심이 많아요.", acceptRate: 0.65, place: "church", at: [620, 660], sprite: "father" },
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
