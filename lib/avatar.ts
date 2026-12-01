import { AVATAR_VIEWS, type AvatarView } from "./avatar-views";
import type { RubySegment } from "./ruby";

export type { AvatarView };

// 내 캐릭터 꾸미기 (2026-12-01 관리자: 머리·옷·모자 따로 섞기).
// 그림은 scripts/avatar/v6-layers.cjs(앞모습)·v7-layers.cjs(뒷모습·옆모습, 전도 거리에서 걸을 때)가 만든 같은 크기의 투명 조각(public/game/avatar/)이고,
// 몸 → 머리 → 안경 → 모자 순서로 겹친다.
// 바꿀 때 AI를 부르지 않는다. 사면 일본어 이름이 단어장에 들어간다 (천국의 집 물건과 같다).

export type AvatarKind = "hair" | "color" | "body" | "glasses" | "hat";

export type AvatarPart = {
  id: string;
  kind: AvatarKind;
  name: string;
  ja: string;
  reading: string;
  ruby: RubySegment[];
  /** 0이면 처음부터 가지고 있다 */
  price: number;
  /** 머리 색 고르기 단추에 칠할 색 */
  swatch?: string;
};

export const AVATAR_PARTS: AvatarPart[] = [
  // 머리 모양
  {
    id: "long",
    kind: "hair",
    name: "긴 생머리",
    ja: "ロングヘア",
    reading: "ロングヘア",
    ruby: [{ t: "ロングヘア" }],
    price: 0,
  },
  {
    id: "bob",
    kind: "hair",
    name: "단발",
    ja: "ボブ",
    reading: "ボブ",
    ruby: [{ t: "ボブ" }],
    price: 0,
  },
  {
    id: "ponytail",
    kind: "hair",
    name: "포니테일",
    ja: "ポニーテール",
    reading: "ポニーテール",
    ruby: [{ t: "ポニーテール" }],
    price: 300,
  },
  {
    id: "bun",
    kind: "hair",
    name: "올림머리",
    ja: "お団子",
    reading: "おだんご",
    ruby: [{ t: "お" }, { t: "団子", r: "だんご" }],
    price: 300,
  },
  {
    id: "ccurl",
    kind: "hair",
    name: "C컬 단발",
    ja: "内巻き",
    reading: "うちまき",
    ruby: [{ t: "内巻", r: "うちま" }, { t: "き" }],
    price: 500,
  },
  {
    id: "short",
    kind: "hair",
    name: "숏컷",
    ja: "ショートカット",
    reading: "ショートカット",
    ruby: [{ t: "ショートカット" }],
    price: 500,
  },
  // 머리 색
  {
    id: "natural",
    kind: "color",
    name: "밤색",
    ja: "栗色",
    reading: "くりいろ",
    ruby: [{ t: "栗色", r: "くりいろ" }],
    price: 0,
    swatch: "#7a5238",
  },
  {
    id: "black",
    kind: "color",
    name: "검은색",
    ja: "黒髪",
    reading: "くろかみ",
    ruby: [{ t: "黒髪", r: "くろかみ" }],
    price: 0,
    swatch: "#3a3232",
  },
  {
    id: "choco",
    kind: "color",
    name: "초코 갈색",
    ja: "茶色",
    reading: "ちゃいろ",
    ruby: [{ t: "茶色", r: "ちゃいろ" }],
    price: 200,
    swatch: "#684430",
  },
  {
    id: "auburn",
    kind: "color",
    name: "적갈색",
    ja: "赤茶色",
    reading: "あかちゃいろ",
    ruby: [{ t: "赤茶色", r: "あかちゃいろ" }],
    price: 300,
    swatch: "#aa5834",
  },
  {
    id: "honey",
    kind: "color",
    name: "꿀색",
    ja: "蜂蜜色",
    reading: "はちみついろ",
    ruby: [{ t: "蜂蜜色", r: "はちみついろ" }],
    price: 300,
    swatch: "#d6aa68",
  },
  {
    id: "gray",
    kind: "color",
    name: "은발",
    ja: "銀髪",
    reading: "ぎんぱつ",
    ruby: [{ t: "銀髪", r: "ぎんぱつ" }],
    price: 300,
    swatch: "#c4c0be",
  },
  // 옷 (몸·옷 한 장)
  {
    id: "cardigan",
    kind: "body",
    name: "가디건",
    ja: "カーディガン",
    reading: "カーディガン",
    ruby: [{ t: "カーディガン" }],
    price: 0,
  },
  {
    id: "basic",
    kind: "body",
    name: "티셔츠",
    ja: "Tシャツ",
    reading: "ティーシャツ",
    ruby: [{ t: "Tシャツ" }],
    price: 0,
  },
  {
    id: "dress",
    kind: "body",
    name: "분홍 원피스",
    ja: "ワンピース",
    reading: "ワンピース",
    ruby: [{ t: "ワンピース" }],
    price: 500,
  },
  {
    id: "knit",
    kind: "body",
    name: "니트와 청바지",
    ja: "セーター",
    reading: "セーター",
    ruby: [{ t: "セーター" }],
    price: 800,
  },
  {
    id: "blouse",
    kind: "body",
    name: "블라우스와 롱스커트",
    ja: "ブラウス",
    reading: "ブラウス",
    ruby: [{ t: "ブラウス" }],
    price: 800,
  },
  {
    id: "navy",
    kind: "body",
    name: "예배 원피스",
    ja: "紺のワンピース",
    reading: "こんのワンピース",
    ruby: [{ t: "紺", r: "こん" }, { t: "のワンピース" }],
    price: 1200,
  },
  // 안경
  {
    id: "glasses",
    kind: "glasses",
    name: "동그란 안경",
    ja: "眼鏡",
    reading: "めがね",
    ruby: [{ t: "眼鏡", r: "めがね" }],
    price: 400,
  },
  // 모자
  {
    id: "beret",
    kind: "hat",
    name: "베레모",
    ja: "ベレー帽",
    reading: "ベレーぼう",
    ruby: [{ t: "ベレー" }, { t: "帽", r: "ぼう" }],
    price: 600,
  },
  {
    id: "knithat",
    kind: "hat",
    name: "털모자",
    ja: "ニット帽",
    reading: "ニットぼう",
    ruby: [{ t: "ニット" }, { t: "帽", r: "ぼう" }],
    price: 700,
  },
  {
    id: "straw",
    kind: "hat",
    name: "밀짚모자",
    ja: "麦わら帽子",
    reading: "むぎわらぼうし",
    ruby: [{ t: "麦", r: "むぎ" }, { t: "わら" }, { t: "帽子", r: "ぼうし" }],
    price: 800,
  },
];

export type AvatarLook = {
  hair: string;
  color: string;
  body: string;
  glasses: boolean;
  hat: string | null;
};

/** 처음 모습 = 전도 거리의 내 캐릭터와 같은 모습 (긴 생머리, 밤색, 가디건) */
export const DEFAULT_LOOK: AvatarLook = {
  hair: "long",
  color: "natural",
  body: "cardigan",
  glasses: false,
  hat: null,
};

/** 올림머리는 머리 위가 높아서 모자를 함께 쓸 수 없다 (모자 그림을 긴 머리에서 떼어 냈다) */
export function hatFits(hair: string): boolean {
  return hair !== "bun";
}

export function isDefaultLook(look: AvatarLook): boolean {
  return (
    look.hair === DEFAULT_LOOK.hair &&
    look.color === DEFAULT_LOOK.color &&
    look.body === DEFAULT_LOOK.body &&
    !look.glasses &&
    !look.hat
  );
}

/** 앞모습 조각 그림 크기 (v6-layers.cjs가 모든 조각을 같은 크기로 자른다) */
export const AVATAR_SIZE = { width: AVATAR_VIEWS.front.width, height: AVATAR_VIEWS.front.height };

/**
 * 조각 상자를 땅에 세우는 비율. 기본 모습(긴 머리)의 머리 끝~발끝 높이를 1로 볼 때
 * 상자 높이(scale), 발끝 아래 여백(drop), 몸 가운데의 가로 자리(cx, 상자 폭 비율), 세로/가로(ratio).
 * 모자를 쓰면 상자 위 여백에 그려진다. 전도 거리의 기본 캐릭터 그림(me-*.webp)과 키를 맞출 때 쓴다.
 */
export function avatarStand(view: AvatarView) {
  const v = AVATAR_VIEWS[view];
  const fig = v.bottom - v.top;
  return { scale: 1 / fig, drop: (1 - v.bottom) / fig, bottom: v.bottom, cx: v.cx, ratio: v.height / v.width };
}

const HAT_NAME: Record<string, string> = { beret: "beret", knithat: "knit", straw: "straw" };
/** 모자 크기를 따로 맞춘 머리 (hat-<모자>-<머리>.webp, cut-<모자>-<머리>.webp. scripts/avatar/hat-fit.cjs HAT_GROW_HAIR와 맞춘다) */
const HAT_SIZED_HAIRS = ["ponytail"];
const avatarBase = (view: AvatarView) => (view === "front" ? "/game/avatar" : `/game/avatar/${view}`);
/** 쓰고 있는 모자 파일 이름의 뒷부분 ("knit" 또는 "knit-ponytail"). 모자가 없거나 못 쓰는 머리면 null */
function hatKey(look: AvatarLook): string | null {
  if (!look.hat || !hatFits(look.hair) || !HAT_NAME[look.hat]) return null;
  return HAT_SIZED_HAIRS.includes(look.hair) ? `${HAT_NAME[look.hat]}-${look.hair}` : HAT_NAME[look.hat];
}

/** 겹칠 그림 주소들 (아래부터). 안경은 뒷모습에서 보이지 않는다 */
export function avatarLayers(look: AvatarLook, view: AvatarView = "front"): string[] {
  const base = avatarBase(view);
  const hat = hatKey(look);
  // 포니테일에 모자를 쓰면 뒷모습·옆모습은 모자와 함께 그린 머리(꼬리가 모자 아래로 나온 낮은 묶음)를 쓴다 (2026-12-01 관리자)
  const ponyHat = hat && look.hair === "ponytail" && view !== "front" ? `-${HAT_NAME[look.hat!]}` : "";
  const layers = [
    `${base}/body-${look.body}.webp`,
    `${base}/hair-${look.hair}${ponyHat}-${look.color}.webp`,
  ];
  if (look.glasses && view !== "back") layers.push(`${base}/acc-glasses.webp`);
  if (hat) layers.push(`${base}/hat-${hat}.webp`);
  return layers;
}

/**
 * 모자를 쓰면 머리카락 조각(avatarLayers의 두 번째 그림)과 몸 조각에 씌우는 가림판 (CSS mask). 모자 위로 삐져나온 머리카락과
 * 그 아래 맨머리 피부를 숨긴다 (2026-12-01 관리자: 모자가 숏컷·단발보다 작아 머리카락이 모자 밖으로 보였다,
 * 포니테일 털모자 옆모습에서 모자 뒤 위로 피부색 띠가 보였다). 모자가 없으면 null.
 */
export function avatarHairMask(look: AvatarLook, view: AvatarView = "front"): string | null {
  const hat = hatKey(look);
  return hat ? `${avatarBase(view)}/cut-${hat}.webp` : null;
}

/**
 * 몸 조각(avatarLayers의 첫 그림)에 씌우는 가림판. 모자를 쓰면 모자 가림판과 같고, 올림머리면 (뒷모습·옆모습만)
 * 올림머리 그림 밖으로 나온 정수리를 숨긴다 (2026-12-01 관리자: 은발 똥머리 뒤통수·옆통수가 두 겹으로 보였다).
 */
export function avatarBodyMask(look: AvatarLook, view: AvatarView = "front"): string | null {
  const hat = avatarHairMask(look, view);
  if (hat) return hat;
  if (look.hair !== "bun" || view === "front") return null;
  return `/game/avatar/${view}/cut-bun.webp`;
}

/** 조각마다 씌울 가림판 (avatarLayers와 같은 순서. 없으면 null) */
export function avatarLayerMasks(look: AvatarLook, view: AvatarView = "front"): (string | null)[] {
  return [avatarBodyMask(look, view), avatarHairMask(look, view)];
}

/** 가림판을 img style로 (사파리 옛 버전을 위해 -webkit-도 함께) */
export function hairMaskStyle(mask: string | null): { maskImage: string; WebkitMaskImage: string; maskSize: string; WebkitMaskSize: string } | undefined {
  if (!mask) return undefined;
  const url = `url(${mask})`;
  return { maskImage: url, WebkitMaskImage: url, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" };
}
