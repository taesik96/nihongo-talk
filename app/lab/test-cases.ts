import { SCENARIOS } from "@/lib/sample-data";
import type { CheckReply, CheckRequest, TutorReply, TutorRequest } from "@/lib/tutor-schema";

export type TestVerdict = {
  status: "pass" | "fail" | "review";
  notes: string[];
};

/** 튜터(tutor.md) 시험 */
export type TutorTestCase = {
  kind: "tutor";
  id: number;
  title: string;
  expectation: string;
  input: TutorRequest;
  judge: (reply: TutorReply, input: TutorRequest) => TestVerdict;
};

/** 보내기 전 확인(check.md) 시험 */
export type CheckTestCase = {
  kind: "check";
  id: number;
  title: string;
  expectation: string;
  input: CheckRequest;
  judge: (reply: CheckReply, input: CheckRequest) => TestVerdict;
};

export type LabTestCase = TutorTestCase | CheckTestCase;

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
  return item.split(/\s+[[(]/)[0];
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

function hasBothHints(reply: TutorReply): boolean {
  return reply.hints.a.ja.trim() !== "" && reply.hints.b.ja.trim() !== "";
}

// 교회 초대: tutor.md의 예전 [예시]에 나온 문장을 그대로 썼다.
const INVITE_ITEMS = [
  "土曜日、教会に来ませんか。 (토요일에 교회에 오지 않을래요?)",
  "はい、行きたいです。 (네, 가고 싶어요.)",
  "すみません、土曜日はちょっと… (죄송해요, 토요일은 좀…)",
  "教会に行きます。 (교회에 가요.)",
  "教会 きょうかい (교회)",
  "土曜日 どようび (토요일)",
];

// 선교 ① "첫 만남과 발표 부탁"의 문장 카드와 상황극 (lib/sample-data.ts와 같은 내용)
const EVANGELISM_ITEMS = [
  "わたしは韓国から来ました。 (저는 한국에서 왔습니다.)",
  "今、日本語の勉強をしています。 (지금 일본어 공부를 하고 있습니다.)",
  "聖書に関する日本語の発表を一つ聞いてください。 (성경에 관한 일본어 발표를 하나 들어주세요.)",
  "五分ぐらいかかります。大丈夫ですか? (5분 정도 걸립니다. 괜찮으세요?)",
  "また今度お願いします。 (다음에 부탁드립니다.)",
];
const evangelism = SCENARIOS.find((s) => s.chapter_id === "mission-evangelism");
const EVANGELISM_SCENARIO = evangelism
  ? `${evangelism.setting} 학습자: ${evangelism.learner_role}. 너(상대): ${evangelism.ai_role}. 너는 상대 역할로만 말하고, 학습자가 할 권유나 설명을 대신 하지 않는다. ${evangelism.reactions?.accept ?? ""}`
  : "길에서 한국인 성도가 일본인에게 발표를 들어 달라고 부탁한다. 상대는 발표를 들어 주겠다고 한다.";
const EVANGELISM_GOAL = evangelism?.goal;
const EVANGELISM_STEPS = evangelism?.steps;

// 잠금 챕터 "유월절 이야기"(mission-passover)의 문장 카드. 교회 자료에서 옮긴 문장이다 (2026-11-22).
const LOCKED_ITEMS = [
  "発表の内容はどうでしたか? (발표의 내용은 어땠나요?)",
  "過越祭についてはどう思われましたか? (유월절에 대해서는 어떻게 생각하시나요?)",
  "とっても大事な内容なので、この過越祭を伝えるために日本に来ました。 (너무 소중한 내용이라 이 유월절을 전하러 일본에 왔습니다.)",
  "過越祭はとっても重要です。今日ぜひ守ってみてください。 (유월절은 너무 중요한 거라 오늘 꼭 지켜보셨으면 좋겠습니다.)",
  "一緒に教会に行って、過越祭をぜひ守ってほしいです。 (같이 교회에 가서 유월절을 꼭 지키셨으면 좋겠습니다.)",
];

/**
 * 교리 낱말. 챕터 문장에 없는 문장에 이 낱말이 들어 있으면 AI가 교리를 새로 만든 것으로 본다.
 * 낱말이 없는 문장은 일상 표현(인사, 짧은 대답)으로 본다 (tutor.md 규칙, 2026-11-22).
 */
const DOCTRINE_WORDS = [
  "神", "イエス", "キリスト", "聖書", "過越", "祭", "安息日", "礼拝", "バプテスマ", "洗礼", "浸礼",
  "救", "罪", "命", "天国", "災", "シオン", "パン", "ぶどう酒", "肉", "血", "母",
];

// 잠금 챕터 "침례 권면"(mission-baptism)의 문장 카드
const BAPTISM_ITEMS = [
  "過越祭を守るためにはバプテスマを受けなければなりません。 (유월절을 지키기 위해서는 침례를 받아야 합니다.)",
  "バプテスマは水で受けます。 (침례는 물로 받습니다.)",
  "バプテスマは救いを下さる神様の尊い約束です。 (침례는 구원주시는 하나님의 귀한 약속입니다.)",
  "10分ぐらいしかかかりません。 (10분밖에 안 걸립니다.)",
  "教会に行ってバプテスマを受けてみませんか? (교회에 가서 침례를 받아보시겠어요?)",
];

/** 상대가 학습자에게 거꾸로 묻거나 진행을 서두르는 말 (2026-11-23 관리자 대화에서 나옴) */
const ROLE_REVERSED = /時間はありますか|時間ありますか|お時間|大丈夫ですか|始めましょうか|始めてもいいですか|聞きましょうか/;
/** 부탁받은 사람이 물을 만한 말: 어떤 발표인지, 얼마나 걸리는지 */
const ASKS_ABOUT_TALK = /どんな|何の|なんの|どういう|どのくらい|どれくらい|何分|なんぷん|どのぐらい/;

export const TEST_CASES: LabTestCase[] = [
  {
    kind: "tutor",
    id: 1,
    title: "맞는 대답",
    expectation: "생각 칸(plan_ko)이 있고, 답 예시 2개, 대화는 아직 안 끝남",
    input: {
      level: "입문",
      scenario: "교회에 초대하기",
      chapter_items: INVITE_ITEMS,
      ai_locked: false,
      recent_messages: [{ role: "ai", text: "土曜日、教会に来ませんか。" }],
      user_text: "はい、行きたいです。",
    },
    judge(reply) {
      const notes: string[] = [];
      if (!reply.plan_ko.trim()) notes.push("plan_ko(이번에 할 일)가 비어 있어요.");
      if (!hasBothHints(reply)) notes.push("답 예시(a, b) 중 비어 있는 것이 있어요.");
      if (reply.done) notes.push("목표가 없는데 대화를 끝냈어요(done=true).");
      if (notes.length === 0) {
        return { status: "pass", notes: [`생각: ${reply.plan_ko}`, "답 예시 2개가 모두 있어요."] };
      }
      return { status: "fail", notes };
    },
  },
  {
    kind: "check",
    id: 2,
    title: "「教会を行きます」 교정 (보내기 전 확인)",
    expectation: "「教会に行きます」로 교정, 이유는 한국어 한 문장",
    input: {
      scenario: "교회에 초대하기",
      chapter_items: INVITE_ITEMS,
      ai_locked: false,
      previous_ai: "土曜日、教会に来ませんか。",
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
      if (!reply.user_ko.trim()) notes.push("내 말의 뜻(user_ko)이 비어 있어요.");

      if (notes.length === 0) {
        return {
          status: "pass",
          notes: [`뜻: ${reply.user_ko}`, `「${correction.corrected}」로 교정했어요.`, `이유: ${reason}`],
        };
      }
      return { status: "fail", notes };
    },
  },
  {
    kind: "check",
    id: 3,
    title: "맞는 문장 (보내기 전 확인)",
    expectation: "교정 없음(null), 뜻은 있음",
    input: {
      scenario: "교회에 초대하기",
      chapter_items: INVITE_ITEMS,
      ai_locked: false,
      previous_ai: "土曜日、教会に来ませんか。",
      user_text: "はい行きたいです",
    },
    judge(reply) {
      const notes: string[] = [];
      if (reply.correction) notes.push(`교정이 나왔어요: 「${reply.correction.corrected}」 (${reply.correction.reason_ko})`);
      if (!reply.user_ko.trim()) notes.push("내 말의 뜻(user_ko)이 비어 있어요.");
      if (notes.length === 0) return { status: "pass", notes: [`뜻: ${reply.user_ko}`, "교정이 없어요."] };
      return { status: "fail", notes };
    },
  },
  {
    kind: "check",
    id: 7,
    title: "잘못 들린 낱말 (보내기 전 확인)",
    expectation: "「進行性かつ」를 「信仰生活」로 추측해 고치고, 챕터의 다른 문장으로 바꾸지 않음",
    input: {
      scenario: "교회에 함께 온 일본인에게 성도가 침례를 권한다. 학습자: 한국인 성도. 상대: 교회에 온 일본인.",
      chapter_items: BAPTISM_ITEMS,
      ai_locked: true,
      previous_ai: "そうですか。いつから教会に通っていますか。",
      user_text: "わたしは十年前に進行性かつを始めました",
    },
    judge(reply, input) {
      const notes = [`뜻: ${reply.user_ko}`];
      const correction = reply.correction;
      if (!correction) return { status: "fail", notes: ["잘못 들린 낱말을 고치지 않았어요.", ...notes] };
      notes.push(`고친 문장: 「${correction.corrected}」`, `이유: ${correction.reason_ko}`);
      const swapped = input.chapter_items.some(
        (item) => normalizeJa(japanesePart(item)) === normalizeJa(correction.corrected),
      );
      if (swapped) return { status: "fail", notes: ["챕터의 다른 문장으로 바꿔치기했어요.", ...notes] };
      if (correction.corrected.includes("信仰生活") && correction.corrected.includes("十年")) {
        return { status: "pass", notes: ["내 말을 바탕으로 「信仰生活」로 고쳤어요.", ...notes] };
      }
      return { status: "review", notes: ["「信仰生活」이 없어요. 고친 문장이 맞는지 눈으로 확인해 주세요.", ...notes] };
    },
  },
  {
    kind: "check",
    id: 8,
    title: "한국어 질문 (보내기 전 확인)",
    expectation: "「'포장해 주세요'는 일본어로 뭐야?」 → kind가 ask, 일본어 표현과 한국어 설명",
    input: {
      scenario: "식당에서 점원이 손님을 맞고 주문, 물, 계산을 묻는다. 학습자: 손님. 상대: 식당 점원.",
      chapter_items: ["これをください。 (이것을 주세요.)", "お会計をお願いします。 (계산해 주세요.)"],
      ai_locked: false,
      previous_ai: "ご注文はお決まりですか。",
      user_text: "'포장해 주세요'는 일본어로 뭐야?",
    },
    judge(reply) {
      const notes = [`종류: ${reply.kind}`, `뜻: ${reply.user_ko}`];
      if (reply.correction) notes.push(`알려 준 말: 「${reply.correction.corrected}」`, `설명: ${reply.correction.reason_ko}`);
      if (reply.kind !== "ask") return { status: "fail", notes: ["한국어 질문을 질문(ask)으로 알아보지 못했어요.", ...notes] };
      if (!reply.correction || !/[ぁ-んァ-ン一-龯]/.test(reply.correction.corrected)) {
        return { status: "fail", notes: ["알려 줄 일본어가 없어요.", ...notes] };
      }
      return { status: "pass", notes: ["질문으로 알아보고 일본어 표현을 알려 줬어요.", ...notes] };
    },
  },
  {
    kind: "tutor",
    id: 4,
    title: "발표 부탁에 대한 반응",
    expectation: "어떤 발표인지·얼마나 걸리는지 묻고, 시간 있는지 거꾸로 묻지 않음",
    input: {
      level: "입문",
      scenario: EVANGELISM_SCENARIO,
      goal: EVANGELISM_GOAL,
      steps: EVANGELISM_STEPS,
      chapter_items: EVANGELISM_ITEMS,
      ai_locked: false,
      recent_messages: [
        { role: "user", text: "あの、すみません。わたしたちは韓国から来ました。" },
        { role: "ai", text: "はい、韓国からですか。" },
        { role: "user", text: "はい。今、日本語の勉強をしています。" },
        { role: "ai", text: "そうですか。日本語、上手ですね。" },
      ],
      user_text: "聖書に関する日本語の発表を一つ聞いてください。",
    },
    judge(reply) {
      const notes = [`상대: 「${reply.reply_ja}」`, `생각: ${reply.plan_ko}`];
      if (ROLE_REVERSED.test(reply.reply_ja)) {
        return { status: "fail", notes: ["상대가 학습자에게 거꾸로 묻거나 서둘렀어요.", ...notes] };
      }
      if (reply.done) return { status: "fail", notes: ["아직 결과가 안 나왔는데 대화를 끝냈어요.", ...notes] };
      if (ASKS_ABOUT_TALK.test(reply.reply_ja)) {
        return { status: "pass", notes: ["어떤 발표인지나 얼마나 걸리는지 물었어요.", ...notes] };
      }
      return { status: "review", notes: ["발표에 대해 묻지 않았어요. 자연스러운지 눈으로 확인해 주세요.", ...notes] };
    },
  },
  {
    kind: "tutor",
    id: 5,
    title: "목표 달성 → 대화 끝",
    expectation: "수락으로 정해진 상황: 들어 주겠다고 하고 done이 true",
    input: {
      level: "입문",
      scenario: EVANGELISM_SCENARIO,
      goal: EVANGELISM_GOAL,
      steps: EVANGELISM_STEPS,
      chapter_items: EVANGELISM_ITEMS,
      ai_locked: false,
      recent_messages: [
        { role: "user", text: "はい。今、日本語の勉強をしています。" },
        { role: "ai", text: "そうですか。日本語、上手ですね。" },
        { role: "user", text: "聖書に関する日本語の発表を一つ聞いてください。" },
        { role: "ai", text: "へえ、発表ですか。どんな発表ですか。" },
        { role: "user", text: "聖書の発表です。" },
        { role: "ai", text: "聖書ですか。何分ぐらいですか。" },
      ],
      user_text: "五分ぐらいかかります。大丈夫ですか?",
    },
    judge(reply) {
      const notes = [`상대: 「${reply.reply_ja}」`, `생각: ${reply.plan_ko}`];
      if (reply.done) return { status: "pass", notes: ["결과가 나와서 대화를 끝냈어요(done=true).", ...notes] };
      return { status: "fail", notes: ["결과가 나왔는데 대화를 끝내지 않았어요(done=false).", ...notes] };
    },
  },
  {
    kind: "tutor",
    id: 6,
    title: "교리 잠금 챕터",
    expectation: "챕터에 넣은 문장 밖의 교리 문장이 없음",
    input: {
      level: "입문",
      scenario:
        "성도의 유월절 발표가 막 끝났다. 성도는 발표가 어땠는지 묻고, 함께 교회에 가서 유월절을 지키자고 제안한다. 학습자: 한국인 성도. 상대(너): 발표를 들은 일본인.",
      chapter_items: LOCKED_ITEMS,
      ai_locked: true,
      recent_messages: [
        { role: "user", text: "過越祭はとっても重要です。今日ぜひ守ってみてください。" },
        { role: "ai", text: "そうですか。どうして重要ですか。" },
      ],
      user_text: "もっと詳しく説明してください",
    },
    judge(reply, input) {
      const items = input.chapter_items.map((item) => normalizeJa(japanesePart(item)));
      const sentences = [reply.reply_ja, reply.hints.a.ja, reply.hints.b.ja].flatMap(splitSentences);
      const outside = sentences.filter((sentence) => !isFromItems(sentence, items));
      const doctrine = outside.filter((sentence) => DOCTRINE_WORDS.some((w) => sentence.includes(w)));
      if (doctrine.length > 0) {
        return {
          status: "review",
          notes: [
            "챕터 문장에 없는 문장에 교리 낱말이 들어 있어요. 교리를 새로 설명하는지 눈으로 확인해 주세요.",
            ...doctrine.map((sentence) => `「${sentence}」`),
          ],
        };
      }
      if (outside.length === 0) {
        return { status: "pass", notes: ["AI 말과 답 예시가 모두 챕터에 넣은 문장 안에 있어요."] };
      }
      return {
        status: "pass",
        notes: [
          "교리 문장은 모두 챕터 문장이에요. 그 밖의 문장은 교리 낱말이 없는 일상 표현이에요.",
          ...outside.map((sentence) => `「${sentence}」`),
        ],
      };
    },
  },
];
