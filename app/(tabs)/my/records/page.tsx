import type { Metadata } from "next";
import Link from "next/link";
import { getAllChapters } from "@/lib/content";
import { PT_SECTIONS } from "@/lib/pt-sections";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { BACK_LINK } from "@/lib/ui";
import RecordsClient from "./RecordsClient";

export const metadata: Metadata = { title: "내 기록 | 니혼고 토크" };

// Step 8 내 기록 (2026-12-01): 실력 지표 3개, 최근 대화 리포트, 최근 교정, 챕터별 진도.
// 기록은 로그인한 사람 것만 브라우저에서 읽는다 (RLS). 챕터 목록만 서버에서 넘긴다.
export default async function RecordsPage() {
  // 챕터별 진도는 PT에 보이는 묶음·순서대로 (2026-12-25 PT 정리, lib/pt-sections.ts)
  const chapters = await getAllChapters();
  const groups = PT_SECTIONS.map((section) => ({
    id: section.id,
    title: section.title,
    chapters: section.chapters.flatMap(({ id }) => {
      const chapter = chapters.find((c) => c.id === id);
      return chapter ? [{ id: chapter.id, title: chapter.title }] : [];
    }),
  }));
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Link href="/my" prefetch className={BACK_LINK}>
        ← MY
      </Link>
      <h1 className="mt-2 text-3xl font-bold">내 기록</h1>
      <p className="mt-2 text-base text-slate-600">공부한 만큼 쌓여요. 대화 전문과 목소리는 저장하지 않아요.</p>
      {isSupabaseConfigured() ? (
        <RecordsClient groups={groups} />
      ) : (
        <p className="mt-6 text-lg">기록을 저장하려면 Supabase 연결이 필요해요.</p>
      )}
    </main>
  );
}
