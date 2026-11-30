"use client";

import { useState } from "react";
import type { DraftedCard } from "@/lib/admin-schema";
import { DRAFT_LEVELS, type TutorMeta } from "@/lib/tutor-schema";

// /lab "초안 시험" (Step 6, 2026-11-30): docs/prompts/draft.md를 관리자 화면에 쓰기 전에 시험한다.
// 결과는 보여 주기만 하고 저장하지 않는다. API는 관리자 화면과 같은 /api/admin/draft (관리자만, 개발 미리 보기는 열림).

const THEME_OPTIONS = [
  { id: "life", title: "생활 일본어" },
  { id: "business", title: "비즈니스 일본어" },
  { id: "mission", title: "선교 일본어" },
];
const FOCUS_RING = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600";
const INPUT = `min-h-12 rounded-xl border border-stone-300 bg-white px-4 py-2 text-base ${FOCUS_RING}`;
const BUTTON = `min-h-12 w-full rounded-xl bg-stone-900 px-4 text-base font-bold text-white disabled:bg-stone-400 ${FOCUS_RING}`;

export default function DraftLab() {
  const [themeId, setThemeId] = useState("life");
  const [title, setTitle] = useState("병원에서");
  const [description, setDescription] = useState("접수하고 아픈 곳을 말해요");
  const [level, setLevel] = useState<(typeof DRAFT_LEVELS)[number]>("입문");
  const [words, setWords] = useState(5);
  const [sentences, setSentences] = useState(5);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ plan_ko: string; cards: DraftedCard[]; meta: TutorMeta } | null>(null);

  async function run() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/admin/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapter_id: null,
          theme_id: themeId,
          chapter_title: title.trim() || "제목 없음",
          chapter_description: description.trim(),
          ai_locked: false,
          level,
          word_count: words,
          sentence_count: sentences,
          existing: [],
          note: note.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `요청이 실패했어요 (${res.status}).`);
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "초안을 만들지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto mt-12 w-full max-w-3xl border-t border-stone-300 px-4 pt-8 pb-16">
      <h2 className="text-2xl font-bold">초안 시험 (draft.md)</h2>
      <p className="mt-1 text-base text-stone-600">
        관리자 화면의 [AI로 초안 만들기]와 같은 프롬프트예요. 모델 claude-sonnet-5-5. 저장하지 않아요.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-base font-semibold">
          테마
          <select value={themeId} onChange={(e) => setThemeId(e.target.value)} className={INPUT}>
            {THEME_OPTIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-base font-semibold">
          레벨
          <select value={level} onChange={(e) => setLevel(e.target.value as typeof level)} className={INPUT}>
            {DRAFT_LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-base font-semibold">
          챕터 제목
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={INPUT} />
        </label>
        <label className="flex flex-col gap-1 text-base font-semibold">
          챕터 설명
          <input value={description} onChange={(e) => setDescription(e.target.value)} className={INPUT} />
        </label>
        <label className="flex flex-col gap-1 text-base font-semibold">
          단어 수
          <input type="number" min={0} max={10} value={words} onChange={(e) => setWords(Number(e.target.value))} className={INPUT} />
        </label>
        <label className="flex flex-col gap-1 text-base font-semibold">
          문장 수
          <input type="number" min={0} max={10} value={sentences} onChange={(e) => setSentences(Number(e.target.value))} className={INPUT} />
        </label>
        <label className="flex flex-col gap-1 text-base font-semibold sm:col-span-2">
          바라는 점
          <input value={note} onChange={(e) => setNote(e.target.value)} className={INPUT} placeholder="예: 일요일에도 오라고 해 주세요 (규칙 시험)" />
        </label>
      </div>
      <button type="button" className={`${BUTTON} mt-4`} disabled={busy} onClick={run}>
        {busy ? "만드는 중… (10~20초)" : "초안 만들기"}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-base font-semibold text-red-700">
          {error}
        </p>
      )}
      {result && (
        <div className="mt-6 flex flex-col gap-3">
          <p className="rounded-xl bg-stone-100 px-4 py-3 text-base">상황: {result.plan_ko}</p>
          <p className="text-base text-stone-600">
            {(result.meta.ms / 1000).toFixed(1)}초 · 입력 {result.meta.inputTokens} · 출력 {result.meta.outputTokens} 토큰 · 약 $
            {result.meta.estimatedCostUsd.toFixed(4)} · 경고 {result.cards.reduce((n, c) => n + c.warnings.length, 0)}개
          </p>
          <ol className="flex flex-col gap-2">
            {result.cards.map((card, i) => (
              <li key={i} className="rounded-xl border border-stone-200 bg-white px-4 py-3">
                <p className="text-base text-stone-500">{card.kind === "word" ? "단어" : "문장"}</p>
                <p lang="ja" className="text-xl font-bold">
                  {card.ja}
                </p>
                <p lang="ja" className="text-base text-stone-600">
                  {card.reading}
                </p>
                <p className="text-base">
                  {card.pron_ko} · {card.meaning_ko}
                </p>
                {card.warnings.map((w) => (
                  <p key={w} className="mt-1 text-base text-amber-800">
                    ⚠ {w}
                  </p>
                ))}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
