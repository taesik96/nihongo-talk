import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { getChapters, getItems, getScenario, getThemes } from "@/lib/content";
import { withRuby } from "@/lib/furigana";
import { MISSION_PATH } from "@/lib/mission-path";
import { CARD, PRESS, FOCUS_RING } from "@/lib/ui";
import HeavenHome from "./HeavenHome";
import HomeDaily, { type DailySentence } from "./HomeDaily";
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

/**
 * "오늘의 한 문장" 순서 (2026-12-25 관리자): 전도 순서 챕터(lib/mission-path.ts)의 문장을 챕터 순서·카드 순서대로.
 * 바인더 "재앙과 유월절"(mission-speech-basic) 문장도 넣는다 (관리자 요청). 낱말 카드는 뺀다.
 * 누가 어디까지 했는지는 화면(HomeDaily, 이 기기 저장)이 정한다.
 */
async function dailyPool(): Promise<DailySentence[]> {
  // 후리가나 사전을 읽는 일이라 콘텐츠와 같이 캐시한다 (캐시하지 않으면 HOME을 미리 만들 수 없다)
  "use cache";
  cacheLife("hours");
  cacheTag("content");
  const pool: DailySentence[] = [];
  for (const chapter of await getChapters("mission")) {
    if (!(chapter.id in MISSION_PATH)) continue;
    const sentences = (await getItems(chapter.id)).filter((item) => item.kind === "sentence");
    for (const item of await withRuby(sentences)) {
      pool.push({ id: item.id, ja: item.ja, ruby: item.ruby, pron_ko: item.pron_ko, meaning_ko: item.meaning_ko, chapter: chapter.title });
    }
  }
  return pool;
}

export default async function Home() {
  const [chapters, daily] = await Promise.all([readyChapters(), dailyPool()]);

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-6 pb-8">
      {/* 오늘은 이것만 (2026-12-01): 왕초보가 할 일 하나를 맨 위에서 바로 */}
      <HomeToday chapters={chapters} />

      {/* 오늘의 한 문장 (2026-12-25): 하루 한 문장을 마스터할 때까지 늘 보여 준다 */}
      <HomeDaily pool={daily} />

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
