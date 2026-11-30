import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getChapter, getItems, getTheme } from "@/lib/content";
import { withRuby } from "@/lib/furigana";
import { isSpeechChapter, SPEECH_TOPICS } from "@/lib/trip";
import PresentClient from "./PresentClient";

// 발표 (2026-11-30 관리자 요청). 5분 스피치 원고로 ① 녹음해서 발표하고 검수받기 ② 한 문장씩 따라 읽기.
// 전도 거리(?trip=사람)에서는 상대가 듣는 장면이 위에 나오고, 끝나면 유월절 이야기(초대)로 이어진다.
// PT의 5분 스피치 챕터에서도 연습할 수 있다.
export async function generateStaticParams() {
  return SPEECH_TOPICS.map((topic) => ({ chapterId: topic.id }));
}

export async function generateMetadata({ params }: PageProps<"/chapters/[chapterId]/present">): Promise<Metadata> {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);
  return { title: chapter ? `${chapter.title} 발표 | 니혼고 토크` : "니혼고 토크" };
}

export default function PresentPage({ params }: PageProps<"/chapters/[chapterId]/present">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-0">
      <Suspense fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}>
        <PresentContent params={params} />
      </Suspense>
    </main>
  );
}

async function PresentContent({ params }: Pick<PageProps<"/chapters/[chapterId]/present">, "params">) {
  const { chapterId } = await params;
  const chapter = isSpeechChapter(chapterId) ? await getChapter(chapterId) : null;
  if (!chapter) notFound();
  const [theme, items] = await Promise.all([getTheme(chapter.theme_id), getItems(chapter.id)]);
  const sentences = await withRuby(items.filter((item) => item.kind === "sentence"));
  const topic = SPEECH_TOPICS.find((t) => t.id === chapter.id);

  return (
    <PresentClient
      chapterId={chapter.id}
      topicLabel={topic?.label ?? chapter.title}
      items={sentences}
      // .env.local에 OPENAI_API_KEY가 있어야 녹음 발표(서버 음성 인식)를 할 수 있다. 키 값은 넘기지 않는다.
      serverStt={Boolean(process.env.OPENAI_API_KEY)}
      backHref={`/themes/${chapter.theme_id}`}
      backLabel={theme?.title ?? "챕터 목록"}
    />
  );
}
