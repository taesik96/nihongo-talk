import Link from "next/link";
import { getAllChapters, getItems, getThemes } from "@/lib/content";
import { CARD, PRESS, FOCUS_RING } from "@/lib/ui";
import HomeToday from "./HomeToday";
import HomeWords from "./HomeWords";

// HOME 탭 (2026-11-29 관리자 기획, 맥스AI 홈을 본뜸).
// 저장소가 없어서 지금은 오늘의 추천 챕터, MATE·단어장 바로가기만 둔다.
// 하루 학습량·출석·연속 학습일·천국의 집은 저장이 생긴 뒤 (Step 5, 7, 10) 채운다.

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
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-8 pb-8">
      {/* 하늘 카드: 앱 이름과 인사 */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 px-6 py-7 text-white shadow-float">
        <span
          aria-hidden="true"
          className="absolute -top-10 -right-8 size-36 rounded-full bg-gold-300/30 blur-2xl"
        />
        <p className="text-base font-semibold text-brand-100">니혼고 토크</p>
        <h1 className="mt-1 text-3xl leading-snug font-bold">
          오늘도 일본어로
          <br />한 마디 해 볼까요?
        </h1>
        <p className="mt-3 text-base text-brand-50">배우고, 말하고, AI와 대화해요.</p>
      </section>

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
