import type { Metadata } from "next";
import { ptBackHref, ptBackLabel } from "@/lib/pt-sections";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasBinder } from "@/lib/binder";
import { getAllChapters, getChapter, getItems } from "@/lib/content";
import { withRuby } from "@/lib/furigana";
import { recordingFor } from "@/lib/recordings";
import { BACK_LINK, CARD_LINK, FOCUS_RING, PRESS } from "@/lib/ui";
import BinderPractice from "../speak/BinderPractice";
import LearnCards from "./LearnCards";

// 샘플 데이터의 챕터는 모두 빌드 때 미리 만들어 둔다.
export async function generateStaticParams() {
  const chapters = await getAllChapters();
  return chapters.map((chapter) => ({ chapterId: chapter.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/chapters/[chapterId]/learn">): Promise<Metadata> {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);
  return { title: chapter ? `${chapter.title} 배우기 | 니혼고 토크` : "니혼고 토크" };
}

export default function LearnPage({ params }: PageProps<"/chapters/[chapterId]/learn">) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-12">
      {/* 주소(챕터)에 따라 바뀌는 부분은 Suspense 안에 둔다. 화면 틀이 먼저 바로 뜨고 내용이 이어서 채워진다. */}
      <Suspense
        fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}
      >
        <LearnContent params={params} />
      </Suspense>
    </main>
  );
}

async function LearnContent({ params }: Pick<PageProps<"/chapters/[chapterId]/learn">, "params">) {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);
  if (!chapter) notFound();

  const rawItems = await getItems(chapter.id);
  const backHref = ptBackHref(chapter.id);
  // 바인더 그림이 있는 챕터는 배우기+말하기를 한 화면으로 (2026-12-05, 말하기 주소와 같은 화면)
  if (hasBinder(chapter.id)) {
    return (
      <>
        <Link href={backHref} prefetch className={BACK_LINK}>
          ← {ptBackLabel(chapter.id)}
        </Link>
        <h1 className="mt-1 text-3xl font-bold">{chapter.title}</h1>
        <DrillLink chapterId={chapter.id} binder />
        <BinderPractice chapter={chapter} items={rawItems} backHref={backHref} />
      </>
    );
  }
  const items = await withRuby(rawItems);

  return (
    <>
      <Link href={backHref} prefetch className={BACK_LINK}>
        ← {ptBackLabel(chapter.id)}
      </Link>
      <h1 className="mt-1 text-3xl font-bold">{chapter.title}</h1>
      {items.length > 0 && <DrillLink chapterId={chapter.id} />}
      {/* 사람 발표 녹음이 있는 챕터: 따라 하기 화면 바로가기 (2026-12-18) */}
      {recordingFor(chapter.id) && (
        <Link href={`/chapters/${chapter.id}/shadow`} prefetch className={`mt-4 ${CARD_LINK} border-2 border-violet-200`}>
          <span className="text-xl font-bold text-violet-800">발표 녹음 따라 하기</span>
          <span className="mt-1 text-base text-slate-600">실제 발표 목소리를 문장마다 듣고, 따라 말하고, 내 목소리와 비교해요</span>
        </Link>
      )}

      {items.length > 0 ? (
        <LearnCards chapterId={chapter.id} items={items} speakHref={`/chapters/${chapter.id}/speak`} chapterTitle={chapter.title} />
      ) : (
        <p className="mt-8 rounded-2xl bg-brand-50 px-5 py-4 text-base text-slate-700">
          아직 준비 중인 챕터예요. 관리자가 문장을 넣으면 열려요.
        </p>
      )}
    </>
  );
}

/** 챕터 안 단어·문장 공부와 시험 입구 (2026-12-26 관리자: 챕터를 누르면 안에서 공부·시험, 바인더는 쪽별로).
 * 배우기 카드가 한 화면에 들어오도록 한 줄짜리 버튼으로 둔다. */
function DrillLink({ chapterId, binder = false }: { chapterId: string; binder?: boolean }) {
  return (
    <Link
      href={`/chapters/${chapterId}/drill`}
      prefetch
      className={`mt-3 flex min-h-12 items-center justify-between gap-2 rounded-2xl border-2 border-gold-300 bg-white px-4 py-2 text-base font-bold text-brand-900 ${PRESS} active:bg-gold-50 ${FOCUS_RING}`}
    >
      <span>단어·문장 공부와 시험{binder ? " (쪽별)" : ""}</span>
      <span aria-hidden="true" className="text-gold-700">›</span>
    </Link>
  );
}
