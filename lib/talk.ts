import "server-only";

import type { Chapter, Item, Scenario } from "./content";
import { REFUSAL_REASONS, type RefusalReasonId } from "./refusal-reasons";
import { verifiedAnswersFor } from "./response-bank";
import { toHiragana } from "./reading";
import { pickScripts } from "./scripts";
import type { CheckReply, CheckRequest, TutorReply, TutorRequest } from "./tutor-schema";

// AI 대화: 챕터 데이터로 튜터 입력(tutor.md의 입력 변수 6개)을 만든다.
// 상황극과 챕터 문장은 서버가 채운다. 화면이 보낸 값으로 교리 문장이나 상황을 바꿀 수 없게 하려고.

/** persuade: 전도 거리에서 처음엔 망설이다 설득되면 수락하는 반응 (2026-11-30 관리자: 성격 + 설득) */
export type TalkReaction = "accept" | "refuse" | "persuade";

/** 그 반응의 상황 설명. 설득 반응이 없는 상황극이면 거절로 본다. */
function reactionText(scenario: Scenario, reaction: TalkReaction): string {
  if (!scenario.reactions) return "";
  if (reaction === "persuade") return scenario.reactions.persuade ?? scenario.reactions.refuse;
  return scenario.reactions[reaction];
}

/** 튜터 scenario 변수: 상황 + 역할 + (고른) 상대 반응. 튜터 입력은 300자까지다. */
export function buildScenarioText(
  scenario: Scenario,
  reaction: TalkReaction | null,
  aiLocked: boolean,
): string {
  const parts = [
    scenario.setting,
    `학습자: ${scenario.learner_role}. 너(상대): ${scenario.ai_role}.`,
    // 시험해 보니 AI가 가끔 학습자 쪽 말(권유, 설명)을 대신 해서 넣었다 (2026-11-22).
    "너는 상대 역할로만 말하고, 학습자가 할 권유나 설명을 대신 하지 않는다.",
  ];
  // 잠금 챕터: 시험해 보니 챕터 문장을 살짝 바꾼 교리 문장(「神様の約束です」 등)이 나왔다 (2026-11-23).
  if (aiLocked) parts.push("교리 낱말이 든 말은 너의 말과 힌트 모두 chapter_items 문장을 바꾸지 말고 그대로 쓴다.");
  if (reaction && scenario.reactions) parts.push(reactionText(scenario, reaction));
  return parts.join(" ");
}

/**
 * 튜터 goal 변수: 고른 상대 반응을 맨 앞에 분명히 적는다.
 * 상황 설명 끝에만 적었을 때 거절로 골라도 수락한 적이 있다 (2026-11-23 시험).
 */
export function buildGoalText(scenario: Scenario, reaction: TalkReaction | null, reason: RefusalReasonId | null = null): string {
  if (!reaction || !scenario.reactions) return scenario.goal;
  // 전도 거리: 거절하거나 망설일 때 이 사람의 이유 (2026-12-01 관리자: 다양한 거절을 듣게). 맨 앞에 적어 잘리지 않게 한다
  const why = reason && reaction !== "accept" ? `거절하거나 망설일 때 이유는 "${REFUSAL_REASONS[reason].ko}"이다 (예: 「${REFUSAL_REASONS[reason].ja}」 그대로 쓰지 않아도 된다). ` : "";
  if (reaction === "persuade" && scenario.reactions.persuade) {
    return `${why}정해진 반응은 설득에 따라 정해진다: ${scenario.reactions.persuade} ${scenario.goal}`.slice(0, 700);
  }
  const label = reaction === "accept" ? "수락" : "거절";
  // 거절은 이 부탁·초대의 결과일 뿐이다. 학습자가 다른 날이나 다른 방법을 물으면 그 물음에 맞게 답하게 한다 (2026-12-13 관리자)
  const flexible = reaction === "refuse" ? " (거절은 이번 부탁·초대의 결과다. 학습자가 다른 날·나중·다른 방법을 물으면 그 물음에 맞게 답한다.)" : "";
  return `${why}정해진 반응은 ${label}이다${flexible}: ${reactionText(scenario, reaction)} ${scenario.goal}`.slice(0, 700);
}

/** 튜터 chapter_items 변수: 문장과 단어를 "일본어 [읽기] (뜻)"으로. 읽기를 같이 보내 고유명사를 바르게 읽게 한다. */
export function buildChapterItems(items: Item[]): string[] {
  return items.map((item) => `${item.ja} [${item.reading}] (${item.meaning_ko})`);
}

export function buildTutorRequest(input: {
  chapter: Chapter;
  scenario: Scenario;
  items: Item[];
  reaction: TalkReaction | null;
  /** 전도 거리: 거절·망설임 이유 */
  reason?: RefusalReasonId | null;
  recent: TutorRequest["recent_messages"];
  userText: string;
  /** 학습자가 실제로 한 말 (userText가 고친 문장일 때). 메아리 코칭용 */
  userOriginal?: string;
  /** 상황극 대본 본보기 (lib/scripts.ts). 없으면 null */
  examples: string | null;
  /** MATE 대화 기억 (지난 대화 요약). 없으면 undefined */
  memory?: string;
}): TutorRequest {
  return {
    level: "입문",
    scenario: buildScenarioText(input.scenario, input.reaction, input.chapter.ai_locked),
    goal: buildGoalText(input.scenario, input.reaction, input.reason ?? null) || undefined,
    steps: input.scenario.steps.length ? input.scenario.steps : undefined,
    // 설득 반응은 수락·거절 대본을 모두 본보기로 보낸다
    examples: input.examples ? pickScripts(input.examples, input.reaction === "persuade" ? null : input.reaction) : undefined,
    chapter_items: buildChapterItems(input.items),
    // 사람이 확인한 상황별 대답 (lib/response-bank.ts, 2026-12-04): 힌트에 맞는 것이 있으면 그대로 쓴다
    verified_answers: verifiedAnswersFor(input.chapter.id).length ? verifiedAnswersFor(input.chapter.id) : undefined,
    ai_locked: input.chapter.ai_locked,
    recent_messages: input.recent,
    user_text: input.userText,
    user_original: input.userOriginal,
    memory: input.memory || undefined,
  };
}

/**
 * AI가 읽기 줄에 틀리게 적는 낱말을 고친다 (일본어 글에 그 낱말이 있을 때만).
 * 2026-11-22 시험에서 過越祭를 「かいえつさい」로 적은 적이 있다.
 */
const READING_LINE_FIXES: { word: string; wrong: RegExp; right: string }[] = [
  { word: "過越祭", wrong: /かいえつさい|かえつさい|かこまつり|すぎこしまつり/g, right: "すぎこしさい" },
];

export function fixReadingLine(ja: string, reading: string): string {
  let out = reading;
  for (const fix of READING_LINE_FIXES) {
    if (ja.includes(fix.word)) out = out.replace(fix.wrong, fix.right);
  }
  return out;
}

/**
 * AI(상대)가 학습자가 할 카드 문장을 말했는지 찾는다. 찾으면 그 문장을 돌려준다.
 * 2026-11-29 유월절 챕터에서 상대가 학습자 질문 「過越祭についてはどう思われましたか?」를 말했다.
 * 짧은 말(はい 등)이 우연히 겹치지 않게 6글자 이상인 문장만 본다.
 */
export function findLearnerLine(replyJa: string, items: Item[]): string | null {
  const reply = withoutPunctuation(replyJa);
  for (const item of items) {
    if (item.kind !== "sentence") continue;
    const parts = item.ja.split(/(?<=[。！？!?])/).map((part) => part.trim());
    for (const part of parts) {
      const clean = withoutPunctuation(part);
      if (clean.length >= 6 && reply.includes(clean)) return part;
    }
  }
  return null;
}

/** 문장부호·띄어쓰기를 뺀 글자 (교정 비교용) */
function withoutPunctuation(text: string): string {
  return text.normalize("NFKC").replace(/[\s、。，．,.!！?？…・「」『』（）()〜~：:；;"'“”‘’]/g, "");
}

/** 튜터 답을 화면에 보내기 전에 다듬는다: 읽기 줄의 고유명사 오독을 고친다. */
export function fixReplyReadings(reply: TutorReply): TutorReply {
  return {
    ...reply,
    reading: fixReadingLine(reply.reply_ja, reply.reading),
    hints: {
      a: { ...reply.hints.a, reading: fixReadingLine(reply.hints.a.ja, reply.hints.a.reading) },
      b: { ...reply.hints.b, reading: fixReadingLine(reply.hints.b.ja, reply.hints.b.reading) },
    },
  };
}

/** 보내기 전 확인(check.md) 입력: 상황과 챕터 문장은 서버가 채운다. */
export function buildCheckRequest(input: {
  chapter: Chapter;
  scenario: Scenario;
  items: Item[];
  previousAi: string;
  userText: string;
}): CheckRequest {
  return {
    scenario: `${input.scenario.setting} 학습자: ${input.scenario.learner_role}. 상대: ${input.scenario.ai_role}.`.slice(0, 300),
    chapter_items: buildChapterItems(input.items),
    ai_locked: input.chapter.ai_locked,
    previous_ai: input.previousAi,
    user_text: input.userText,
  };
}

/**
 * 확인 결과를 다듬는다: 문장부호·띄어쓰기만 다른 교정은 뺀다.
 * 음성 인식 결과에는 문장부호가 없어서, 그대로 두면 말할 때마다
 * 「쉼표를 찍으세요」 같은 교정이 나온다 (2026-11-23 시험에서 나옴).
 */
export function dropPunctuationOnlyCorrection(userText: string, reply: CheckReply): CheckReply {
  if (reply.correction && withoutPunctuation(userText) === withoutPunctuation(reply.correction.corrected)) {
    return { ...reply, correction: null };
  }
  return reply;
}

/**
 * 소리가 같은 교정은 뺀다 (2026-12-01 관리자: 똑같이 말했는데 「過ぎ越し祭」를 「過越祭」로 적는 게 다르다고 틀렸다고 했다).
 * 말한 것을 기준으로 본다: 내 말과 고친 문장의 히라가나 읽기가 같으면 표기(한자·히라가나·송り가나)만 다른 것이라 교정하지 않는다.
 * 한국어로 말한 것(일본어로 옮긴 것)과 선생님 질문(ask)은 그대로 둔다. 단어장에 직접 적는 곳(/api/words/describe)은 글자를 적는 곳이라 쓰지 않는다.
 */
export async function dropSameSoundCorrection(userText: string, reply: CheckReply): Promise<CheckReply> {
  if (!reply.correction || reply.kind === "ask" || /[가-힣]/.test(userText)) return reply;
  try {
    const [said, fixed] = await Promise.all([toHiragana(userText), toHiragana(reply.correction.corrected)]);
    if (said && said === fixed) return { ...reply, correction: null };
  } catch (error) {
    console.error("[talk] 읽기 비교 실패", error);
  }
  return reply;
}
