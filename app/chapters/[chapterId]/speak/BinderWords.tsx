"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import JaRuby from "@/components/JaRuby";
import SaveWordButton from "@/components/SaveWordButton";
import type { ItemView } from "@/lib/ruby";
import { primeSpeech, speakJa, stopSpeaking, useJapaneseVoice } from "@/lib/speech";
import { BOTTOM_BAR, CARD, FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

// 바인더 쪽 낱말을 하나씩 본다 (2026-12-18 관리자: "앞에 단어 여러 개보다 하나씩 하나씩 볼 수 있게").
// 낱말이 나오면 저절로 한 번 들려주고(autoplay), 이 쪽 문장 가운데 그 낱말이 든 문장을 함께 보여 준다.

/** 낱말이 든 이 쪽 문장 (동사·형용사는 끝 히라가나를 떼고 찾는다: 命じる → 命じられた) */
function exampleFor(word: ItemView, sentences: ItemView[]): ItemView | null {
  const stem = word.ja.length >= 2 ? word.ja.replace(/[ぁ-ゖ]+$/, "") : word.ja;
  const key = stem.length > 0 ? stem : word.ja;
  return sentences.find((s) => s.ja.includes(key)) ?? null;
}

export default function BinderWords({
  words,
  sentences,
  pageName,
  autoplay,
  doneActions,
}: {
  words: ItemView[];
  sentences: ItemView[];
  pageName: string;
  autoplay: boolean;
  /** 낱말을 다 본 뒤 버튼들 (문장 읽기, 퀴즈) */
  doneActions: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const voice = useJapaneseVoice();
  const word = words[index];
  const example = word ? exampleFor(word, sentences) : null;

  // 낱말이 바뀌면 한 번 들려준다 (음성이 아직 준비 중이면 준비된 뒤에)
  const playedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!autoplay || done || !word || voice !== "ok" || playedRef.current === word.id) return;
    playedRef.current = word.id;
    speakJa(word.ja, word.ruby);
  }, [autoplay, done, word, voice]);

  useEffect(() => () => stopSpeaking(), []);

  function go(to: number) {
    primeSpeech();
    stopSpeaking();
    if (to >= words.length) {
      setDone(true);
      return;
    }
    setIndex(Math.max(0, to));
  }

  if (done || !word) {
    return (
      <div className="mt-3">
        <section className={`${CARD} px-5 py-6 text-center`}>
          <p className="text-2xl font-bold">{pageName} 낱말 {words.length}개를 다 봤어요</p>
          <p className="mt-2 text-lg text-slate-700">이제 이 낱말이 든 문장을 읽어 봐요.</p>
          <button
            type="button"
            onClick={() => {
              setDone(false);
              setIndex(0);
              playedRef.current = null;
              primeSpeech();
            }}
            className={`mx-auto mt-3 min-h-12 px-3 text-base font-semibold text-brand-800 ${FOCUS_RING}`}
          >
            낱말 처음부터 다시 보기
          </button>
        </section>
        <div className={BOTTOM_BAR}>{doneActions}</div>
      </div>
    );
  }

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-brand-100 px-3 py-1 text-base font-semibold text-brand-900">{pageName} 낱말</span>
        <span className="text-base font-semibold text-slate-600">
          {index + 1} / {words.length}
        </span>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {words.map((w, i) => (
          <span key={w.id} className={`h-1.5 flex-1 rounded-full ${i <= index ? "bg-brand-500" : "bg-brand-100"}`} />
        ))}
      </div>

      <section className={`${CARD} mt-3 px-5 py-6 text-center`} aria-live="polite">
        <p lang="ja" className="text-4xl font-bold">
          <JaRuby segments={word.ruby} />
        </p>
        <p className="mt-3 text-xl text-brand-800">{word.pron_ko}</p>
        <p className="mt-1 text-lg text-slate-700">{word.meaning_ko}</p>
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={voice !== "ok"}
            onClick={() => speakJa(word.ja, word.ruby)}
            className={SECONDARY_BUTTON}
          >
            {voice === "none" ? "일본어 음성이 없어요" : "다시 듣기"}
          </button>
          <SaveWordButton
            compact
            word={{ ja: word.ja, ko: word.meaning_ko, display: { ruby: word.ruby, pron: word.pron_ko }, source: "card", from: `바인더 ${pageName}` }}
          />
        </div>
      </section>

      {example && (
        <button
          type="button"
          disabled={voice !== "ok"}
          onClick={() => speakJa(example.ja, example.ruby)}
          className={`${CARD} mt-3 flex w-full flex-col px-5 py-4 text-left active:bg-brand-50 ${FOCUS_RING}`}
        >
          <span className="text-base font-semibold text-slate-600">이 쪽 문장에서 (누르면 들려줘요)</span>
          <span lang="ja" className="mt-1 text-lg font-bold">
            <JaRuby segments={example.ruby} />
          </span>
          <span className="mt-1 text-base text-slate-600">{example.meaning_ko}</span>
        </button>
      )}

      <div className={BOTTOM_BAR}>
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className={SECONDARY_BUTTON}>
          ‹ 이전
        </button>
        <button type="button" onClick={() => go(index + 1)} className={PRIMARY_BUTTON}>
          {index === words.length - 1 ? "다 봤어요" : "다음 낱말 ›"}
        </button>
      </div>
    </div>
  );
}
