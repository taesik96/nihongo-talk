// 전도바인더 그림 (2026-12-05 관리자: "바인더를 보면서 발표를 할 거야. PT에서 공부할 때는 각 그림을 확대해서 그 글과 관련된 부분을 보여 줘").
// 그림은 관리자가 준 바인더 쪽 사진에서 한국어 발음 줄을 지운 것 (scripts/binder/clean.mjs → public/binder/<챕터>/p0~p6.webp).
// 카드마다 어느 쪽의 어느 부분을 확대해 보여 줄지 정한다. 좌표는 원본 사진(1968×2784) 기준 [쪽, 왼쪽, 위, 폭, 높이].
// 그림이 없는 카드(마무리 인사 등)는 글자만 보여 준다.

export const BINDER_W = 1968;
export const BINDER_H = 2784;

export type BinderRegion = { page: number; x: number; y: number; w: number; h: number };

type Pages = {
  /** p0~p6 그림 주소 */
  src: (page: number) => string;
  /** 쪽 이름 (전체 보기 창 제목) */
  pageNames: string[];
  /** 카드 id 끝(s1, s39 …) → 확대할 곳 */
  regions: Record<string, [number, number, number, number, number]>;
  /** 낱말 카드 id 끝(w1 …) → 어느 쪽 낱말인지 (쪽 번호, 마무리 인사는 "end"). 없는 낱말은 쪽 낱말로 보이지 않는다 */
  wordPages: Record<string, number | "end">;
};

// 쪽: 0 표지, 1 재앙의 뉴스(핵전쟁·테러·지진), 2 재앙의 뉴스(전염병·운석), 3 노아, 4 이 시대의 구원 장소, 5 시온에서 구원, 6 최후의 만찬
const FULL = (page: number): [number, number, number, number, number] => [page, 0, 0, BINDER_W, BINDER_H];

const SPEECH_BASIC: Pages = {
  src: (page) => `/binder/speech-basic/p${page}.webp`,
  pageNames: ["표지", "1쪽 재앙의 뉴스", "2쪽 재앙의 뉴스", "3쪽 노아의 때", "5쪽 이 시대의 구원 장소", "6쪽 시온에서 구원받는 법", "7쪽 예수님이 지키신 유월절"],
  regions: {
    s1: [0, 40, 200, 1400, 820], // 표지 제목
    s2: [0, 180, 1205, 1760, 130], // 표지 첫 줄 (두 줄을 한 문장씩 나눔 2026-12-24)
    s50: [0, 180, 1320, 1760, 130], // 표지 둘째 줄
    s3: FULL(1),
    s4: FULL(1),
    s5: [2, 0, 560, BINDER_W, 1580], // 전염병·운석
    s39: [2, 0, 560, BINDER_W, 840], // 전염병
    s40: [2, 0, 2115, BINDER_W, 445], // 빨간 띠
    s6: [2, 0, 2115, BINDER_W, 445],
    s7: [2, 0, 2115, BINDER_W, 445], // 2쪽 마지막 말 (2026-12-06 관리자)
    s8: [3, 0, 1420, BINDER_W, 1000], // 방주 그림
    s41: [3, 0, 1420, BINDER_W, 1000],
    s42: [3, 0, 380, BINDER_W, 720], // 제목·창세기 6장 5절
    s9: [3, 0, 620, BINDER_W, 480],
    s10: [3, 0, 620, BINDER_W, 480],
    s11: [3, 0, 1420, BINDER_W, 1000],
    s12: [3, 0, 330, BINDER_W, 300], // 제목
    s13: [3, 0, 1110, BINDER_W, 330], // 창세기 6장 14절
    s14: [3, 0, 1500, BINDER_W, 1180], // 방주와 빨간 띠
    s15: [4, 0, 220, BINDER_W, 260], // 제목
    s16: [4, 0, 450, BINDER_W, 440], // 베드로후서
    s43: [4, 0, 450, BINDER_W, 440],
    s17: [4, 0, 450, BINDER_W, 440],
    s18: [4, 0, 890, BINDER_W, 440], // 예레미야
    s44: [4, 0, 890, BINDER_W, 440],
    s19: [4, 0, 890, BINDER_W, 440],
    s51: [4, 0, 890, BINDER_W, 440], // s19 뒤 문장 「シオンはどこでしょうか？」
    s20: [4, 0, 1340, BINDER_W, 380], // 이사야
    s21: [4, 0, 2405, BINDER_W, 379], // 빨간 띠
    s45: [4, 0, 2405, BINDER_W, 379],
    s22: [5, 0, 250, BINDER_W, 380], // 제목
    s46: [5, 0, 250, BINDER_W, 380],
    s23: [5, 0, 620, BINDER_W, 620], // 출애굽기
    s47: [5, 0, 1240, BINDER_W, 1010], // 문설주에 피를 바르는 그림
    s24: [5, 0, 2220, BINDER_W, 500], // 빨간 띠
    s25: [5, 0, 2220, BINDER_W, 500],
    s26: [6, 0, 250, BINDER_W, 320], // 제목
    s48: [6, 0, 1480, BINDER_W, 700], // 최후의 만찬 그림
    s27: [6, 0, 1480, BINDER_W, 700],
    s28: [6, 0, 1480, BINDER_W, 700],
    s29: [6, 0, 1480, BINDER_W, 700],
    s30: [6, 0, 560, BINDER_W, 540], // 누가복음
    s49: [6, 0, 560, BINDER_W, 540],
    s31: [6, 0, 560, BINDER_W, 540],
    s32: [6, 0, 2120, BINDER_W, 500], // 빨간 띠
  },
  // 쪽마다 주요 낱말 (2026-12-06 관리자 요청, Claude 초안)
  wordPages: {
    w1: 0, w6: 0, w7: 0, w8: 0, w9: 0, w10: 0, w11: 0,
    w12: 1, w13: 1, w14: 1, w15: 1, w16: 1,
    w17: 2, w18: 2, w19: 2, w20: 2, w21: 2, w22: 2, w23: 2, w24: 2,
    w2: 3, w5: 3, w25: 3, w26: 3, w27: 3, w28: 3, w29: 3, w30: 3,
    w3: 4, w4: 4, w31: 4, w32: 4, w33: 4, w34: 4, w35: 4, w36: 4,
    w37: 5, w38: 5, w39: 5, w40: 5, w54: 5,
    w41: 6, w42: 6, w43: 6, w44: 6, w45: 6, w46: 6, w47: 6, w48: 6,
    w49: "end", w50: "end", w51: "end", w52: "end", w53: "end",
  },
};

const BINDERS: Record<string, Pages> = { "mission-speech-basic": SPEECH_BASIC };

/** 이 챕터가 바인더 그림을 보며 연습하는 챕터인지 */
export function hasBinder(chapterId: string): boolean {
  return chapterId in BINDERS;
}

export type BinderFigureData = { src: string; pageName: string; region: BinderRegion };

/** 카드의 확대 그림. 그림이 없는 카드면 null */
export function binderFigure(chapterId: string, itemId: string): BinderFigureData | null {
  const binder = BINDERS[chapterId];
  if (!binder) return null;
  const key = itemId.slice(chapterId.length + 1);
  const r = binder.regions[key];
  if (!r) return null;
  const [page, x, y, w, h] = r;
  return { src: binder.src(page), pageName: binder.pageNames[page] ?? "", region: { page, x, y, w, h } };
}

/** 낱말 카드가 어느 쪽 낱말인지 (쪽 번호, 마무리 인사는 "end"). 정하지 않은 낱말이면 null */
export function binderWordPage(chapterId: string, itemId: string): number | "end" | null {
  const binder = BINDERS[chapterId];
  if (!binder) return null;
  return binder.wordPages[itemId.slice(chapterId.length + 1)] ?? null;
}

/** 쪽 전체 그림 (쪽별 연습의 "먼저 이 쪽 전체를 봐요") */
export function binderPage(chapterId: string, page: number): BinderFigureData | null {
  const binder = BINDERS[chapterId];
  if (!binder) return null;
  return { src: binder.src(page), pageName: binder.pageNames[page] ?? "", region: { page, x: 0, y: 0, w: BINDER_W, h: BINDER_H } };
}
