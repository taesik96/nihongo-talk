import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { binderFigure, binderWordPage, hasBinder } from "@/lib/binder";
import { getAllChapters, getChapter, getItems, getScenario } from "@/lib/content";
import { withRuby } from "@/lib/furigana";
import { ptBackHref, ptBackLabel } from "@/lib/pt-sections";
import { recordingFor } from "@/lib/recordings";
import { speechParts, splitBySpeechParts } from "@/lib/speech-parts";
import { isSpeechChapter } from "@/lib/trip";
import { BACK_LINK, CARD_LINK } from "@/lib/ui";
import DrillClient, { type DrillCard, type DrillChooser, type DrillGroup } from "./DrillClient";

// 챕터 첫 화면: 단어·문장 공부와 시험 (2026-12-26 관리자: "따로 빼지 말고 챕터 안에서, 바인더는 페이지별로",
// 이어서 "챕터를 누르면 이 화면이 먼저 뜨게, 여기서 단어·문장, 공부·시험을 나눠 고르게").
// PT 챕터 목록·내 기록에서 챕터를 누르면 여기로 오고, 아래 "다른 방법으로 공부하기"에서 순서대로 배우기·AI 대화 등을 연다.
// 바인더 챕터는 쪽마다 묶음(낱말은 lib/binder.ts wordPages, 문장은 확대 그림의 쪽, 그림 없는 문장은 마무리 인사)을 만들어
// 화면에서 쪽을 고르게 하고, 발표 챕터는 lib/speech-parts.ts의 부분(1부·2부…)으로 나눈다 (2026-12-26 관리자).
// 다른 챕터는 챕터 전체가 한 묶음이다.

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

  const [items, scenario] = await Promise.all([getItems(chapter.id).then(withRuby), getScenario(chapter.id)]);
  const cards: DrillCard[] = items.map((item) => ({
    id: item.id,
    kind: item.kind,
    ja: item.ja,
    ruby: item.ruby,
    pron_ko: item.pron_ko,
    meaning_ko: item.meaning_ko,
  }));

  const groups: DrillGroup[] = [];
  const parts = speechParts(chapter.id);
  let chooser: DrillChooser | null = null;
  if (hasBinder(chapter.id)) {
    chooser = { heading: "② 바인더 쪽", all: "모든 쪽" };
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
  } else if (parts) {
    chooser = { heading: "② 발표 부분", all: "발표 전체" };
    for (const { part, cards: partCards } of splitBySpeechParts(chapter.id, parts, cards)) {
      groups.push({ id: part.start, label: part.label, cards: partCards });
    }
  } else {
    groups.push({ id: "all", label: chapter.title, cards });
  }

  // 다른 방법으로 공부하기: 전부터 있던 레슨 화면들
  const binder = hasBinder(chapter.id);
  const more: { href: string; title: string; note: string }[] = [];
  if (items.length > 0) {
    more.push(
      binder
        ? { href: `/chapters/${chapter.id}/learn`, title: "바인더 쪽별 연습", note: "바인더 그림을 보며 한 쪽씩 따라 읽고, 쪽 퀴즈도 풀어요" }
        : { href: `/chapters/${chapter.id}/learn`, title: "순서대로 배우기 → 말하기", note: "카드를 차례로 넘기며 배우고, 문장을 따라 말해요" },
    );
  }
  if (scenario && items.length > 0) more.push({ href: `/chapters/${chapter.id}/talk`, title: "AI와 상황극 대화", note: "배운 말로 일본 사람 역할의 AI와 대화해요" });
  if (recordingFor(chapter.id)) more.push({ href: `/chapters/${chapter.id}/shadow`, title: "발표 녹음 따라 하기", note: "실제 발표 목소리를 문장마다 듣고 따라 말해요" });
  if (isSpeechChapter(chapter.id)) more.push({ href: `/chapters/${chapter.id}/present`, title: "발표 연습", note: "원고를 보며 처음부터 끝까지 발표해 보고 고칠 곳을 받아요" });

  return (
    <>
      <Link href={ptBackHref(chapter.id)} prefetch className={BACK_LINK}>
        ← {ptBackLabel(chapter.id)}
      </Link>
      <DrillClient
        chapterId={chapter.id}
        chapterTitle={chapter.title}
        groups={groups}
        chooser={chooser}
        more={
          more.length > 0 ? (
            <section className="mt-8">
              <h2 className="text-lg font-bold">다른 방법으로 공부하기</h2>
              <ul className="mt-2 flex flex-col gap-3">
                {more.map((m) => (
                  <li key={m.href}>
                    <Link href={m.href} prefetch className={CARD_LINK}>
                      <span className="text-lg font-bold">{m.title}</span>
                      <span className="mt-1 text-base text-slate-600">{m.note}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null
        }
      />
    </>
  );
}
