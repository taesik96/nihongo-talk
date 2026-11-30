import { z } from "zod";
import { DRAFT_LEVELS } from "./tutor-schema";

// 관리자 화면(Step 6)의 API 입력 모양. 화면과 서버가 같이 쓴다.

/** 챕터·카드 id: 영어 소문자, 숫자, 「-」 (DB의 admin_save_chapter도 같은 규칙으로 막는다) */
export const ID_PATTERN = /^[a-z0-9-]{1,80}$/;
const Id = z.string().regex(ID_PATTERN);

export const AdminChapterSchema = z.object({
  id: Id,
  theme_id: z.string().min(1).max(40),
  title: z.string().trim().min(1).max(60),
  description: z.string().trim().max(200),
  sort_order: z.number().int().min(0).max(9999),
  ai_locked: z.boolean(),
});

export const AdminItemSchema = z.object({
  id: Id,
  kind: z.enum(["word", "sentence"]),
  ja: z.string().trim().min(1).max(200),
  reading: z.string().trim().min(1).max(300),
  pron_ko: z.string().trim().min(1).max(300),
  meaning_ko: z.string().trim().min(1).max(300),
  source: z.string().trim().max(200),
});

export const AdminScenarioSchema = z.object({
  description_ko: z.string().trim().min(1).max(300),
  learner_role: z.string().trim().min(1).max(60),
  ai_role: z.string().trim().min(1).max(60),
  setting: z.string().trim().min(1).max(300),
  first_speaker: z.enum(["ai", "user"]),
  opening_item_id: Id.nullable(),
  reactions: z
    .object({
      accept: z.string().trim().min(1).max(300),
      refuse: z.string().trim().min(1).max(300),
      // 전도 거리의 "설득" 반응 (2026-11-30). 관리자 화면에는 칸이 없고, 있던 값을 지우지 않고 그대로 저장한다
      persuade: z.string().trim().min(1).max(400).optional(),
    })
    .nullable(),
  goal: z.string().trim().max(300),
  steps: z.array(z.string().trim().min(1).max(200)).max(8),
});

/** [저장]: 챕터 정보, 카드 목록(이 순서대로), 상황극(없으면 null) */
export const AdminSaveSchema = z.object({
  chapter: AdminChapterSchema,
  items: z.array(AdminItemSchema).max(60),
  scenario: AdminScenarioSchema.nullable(),
});

/** [AI로 초안 만들기] */
export const AdminDraftSchema = z.object({
  chapter_id: Id.nullable(),
  theme_id: z.string().min(1).max(40),
  chapter_title: z.string().trim().min(1).max(60),
  chapter_description: z.string().trim().max(200),
  ai_locked: z.boolean(),
  level: z.enum(DRAFT_LEVELS),
  word_count: z.number().int().min(0).max(10),
  sentence_count: z.number().int().min(0).max(10),
  existing: z.array(z.string().trim().min(1).max(200)).max(60),
  note: z.string().trim().max(300),
});

/** [읽기·발음 채우기]: 내가 쓴 일본어에 읽기·한글 발음(사전), 뜻(AI, 원하면)을 채운다 */
export const AdminFillSchema = z.object({
  ja: z.string().trim().min(1).max(200),
  with_meaning: z.boolean(),
  chapter_title: z.string().trim().max(60),
});

export type AdminChapter = z.infer<typeof AdminChapterSchema>;
export type AdminItem = z.infer<typeof AdminItemSchema>;
export type AdminScenario = z.infer<typeof AdminScenarioSchema>;
export type AdminSave = z.infer<typeof AdminSaveSchema>;
export type AdminDraft = z.infer<typeof AdminDraftSchema>;

/** 초안·채우기 결과 카드 (경고와 함께) */
export type DraftedCard = {
  kind: "word" | "sentence";
  ja: string;
  reading: string;
  pron_ko: string;
  meaning_ko: string;
  warnings: string[];
};
