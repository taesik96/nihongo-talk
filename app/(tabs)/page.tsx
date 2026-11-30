import Link from "next/link";
import { getChapters, getItems, getScenario, getThemes } from "@/lib/content";
import { CARD, PRESS, FOCUS_RING } from "@/lib/ui";
import HeavenHome from "./HeavenHome";
import HomeToday, { type TodayChapter } from "./HomeToday";
import HomeWords from "./HomeWords";

// HOME 탭 (2026-11-29 관리자 기획, 맥스AI 홈을 본뜸).
// 2026-11-30: "내 천국" (Step 10 데모, 이 기기 저장), MATE·단어장 바로가기.
// 2026-12-01: 맨 위에 "오늘은 이것만" (진도로 고른 할 일 하나).
// 하루 학습량·출석·연속 학습일은 저장이 생긴 뒤 (Step 5, 7) 채운다.

/**
 * "오늘은 이것만" 추천 순서 (2026-12-01): 왕초보 첫걸음 → 선교 일본어(이 앱의 목적) → 생활 → 비즈니스.
 * 카드가 있는 챕터만. 내 진도로 하나를 고르는 것은 화면(HomeToday)이 한다.
 */
const THEME_ORDER = ["mission", "life", "business"];
const FIRST = "life-survival";

async function readyChapters(): Promise<TodayChapter[]> {
  const themes = await getThemes();
  const ordered = [...themes].sort((a, b) => {
    const ia = THEME_ORDER.indexOf(a.id);
    const ib = THEME_ORDER.indexOf(b.id);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  const ready: TodayChapter[] = [];
  for (const theme of ordered) {
    for (const chapter of await getChapters(theme.id)) {
      if ((await getItems(chapter.id)).length === 0) continue;
      ready.push({ id: chapter.id, title: chapter.title, themeTitle: theme.title, hasTalk: (await getScenario(chapter.id)) !== null });
    }
  }
  const first = ready.findIndex((c) => c.id === FIRST);
  if (first > 0) ready.unshift(...ready.splice(first, 1));
  return ready;
}

export default async function Home() {
  const chapters = await readyChapters();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-6 pb-8">
      {/* 오늘은 이것만 (2026-12-01): 왕초보가 할 일 하나를 맨 위에서 바로 */}
      <HomeToday chapters={chapters} />

      {/* 내 천국 공간 (Step 10 데모, 2026-11-30): 집·펫·레벨, 그림 속 표지판으로 PT·MATE·전도에 간다 */}
      <HeavenHome />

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
