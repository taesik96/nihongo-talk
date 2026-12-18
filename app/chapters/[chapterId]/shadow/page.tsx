import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getChapter, getItems, getTheme } from "@/lib/content";
import { withRuby } from "@/lib/furigana";
import { RECORDINGS, recordingFor } from "@/lib/recordings";
import { BACK_LINK } from "@/lib/ui";
import ShadowClient from "./ShadowClient";

// 발표 녹음 따라 하기 (2026-12-18 관리자: 실제 발표 녹음을 앱에 넣고, 공부를 가장 편하게).
// 사람 목소리를 문장마다 듣고(속도·반복), 같은 길이만큼 쉬는 동안 따라 말하고, 내 목소리를 녹음해 비교한다.
export async function generateStaticParams() {
  return RECORDINGS.map((rec) => ({ chapterId: rec.chapterId }));
}

export async function generateMetadata({ params }: PageProps<"/chapters/[chapterId]/shadow">): Promise<Metadata> {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);
  return { title: chapter ? `${chapter.title} 따라 하기 | 니혼고 토크` : "니혼고 토크" };
}

export default function ShadowPage({ params }: PageProps<"/chapters/[chapterId]/shadow">) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-0">
      <Suspense fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}>
        <ShadowContent params={params} />
      </Suspense>
    </main>
  );
}

async function ShadowContent({ params }: Pick<PageProps<"/chapters/[chapterId]/shadow">, "params">) {
  const { chapterId } = await params;
  const recording = recordingFor(chapterId);
  const chapter = recording ? await getChapter(chapterId) : null;
  if (!chapter || !recording) notFound();
  const [theme, items] = await Promise.all([getTheme(chapter.theme_id), getItems(chapter.id)]);
  const sentences = await withRuby(items.filter((item) => item.kind === "sentence"));

  return (
    <>
      <Link href={`/chapters/${chapter.id}/learn`} prefetch className={BACK_LINK}>
        ← {chapter.title}
      </Link>
      <h1 className="mt-1 text-3xl font-bold">발표 녹음 따라 하기</h1>
      <p className="mt-1 text-base text-slate-600">{theme?.title} · 실제 발표 목소리로 문장마다 듣고 따라 해요</p>
      <ShadowClient chapterId={chapter.id} items={sentences} />
    </>
  );
}
