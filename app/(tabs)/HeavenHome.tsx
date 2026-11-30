"use client";

import Link from "next/link";
import HeavenLand, { type Signpost } from "@/components/heaven/HeavenLand";
import { CoinIcon } from "@/components/heaven/HeavenArt";
import PetCard from "@/components/heaven/PetCard";
import {
  adminBoost,
  levelFromXp,
  markStageSeen,
  MAX_LEVEL,
  resetHeaven,
  STAGES,
  stageForLevel,
  useHeaven,
  xpForLevel,
} from "@/lib/heaven";
import { useIsAdmin } from "@/lib/use-is-admin";
import { CARD, FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

// HOME = 내 천국 공간 (Step 10 데모, 2026-11-30). 타일 땅(2차) 아래 표지판을 누르면 PT·MATE·전도로 간다.
// 2026-12-01: 둘째 줄 표지판 공방(집 꾸미기)·목장(펫)·옷가게(내 캐릭터)는 /heaven의 그 탭으로 간다.
// 데모라서 이 기기에만 저장한다.

function SmallIcon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

const SIGNPOSTS: Signpost[] = [
  {
    href: "/pt",
    label: "학교",
    sub: "PT",
    icon: <SmallIcon d="M3 10 12 5l9 5-9 5zM7 12v5l5 3 5-3v-5" />,
  },
  {
    href: "/trip",
    label: "기차역",
    sub: "전도",
    icon: (
      <SmallIcon d="M6 4h12v11H6zM6 10h12M8 19l-2 2M16 19l2 2M9 15h.01M15 15h.01" />
    ),
  },
  {
    href: "/mate",
    label: "카페",
    sub: "MATE",
    icon: (
      <SmallIcon d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2" />
    ),
  },
  // 2026-12-01 관리자: 집 꾸미기·펫·내 캐릭터도 표지판으로
  {
    href: "/heaven?tab=items",
    label: "공방",
    sub: "꾸미기",
    icon: <SmallIcon d="M14 4l6 6-9 9H5v-6zM12 6l6 6" />,
  },
  {
    href: "/heaven?tab=pet",
    label: "목장",
    sub: "펫",
    icon: (
      <SmallIcon d="M8 9a1.5 1.5 0 1 0 0-.1M16 9a1.5 1.5 0 1 0 0-.1M5 13a1.5 1.5 0 1 0 0-.1M19 13a1.5 1.5 0 1 0 0-.1M12 13c-3 0-5 3-5 5 0 1.5 1.5 2 2.5 2 1 0 1.5-.5 2.5-.5s1.5.5 2.5.5c1 0 2.5-.5 2.5-2 0-2-2-5-5-5z" />
    ),
  },
  {
    href: "/heaven?tab=avatar",
    label: "옷가게",
    sub: "캐릭터",
    icon: <SmallIcon d="M9 4 4 7l2 4 2-1v10h8V10l2 1 2-4-5-3a3 3 0 0 1-6 0z" />,
  },
];

export default function HeavenHome() {
  const state = useHeaven();
  const isAdmin = useIsAdmin();
  if (!state) {
    return (
      <div
        className="aspect-square w-full animate-pulse rounded-3xl bg-brand-100"
        aria-label="불러오는 중"
      />
    );
  }
  const level = levelFromXp(state.xp);
  const stage = stageForLevel(level);
  const from = xpForLevel(level);
  const to = xpForLevel(level + 1);
  const progress = level >= MAX_LEVEL ? 1 : (state.xp - from) / (to - from);
  // 집이 다음 단계로 자랐으면 한 번 크게 보여 준다 (2026-12-01 관리자)
  const grew =
    STAGES.findIndex((s) => s.id === stage.id) >
    STAGES.findIndex((s) => s.id === state.seenStage);

  return (
    <>
      {grew && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="stage-grew-title"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-brand-900/45 px-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-white to-gold-50 px-5 pt-5 pb-4 text-center shadow-float">
            <p id="stage-grew-title" className="text-2xl font-bold text-gold-800">
              집이 자랐어요!
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element -- 게임 그림 */}
            <img
              src={`/game/home/${stage.sprite}.webp`}
              alt={stage.name}
              className="stage-grow mx-auto mt-3 h-56 w-full object-contain"
            />
            <p className="mt-2 text-xl font-bold">
              Lv.{level} {stage.name}
            </p>
            <p className="mt-1 text-lg text-slate-700">
              <ruby lang="ja">
                {stage.ja}
                <rt>{stage.reading}</rt>
              </ruby>
            </p>
            <button
              type="button"
              autoFocus
              onClick={() => markStageSeen(stage.id)}
              className={`mt-4 w-full ${PRIMARY_BUTTON}`}
            >
              좋아요
            </button>
          </div>
        </div>
      )}
      <section className={`${CARD} px-4 pt-4 pb-3`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-brand-600">내 천국</p>
            <p className="text-xl font-bold">
              Lv.{level} {stage.name}
            </p>
          </div>
          <p
            className="flex items-center gap-1.5 rounded-full bg-gold-50 px-3 py-1.5 text-lg font-bold text-gold-800"
            aria-label={`포인트 ${state.points}`}
          >
            <CoinIcon />
            {state.points}
          </p>
        </div>
        <div
          className="mt-2 h-3 overflow-hidden rounded-full bg-brand-100"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-500 to-gold-400 transition-[width] duration-500"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {level >= MAX_LEVEL
            ? "가장 높은 레벨이에요!"
            : `다음 레벨까지 ${to - state.xp}점 · 공부할수록 집이 자라요`}
        </p>
        <div className="mt-3">
          <div className="-mx-4 overflow-hidden">
            <HeavenLand state={state} signposts={SIGNPOSTS} />
          </div>
        </div>
        <Link
          href="/heaven"
          prefetch
          className={`mt-3 w-full ${SECONDARY_BUTTON}`}
        >
          집 꾸미기 · 펫 고르기
        </Link>
      </section>

      <PetCard state={state} />

      {state.log.length > 0 && (
        <section className="mt-4 px-1">
          <h2 className="text-base font-bold text-slate-700">최근에 받은 것</h2>
          <ul className="mt-1 flex flex-col gap-0.5 text-sm text-slate-600">
            {state.log.slice(0, 3).map((entry) => (
              <li key={entry.at}>{entry.text}</li>
            ))}
          </ul>
        </section>
      )}

      {/* 관리자 판 (2026-12-01 관리자): 집이 자라는 모습·상점을 바로 시험하려고. 관리자 아이디에만 보인다 */}
      {isAdmin && (
        <section className="mt-4 rounded-2xl border border-dashed border-slate-300 px-4 py-3">
          <p className="text-sm font-semibold text-slate-600">
            관리자 판 (관리자에게만 보여요 · 이 기기에만 저장)
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(
              [
                ["레벨 +1", { levels: 1 }],
                ["레벨 +5", { levels: 5 }],
                ["경험치 +100", { xp: 100 }],
                ["포인트 +1,000", { points: 1000 }],
              ] as const
            ).map(([label, boost]) => (
              <button
                key={label}
                type="button"
                onClick={() => adminBoost(boost)}
                className={`min-h-12 rounded-xl bg-slate-100 px-3 text-base font-semibold text-slate-700 active:bg-slate-200 ${FOCUS_RING}`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                window.confirm(
                  "데모 기록(레벨, 포인트, 아이템, 펫)을 처음으로 되돌릴까요?",
                ) && resetHeaven()
              }
              className={`min-h-12 rounded-xl bg-slate-100 px-3 text-base font-semibold text-slate-700 active:bg-slate-200 ${FOCUS_RING}`}
            >
              처음부터
            </button>
          </div>
        </section>
      )}
    </>
  );
}
