import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getChapter, getItem } from "@/lib/content";
import { withRuby } from "@/lib/furigana";
import { BACK_LINK } from "@/lib/ui";
import DailyPractice from "./DailyPractice";

export const metadata: Metadata = { title: "오늘의 한 문장 | 니혼고 토크" };

// 오늘의 한 문장 연습 (2026-12-25 관리자: "하루 한 문장 마스터"). HOME 카드가 ?id=로 문장을 정한다.
// ① 한글 발음 보며 따라 말하기 → ② 한글 발음 없이 말하기. 둘 다 통과하면 마스터 (DailyPractice).

export default function TodayPage({ searchParams }: PageProps<"/today">) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-12">
      <Link href="/" prefetch className={BACK_LINK}>
        ← HOME
      </Link>
      <h1 className="mt-1 text-3xl font-bold">오늘의 한 문장</h1>
      {/* 주소 값(?id=)을 읽는 부분은 Suspense 안에서 */}
      <Suspense fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}>
        <TodayContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function TodayContent({ searchParams }: Pick<PageProps<"/today">, "searchParams">) {
  const { id } = await searchParams;
  const item = typeof id === "string" ? await getItem(id) : null;
  if (!item || item.kind !== "sentence") notFound();
  const [chapter, [view]] = await Promise.all([getChapter(item.chapter_id), withRuby([item])]);
  return (
    <>
      {chapter && <p className="mt-1 text-base text-slate-600">{chapter.title}</p>}
      <DailyPractice key={item.id} item={view} />
    </>
  );
}
