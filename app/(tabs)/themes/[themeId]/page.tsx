import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ChapterProgressBadges from "@/components/ChapterProgressBadges";
import { getChapters, getItems, getTheme, getThemes, type Chapter } from "@/lib/content";
import { MISSION_PATH } from "@/lib/mission-path";
import { BACK_LINK, CARD_LINK, SECONDARY_BUTTON } from "@/lib/ui";

// 샘플 데이터의 테마는 모두 빌드 때 미리 만들어 둔다.
export async function generateStaticParams() {
  const themes = await getThemes();
  return themes.map((theme) => ({ themeId: theme.id }));
}

export async function generateMetadata({ params }: PageProps<"/themes/[themeId]">): Promise<Metadata> {
  const { themeId } = await params;
  const theme = await getTheme(themeId);
  return { title: theme ? `${theme.title} | 니혼고 토크` : "니혼고 토크" };
}

export default function ThemePage({ params }: PageProps<"/themes/[themeId]">) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Link href="/pt" prefetch className={BACK_LINK}>
        ← PT 정규 학습
      </Link>
      {/* 주소(테마)에 따라 바뀌는 부분은 Suspense 안에 둔다. 화면 틀이 먼저 바로 뜨고 내용이 이어서 채워진다. */}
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
  const theme = await getTheme(themeId);
  if (!theme) notFound();

  const chapters = await getChapters(theme.id);
  const rows = await Promise.all(
    chapters.map(async (chapter) => {
      const items = await getItems(chapter.id);
      return {
        chapter,
        words: items.filter((item) => item.kind === "word").length,
        sentences: items.filter((item) => item.kind === "sentence").length,
      };
    }),
  );

  return (
    <>
      <h1 className="mt-1 text-3xl font-bold">{theme.title}</h1>
      <p className="mt-2 text-base text-slate-600">챕터를 골라 주세요.</p>
      {/* 선교 테마: 전도 현장 카드 바로가기 (2026-12-01) */}
      {theme.id === "mission" && (
        <Link href="/trip/cards" prefetch className={`mt-4 ${SECONDARY_BUTTON}`}>
          현장 카드 보기 (전도 문장 모음)
        </Link>
      )}

      {theme.id === "mission" ? (
        // 선교 테마: 전도 순서대로 먼저, 나머지는 더 배우기 (lib/mission-path.ts)
        <>
          <h2 className="mt-8 text-xl font-bold">전도 순서대로</h2>
          <p className="mt-1 text-base text-slate-600">발표 부탁 → 발표 → 교회 안내·연락·약속 → 유월절과 침례</p>
          <ChapterList rows={rows.filter((row) => row.chapter.id in MISSION_PATH)} className="mt-4" />
          <h2 className="mt-10 text-xl font-bold">더 배우기</h2>
          <ChapterList rows={rows.filter((row) => !(row.chapter.id in MISSION_PATH))} className="mt-4" />
        </>
      ) : (
        <ChapterList rows={rows} className="mt-8" />
      )}
    </>
  );
}

type Row = { chapter: Chapter; words: number; sentences: number };

function ChapterList({ rows, className }: { rows: Row[]; className: string }) {
  return (
      <ul className={`${className} flex flex-col gap-4`}>
        {rows.map(({ chapter, words, sentences }) => (
          <li key={chapter.id}>
            {words + sentences > 0 ? (
              <Link href={`/chapters/${chapter.id}/learn`} prefetch className={CARD_LINK}>
                {MISSION_PATH[chapter.id] && (
                  <span className="mb-1 w-fit rounded-full bg-brand-100 px-2.5 py-0.5 text-base font-semibold text-brand-900">
                    {MISSION_PATH[chapter.id]}
                  </span>
                )}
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
