"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CARD_LINK } from "@/lib/ui";

type Chapter = { id: string; title: string; description: string; themeTitle: string };

function subscribeNothing() {
  return () => {};
}

/** 이 기기의 오늘 날짜(날 수). 서버에서 그릴 때는 -1 (첫 챕터를 보여 준다). */
function todayNumber(): number {
  const now = new Date();
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
}

/** 오늘의 추천 챕터: 날마다 다음 챕터로 바뀐다. */
export default function HomeToday({ chapters }: { chapters: Chapter[] }) {
  const day = useSyncExternalStore(subscribeNothing, todayNumber, () => -1);
  if (chapters.length === 0) return null;
  const today = chapters[day < 0 ? 0 : day % chapters.length];

  return (
    <section className="mt-6">
      <h2 className="text-xl font-bold">오늘의 추천</h2>
      <Link href={`/chapters/${today.id}/learn`} prefetch className={`mt-3 ${CARD_LINK}`}>
        <span className="text-base font-semibold text-brand-600">{today.themeTitle}</span>
        <span className="mt-0.5 text-xl font-bold">{today.title}</span>
        <span className="mt-1 text-base text-slate-600">{today.description}</span>
        <span className="mt-3 inline-flex w-fit items-center rounded-full bg-brand-700 px-4 py-2 text-base font-bold text-white">
          배우기 시작
        </span>
      </Link>
    </section>
  );
}
