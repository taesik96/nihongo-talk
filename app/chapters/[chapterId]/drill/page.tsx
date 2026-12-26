import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { binderFigure, binderWordPage, hasBinder } from "@/lib/binder";
import { getAllChapters, getChapter, getItems } from "@/lib/content";
import { withRuby } from "@/lib/furigana";
import { BACK_LINK } from "@/lib/ui";
import DrillClient, { type DrillCard, type DrillGroup } from "./DrillClient";

// 챕터 안 단어·문장 공부와 시험 (2026-12-26 관리자: "따로 빼지 말고 챕터를 누르면 안에서 공부·시험,
// 바인더는 페이지별로"). 배우기 화면 위 카드에서 연다.
// 바인더 챕터는 쪽마다 묶음(낱말은 lib/binder.ts wordPages, 문장은 확대 그림의 쪽, 그림 없는 문장은 마무리 인사)을 만들어
// 화면에서 쪽을 고르게 하고, 다른 챕터는 챕터 전체가 한 묶음이다.

export async function generateStaticParams() {
  const chapters = await getAllChapters();
  return chapters.map((chapter) => ({ chapterId: chapter.id }));
}

export async function generateMetadata({ params }: PageProps<"/chapters/[chapterId]/drill">): Promise<Metadata> {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);
  return { title: chapter ? `${chapter.title} 공부와 시험 | 니혼고 토크` : "니혼고 토크" };
}

export default function DrillPage({ params }: PageProps<"/chapters/[chapterId]/drill">) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}>
        <DrillContent params={params} />
      </Suspense>
    </main>
  );
}

async function DrillContent({ params }: Pick<PageProps<"/chapters/[chapterId]/drill">, "params">) {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);
  if (!chapter) notFound();

  const items = await withRuby(await getItems(chapter.id));
  const cards: DrillCard[] = items.map((item) => ({
    id: item.id,
    kind: item.kind,
    ja: item.ja,
    ruby: item.ruby,
    pron_ko: item.pron_ko,
    meaning_ko: item.meaning_ko,
  }));

  const groups: DrillGroup[] = [];
  if (hasBinder(chapter.id)) {
    // 쪽 순서는 문장 카드 순서(쪽 순서와 같다)로 정하고, 낱말은 정해진 쪽에 넣는다
    const groupOf = (key: string, label: string) => {
      let group = groups.find((g) => g.id === key);
      if (!group) {
        group = { id: key, label, cards: [] };
        groups.push(group);
      }
      return group;
    };
    for (const card of cards.filter((c) => c.kind === "sentence")) {
      const figure = binderFigure(chapter.id, card.id);
      groupOf(figure ? String(figure.region.page) : "end", figure ? figure.pageName : "마무리 인사").cards.push(card);
    }
    for (const card of cards.filter((c) => c.kind === "word")) {
      const where = binderWordPage(chapter.id, card.id);
      if (where === null) continue;
      groups.find((g) => g.id === String(where))?.cards.push(card);
    }
  } else {
    groups.push({ id: "all", label: chapter.title, cards });
  }

  return (
    <>
      <Link href={`/chapters/${chapter.id}/learn`} prefetch className={BACK_LINK}>
        ← {chapter.title}
      </Link>
      <DrillClient chapterId={chapter.id} chapterTitle={chapter.title} groups={groups} byPage={hasBinder(chapter.id)} />
    </>
  );
}
