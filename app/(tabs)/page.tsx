import Link from "next/link";
import { getAllChapters, getItems, getThemes } from "@/lib/content";
import { CARD, PRESS, FOCUS_RING } from "@/lib/ui";
import HeavenHome from "./HeavenHome";
import HomeToday from "./HomeToday";
import HomeWords from "./HomeWords";

// HOME 탭 (2026-11-29 관리자 기획, 맥스AI 홈을 본뜸).
// 2026-11-30: 맨 위가 "내 천국" (Step 10 데모, 이 기기 저장). 그 아래 오늘의 추천 챕터, MATE·단어장 바로가기.
// 하루 학습량·출석·연속 학습일은 저장이 생긴 뒤 (Step 5, 7) 채운다.

/** 추천 후보: 문장 카드가 있는 챕터. 오늘 날짜로 고르는 것은 화면(HomeToday)이 한다. */
async function readyChapters() {
  const [chapters, themes] = await Promise.all([getAllChapters(), getThemes()]);
  const ready = [];
  for (const chapter of chapters) {
    if ((await getItems(chapter.id)).length === 0) continue;
    ready.push({
      id: chapter.id,
      title: chapter.title,
      description: chapter.description,
      themeTitle: themes.find((t) => t.id === chapter.theme_id)?.title ?? "",
    });
  }
  return ready;
}

export default async function Home() {
  const chapters = await readyChapters();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-6 pb-8">
      {/* 내 천국 공간 (Step 10 데모, 2026-11-30): 집·펫·레벨, 그림 속 표지판으로 PT·MATE·전도에 간다 */}
      <HeavenHome />

      <HomeToday chapters={chapters} />

      <section className="mt-6">
        <h2 className="text-xl font-bold">바로 가기</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Link
            href="/mate"
            prefetch
            className={`flex min-h-32 flex-col justify-between ${CARD} px-5 py-4 ${PRESS} active:bg-brand-50 ${FOCUS_RING}`}
          >
            <span
              aria-hidden="true"
              className="flex size-11 items-center justify-center rounded-2xl bg-brand-100 text-brand-700"
            >
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 5h16v11H9l-5 4z" />
              </svg>
            </span>
            <span>
              <span className="block text-lg font-bold">MATE</span>
              <span className="block text-base text-slate-600">자유 대화</span>
            </span>
          </Link>
          <HomeWords />
        </div>
      </section>
    </main>
  );
}
