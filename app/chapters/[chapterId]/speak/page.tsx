import type { Metadata } from "next";
import { chapterHomeHref, ptBackHref, ptBackLabel } from "@/lib/pt-sections";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasBinder } from "@/lib/binder";
import { getAllChapters, getChapter, getItems, getScenario } from "@/lib/content";
import { withRuby } from "@/lib/furigana";
import { recordingFor } from "@/lib/recordings";
import { isSpeechChapter } from "@/lib/trip";
import { BACK_LINK, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";
import BinderPractice from "./BinderPractice";
import SpeakPractice from "./SpeakPractice";

// 샘플 데이터의 챕터는 모두 빌드 때 미리 만들어 둔다.
export async function generateStaticParams() {
  const chapters = await getAllChapters();
  return chapters.map((chapter) => ({ chapterId: chapter.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/chapters/[chapterId]/speak">): Promise<Metadata> {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);
  return { title: chapter ? `${chapter.title} 말하기 | 니혼고 토크` : "니혼고 토크" };
}

export default function SpeakPage({ params }: PageProps<"/chapters/[chapterId]/speak">) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-12">
      {/* 주소(챕터)에 따라 바뀌는 부분은 Suspense 안에 둔다. 화면 틀이 먼저 바로 뜨고 내용이 이어서 채워진다. */}
      <Suspense
        fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}
      >
        <SpeakContent params={params} />
      </Suspense>
    </main>
  );
}

async function SpeakContent({ params }: Pick<PageProps<"/chapters/[chapterId]/speak">, "params">) {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);
  if (!chapter) notFound();

  const [items, scenario] = await Promise.all([
    getItems(chapter.id),
    getScenario(chapter.id),
  ]);
  const backHref = ptBackHref(chapter.id);
  // 바인더 그림이 있는 챕터는 배우기+말하기를 한 화면으로 (2026-12-05)
  if (hasBinder(chapter.id)) {
    // 바인더 챕터는 이 화면이 챕터 첫 화면이라 [←]는 챕터 목록으로 (2026-12-26)
    return (
      <>
        <Link href={backHref} prefetch className={BACK_LINK}>
          ← {ptBackLabel(chapter.id)}
        </Link>
        <h1 className="mt-1 text-3xl font-bold">{chapter.title}</h1>
        <BinderPractice chapter={chapter} items={items} backHref={backHref} />
      </>
    );
  }
  // 말하기는 문장만 연습한다 (짧은 단어는 음성 인식이 엇갈리기 쉽다).
  const sentences = await withRuby(items.filter((item) => item.kind === "sentence"));

  return (
    <>
      <Link href={chapterHomeHref(chapter.id)} prefetch className={BACK_LINK}>
        ← 챕터 처음으로
      </Link>
      <h1 className="mt-1 text-3xl font-bold">{chapter.title}</h1>

      {sentences.length > 0 ? (
        <SpeakPractice
          chapterId={chapter.id}
          items={sentences}
          backHref={backHref}
          // 상황극이 없는 챕터(5분 스피치)는 AI 대화 없이 챕터 목록으로 돌아간다.
          talkHref={scenario ? `/chapters/${chapter.id}/talk` : undefined}
          // 5분 스피치는 말하기 다음에 발표 연습(녹음해서 검수받기)으로 이어 간다 (2026-11-30)
          finishedActions={
            isSpeechChapter(chapter.id) ? (
              <>
                <Link href={recordingFor(chapter.id) ? `/chapters/${chapter.id}/shadow` : backHref} prefetch className={SECONDARY_BUTTON}>
                  {recordingFor(chapter.id) ? "녹음 따라 하기" : "챕터 목록"}
                </Link>
                <Link href={`/chapters/${chapter.id}/present`} prefetch className={PRIMARY_BUTTON}>
                  발표 연습하기
                </Link>
              </>
            ) : undefined
          }
        />
      ) : (
        <p className="mt-8 rounded-2xl bg-brand-50 px-5 py-4 text-base text-slate-700">
          아직 준비 중인 챕터예요. 관리자가 문장을 넣으면 열려요.
        </p>
      )}
    </>
  );
}
