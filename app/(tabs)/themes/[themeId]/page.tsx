import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import ChapterProgressBadges from "@/components/ChapterProgressBadges";
import { getChapter, getItems, type Chapter } from "@/lib/content";
import { getPtSection, PT_SECTIONS } from "@/lib/pt-sections";
import { BACK_LINK, CARD_LINK, SECONDARY_BUTTON } from "@/lib/ui";

// PT 묶음 화면 (2026-12-25 관리자): 주소는 전과 같은 /themes/<id>이지만, 테마 대신 lib/pt-sections.ts의 묶음
// ("mission" 선교 일본어, "speech" 발표)을 보여 준다. 챕터는 묶음 목록 순서대로 위에서 아래로.
// 숨긴 테마(/themes/life, /themes/business)로 들어오면 PT 첫 화면으로 보낸다.

export async function generateStaticParams() {
  return PT_SECTIONS.map((section) => ({ themeId: section.id }));
}

export async function generateMetadata({ params }: PageProps<"/themes/[themeId]">): Promise<Metadata> {
  const { themeId } = await params;
  const section = getPtSection(themeId);
  return { title: section ? `${section.title} | 니혼고 토크` : "니혼고 토크" };
}

export default function ThemePage({ params }: PageProps<"/themes/[themeId]">) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Link href="/pt" prefetch className={BACK_LINK}>
        ← PT 정규 학습
      </Link>
      {/* 주소(묶음)에 따라 바뀌는 부분은 Suspense 안에 둔다. 화면 틀이 먼저 바로 뜨고 내용이 이어서 채워진다. */}
      <Suspense
        fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}
      >
        <ThemeContent params={params} />
      </Suspense>
    </main>
  );
}

async function ThemeContent({ params }: Pick<PageProps<"/themes/[themeId]">, "params">) {
  const { themeId } = await params;
  const section = getPtSection(themeId);
  if (!section) redirect("/pt");

  const rows: Row[] = [];
  for (const { id, step } of section.chapters) {
    const chapter = await getChapter(id);
    if (!chapter) continue;
    const items = await getItems(chapter.id);
    rows.push({
      chapter,
      step,
      words: items.filter((item) => item.kind === "word").length,
      sentences: items.filter((item) => item.kind === "sentence").length,
    });
  }

  const totalWords = rows.reduce((sum, row) => sum + row.words, 0);
  const totalSentences = rows.reduce((sum, row) => sum + row.sentences, 0);

  return (
    <>
      <h1 className="mt-1 text-3xl font-bold">{section.title}</h1>
      <p className="mt-2 text-base text-slate-600">{section.description}</p>
      {/* 선교 일본어: 단어·문장 따로 공부와 시험 (2026-12-26), 전도 현장 카드 바로가기 (2026-12-01) */}
      {section.id === "mission" && (
        <>
          <Link href="/pt/drill" prefetch className={`mt-4 ${CARD_LINK} border-2 border-gold-300`}>
            <span className="text-xl font-bold">단어·문장 공부와 시험</span>
            <span className="mt-1 text-base text-slate-600">
              단어 {totalWords}개 · 문장 {totalSentences}개를 따로 모아 공부하고, 한국어 뜻을 보고 일본어로 말하는 시험
            </span>
          </Link>
          <Link href="/trip/cards" prefetch className={`mt-3 ${SECONDARY_BUTTON}`}>
            현장 카드 보기 (전도 문장 모음)
          </Link>
        </>
      )}
      <ChapterList rows={rows} className="mt-8" />
    </>
  );
}

type Row = { chapter: Chapter; step: string; words: number; sentences: number };

function ChapterList({ rows, className }: { rows: Row[]; className: string }) {
  return (
      <ul className={`${className} flex flex-col gap-4`}>
        {rows.map(({ chapter, step, words, sentences }) => (
          <li key={chapter.id}>
            {words + sentences > 0 ? (
              <Link href={`/chapters/${chapter.id}/learn`} prefetch className={CARD_LINK}>
                <span className="mb-1 w-fit rounded-full bg-brand-100 px-2.5 py-0.5 text-base font-semibold text-brand-900">
                  {step}
                </span>
                <span className="flex items-center gap-2 text-xl font-bold">
                  {chapter.title}
                  {chapter.ai_locked && (
                    <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-base font-semibold text-gold-800">
                      교리
                    </span>
                  )}
                </span>
                <span className="mt-1 text-base text-slate-600">{chapter.description}</span>
                <span className="mt-2 text-base font-semibold text-slate-700">
                  단어 {words} · 문장 {sentences}
                </span>
                {/* 내 진도 (Step 5): 끝낸 단계를 금빛으로 보여 준다 */}
                <ChapterProgressBadges chapterId={chapter.id} />
              </Link>
            ) : (
              // 비어 있는 챕터(예: 관리자가 아직 채우지 않은 성경진리)는 열지 않는다.
              <div className="flex min-h-24 w-full flex-col justify-center rounded-3xl border-2 border-dashed border-brand-200 bg-white/60 px-5 py-4 text-slate-600">
                <span className="text-xl font-bold">{chapter.title}</span>
                <span className="mt-1 text-base">준비 중 · 관리자가 문장을 넣으면 열려요</span>
              </div>
            )}
          </li>
        ))}
      </ul>
  );
}
