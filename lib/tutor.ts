import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import {
  TutorReplySchema,
  type TutorReply,
  type TutorRequest,
  type TutorResponse,
} from "./tutor-schema";

// 모델 ID와 요금은 2026-11-19 공식 문서에서 확인한 값이다 (CLAUDE.md 참고).
export const TUTOR_MODEL = "claude-haiku-5-5";
// 생각 깊이(effort). 응답 속도를 위해 low에서 시작하고, 테스트가 실패하면 올린다.
const TUTOR_EFFORT = "medium" as const;
// claude-haiku-5-5, 프롬프트 10만 토큰 이하 요금 (100만 토큰당 달러)
const PRICE_PER_MTOK = { input: 0.1, output: 0.5 };
// 생각 단계도 이 한도에 들어간다. 답이 잘리면 한도를 올려 한 번만 다시 요청한다.
const MAX_TOKENS = [4096, 8192];

const PROMPT_PATH = path.join(process.cwd(), "docs", "prompts", "tutor.md");
const START_MARK = "=== 시작 ===";
const END_MARK = "=== 끝 ===";
const TEST_MARK = "\n[테스트]";

const replyFormat = zodOutputFormat(TutorReplySchema);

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

let cachedPrompt: string | null = null;

/**
 * tutor.md에서 "=== 시작 ===" ~ "=== 끝 ===" 사이를 읽어 시스템 프롬프트로 쓴다.
 * [테스트] 부분은 /lab 시험용이라 모델에게 보내지 않는다.
 * 개발 모드에서는 매번 다시 읽어서, tutor.md를 고치면 바로 반영된다.
 */
async function loadTutorPrompt(): Promise<string> {
  if (cachedPrompt && process.env.NODE_ENV === "production") return cachedPrompt;

  let raw: string;
  try {
    raw = (await readFile(PROMPT_PATH, "utf8")).replace(/\r\n/g, "\n");
  } catch {
    throw new TutorError("docs/prompts/tutor.md 파일을 읽지 못했어요.", 500);
  }

  const start = raw.indexOf(START_MARK);
  const end = raw.indexOf(END_MARK);
  if (start === -1 || end === -1 || end < start) {
    throw new TutorError(
      "tutor.md에서 '=== 시작 ===', '=== 끝 ===' 표시를 찾지 못했어요.",
      500,
    );
  }

  let prompt = raw.slice(start + START_MARK.length, end);
  const testAt = prompt.indexOf(TEST_MARK);
  if (testAt !== -1) prompt = prompt.slice(0, testAt);
  cachedPrompt = prompt.trim();
  return cachedPrompt;
}

/** 입력 변수 6개를 태그로 묶어 사용자 메시지로 보낸다. 프롬프트 글 자체는 바꾸지 않는다. */
function buildUserMessage(input: TutorRequest): string {
  const recent = input.recent_messages.length
    ? input.recent_messages
        .map((m) => `${m.role === "ai" ? "상대" : "학습자"}: ${m.text}`)
        .join("\n")
    : "(없음)";

  return [
    `<level>${input.level}</level>`,
    `<scenario>${input.scenario}</scenario>`,
    `<chapter_items>\n${input.chapter_items.join("\n")}\n</chapter_items>`,
    `<ai_locked>${input.ai_locked}</ai_locked>`,
    `<recent_messages>\n${recent}\n</recent_messages>`,
    `<user_text>${input.user_text}</user_text>`,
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

/** 튜터 프롬프트로 Claude를 한 번 부른다. 답은 tutor.md의 출력 형식(JSON)으로 보장된다. */
export async function runTutor(input: TutorRequest): Promise<TutorResponse> {
  const system = await loadTutorPrompt();
  const client = getClient();
  const content = buildUserMessage(input);
  const startedAt = Date.now();
  let inputTokens = 0;
  let outputTokens = 0;

  for (let attempt = 1; attempt <= MAX_TOKENS.length; attempt++) {
    let message: Anthropic.Message;
    try {
      message = await client.messages.create({
        model: TUTOR_MODEL,
        max_tokens: MAX_TOKENS[attempt - 1],
        system,
        messages: [{ role: "user", content }],
        output_config: { effort: TUTOR_EFFORT, format: replyFormat },
      });
    } catch (error) {
      throw toTutorError(error);
    }

    inputTokens += message.usage.input_tokens;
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

    let reply: TutorReply | null = null;
    try {
      reply = replyFormat.parse(text);
    } catch {
      // 길이 제한(max_tokens)에 걸려 잘린 경우 등. 아래에서 한 번만 다시 요청한다.
    }

    if (reply) {
      return {
        reply,
        meta: {
          model: TUTOR_MODEL,
          effort: TUTOR_EFFORT,
          ms: Date.now() - startedAt,
          inputTokens,
          outputTokens,
          estimatedCostUsd:
            (inputTokens * PRICE_PER_MTOK.input + outputTokens * PRICE_PER_MTOK.output) /
            1_000_000,
          attempts: attempt,
        },
      };
    }

    console.warn(
      `[tutor] 형식에 맞지 않는 답 (stop_reason: ${message.stop_reason}, 시도 ${attempt})`,
    );
  }

  throw new TutorError("답이 정해진 형식으로 오지 않았어요. 다시 시도해 주세요.", 502);
}
