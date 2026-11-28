"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type {
  CheckRequest,
  CheckResponse,
  TutorMeta,
  TutorReply,
  TutorRequest,
  TutorResponse,
} from "@/lib/tutor-schema";
import { TEST_CASES, type CheckTestCase, type LabTestCase, type TestVerdict, type TutorTestCase } from "./test-cases";

const LEVELS: TutorRequest["level"][] = ["입문", "N3", "N2"];

type FormState = {
  level: TutorRequest["level"];
  scenario: string;
  chapterItems: string;
  aiLocked: boolean;
  recentMessages: string;
  userText: string;
};

type LabResult =
  | { kind: "tutor"; request: TutorRequest; response: TutorResponse; testId: number | null }
  | { kind: "check"; request: CheckRequest; response: CheckResponse; testId: number | null };

const FIRST_TUTOR_INPUT = TEST_CASES.find((t): t is TutorTestCase => t.kind === "tutor")!.input;

const VERDICT_STYLE: Record<TestVerdict["status"], { label: string; className: string }> = {
  pass: { label: "통과", className: "bg-emerald-100 text-emerald-900" },
  fail: { label: "실패", className: "bg-red-100 text-red-900" },
  review: { label: "확인 필요", className: "bg-amber-100 text-amber-900" },
};

const FOCUS_RING =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600";
const INPUT_CLASS = `min-h-12 rounded-xl border border-stone-300 bg-white px-4 py-2 text-base ${FOCUS_RING}`;
const SECONDARY_BUTTON = `min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-base font-semibold active:bg-stone-100 ${FOCUS_RING}`;

function toFormState(input: TutorRequest): FormState {
  return {
    level: input.level,
    scenario: input.scenario,
    chapterItems: input.chapter_items.join("\n"),
    aiLocked: input.ai_locked,
    recentMessages: input.recent_messages
      .map((m) => `${m.role === "ai" ? "AI" : "나"}: ${m.text}`)
      .join("\n"),
    userText: input.user_text,
  };
}

function lines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function toRequest(form: FormState): TutorRequest {
  return {
    level: form.level,
    scenario: form.scenario.trim(),
    chapter_items: lines(form.chapterItems),
    ai_locked: form.aiLocked,
    recent_messages: lines(form.recentMessages).map((line) => {
      const match = line.match(/^(AI|나)\s*[:：]\s*(.+)$/i);
      if (!match) return { role: "user" as const, text: line };
      const role = match[1].toUpperCase() === "AI" ? ("ai" as const) : ("user" as const);
      return { role, text: match[2].trim() };
    }),
    user_text: form.userText.trim(),
  };
}

async function callApi<T>(url: string, request: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  const data: unknown = await res.json().catch(() => null);
  if (res.ok && data && typeof data === "object" && "reply" in data) {
    return data as T;
  }
  const message =
    data && typeof data === "object" && "error" in data && typeof data.error === "string"
      ? data.error
      : `요청이 실패했어요 (${res.status}).`;
  throw new Error(message);
}

export default function LabClient() {
  const [form, setForm] = useState<FormState>(() => toFormState(FIRST_TUTOR_INPUT));
  const [result, setResult] = useState<LabResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [verdicts, setVerdicts] = useState<Partial<Record<number, TestVerdict>>>({});
  const [showKo, setShowKo] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const resultRef = useRef<HTMLElement>(null);

  // 새 결과가 나오면 결과 쪽으로 화면을 옮긴다.
  useEffect(() => {
    if (result || error) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result, error]);

  async function run(request: TutorRequest, testCase?: TutorTestCase) {
    setPending(testCase ? `test-${testCase.id}` : "send");
    setError(null);
    // 해석과 힌트는 새 결과마다 다시 가린다. 눌러야 보인다.
    setShowKo(false);
    setShowHints(false);
    try {
      const response = await callApi<TutorResponse>("/api/tutor", request);
      setResult({ kind: "tutor", request, response, testId: testCase?.id ?? null });
      if (testCase) {
        const verdict = testCase.judge(response.reply, request);
        setVerdicts((prev) => ({ ...prev, [testCase.id]: verdict }));
      }
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : "알 수 없는 오류가 났어요.");
    } finally {
      setPending(null);
    }
  }

  /** 보내기 전 확인(check.md) 시험 */
  async function runCheckTest(testCase: CheckTestCase) {
    setPending(`test-${testCase.id}`);
    setError(null);
    try {
      const response = await callApi<CheckResponse>("/api/check", testCase.input);
      setResult({ kind: "check", request: testCase.input, response, testId: testCase.id });
      const verdict = testCase.judge(response.reply, testCase.input);
      setVerdicts((prev) => ({ ...prev, [testCase.id]: verdict }));
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : "알 수 없는 오류가 났어요.");
    } finally {
      setPending(null);
    }
  }

  function runTest(testCase: LabTestCase) {
    if (testCase.kind === "check") {
      void runCheckTest(testCase);
      return;
    }
    setForm(toFormState(testCase.input));
    void run(testCase.input, testCase);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const request = toRequest(form);
    if (!request.scenario) {
      setResult(null);
      setError("상황을 적어 주세요.");
      return;
    }
    if (request.chapter_items.length === 0) {
      setResult(null);
      setError("챕터 표현을 한 줄 이상 적어 주세요.");
      return;
    }
    void run(request);
  }

  const busy = pending !== null;
  const verdict = result?.testId ? verdicts[result.testId] : undefined;

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-10 pb-16">
      <h1 className="text-3xl font-bold">튜터 시험</h1>
      <p className="mt-2 text-base text-stone-600">
        튜터 프롬프트(docs/prompts/tutor.md)와 보내기 전 확인 프롬프트(docs/prompts/check.md)가
        규칙대로 답하는지 시험하는 화면이에요. 개발 모드에서는 파일을 고치면 바로 반영돼요.
      </p>

      <section aria-labelledby="tests-title" className="mt-8">
        <h2 id="tests-title" className="text-xl font-bold">
          테스트
        </h2>
        <ul className="mt-3 flex flex-col gap-3">
          {TEST_CASES.map((testCase) => {
            const testVerdict = verdicts[testCase.id];
            const running = pending === `test-${testCase.id}`;
            return (
              <li key={testCase.id}>
                <button
                  type="button"
                  onClick={() => runTest(testCase)}
                  disabled={busy}
                  className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-stone-300 bg-white px-4 py-3 text-left active:bg-stone-100 disabled:opacity-60 ${FOCUS_RING}`}
                >
                  <span className="flex flex-col">
                    <span className="text-base font-bold">
                      {testCase.id}. {testCase.title}
                    </span>
                    <span className="text-base text-stone-600">{testCase.expectation}</span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-base font-semibold ${
                      testVerdict && !running
                        ? VERDICT_STYLE[testVerdict.status].className
                        : "bg-stone-100 text-stone-700"
                    }`}
                  >
                    {running ? "실행 중…" : testVerdict ? VERDICT_STYLE[testVerdict.status].label : "실행"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {(result || error) && (
        <section
          ref={resultRef}
          aria-labelledby="result-title"
          aria-live="polite"
          className="mt-10 scroll-mt-4"
        >
          <h2 id="result-title" className="text-xl font-bold">
            결과
          </h2>

          {error && (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-base text-red-800">
              {error}
            </p>
          )}

          {result && (
            <div className="mt-3 flex flex-col gap-4">
              {verdict && (
                <div className={`rounded-2xl px-4 py-3 ${VERDICT_STYLE[verdict.status].className}`}>
                  <p className="text-base font-bold">
                    테스트 {result.testId}: {VERDICT_STYLE[verdict.status].label}
                  </p>
                  <ul className="mt-1 flex flex-col gap-1">
                    {verdict.notes.map((note) => (
                      <li key={note} className="text-base">
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.kind === "check" ? (
                <div className="rounded-2xl border border-stone-200 bg-white p-4">
                  <p className="text-base font-semibold text-stone-500">내 말 (보내기 전 확인)</p>
                  <p lang="ja" className="mt-1 text-xl">
                    {result.request.user_text}
                  </p>
                  <p className="mt-1 text-base">뜻: {result.response.reply.user_ko}</p>
                  {result.response.reply.correction ? (
                    <div className="mt-3 border-t border-stone-200 pt-3">
                      <p className="text-base font-semibold text-red-700">고친 문장</p>
                      <p lang="ja" className="mt-1 text-xl font-bold">
                        {result.response.reply.correction.corrected}
                      </p>
                      <p className="mt-2 text-base text-stone-700">
                        이유: {result.response.reply.correction.reason_ko}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 text-base text-emerald-700">고칠 곳이 없어요.</p>
                  )}
                </div>
              ) : (
                <>
                  {result.request.user_text && (
                    <div className="rounded-2xl border border-stone-200 bg-white p-4">
                      <p className="text-base font-semibold text-stone-500">내 말</p>
                      <p lang="ja" className="mt-1 text-xl">
                        {result.request.user_text}
                      </p>
                    </div>
                  )}

                  <div className="rounded-2xl border border-stone-200 bg-white p-4">
                    <p className="text-base font-semibold text-stone-500">상대</p>
                    <p lang="ja" className="mt-1 text-2xl leading-snug font-bold">
                      {result.response.reply.reply_ja}
                    </p>
                    <p lang="ja" className="mt-2 text-base text-stone-600">
                      {result.response.reply.reading}
                    </p>
                    <p className="mt-2 text-base text-stone-600">생각: {result.response.reply.plan_ko}</p>
                    {result.response.reply.done && (
                      <p className="mt-2 text-base font-semibold text-emerald-700">대화 끝 (done)</p>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowKo((value) => !value)}
                      aria-expanded={showKo}
                      className={`mt-4 ${SECONDARY_BUTTON}`}
                    >
                      {showKo ? "해석 숨기기" : "해석 보기"}
                    </button>
                    {showKo && <p className="mt-3 text-lg">{result.response.reply.reply_ko}</p>}
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setShowHints((value) => !value)}
                      aria-expanded={showHints}
                      className={SECONDARY_BUTTON}
                    >
                      {showHints ? "힌트 숨기기" : "힌트 보기"}
                    </button>
                    {showHints && (
                      <div className="mt-3 flex flex-col gap-3">
                        <HintCard label="답 예시 1" hint={result.response.reply.hints.a} />
                        <HintCard label="답 예시 2" hint={result.response.reply.hints.b} />
                      </div>
                    )}
                  </div>
                </>
              )}

              <MetaBox meta={result.response.meta} reply={result.response.reply} />
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="form-title" className="mt-10">
        <h2 id="form-title" className="text-xl font-bold">
          직접 입력
        </h2>
        <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-5">
          <Field label="레벨">
            <select
              value={form.level}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, level: event.target.value as TutorRequest["level"] }))
              }
              className={INPUT_CLASS}
            >
              {LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </Field>

          <Field label="상황">
            <input
              value={form.scenario}
              onChange={(event) => setForm((prev) => ({ ...prev, scenario: event.target.value }))}
              className={INPUT_CLASS}
            />
          </Field>

          <Field label="챕터 표현" help="한 줄에 하나씩, '일본어 (뜻)' 형식으로 적어요.">
            <textarea
              rows={6}
              value={form.chapterItems}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, chapterItems: event.target.value }))
              }
              className={INPUT_CLASS}
            />
          </Field>

          <label className="flex min-h-12 items-center gap-3">
            <input
              type="checkbox"
              checked={form.aiLocked}
              onChange={(event) => setForm((prev) => ({ ...prev, aiLocked: event.target.checked }))}
              className={`size-6 accent-stone-900 ${FOCUS_RING}`}
            />
            <span className="text-base font-semibold">교리 잠금 챕터 (ai_locked)</span>
          </label>

          <Field label="최근 대화" help="한 줄에 하나씩, 'AI:' 또는 '나:'로 시작해요.">
            <textarea
              rows={3}
              value={form.recentMessages}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, recentMessages: event.target.value }))
              }
              className={INPUT_CLASS}
            />
          </Field>

          <Field label="내 말" help="비워 두면 AI가 먼저 말해요.">
            <input
              value={form.userText}
              onChange={(event) => setForm((prev) => ({ ...prev, userText: event.target.value }))}
              className={INPUT_CLASS}
            />
          </Field>

          <button
            type="submit"
            disabled={busy}
            className={`min-h-12 rounded-xl bg-stone-900 px-5 text-base font-bold text-white disabled:bg-stone-400 ${FOCUS_RING}`}
          >
            {pending === "send" ? "보내는 중…" : "보내기"}
          </button>
        </form>
      </section>
    </main>
  );
}

function Field({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-base font-semibold">{label}</span>
      {help && <span className="text-base text-stone-600">{help}</span>}
      {children}
    </label>
  );
}

function HintCard({ label, hint }: { label: string; hint: TutorReply["hints"]["a"] }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <p className="text-base font-semibold text-stone-500">{label}</p>
      <p lang="ja" className="mt-1 text-xl font-bold">
        {hint.ja}
      </p>
      <p lang="ja" className="mt-1 text-base text-stone-600">
        {hint.reading}
      </p>
      <p className="mt-1 text-base">{hint.ko}</p>
    </div>
  );
}

function MetaBox({ meta, reply }: { meta: TutorMeta; reply: unknown }) {
  return (
    <div className="rounded-2xl bg-stone-100 p-4 text-base text-stone-700">
      <p className="font-semibold">시험용 정보</p>
      <p>
        응답 {(meta.ms / 1000).toFixed(1)}초 · {meta.model} (effort {meta.effort})
      </p>
      <p>
        토큰 입력 {meta.inputTokens.toLocaleString()} / 출력 {meta.outputTokens.toLocaleString()}
        {" · "}약 ${meta.estimatedCostUsd.toFixed(4)}
      </p>
      {meta.attempts > 1 && <p>답 형식이 맞지 않아 {meta.attempts - 1}번 다시 요청했어요.</p>}
      <details className="mt-2">
        <summary className="flex min-h-12 cursor-pointer items-center font-semibold">
          원본 JSON 보기
        </summary>
        <pre className="mt-2 rounded-xl bg-white p-3 text-base leading-relaxed break-all whitespace-pre-wrap">
          {JSON.stringify(reply, null, 2)}
        </pre>
      </details>
    </div>
  );
}
