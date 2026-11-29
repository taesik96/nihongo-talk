"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import JaRuby from "@/components/JaRuby";
import ListenControl from "@/components/ListenControl";
import SaveWordButton from "@/components/SaveWordButton";
import type { ItemView } from "@/lib/ruby";
import { speakJa, stopSpeaking, useJapaneseVoice } from "@/lib/speech";
import { BOTTOM_BAR, CARD, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

type Props = {
  items: ItemView[];
  /** 마지막 카드에서 이어 갈 말하기 화면 주소 */
  speakHref: string;
  /** 단어장에 "어디서 담았는지"로 남기는 챕터 이름 */
  chapterTitle: string;
};

/** 배우기 카드: 한 장씩 보여 주고, 이전·다음으로 넘긴다. 마지막 카드에서 말하기로 이어진다. */
export default function LearnCards({ items, speakHref, chapterTitle }: Props) {
  const [index, setIndex] = useState(0);
  const voice = useJapaneseVoice();

  const item = items[index];
  const isWord = item.kind === "word";
  const isFirst = index === 0;
  const isLast = index === items.length - 1;

  // 카드를 넘기거나 화면을 떠나면 읽던 소리를 멈춘다.
  useEffect(() => stopSpeaking, [index]);

  return (
    <div className="mt-4">
      <section
        aria-live="polite"
        aria-label={`카드 ${index + 1} / ${items.length}`}
        className={`${CARD} px-5 py-4`}
      >
        <div className="flex items-center justify-between gap-3">
          <span
            className={`rounded-full px-3 py-1 text-base font-semibold ${
              isWord ? "bg-gold-100 text-gold-800" : "bg-brand-100 text-brand-900"
            }`}
          >
            {isWord ? "단어" : "문장"}
          </span>
          <span className="ml-auto text-base text-slate-600">
            {index + 1} / {items.length}
          </span>
          {/* ★ 단어장에 담기 (2026-11-29) */}
          <SaveWordButton
            compact
            word={{
              ja: item.ja,
              ko: item.meaning_ko,
              display: { ruby: item.ruby, pron: item.pron_ko },
              source: "card",
              from: chapterTitle,
            }}
          />
        </div>

        {/* 긴 문장도 휴대폰 한 화면에 카드 전체가 들어오게 문장은 단어보다 조금 작게 쓴다. */}
        {/* 모든 한자에 후리가나를 단다. 히라가나 줄은 후리가나와 겹쳐서 뺐다 (2026-11-23). */}
        {/* 아주 긴 문장(30자 넘게)은 한 단계 작게 써서 휴대폰 한 화면에 카드가 들어오게 한다. */}
        <p className={`mt-3 font-bold ${isWord ? "text-5xl" : item.ja.length > 30 ? "text-xl" : "text-2xl"}`}>
          <JaRuby segments={item.ruby} />
        </p>

        <dl className="mt-4 flex flex-col gap-3 border-t border-slate-200 pt-3">
          <div>
            <dt className="text-base font-semibold text-slate-500">한글 발음</dt>
            <dd className="mt-1 text-lg">{item.pron_ko}</dd>
          </div>
          <div>
            <dt className="text-base font-semibold text-slate-500">뜻</dt>
            <dd className="mt-1 text-lg">{item.meaning_ko}</dd>
          </div>
        </dl>

        <ListenControl state={voice} onListen={() => speakJa(item.ja)} />
      </section>

      {/* 긴 문장 카드에서도 스크롤 없이 누를 수 있게 화면 아래에 붙여 둔다. */}
      <div className={BOTTOM_BAR}>
        <button
          type="button"
          onClick={() => setIndex(index - 1)}
          disabled={isFirst}
          className={SECONDARY_BUTTON}
        >
          이전
        </button>
        {isLast ? (
          <Link href={speakHref} prefetch className={PRIMARY_BUTTON}>
            말하기 시작
          </Link>
        ) : (
          <button type="button" onClick={() => setIndex(index + 1)} className={PRIMARY_BUTTON}>
            다음
          </button>
        )}
      </div>
    </div>
  );
}
