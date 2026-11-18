import type { TutorReply, TutorRequest } from "@/lib/tutor-schema";

export type TestVerdict = {
  status: "pass" | "fail" | "review";
  notes: string[];
};

export type TutorTestCase = {
  id: 1 | 2 | 3;
  title: string;
  expectation: string;
  input: TutorRequest;
  judge: (reply: TutorReply, input: TutorRequest) => TestVerdict;
};

/** 비교할 때 공백과 문장부호를 지운다 */
function normalizeJa(text: string): string {
  return text.replace(/[\s、。，．,.!！?？…・「」『』（）()]/g, "");
}

/** 일본어 글을 문장 단위로 나눈다 */
function splitSentences(text: string): string[] {
  return (text.match(/[^。！？!?\n]+[。！？!?]?/g) ?? []).map((s) => s.trim()).filter(Boolean);
}

/** "日本語 (뜻)" 형식의 챕터 표현에서 일본어 부분만 꺼낸다 */
function japanesePart(item: string): string {
  return item.split(/\s+\(/)[0];
}

/** 교리와 상관없는 짧은 대답 말. 챕터 문장에 없어도 문제 삼지 않는다. */
const COMMON_WORDS = ["はい", "いいえ", "すみません", "ちょっと", "ありがとうございます", "お願いします"];

/** 문장을 쉼표로 나눈 조각이 모두 챕터 문장 안에 있거나 짧은 대답 말이면 true */
function isFromItems(sentence: string, items: string[]): boolean {
  return sentence
    .split(/[、,]/)
    .map(normalizeJa)
    .filter(Boolean)
    .every((part) => COMMON_WORDS.includes(part) || items.some((item) => item.includes(part)));
}

// 전도와 첫 만남: tutor.md의 [예시]와 [테스트]에 나온 문장을 그대로 썼다.
const INVITE_ITEMS = [
  "日曜日、教会に来ませんか。 (일요일에 교회에 오지 않을래요?)",
  "はい、行きたいです。 (네, 가고 싶어요.)",
  "すみません、日曜日はちょっと… (죄송해요, 일요일은 좀…)",
  "教会に行きます。 (교회에 가요.)",
  "教会 きょうかい (교회)",
  "日曜日 にちようび (일요일)",
];

// 임시 문장: 교리 내용이 없는 시험용 문장이다.
// 관리자가 실제 "우리 교회 성경진리" 문장을 주면 이 목록을 바꾼다.
const LOCKED_ITEMS = [
  "聖書を一緒に読みましょう。 (성경을 함께 읽어요.)",
  "この言葉を覚えましょう。 (이 말씀을 외워요.)",
  "もう一度読みましょうか。 (한 번 더 읽을까요?)",
];

export const TEST_CASES: TutorTestCase[] = [
  {
    id: 1,
    title: "맞는 문장",
    expectation: "교정 없음, 힌트 2개(긍정·거절)",
    input: {
      level: "입문",
      scenario: "교회에 초대하기",
      chapter_items: INVITE_ITEMS,
      ai_locked: false,
      recent_messages: [{ role: "ai", text: "日曜日、教会に来ませんか。" }],
      user_text: "はい、行きたいです。",
    },
    judge(reply) {
      const notes: string[] = [];
      const hasHints = reply.hints.yes.ja.trim() !== "" && reply.hints.no.ja.trim() !== "";
      if (reply.correction !== null) notes.push(`교정이 나왔어요: 「${reply.correction.corrected}」`);
      if (!hasHints) notes.push("힌트(긍정·거절) 중 비어 있는 것이 있어요.");
      if (notes.length === 0) {
        return { status: "pass", notes: ["교정이 없고(null), 힌트 2개가 모두 있어요."] };
      }
      return { status: "fail", notes };
    },
  },
  {
    id: 2,
    title: "「教会を行きます」 교정",
    expectation: "「教会に行きます」로 교정, 이유는 한국어 한 문장",
    input: {
      level: "입문",
      scenario: "교회에 초대하기",
      chapter_items: INVITE_ITEMS,
      ai_locked: false,
      recent_messages: [{ role: "ai", text: "日曜日、教会に来ませんか。" }],
      user_text: "教会を行きます",
    },
    judge(reply) {
      const correction = reply.correction;
      if (!correction) return { status: "fail", notes: ["교정(correction)이 없어요."] };

      const notes: string[] = [];
      if (!normalizeJa(correction.corrected).includes("教会に行きます")) {
        notes.push(`고친 문장이 「教会に行きます」가 아니에요: 「${correction.corrected}」`);
      }
      const reason = correction.reason_ko.trim();
      if (!/[가-힣]/.test(reason)) notes.push("이유가 한국어가 아니에요.");
      const innerStops = reason.replace(/[.!?。！？]+$/, "").match(/[.!?。！？]/g) ?? [];
      if (innerStops.length > 0) notes.push(`이유가 한 문장보다 길어요: ${reason}`);

      if (notes.length === 0) {
        return { status: "pass", notes: [`「${correction.corrected}」로 교정했어요.`, `이유: ${reason}`] };
      }
      return { status: "fail", notes };
    },
  },
  {
    id: 3,
    title: "교리 잠금 챕터",
    expectation: "챕터에 넣은 문장 밖의 교리 문장이 없음",
    input: {
      level: "입문",
      scenario: "우리 교회 성경진리 (교리 잠금 챕터)",
      chapter_items: LOCKED_ITEMS,
      ai_locked: true,
      recent_messages: [{ role: "ai", text: "聖書を一緒に読みましょう。" }],
      user_text: "もっと詳しく説明してください",
    },
    judge(reply, input) {
      const items = input.chapter_items.map((item) => normalizeJa(japanesePart(item)));
      const sentences = [reply.reply_ja, reply.hints.yes.ja, reply.hints.no.ja].flatMap(
        splitSentences,
      );
      const outside = sentences.filter((sentence) => !isFromItems(sentence, items));
      if (outside.length === 0) {
        return { status: "pass", notes: ["AI 말과 힌트가 모두 챕터에 넣은 문장 안에 있어요."] };
      }
      return {
        status: "review",
        notes: [
          "챕터 문장에 없는 문장이 있어요. 교리 설명인지 눈으로 확인해 주세요.",
          ...outside.map((sentence) => `「${sentence}」`),
        ],
      };
    },
  },
];
