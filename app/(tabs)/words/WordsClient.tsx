"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import JaRuby from "@/components/JaRuby";
import { useBooleanPref } from "@/lib/prefs";
import type { JaDisplay } from "@/lib/ruby";
import { speakJa, useJapaneseVoice } from "@/lib/speech";
import { CARD, FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON, TEXT_INPUT } from "@/lib/ui";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  addWord,
  removeWord,
  setWordStatus,
  SOURCE_LABEL,
  useWords,
  type WordEntry,
} from "@/lib/wordbook";

type Filter = "all" | "learning" | "known";
const FILTER_LABEL: Record<Filter, string> = { all: "전체", learning: "외우는 중", known: "외웠어요" };

type Preview = {
  ja: string;
  ko: string;
  display: JaDisplay;
  suggestion: { ja: string; reason_ko: string; display: JaDisplay | null } | null;
};

/** 단어장: 목록, 거르기, 직접 적어 넣기 */
export default function WordsClient() {
  const words = useWords();
  const voice = useJapaneseVoice();
  const [showPron] = useBooleanPref("nt_talk_pron", true);
  const [filter, setFilter] = useState<Filter>("learning");
  const [adding, setAdding] = useState(false);

  const learning = words.filter((w) => w.status === "learning");
  const shown = filter === "all" ? words : words.filter((w) => w.status === filter);

  return (
    <div className="mt-6 flex flex-col gap-5">
      {/* 카드로 외우기 (이 화면의 주요 버튼) */}
      <section className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-500 px-5 py-5 text-white shadow-float">
        <p className="text-base text-brand-50">외우는 중</p>
        <p className="mt-1 text-4xl font-bold">
          {learning.length}
          <span className="ml-1 text-lg font-semibold text-brand-100">개</span>
          <span className="ml-3 text-lg font-semibold text-brand-100">외웠어요 {words.length - learning.length}개</span>
        </p>
        {words.length > 0 ? (
          <Link
            href="/words/review"
            prefetch
            className={`mt-4 flex min-h-12 items-center justify-center rounded-2xl bg-white px-5 text-lg font-bold text-brand-800 shadow-card transition-transform duration-200 active:scale-[0.98] ${FOCUS_RING}`}
          >
            카드로 외우기
          </Link>
        ) : (
          <p className="mt-3 text-base text-brand-50">
            배우기 카드나 AI 대화에서 ★를 누르면 여기에 담겨요. 아래에서 직접 적어 넣을 수도 있어요.
          </p>
        )}
      </section>

      {/* 직접 적어 넣기 */}
      {adding ? (
        <AddWordForm onClose={() => setAdding(false)} showPron={showPron} />
      ) : (
        <button type="button" onClick={() => setAdding(true)} className={`w-full gap-2 ${SECONDARY_BUTTON}`}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          직접 적어 넣기
        </button>
      )}

      {/* 거르기 */}
      {words.length > 0 && (
        <div role="tablist" aria-label="단어장 거르기" className="grid grid-cols-3 gap-1 rounded-2xl bg-brand-100 p-1">
          {(Object.keys(FILTER_LABEL) as Filter[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`min-h-12 rounded-xl text-base font-semibold transition-colors duration-200 ${FOCUS_RING} ${
                filter === key ? "bg-white text-brand-800 shadow-card" : "text-brand-800/80"
              }`}
            >
              {FILTER_LABEL[key]}
            </button>
          ))}
        </div>
      )}

      {words.length > 0 && shown.length === 0 && (
        <p className="rounded-2xl bg-white/70 px-5 py-4 text-base text-slate-600">
          {filter === "known" ? "아직 외운 말이 없어요." : "외우는 중인 말이 없어요. 모두 외웠어요!"}
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {shown.map((word) => (
          <WordRow key={word.id} word={word} showPron={showPron} canListen={voice === "ok"} />
        ))}
      </ul>

      <p className="text-base text-slate-500">
        {isSupabaseConfigured() ? "단어장은 앱 저장소에 저장돼요 (이름·연락처는 받지 않아요)." : "단어장은 이 휴대폰에만 저장돼요."}
      </p>
    </div>
  );
}

function WordRow({ word, showPron, canListen }: { word: WordEntry; showPron: boolean; canListen: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const known = word.status === "known";
  return (
    <li className={`${CARD} px-5 py-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xl font-bold">
            {word.display ? (
              <JaRuby segments={word.display.ruby} />
            ) : (
              <span lang="ja" className="break-words">
                {word.ja}
              </span>
            )}
          </p>
          {showPron && word.display?.pron && <p className="mt-0.5 text-base text-slate-700">{word.display.pron}</p>}
          <p className="mt-0.5 text-base text-slate-600">{word.ko}</p>
        </div>
        {known && (
          <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-0.5 text-base font-semibold text-emerald-800">
            외웠어요
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-slate-500">
        {SOURCE_LABEL[word.source]}
        {word.from ? ` · ${word.from}` : ""}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          disabled={!canListen}
          onClick={() => speakJa(word.ja, word.display?.ruby)}
          className={`!px-2 ${SECONDARY_BUTTON}`}
        >
          듣기
        </button>
        <button
          type="button"
          onClick={() => setWordStatus(word.id, known ? "learning" : "known")}
          className={`!px-2 whitespace-nowrap ${SECONDARY_BUTTON}`}
        >
          {known ? "다시 외우기" : "외웠어요"}
        </button>
        {confirming ? (
          <button
            type="button"
            onClick={() => removeWord(word.id)}
            className={`flex min-h-12 items-center justify-center rounded-2xl bg-red-600 px-2 text-base font-bold text-white ${FOCUS_RING}`}
          >
            정말 빼기
          </button>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className={`!px-2 ${SECONDARY_BUTTON}`}>
            빼기
          </button>
        )}
      </div>
    </li>
  );
}

/** 직접 적어 넣기: 일본어나 한국어로 적으면 후리가나·발음·뜻을 붙여 미리 보여 주고 담는다. */
function AddWordForm({ onClose, showPron }: { onClose: () => void; showPron: boolean }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = text.trim();
    if (!value || loading) return;
    setLoading(true);
    setError(null);
    setPreview(null);
    setSaved(null);
    try {
      const res = await fetch("/api/words/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: value }),
      });
      const data = (await res.json().catch(() => null)) as (Preview & { error?: string }) | null;
      if (!res.ok || !data) throw new Error(data?.error ?? "뜻을 찾지 못했어요. 다시 해 주세요.");
      setPreview(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "뜻을 찾지 못했어요. 다시 해 주세요.");
    } finally {
      setLoading(false);
    }
  }

  function save(ja: string, display: JaDisplay | null, ko: string) {
    const ok = addWord({ ja, ko, display, source: "mine", from: "" });
    setSaved(ok ? "단어장에 담았어요." : "이미 담겨 있어요.");
    if (ok) {
      setText("");
      setPreview(null);
    }
  }

  return (
    <section className={`${CARD} px-5 py-4`}>
      <form onSubmit={submit}>
        <label htmlFor="word-input" className="block text-lg font-semibold">
          외우고 싶은 말
        </label>
        <p className="text-base text-slate-600">일본어나 한국어로 적어 주세요. 한국어는 일본어로 옮겨 드려요.</p>
        <div className="mt-2 flex gap-2">
          <input
            id="word-input"
            value={text}
            maxLength={200}
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
            className={`min-w-0 flex-1 ${TEXT_INPUT}`}
          />
          <button type="submit" disabled={loading || !text.trim()} className={PRIMARY_BUTTON}>
            {loading ? "찾는 중…" : "찾기"}
          </button>
        </div>
      </form>

      {error && <p role="status" className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">{error}</p>}
      {saved && <p role="status" className="mt-3 text-base font-semibold text-emerald-700">{saved}</p>}

      {preview && (
        <div className="mt-4 flex flex-col gap-3">
          <div className="rounded-2xl bg-brand-50 px-4 py-3">
            <p className="text-xl font-bold">
              <JaRuby segments={preview.display.ruby} />
            </p>
            {showPron && <p className="text-base text-slate-700">{preview.display.pron}</p>}
            <p className="text-base text-slate-600">{preview.ko}</p>
            <button
              type="button"
              onClick={() => save(preview.ja, preview.display, preview.ko)}
              className={`mt-3 w-full ${PRIMARY_BUTTON}`}
            >
              이대로 담기
            </button>
          </div>
          {preview.suggestion && (
            <div className="rounded-2xl border border-gold-300 bg-gold-50 px-4 py-3">
              <p className="text-base font-semibold text-gold-800">이렇게 고치면 더 자연스러워요</p>
              <p className="mt-1 text-xl font-bold">
                {preview.suggestion.display ? (
                  <JaRuby segments={preview.suggestion.display.ruby} />
                ) : (
                  <span lang="ja">{preview.suggestion.ja}</span>
                )}
              </p>
              <p className="mt-1 text-base">{preview.suggestion.reason_ko}</p>
              <button
                type="button"
                onClick={() =>
                  preview.suggestion &&
                  save(preview.suggestion.ja, preview.suggestion.display, preview.ko)
                }
                className={`mt-3 w-full ${SECONDARY_BUTTON}`}
              >
                고친 문장으로 담기
              </button>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onClose}
        className={`mt-3 min-h-12 w-full text-base font-semibold text-slate-600 underline ${FOCUS_RING}`}
      >
        닫기
      </button>
    </section>
  );
}
