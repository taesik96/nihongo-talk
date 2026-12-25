import type { Metadata } from "next";
import Link from "next/link";
import { getChapter } from "@/lib/content";
import { PT_SECTIONS } from "@/lib/pt-sections";
import { CARD_LINK } from "@/lib/ui";

// PT 탭: 주제를 배우고(배우기 → 말하기) 그 내용으로 AI와 대화하는 정규 학습 (2026-11-29 관리자 결정).
// 2026-12-25 관리자: 테마 3개 대신 "선교 일본어"와 "발표" 두 묶음만 보여 준다 (lib/pt-sections.ts).

export const metadata: Metadata = { title: "PT 정규 학습 | 니혼고 토크" };

export default async function PtPage() {
  // 저장소에 있는 챕터만 센다 (관리자가 지운 챕터는 빠진다)
  const counts = await Promise.all(
    PT_SECTIONS.map(async (section) => (await Promise.all(section.chapters.map((c) => getChapter(c.id)))).filter(Boolean).length),
  );

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-8 pb-8">
      <p className="text-base font-bold tracking-wide text-brand-600">PT</p>
      <h1 className="mt-1 text-3xl font-bold">정규 학습</h1>
      <p className="mt-2 text-base text-slate-600">배우고, 말해 보고, 배운 말로 AI와 대화해요.</p>

      <ul className="mt-6 flex flex-col gap-4">
        {PT_SECTIONS.map((section, i) => (
          <li key={section.id}>
            <Link href={`/themes/${section.id}`} prefetch className={`${CARD_LINK} !flex-row items-center !justify-start gap-4`}>
              <span
                aria-hidden="true"
                lang="ja"
                className={`flex size-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold ${section.badgeClass}`}
              >
                {section.letter}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-xl font-bold">{section.title}</span>
                <span className="mt-0.5 text-base text-slate-600">{section.description}</span>
                <span className="mt-1 text-base font-semibold text-brand-700">챕터 {counts[i]}개</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
