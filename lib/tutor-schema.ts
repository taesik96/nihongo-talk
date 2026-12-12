import { z } from "zod";
import { TALK_RECENT_MESSAGES } from "./settings";

/** 튜터 레벨. 입문이 기본이고, N3·N2는 심화 모드(Step 9)용이다. */
export const TUTOR_LEVELS = ["입문", "N3", "N2"] as const;

/** /api/tutor 입력: tutor.md의 입력 변수. 너무 긴 입력은 요금 보호를 위해 거절한다. */
export const TutorRequestSchema = z.object({
  level: z.enum(TUTOR_LEVELS),
  // 전도 거리의 "설득" 반응(2026-11-30)까지 넣으면 300자를 넘어서 500자까지 받는다
  scenario: z.string().trim().min(1).max(500),
  /** 대화 목표: 이 결과가 나오면 대화를 마친다 (2026-11-23 추가, 없어도 된다) */
  goal: z.string().trim().max(700).optional(),
  /** 장면 순서 (2026-11-23 추가, 없어도 된다) */
  steps: z.array(z.string().trim().min(1).max(200)).max(8).optional(),
  /** 상황극 대본 본보기 (docs/scripts, 2026-11-23 추가, 없어도 된다) */
  examples: z.string().trim().max(4000).optional(),
  /** 서버가 다시 묻을 때 붙이는 주의 (예: 직전 답에서 학습자 문장을 말했다). 2026-11-29 추가 */
  note: z.string().trim().max(300).optional(),
  /**
   * 학습자가 실제로 한 말 (user_text는 확인에서 고친 문장). 다를 때만 보낸다.
   * 자연스러울 때만 대답 속에서 맞는 표현으로 되받아 말하게 한다 (메아리 코칭, 2026-11-29 관리자 결정).
   */
  user_original: z.string().trim().max(200).optional(),
  /** MATE 대화 기억: 지난 대화 요약 (Step 5, 2026-11-29). 있는 사람만 보낸다 */
  memory: z.string().trim().max(1000).optional(),
  chapter_items: z.array(z.string().trim().min(1).max(300)).min(1).max(40), // 한 줄 = "일본어 [읽기] (뜻)". 긴 스피치 문장(침례 권면 s9)이 200을 넘어 300으로 (2026-12-05)
  /** 사람이 확인한 대답 (lib/response-bank.ts, 2026-12-04). 힌트에 맞는 것이 있으면 그대로 쓴다 */
  verified_answers: z.array(z.string().trim().min(1).max(200)).max(30).optional(),
  ai_locked: z.boolean(),
  recent_messages: z
    .array(
      z.object({
        role: z.enum(["ai", "user"]),
        text: z.string().trim().min(1).max(300),
      }),
    )
    .max(TALK_RECENT_MESSAGES),
  user_text: z.string().trim().max(200),
});

const HintSchema = z.object({
  ja: z.string(),
  reading: z.string(),
  ko: z.string(),
});

/**
 * 튜터 답: tutor.md의 출력 형식. Claude의 structured outputs로 이 모양을 보장받는다.
 * 2026-11-23: plan_ko(이번에 할 일)를 맨 앞에 두어 먼저 생각하고 말하게 했다.
 * 내 말의 뜻과 교정은 보내기 전에 확인(check.md)으로 옮겼다.
 */
export const TutorReplySchema = z.object({
  plan_ko: z.string(),
  reply_ja: z.string(),
  reading: z.string(),
  reply_ko: z.string(),
  /** 학습자가 할 수 있는 답 예시 2개. 예/아니오 질문이면 a가 긍정, b가 거절 */
  hints: z.object({ a: HintSchema, b: HintSchema }),
  /** 이 말을 한 뒤 대화가 와 있는 장면 번호 (steps의 1부터). steps가 없으면 0. 화면 진행 막대에 쓴다 (2026-11-29) */
  step: z.number().int(),
  /** 대화 목표의 결과가 나와서 끝인사까지 했으면 true */
  done: z.boolean(),
  /**
   * done일 때 상대(AI)가 학습자의 부탁·권유를 받아들였으면 accept, 거절했으면 refuse. 아니면 none.
   * 전도 거리의 "설득" 반응(처음엔 망설이다 설득되면 수락)에서 결과를 알려고 (2026-11-30)
   */
  outcome: z.enum(["none", "accept", "refuse"]),
});

/* ---------------- 발표 검수 (speech-review.md, 2026-11-30) ---------------- */

/** 발표 검수 입력: 원고 문장(번호. 일본어 (뜻))과 받아쓴 발표 */
export const ReviewRequestSchema = z.object({
  script: z.array(z.string().trim().min(1).max(400)).min(1).max(60),
  transcript: z.string().trim().min(1).max(8000),
  ai_locked: z.boolean(),
});

const ReviewSentenceSchema = z.object({
  /** 학습자가 말한 문장 (받아쓴 그대로) */
  said: z.string(),
  /** 맞춰 본 원고 문장 번호 (1부터). 원고에 없는 말이면 0 */
  script_no: z.number().int(),
  /** ok: 뜻이 통하고 일본어도 맞다 / fix: 뜻은 맞는데 일본어가 틀렸다 / changed: 뜻이 달라졌다 / extra: 원고에 없는 말(인사 등) */
  verdict: z.enum(["ok", "fix", "changed", "extra"]),
  /** fix일 때 고친 문장 (학습자 표현을 살려 틀린 곳만). 아니면 빈 글자 */
  corrected: z.string(),
  /** corrected의 히라가나 읽기 */
  reading: z.string(),
  /** corrected의 한국어 뜻 */
  ko: z.string(),
  /** 무엇을 고쳤는지 한국어 한 문장 */
  note_ko: z.string(),
});

export const ReviewReplySchema = z.object({ sentences: z.array(ReviewSentenceSchema) });

export type ReviewRequest = z.infer<typeof ReviewRequestSchema>;
export type ReviewReply = z.infer<typeof ReviewReplySchema>;

export type TutorRequest = z.infer<typeof TutorRequestSchema>;
export type TutorReply = z.infer<typeof TutorReplySchema>;

/** 보내기 전 확인(check.md) 입력 */
export const CheckRequestSchema = z.object({
  scenario: z.string().trim().max(300),
  chapter_items: z.array(z.string().trim().min(1).max(300)).max(40),
  ai_locked: z.boolean(),
  previous_ai: z.string().trim().max(300),
  user_text: z.string().trim().min(1).max(200),
});

/** 보내기 전 확인 답: 내 말의 한국어 뜻과, 고칠 곳이 있으면 고친 문장 하나 */
export const CheckReplySchema = z.object({
  /**
   * say: 상대에게 하는 말 / ask: 일본어로 어떻게 말하는지 묻는 한국어 질문 (2026-11-29 관리자 결정).
   * ask면 상대에게 보내지 않고, correction에 알려 줄 일본어와 설명을 담는다.
   */
  kind: z.enum(["say", "ask"]),
  user_ko: z.string(),
  correction: z
    .object({
      corrected: z.string(),
      /** 고친 문장의 히라가나 읽기. 후리가나를 문맥에 맞게 고치는 데 쓴다 (通った: かよった/とおった, 2026-11-29) */
      reading: z.string(),
      reason_ko: z.string(),
    })
    .nullable(),
});

export type CheckRequest = z.infer<typeof CheckRequestSchema>;
export type CheckReply = z.infer<typeof CheckReplySchema>;

/** 마무리 학습 리포트(report.md) 입력: 대화 기록. 학습자 말에는 번호를 붙인다. */
export const ReportRequestSchema = z.object({
  scenario: z.string().trim().max(300),
  goal_reached: z.boolean(),
  lines: z
    .array(
      z.object({
        role: z.enum(["ai", "user"]),
        /** 학습자 말 번호 (user만) */
        id: z.number().int().optional(),
        text: z.string().trim().min(1).max(300),
        /** 확인에서 고친 문장 (있으면) */
        corrected: z.string().trim().max(300).optional(),
      }),
    )
    .min(1)
    .max(60),
});

/** 마무리 학습 리포트 답 (저장하지 않는다. 2026-11-29 관리자 결정으로 Step 8보다 먼저 보여 준다) */
export const ReportReplySchema = z.object({
  /** AI 총평: 한국어 3문장 */
  summary_ko: z.array(z.string()),
  /** 잘한 표현: 학습자 말 번호 (고칠 곳이 없던 말 중 최대 2개) */
  good_ids: z.array(z.number().int()),
  /** 다음에 해 볼 것: 한국어 한 문장 */
  next_tip_ko: z.string(),
});

/** 대화 기억(memory.md) 입력 */
export const MemoryRequestSchema = z.object({
  mate: z.string().trim().min(1).max(400),
  previous_summary: z.string().trim().max(1000),
  lines: z
    .array(z.object({ role: z.enum(["ai", "user"]), text: z.string().trim().min(1).max(300) }))
    .min(1)
    .max(60),
});

/** 대화 기억 답: 한국어 메모 (실명·연락처 없이) */
export const MemoryReplySchema = z.object({
  summary_ko: z.string(),
});

/** 콘텐츠 초안 레벨 (Step 6, 관리자 화면) */
export const DRAFT_LEVELS = ["입문", "초급", "중급"] as const;

/** 콘텐츠 초안(draft.md) 입력. 요금 보호를 위해 개수와 길이를 제한한다. */
export const DraftRequestSchema = z.object({
  theme: z.string().trim().min(1).max(40),
  chapter_title: z.string().trim().min(1).max(60),
  chapter_description: z.string().trim().max(200),
  level: z.enum(DRAFT_LEVELS),
  word_count: z.number().int().min(0).max(10),
  sentence_count: z.number().int().min(0).max(10),
  existing: z.array(z.string().trim().min(1).max(200)).max(60),
  note: z.string().trim().max(300),
});

const DraftCardSchema = z.object({
  ja: z.string(),
  reading: z.string(),
  pron_ko: z.string(),
  meaning_ko: z.string(),
});

/** 콘텐츠 초안 답: 상황 정리, 단어 카드, 문장 카드 */
export const DraftReplySchema = z.object({
  plan_ko: z.string(),
  words: z.array(DraftCardSchema),
  sentences: z.array(DraftCardSchema),
});

export type DraftRequest = z.infer<typeof DraftRequestSchema>;
export type DraftReply = z.infer<typeof DraftReplySchema>;
export type DraftCard = z.infer<typeof DraftCardSchema>;
export type DraftResponse = { reply: DraftReply; meta: TutorMeta };

export type MemoryRequest = z.infer<typeof MemoryRequestSchema>;
export type MemoryReply = z.infer<typeof MemoryReplySchema>;
export type MemoryResponse = { reply: MemoryReply; meta: TutorMeta };

export type ReportRequest = z.infer<typeof ReportRequestSchema>;
export type ReportReply = z.infer<typeof ReportReplySchema>;
export type ReportResponse = { reply: ReportReply; meta: TutorMeta };

/** /lab에서 보여 주는 시험용 정보 */
export type TutorMeta = {
  model: string;
  effort: string;
  ms: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  attempts: number;
};

export type TutorResponse = { reply: TutorReply; meta: TutorMeta };
export type CheckResponse = { reply: CheckReply; meta: TutorMeta };
export type ReviewResponse = { reply: ReviewReply; meta: TutorMeta };
