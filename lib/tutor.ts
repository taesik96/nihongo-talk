import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { AutoParseableOutputFormat } from "@anthropic-ai/sdk/lib/parser";
import {
  CheckReplySchema,
  DraftReplySchema,
  MemoryReplySchema,
  ReportReplySchema,
  ReviewReplySchema,
  TutorReplySchema,
  type CheckRequest,
  type CheckResponse,
  type DraftRequest,
  type DraftResponse,
  type MemoryRequest,
  type MemoryResponse,
  type ReportRequest,
  type ReportResponse,
  type ReviewRequest,
  type ReviewResponse,
  type TutorMeta,
  type TutorRequest,
  type TutorResponse,
} from "./tutor-schema";

// 모델 ID와 요금은 2026-11-19 공식 문서에서 확인한 값이다 (CLAUDE.md 참고).
export const TUTOR_MODEL = "claude-haiku-5-5";
// 생각 깊이(effort). 2026-11-19 /lab에서 low와 비교해 medium이 규칙을 더 잘 지켰다.
const TUTOR_EFFORT = "medium" as const;
// 보내기 전 확인(check.md)은 뜻과 교정만 하므로 빠르게 low로 한다 (2026-11-23).
const CHECK_EFFORT = "low" as const;
// 콘텐츠 초안(관리자 화면, Step 6)은 claude-sonnet-5-5. 2026-11-30 공식 자료로 다시 확인 (입력 $2, 출력 $10).
export const DRAFT_MODEL = "claude-sonnet-5-5";
// 모델별 요금 (100만 토큰당 달러). claude-haiku-5-5는 프롬프트 10만 토큰 이하 요금이다.
const PRICE_PER_MTOK: Record<string, { input: number; output: number }> = {
  [TUTOR_MODEL]: { input: 0.1, output: 0.5 },
  [DRAFT_MODEL]: { input: 2, output: 10 },
};
// 생각 단계도 이 한도에 들어간다. 답이 잘리면 한도를 올려 한 번만 다시 요청한다.
const MAX_TOKENS = [4096, 8192];

const PROMPTS_DIR = path.join(process.cwd(), "docs", "prompts");
const START_MARK = "=== 시작 ===";
const END_MARK = "=== 끝 ===";
const TEST_MARK = "\n[테스트]";

const replyFormat = zodOutputFormat(TutorReplySchema);
const checkFormat = zodOutputFormat(CheckReplySchema);
const reportFormat = zodOutputFormat(ReportReplySchema);
const memoryFormat = zodOutputFormat(MemoryReplySchema);
const draftFormat = zodOutputFormat(DraftReplySchema);
const reviewFormat = zodOutputFormat(ReviewReplySchema);

/** 화면에 그대로 보여 줘도 되는 한국어 오류 */
export class TutorError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "TutorError";
  }
}

type PromptName = "tutor.md" | "check.md" | "report.md" | "memory.md" | "draft.md" | "speech-review.md";
const cachedPrompts = new Map<PromptName, string>();

/**
 * docs/prompts의 프롬프트 파일에서 "=== 시작 ===" ~ "=== 끝 ===" 사이를 읽어 시스템 프롬프트로 쓴다.
 * [테스트] 부분은 /lab 시험용이라 모델에게 보내지 않는다.
 * 개발 모드에서는 매번 다시 읽어서, 파일을 고치면 바로 반영된다.
 */
async function loadPrompt(name: PromptName): Promise<string> {
  const cached = cachedPrompts.get(name);
  if (cached && process.env.NODE_ENV === "production") return cached;

  let raw: string;
  try {
    raw = (await readFile(path.join(PROMPTS_DIR, name), "utf8")).replace(/\r\n/g, "\n");
  } catch {
    throw new TutorError(`docs/prompts/${name} 파일을 읽지 못했어요.`, 500);
  }

  const start = raw.indexOf(START_MARK);
  const end = raw.indexOf(END_MARK);
  if (start === -1 || end === -1 || end < start) {
    throw new TutorError(`${name}에서 '=== 시작 ===', '=== 끝 ===' 표시를 찾지 못했어요.`, 500);
  }

  let prompt = raw.slice(start + START_MARK.length, end);
  const testAt = prompt.indexOf(TEST_MARK);
  if (testAt !== -1) prompt = prompt.slice(0, testAt);
  const trimmed = prompt.trim();
  cachedPrompts.set(name, trimmed);
  return trimmed;
}

/**
 * 튜터 입력 변수를 태그로 묶어 사용자 메시지로 보낸다. 프롬프트 글 자체는 바꾸지 않는다.
 * 앞부분(상황·목표·대본·챕터 문장)은 한 대화 동안 그대로라 캐시하고, 뒷부분(최근 대화·내 말)만 매번 새로 읽게 둘로 나눈다 (2026-12-13).
 */
function buildTutorBlocks(input: TutorRequest): Anthropic.TextBlockParam[] {
  const text = buildTutorMessage(input);
  const cut = text.indexOf("<recent_messages>");
  if (cut <= 0) return [{ type: "text", text }];
  return [
    { type: "text", text: text.slice(0, cut), cache_control: { type: "ephemeral" } },
    { type: "text", text: text.slice(cut) },
  ];
}

function buildTutorMessage(input: TutorRequest): string {
  const recent = input.recent_messages.length
    ? input.recent_messages
        .map((m) => `${m.role === "ai" ? "상대" : "학습자"}: ${m.text}`)
        .join("\n")
    : "(없음)";

  return [
    `<level>${input.level}</level>`,
    `<scenario>${input.scenario}</scenario>`,
    // 목표·장면·대본은 있는 챕터만 보낸다 (2026-11-23).
    ...(input.goal ? [`<goal>${input.goal}</goal>`] : []),
    ...(input.steps?.length
      ? [`<steps>\n${input.steps.map((step, i) => `${i + 1}. ${step}`).join("\n")}\n</steps>`]
      : []),
    ...(input.examples ? [`<examples>\n${input.examples}\n</examples>`] : []),
    // MATE 대화 기억: 지난 대화 요약 (Step 5)
    ...(input.memory ? [`<memory>\n${input.memory}\n</memory>`] : []),
    `<chapter_items>\n${input.chapter_items.join("\n")}\n</chapter_items>`,
    // 확인된 대답 (2026-12-04): 힌트를 만들 때 맞는 것이 있으면 그대로 쓴다
    ...(input.verified_answers?.length
      ? [`<verified_answers>\n${input.verified_answers.join("\n")}\n</verified_answers>`]
      : []),
    `<ai_locked>${input.ai_locked}</ai_locked>`,
    `<recent_messages>\n${recent}\n</recent_messages>`,
    `<user_text>${input.user_text}</user_text>`,
    ...(input.user_original ? [`<user_original>${input.user_original}</user_original>`] : []),
    ...(input.note ? [`<note>${input.note}</note>`] : []),
  ].join("\n");
}

/** 보내기 전 확인 입력 변수 */
function buildCheckMessage(input: CheckRequest): string {
  return [
    `<scenario>${input.scenario || "(없음)"}</scenario>`,
    `<chapter_items>\n${input.chapter_items.join("\n") || "(없음)"}\n</chapter_items>`,
    `<ai_locked>${input.ai_locked}</ai_locked>`,
    `<previous_ai>${input.previous_ai || "(없음)"}</previous_ai>`,
    `<user_text>${input.user_text}</user_text>`,
  ].join("\n");
}

/** 발표 검수 입력: 원고 문장과 받아쓴 발표 */
function buildReviewMessage(input: ReviewRequest): string {
  return [
    `<script>\n${input.script.join("\n")}\n</script>`,
    `<transcript>${input.transcript}</transcript>`,
    `<ai_locked>${input.ai_locked}</ai_locked>`,
  ].join("\n");
}

/** 마무리 리포트 입력: 대화 기록을 줄마다 적는다. 학습자 말에는 [번호]를 붙인다. */
function buildReportMessage(input: ReportRequest): string {
  const lines = input.lines.map((line) =>
    line.role === "ai"
      ? `상대: ${line.text}`
      : `학습자[${line.id ?? 0}]: ${line.text}${line.corrected ? ` (고친 문장: ${line.corrected})` : " (고칠 곳 없음)"}`,
  );
  return [
    `<scenario>${input.scenario || "(없음)"}</scenario>`,
    `<goal_reached>${input.goal_reached}</goal_reached>`,
    `<conversation>\n${lines.join("\n")}\n</conversation>`,
  ].join("\n");
}

/** 콘텐츠 초안 입력 (Step 6) */
function buildDraftMessage(input: DraftRequest): string {
  return [
    `<theme>${input.theme}</theme>`,
    `<chapter_title>${input.chapter_title}</chapter_title>`,
    `<chapter_description>${input.chapter_description || "(없음)"}</chapter_description>`,
    `<level>${input.level}</level>`,
    `<word_count>${input.word_count}</word_count>`,
    `<sentence_count>${input.sentence_count}</sentence_count>`,
    `<existing>\n${input.existing.join("\n") || "(없음)"}\n</existing>`,
    `<note>${input.note || "(없음)"}</note>`,
  ].join("\n");
}

/** 대화 기억 입력: 캐릭터, 지난 메모, 이번 대화 */
function buildMemoryMessage(input: MemoryRequest): string {
  const lines = input.lines.map((line) => `${line.role === "ai" ? "상대" : "학습자"}: ${line.text}`);
  return [
    `<mate>${input.mate}</mate>`,
    `<previous_summary>${input.previous_summary || "(없음)"}</previous_summary>`,
    `<conversation>\n${lines.join("\n")}\n</conversation>`,
  ].join("\n");
}

function getClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new TutorError(
      "ANTHROPIC_API_KEY가 비어 있어요. .env.local에 API 키를 넣어 주세요.",
      500,
    );
  }
  // 공식 API 주소와 .env.local의 키만 쓰도록 고정한다.
  // (이 컴퓨터의 다른 프로그램이 정해 둔 ANTHROPIC_BASE_URL, ANTHROPIC_AUTH_TOKEN이 섞이지 않게)
  return new Anthropic({
    apiKey,
    authToken: null,
    baseURL: "https://api.anthropic.com",
    timeout: 60_000,
  });
}

function toTutorError(error: unknown): TutorError {
  if (error instanceof TutorError) return error;
  // 화면이 요청을 버려서 일부러 멈춘 것 (교정이 있어 미리 보낸 답을 버린 경우 등). 기록하지 않는다
  if (error instanceof Anthropic.APIUserAbortError) return new TutorError("요청을 멈췄어요.", 499);
  if (error instanceof Anthropic.APIError) {
    // 원인을 찾을 수 있게 Claude가 돌려준 오류 문구를 서버 기록에 남긴다 (키 값은 들어 있지 않다).
    console.warn(`[tutor] Claude API 오류 (${error.status ?? "상태 없음"}): ${error.message}`);
  }
  if (error instanceof Anthropic.AuthenticationError) {
    return new TutorError("API 키가 맞지 않아요. .env.local의 ANTHROPIC_API_KEY를 확인해 주세요.", 502);
  }
  if (error instanceof Anthropic.PaymentRequiredError) {
    return new TutorError("Claude 계정의 결제(크레딧)를 확인해 주세요.", 502);
  }
  if (error instanceof Anthropic.PermissionDeniedError) {
    return new TutorError("이 API 키로는 이 모델을 쓸 수 없어요. 콘솔에서 키 권한을 확인해 주세요.", 502);
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new TutorError("요청이 많아 잠시 막혔어요. 조금 뒤 다시 시도해 주세요.", 429);
  }
  if (error instanceof Anthropic.BadRequestError) {
    if (/credit balance/i.test(error.message)) {
      return new TutorError("Claude 계정의 크레딧이 부족해요. 콘솔에서 결제 상태를 확인해 주세요.", 502);
    }
    return new TutorError(`Claude API 요청 오류: ${error.message}`, 502);
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new TutorError("Claude 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.", 502);
  }
  if (error instanceof Anthropic.InternalServerError) {
    return new TutorError("Claude 서버에 잠시 문제가 있어요. 조금 뒤 다시 시도해 주세요.", 502);
  }
  console.error("[tutor] 예상하지 못한 오류", error);
  return new TutorError("Claude 호출 중 알 수 없는 오류가 났어요.", 500);
}

/**
 * 프롬프트 하나로 Claude를 한 번 부른다. 답은 정해진 형식(JSON)으로 보장된다.
 * 거절(refusal)을 먼저 확인하고, 형식이 깨지면(길이 초과 등) 한 번만 다시 요청한다.
 */
async function runStructured<T>(options: {
  prompt: PromptName;
  content: string | Anthropic.TextBlockParam[];
  effort: "low" | "medium";
  format: AutoParseableOutputFormat<T>;
  /** 정하지 않으면 대화용 모델(claude-haiku-5-5) */
  model?: string;
  /** 답이 길면 늘린다 (밀리초) */
  timeoutMs?: number;
  /** 시도마다 답 길이 한도. 정하지 않으면 MAX_TOKENS */
  maxTokens?: number[];
}): Promise<{ reply: T; meta: TutorMeta }> {
  const system = await loadPrompt(options.prompt);
  const client = getClient();
  const model = options.model ?? TUTOR_MODEL;
  const price = PRICE_PER_MTOK[model];
  const limits = options.maxTokens ?? MAX_TOKENS;
  const startedAt = Date.now();
  let inputTokens = 0;
  let outputTokens = 0;

  for (let attempt = 1; attempt <= limits.length; attempt++) {
    let message: Anthropic.Message;
    try {
      message = await client.messages.create(
        {
          model,
          max_tokens: limits[attempt - 1],
          // 시스템 프롬프트는 늘 같아서 캐시한다 (2026-12-13. 짧아서 캐시되지 않는 프롬프트는 그냥 보통 요금)
          system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
          messages: [{ role: "user", content: options.content }],
          output_config: { effort: options.effort, format: options.format },
        },
        options.timeoutMs ? { timeout: options.timeoutMs } : undefined,
      );
    } catch (error) {
      throw toTutorError(error);
    }

    inputTokens +=
      message.usage.input_tokens + (message.usage.cache_read_input_tokens ?? 0) + (message.usage.cache_creation_input_tokens ?? 0);
    outputTokens += message.usage.output_tokens;

    // 거절이면 형식이 맞지 않을 수 있으므로 형식 검사보다 먼저 확인한다.
    if (message.stop_reason === "refusal") {
      throw new TutorError(
        "Claude가 이 요청에는 답하지 않았어요(안전 정책). 입력을 바꿔 다시 시도해 주세요.",
        422,
      );
    }

    const text = message.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("");

    let reply: T | null = null;
    try {
      reply = options.format.parse(text);
    } catch {
      // 길이 제한(max_tokens)에 걸려 잘린 경우 등. 아래에서 한 번만 다시 요청한다.
    }

    if (reply) {
      return {
        reply,
        meta: {
          model,
          effort: options.effort,
          ms: Date.now() - startedAt,
          inputTokens,
          outputTokens,
          estimatedCostUsd: (inputTokens * price.input + outputTokens * price.output) / 1_000_000,
          attempts: attempt,
        },
      };
    }

    console.warn(
      `[${options.prompt}] 형식에 맞지 않는 답 (stop_reason: ${message.stop_reason}, 시도 ${attempt})`,
    );
  }

  throw new TutorError("답이 정해진 형식으로 오지 않았어요. 다시 시도해 주세요.", 502);
}

/** 튜터(tutor.md): 상황극 상대의 다음 말과 답 예시(힌트) */
export async function runTutor(input: TutorRequest): Promise<TutorResponse> {
  return runStructured({
    prompt: "tutor.md",
    content: buildTutorBlocks(input),
    effort: TUTOR_EFFORT,
    format: replyFormat,
  });
}

/**
 * 튜터를 스트리밍으로 부른다 (2026-12-13 관리자: 답이 느리다).
 * 답(JSON)이 써지는 동안 지금까지 받은 글 전체를 onText로 알려 준다. 화면은 상대 말(reply_ja)과
 * 읽기(reading)가 다 오기 전에 첫 문장부터 읽기 시작한다. 마지막에는 runTutor와 같은 모양으로 돌려준다.
 * 형식이 깨지면(길이 초과 등) 스트리밍 없이 한 번만 다시 요청한다.
 */
export async function runTutorStream(
  input: TutorRequest,
  onText: (snapshot: string) => void,
  /** 화면이 요청을 버리면(연결을 끊으면) Claude 호출도 멈춘다 */
  signal?: AbortSignal,
): Promise<TutorResponse> {
  const system = await loadPrompt("tutor.md");
  const client = getClient();
  const content = buildTutorBlocks(input);
  const startedAt = Date.now();
  let message: Anthropic.Message;
  try {
    const stream = client.messages.stream({
      model: TUTOR_MODEL,
      max_tokens: MAX_TOKENS[0],
      // 시스템 프롬프트(tutor.md)는 늘 같아서 캐시한다 (5분, 캐시 읽기는 입력 요금의 1/10)
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content }],
      output_config: { effort: TUTOR_EFFORT, format: replyFormat },
    }, signal ? { signal } : undefined);
    stream.on("text", (_delta, snapshot) => onText(snapshot));
    message = await stream.finalMessage();
  } catch (error) {
    throw toTutorError(error);
  }
  if (message.stop_reason === "refusal") {
    throw new TutorError("Claude가 이 요청에는 답하지 않았어요(안전 정책). 입력을 바꿔 다시 시도해 주세요.", 422);
  }
  const text = message.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
  let reply: TutorResponse["reply"] | null = null;
  try {
    reply = replyFormat.parse(text);
  } catch {
    console.warn(`[tutor.md] 스트리밍 답이 형식에 맞지 않음 (stop_reason: ${message.stop_reason}), 다시 요청`);
  }
  if (!reply) return runTutor(input);
  const price = PRICE_PER_MTOK[TUTOR_MODEL];
  const { output_tokens: outputTokens } = message.usage;
  const cacheRead = message.usage.cache_read_input_tokens ?? 0;
  const cacheWrite = message.usage.cache_creation_input_tokens ?? 0;
  const inputTokens = message.usage.input_tokens + cacheRead + cacheWrite;
  if (process.env.NODE_ENV !== "production") {
    console.log(`[tutor.md] 캐시 읽기 ${cacheRead} · 캐시 쓰기 ${cacheWrite} · 새로 읽기 ${message.usage.input_tokens}`);
  }
  return {
    reply,
    meta: {
      model: TUTOR_MODEL,
      effort: TUTOR_EFFORT,
      ms: Date.now() - startedAt,
      inputTokens,
      outputTokens,
      estimatedCostUsd: (inputTokens * price.input + outputTokens * price.output) / 1_000_000,
      attempts: 1,
    },
  };
}

/**
 * 스트리밍 중인 JSON 글에서 key의 문자열 값을 읽는다 (아직 덜 왔으면 온 데까지).
 * 처음 나오는 key만 본다. 튜터 답은 plan_ko → reply_ja → reading 순서라 맨 위 칸이 먼저 나온다.
 */
export function readPartialJsonString(snapshot: string, key: string): { value: string; complete: boolean } | null {
  const match = new RegExp(`"${key}"\\s*:\\s*"`).exec(snapshot);
  if (!match) return null;
  let value = "";
  for (let i = match.index + match[0].length; i < snapshot.length; i++) {
    const ch = snapshot[i];
    if (ch === '"') return { value, complete: true };
    if (ch !== "\\") {
      value += ch;
      continue;
    }
    const next = snapshot[i + 1];
    if (next === undefined) break; // 이스케이프가 덜 왔다
    if (next === "u") {
      const hex = snapshot.slice(i + 2, i + 6);
      if (hex.length < 4) break;
      value += String.fromCharCode(parseInt(hex, 16));
      i += 5;
      continue;
    }
    value += ({ n: "\n", t: "\t", r: "", b: "", f: "" } as Record<string, string>)[next] ?? next;
    i += 1;
  }
  return { value, complete: false };
}

/** 보내기 전 확인(check.md): 내 말의 한국어 뜻과, 고칠 곳이 있으면 고친 문장 */
export async function runCheck(input: CheckRequest): Promise<CheckResponse> {
  return runStructured({
    prompt: "check.md",
    content: buildCheckMessage(input),
    effort: CHECK_EFFORT,
    format: checkFormat,
  });
}

/** 마무리 학습 리포트(report.md): AI 총평, 잘한 표현 번호, 다음에 해 볼 것 (저장하지 않는다) */
export async function runReport(input: ReportRequest): Promise<ReportResponse> {
  return runStructured({
    prompt: "report.md",
    content: buildReportMessage(input),
    effort: CHECK_EFFORT,
    format: reportFormat,
  });
}

/** 대화 기억(memory.md): MATE 대화를 짧은 한국어 메모로 합친다 (Step 5, 실명·연락처 없이) */
export async function runMemory(input: MemoryRequest): Promise<MemoryResponse> {
  return runStructured({
    prompt: "memory.md",
    content: buildMemoryMessage(input),
    effort: CHECK_EFFORT,
    format: memoryFormat,
  });
}

/**
 * 발표 검수(speech-review.md, 2026-11-30): 받아쓴 발표를 원고와 맞춰 보고 틀린 문장만 고친다 (점수 없음).
 * 5분 발표면 문장이 30개쯤이라 답이 길어서 한도와 기다리는 시간을 늘린다.
 */
export async function runReview(input: ReviewRequest): Promise<ReviewResponse> {
  return runStructured({
    prompt: "speech-review.md",
    content: buildReviewMessage(input),
    effort: "low",
    format: reviewFormat,
    timeoutMs: 120_000,
    maxTokens: [12_000, 16_000],
  });
}

/**
 * 콘텐츠 초안(draft.md, Step 6): 챕터에 넣을 단어·문장 카드 초안. 관리자가 미리보기에서 고친 뒤에만 저장한다.
 * 모델은 claude-sonnet-5-5, 생각 깊이 medium. 카드 20장이면 30초 넘게 걸릴 수 있어 기다리는 시간을 늘린다.
 */
export async function runDraft(input: DraftRequest): Promise<DraftResponse> {
  return runStructured({
    prompt: "draft.md",
    content: buildDraftMessage(input),
    effort: "medium",
    format: draftFormat,
    model: DRAFT_MODEL,
    timeoutMs: 120_000,
    maxTokens: [12_000, 16_000],
  });
}
