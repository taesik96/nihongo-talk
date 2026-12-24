"use client";

import { listenItem, stopClip } from "@/lib/human-audio";
import { clipOf } from "@/lib/recordings";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import JaRuby from "@/components/JaRuby";
import ListenControl from "@/components/ListenControl";
import SaveWordButton from "@/components/SaveWordButton";
import { loadProgress, recordActivity, saveProgress } from "@/lib/progress";
import type { ItemView } from "@/lib/ruby";
import AutoplaySwitch, { useCardAutoplay } from "@/components/AutoplaySwitch";
import { primeSpeech, stopSpeaking as stopVoice, useJapaneseVoice } from "@/lib/speech";
import { BOTTOM_BAR, CARD, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

/** 읽어 주던 소리(브라우저 음성·발표 녹음)를 멈춘다 */
function stopSpeaking() {
  stopVoice();
  stopClip();
}

type Props = {
  /** 진도 저장용 챕터 id */
  chapterId: string;
  items: ItemView[];
  /** 마지막 카드에서 이어 갈 말하기 화면 주소 */
  speakHref: string;
  /** 단어장에 "어디서 담았는지"로 남기는 챕터 이름 */
  chapterTitle: string;
};

/** 배우기 카드: 한 장씩 보여 주고, 이전·다음으로 넘긴다. 마지막 카드에서 말하기로 이어진다. */
export default function LearnCards({ chapterId, items, speakHref, chapterTitle }: Props) {
  const [index, setIndex] = useState(0);
  /** 지난번 본 곳에서 이어 보여 줄 때 안내 (Step 5) */
  const [resumedAt, setResumedAt] = useState<number | null>(null);
  const voice = useJapaneseVoice();
  /** 카드가 나오면 저절로 한 번 들려주기 (2026-12-24 관리자: "일반 배우기 카드도 저절로 듣기") */
  const [autoplay, setAutoplay] = useCardAutoplay();
  /** 진도를 읽기 전에는 저장하지 않는다 (처음 0번 카드로 덮어쓰지 않게) */
  const loaded = useRef(false);
  /** 이번 방문에 이미 센 카드 (하루 기록에 같은 카드를 두 번 세지 않게) */
  const seen = useRef(new Set<number>());

  const item = items[index];
  const isWord = item.kind === "word";
  const isFirst = index === 0;
  const isLast = index === items.length - 1;

  // 카드를 넘기거나 화면을 떠나면 읽던 소리를 멈춘다.
  useEffect(() => stopSpeaking, [index]);

  // 카드가 나오면 한 번 들려준다. 지난번 본 곳을 읽은 뒤에(ready) 시작해서, 처음 0번 카드를 잘못 읽어 주지 않게 한다.
  const [ready, setReady] = useState(false);
  const playedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!autoplay || !ready || playedRef.current === item.id) return;
    if (voice !== "ok" && !clipOf(item.id)) return; // 음성이 준비되면 다시 본다
    playedRef.current = item.id;
    void listenItem(item);
  }, [autoplay, ready, item, voice]);

  /** 카드를 넘긴다 (누른 순간에 소리를 허락받아 둔다: 휴대폰이 저절로 나는 소리를 막지 않게) */
  function goTo(to: number) {
    primeSpeech();
    setIndex(to);
  }

  // 지난번 끝까지 보지 않았으면 본 곳에서 이어 보여 준다 (Step 5, 새로고침해도 진도 유지).
  useEffect(() => {
    let alive = true;
    void loadProgress().then((all) => {
      if (!alive) return;
      const saved = all[chapterId];
      if (saved && !saved.learn_done && saved.learn_index > 0 && saved.learn_index < items.length) {
        setIndex(saved.learn_index);
        setResumedAt(saved.learn_index);
      }
      loaded.current = true;
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [chapterId, items.length]);

  // 넘길 때마다 진도와 오늘 본 카드 수를 저장한다.
  useEffect(() => {
    if (!seen.current.has(index)) {
      seen.current.add(index);
      recordActivity("cards");
    }
    if (!loaded.current) return;
    void saveProgress(chapterId, { learn_index: index, learn_done: index === items.length - 1 });
  }, [chapterId, index, items.length]);

  function restart() {
    setResumedAt(null);
    goTo(0);
  }

  return (
    <div className="mt-4">
      {resumedAt !== null && (
        <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-brand-50 px-4 py-3 text-base text-brand-900">
          지난번에 본 {resumedAt + 1}번째 카드부터 이어서 보여 드려요.
          <button type="button" onClick={restart} className="min-h-12 font-semibold text-brand-700 underline">
            처음부터 보기
          </button>
        </p>
      )}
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

        <dl className="mt-4 flex flex-col gap-3 border-t border-brand-100 pt-3">
          <div>
            <dt className="text-base font-semibold text-slate-500">한글 발음</dt>
            <dd className="mt-1 text-lg">{item.pron_ko}</dd>
          </div>
          <div>
            <dt className="text-base font-semibold text-slate-500">뜻</dt>
            <dd className="mt-1 text-lg">{item.meaning_ko}</dd>
          </div>
        </dl>

        <ListenControl state={voice} onListen={() => listenItem(item)} human={Boolean(clipOf(item.id))} />
      </section>

      <AutoplaySwitch on={autoplay} onChange={setAutoplay} label="카드가 나오면 바로 들려주기" className="mt-3" />

      {/* 긴 문장 카드에서도 스크롤 없이 누를 수 있게 화면 아래에 붙여 둔다. */}
      <div className={BOTTOM_BAR}>
        <button
          type="button"
          onClick={() => goTo(index - 1)}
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
          <button type="button" onClick={() => goTo(index + 1)} className={PRIMARY_BUTTON}>
            다음
          </button>
        )}
      </div>
    </div>
  );
}
