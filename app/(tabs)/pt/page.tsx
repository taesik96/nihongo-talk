import type { Metadata } from "next";
import Link from "next/link";
import { getChapters, getThemes } from "@/lib/content";
import { CARD_LINK } from "@/lib/ui";

// PT 탭: 주제를 배우고(배우기 → 말하기) 그 내용으로 AI와 대화하는 정규 학습 (2026-11-29 관리자 결정).
// 테마 → 챕터 → 레슨 흐름은 Step 2~4에서 만든 그대로다.

export const metadata: Metadata = { title: "PT 정규 학습 | 니혼고 토크" };

/** 테마마다 동그라미에 넣는 글자와 색 (그림 대신 글자, 아바타 없음 원칙) */
const THEME_BADGE: Record<string, { letter: string; className: string }> = {
  life: { letter: "生", className: "bg-brand-100 text-brand-800" },
  business: { letter: "仕", className: "bg-slate-200 text-slate-800" },
  mission: { letter: "光", className: "bg-gold-100 text-gold-800" },
};

export default async function PtPage() {
  const themes = await getThemes();
  const counts = await Promise.all(themes.map(async (theme) => (await getChapters(theme.id)).length));

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-8 pb-8">
      <p className="text-base font-bold tracking-wide text-brand-600">PT</p>
      <h1 className="mt-1 text-3xl font-bold">정규 학습</h1>
      <p className="mt-2 text-base text-slate-600">주제를 배우고, 배운 말로 AI와 대화해요.</p>

      <ul className="mt-6 flex flex-col gap-4">
        {themes.map((theme, i) => {
          const badge = THEME_BADGE[theme.id] ?? { letter: "日", className: "bg-brand-100 text-brand-800" };
          return (
            <li key={theme.id}>
              <Link href={`/themes/${theme.id}`} prefetch className={`${CARD_LINK} !flex-row items-center !justify-start gap-4`}>
                <span
                  aria-hidden="true"
                  lang="ja"
                  className={`flex size-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold ${badge.className}`}
                >
                  {badge.letter}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-xl font-bold">{theme.title}</span>
                  <span className="mt-0.5 text-base text-slate-600">{theme.description}</span>
                  <span className="mt-1 text-base font-semibold text-brand-700">챕터 {counts[i]}개</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
