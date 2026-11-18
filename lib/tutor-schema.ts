import { z } from "zod";

/** 튜터 레벨. 입문이 기본이고, N3·N2는 심화 모드(Step 9)용이다. */
export const TUTOR_LEVELS = ["입문", "N3", "N2"] as const;

/** /api/tutor 입력: tutor.md의 입력 변수 6개. 너무 긴 입력은 요금 보호를 위해 거절한다. */
export const TutorRequestSchema = z.object({
  level: z.enum(TUTOR_LEVELS),
  scenario: z.string().trim().min(1).max(300),
  chapter_items: z.array(z.string().trim().min(1).max(200)).min(1).max(40),
  ai_locked: z.boolean(),
  recent_messages: z
    .array(
      z.object({
        role: z.enum(["ai", "user"]),
        text: z.string().trim().min(1).max(300),
      }),
    )
    .max(20),
  user_text: z.string().trim().max(200),
});

const HintSchema = z.object({
  ja: z.string(),
  reading: z.string(),
  ko: z.string(),
});

/** 튜터 답: tutor.md의 출력 형식. Claude의 structured outputs로 이 모양을 보장받는다. */
export const TutorReplySchema = z.object({
  reply_ja: z.string(),
  reading: z.string(),
  reply_ko: z.string(),
  hints: z.object({ yes: HintSchema, no: HintSchema }),
  correction: z
    .object({
      original: z.string(),
      corrected: z.string(),
      reason_ko: z.string(),
    })
    .nullable(),
});

export type TutorRequest = z.infer<typeof TutorRequestSchema>;
export type TutorReply = z.infer<typeof TutorReplySchema>;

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
