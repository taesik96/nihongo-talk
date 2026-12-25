"use client";

import Link from "next/link";
import JaRuby from "@/components/JaRuby";
import ListenControl from "@/components/ListenControl";
import { pickDaily, useDailySentence } from "@/lib/daily-sentence";
import { listenItem } from "@/lib/human-audio";
import { clipOf } from "@/lib/recordings";
import type { RubySegment } from "@/lib/ruby";
import { useJapaneseVoice } from "@/lib/speech";
import { CARD, SECONDARY_BUTTON } from "@/lib/ui";

// HOME "오늘의 한 문장" (2026-12-25 관리자). 순서와 저장은 lib/daily-sentence.ts.
// 마스터 = /today에서 ① 한글 발음 보며 따라 말하기와 ② 한글 발음 없이 말하기를 모두 통과.

export type DailySentence = {
  id: string;
  ja: string;
  ruby: RubySegment[];
  pron_ko: string;
  meaning_ko: string;
  /** 어느 챕터 문장인지 */
  chapter: string;
};

export default function HomeDaily({ pool }: { pool: DailySentence[] }) {
  const state = useDailySentence();
  const voice = useJapaneseVoice();
  if (pool.length === 0) return null;

  // 미리 그릴 때(서버)는 내 기록을 모른다: 자리만 잡아 둔다 (화면이 밀리지 않게)
  if (!state) {
    return (
      <Frame>
        <p className="h-40 text-base text-slate-500">불러오는 중…</p>
      </Frame>
    );
  }

  const today = pickDaily(
    pool.map((s) => s.id),
    state,
  );
  const sentence = pool.find((s) => s.id === today?.id);
  if (!today || !sentence) return null;
  const masteredCount = pool.filter((s) => state.done.includes(s.id)).length;

  return (
    <Frame>
      <p className="text-sm font-semibold text-slate-500">{sentence.chapter}</p>
      <JaRuby segments={sentence.ruby} className="mt-1 block text-2xl leading-relaxed font-bold text-brand-950" />
      <p className="mt-1 text-base text-slate-600">{sentence.pron_ko}</p>
      <p className="mt-1 text-lg text-slate-800">{sentence.meaning_ko}</p>
      <ListenControl state={voice} human={Boolean(clipOf(sentence.id))} onListen={() => listenItem(sentence)} />
      {today.mastered ? (
        <>
          <p role="status" className="mt-3 rounded-2xl bg-emerald-50 px-4 py-3 text-base font-semibold text-emerald-800">
            ✓ 오늘 문장을 마스터했어요! 내일 새 문장이 나와요.
          </p>
          <Link href={`/today?id=${encodeURIComponent(sentence.id)}`} prefetch className={`mt-3 w-full ${SECONDARY_BUTTON}`}>
            한 번 더 연습하기
          </Link>
        </>
      ) : (
        <Link href={`/today?id=${encodeURIComponent(sentence.id)}`} prefetch className={`mt-3 w-full ${SECONDARY_BUTTON}`}>
          {/* 주요 버튼은 위 "오늘은 이것만" 하나 (화면 원칙) */}
          오늘의 문장 마스터하기
        </Link>
      )}
      <p className="mt-3 text-center text-sm text-slate-500">
        마스터한 문장 {masteredCount} / {pool.length}
      </p>
    </Frame>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <section className={`${CARD} mb-4 px-5 py-4`}>
      <h2 className="text-base font-bold text-brand-700">오늘의 한 문장</h2>
      <div className="mt-1">{children}</div>
    </section>
  );
}
