import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { getChapter, getItems } from "@/lib/content";
import { withRuby } from "@/lib/furigana";
import { getPtSection } from "@/lib/pt-sections";
import { BACK_LINK } from "@/lib/ui";
import DrillClient, { type DrillChapter } from "./DrillClient";

export const metadata: Metadata = { title: "단어·문장 공부와 시험 | 니혼고 토크" };

// 선교 일본어 단어·문장 따로 공부하고 시험 보기 (2026-12-26 관리자: "단어랑 문장 나눠 주고,
// 한국어 뜻을 보여 주고 일본어로 말하는 시험, 공부·시험을 원하는 대로 고르게").
// 선교 일본어 묶음(lib/pt-sections.ts) 챕터의 카드를 순서대로 모아 화면(DrillClient)에 넘긴다.

/** 후리가나 사전을 읽는 일이라 콘텐츠와 같이 캐시한다 (캐시하지 않으면 이 화면을 미리 만들 수 없다) */
async function drillChapters(): Promise<DrillChapter[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("content");
  const section = getPtSection("mission");
  const chapters: DrillChapter[] = [];
  for (const { id, step } of section?.chapters ?? []) {
    const chapter = await getChapter(id);
    if (!chapter) continue;
    const items = await withRuby(await getItems(chapter.id));
    const cards = items.map((item) => ({
      id: item.id,
      kind: item.kind,
      ja: item.ja,
      ruby: item.ruby,
      pron_ko: item.pron_ko,
      meaning_ko: item.meaning_ko,
    }));
    if (cards.length === 0) continue;
    chapters.push({ id: chapter.id, step, title: chapter.title, cards });
  }
  return chapters;
}

export default async function DrillPage() {
  const chapters = await drillChapters();
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Link href="/themes/mission" prefetch className={BACK_LINK}>
        ← 선교 일본어
      </Link>
      <DrillClient chapters={chapters} />
    </main>
  );
}
