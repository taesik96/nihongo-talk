"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Item } from "@/lib/content";
import { speakJa, stopSpeaking, useJapaneseVoice, type VoiceState } from "@/lib/speech";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

type Props = {
  items: Item[];
  /** 마지막 카드에서 돌아갈 챕터 목록 주소 */
  backHref: string;
};

/** 배우기 카드: 한 장씩 보여 주고, 이전·다음으로 넘긴다. */
export default function LearnCards({ items, backHref }: Props) {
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
        className="rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-sm"
      >
        <div className="flex items-center justify-between gap-3">
          <span
            className={`rounded-full px-3 py-1 text-base font-semibold ${
              isWord ? "bg-amber-100 text-amber-900" : "bg-sky-100 text-sky-900"
            }`}
          >
            {isWord ? "단어" : "문장"}
          </span>
          <span className="text-base text-stone-600">
            {index + 1} / {items.length}
          </span>
        </div>

        {/* 긴 문장도 휴대폰 한 화면에 카드 전체가 들어오게 문장은 단어보다 조금 작게 쓴다. */}
        <p
          lang="ja"
          className={`mt-4 font-bold break-words ${isWord ? "text-5xl leading-tight" : "text-2xl leading-snug"}`}
        >
          {item.ja}
        </p>
        <p lang="ja" className="mt-2 text-lg text-stone-600">
          {item.reading}
        </p>

        <dl className="mt-4 flex flex-col gap-3 border-t border-stone-200 pt-3">
          <div>
            <dt className="text-base font-semibold text-stone-500">한글 발음</dt>
            <dd className="mt-1 text-lg">{item.pron_ko}</dd>
          </div>
          <div>
            <dt className="text-base font-semibold text-stone-500">뜻</dt>
            <dd className="mt-1 text-lg">{item.meaning_ko}</dd>
          </div>
        </dl>

        <ListenControl state={voice} onListen={() => speakJa(item.ja)} />
      </section>

      {/* 긴 문장 카드에서도 스크롤 없이 누를 수 있게 화면 아래에 붙여 둔다. */}
      <div className="sticky bottom-0 -mx-4 mt-6 grid grid-cols-2 gap-3 border-t border-stone-200 bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => setIndex(index - 1)}
          disabled={isFirst}
          className={SECONDARY_BUTTON}
        >
          이전
        </button>
        {isLast ? (
          <Link href={backHref} prefetch className={PRIMARY_BUTTON}>
            챕터 목록으로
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

/** 듣기 버튼. 일본어 음성이 없는 기기에서는 버튼 대신 안내 문구를 보여 준다. */
function ListenControl({ state, onListen }: { state: VoiceState; onListen: () => void }) {
  if (state === "none") {
    return (
      <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
        이 기기에는 일본어 읽어 주기 음성이 없어서 소리를 들려 드릴 수 없어요. 한국어 음성으로
        읽으면 발음이 틀리기 때문이에요. 기기 설정에서 일본어 음성을 추가하거나, 크롬이나
        사파리로 열어 주세요.
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={onListen}
      disabled={state !== "ok"}
      className={`mt-4 w-full gap-2 ${SECONDARY_BUTTON}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M11 5 6 9H3v6h3l5 4V5Z" strokeLinejoin="round" />
        <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" strokeLinecap="round" />
      </svg>
      {state === "ok" ? "듣기" : "음성 준비 중…"}
    </button>
  );
}
