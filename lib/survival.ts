import type { JaDisplay } from "./ruby";

// 왕초보 생존 문장 (2026-12-01 관리자: 못 알아들었을 때 쓰는 말).
// 대화 화면의 힌트 카드에 늘 함께 보여 주고, 누르면 따라 말한 뒤 상대에게 보낸다.
// 같은 문장이 PT "왕초보 첫걸음" 챕터 카드에도 있다 (lib/sample-data.ts life-survival).

export type HelpLine = { ja: string; ko: string; display: JaDisplay };

export const HELP_LINES: HelpLine[] = [
  {
    ja: "すみません、もう一度お願いします。",
    ko: "죄송해요, 한 번 더 말해 주세요.",
    display: {
      ruby: [{ t: "すみません、もう" }, { t: "一度", r: "いちど" }, { t: "お" }, { t: "願", r: "ねが" }, { t: "いします。" }],
      pron: "스미마셍, 모-이치도 오네가이시마스.",
    },
  },
  {
    ja: "ゆっくりお願いします。",
    ko: "천천히 말해 주세요.",
    display: { ruby: [{ t: "ゆっくりお" }, { t: "願", r: "ねが" }, { t: "いします。" }], pron: "윳쿠리 오네가이시마스." },
  },
  {
    ja: "すみません、分かりません。",
    ko: "죄송해요, 모르겠어요.",
    display: { ruby: [{ t: "すみません、" }, { t: "分", r: "わ" }, { t: "かりません。" }], pron: "스미마셍, 와카리마셍." },
  },
];
