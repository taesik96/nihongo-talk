import type { Metadata } from "next";
import { ptBackHref, ptBackLabel } from "@/lib/pt-sections";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllChapters, getChapter, getItem, getItems, getScenario } from "@/lib/content";
import { rubyFromReading } from "@/lib/furigana";
import { SPLIT_NEXT } from "@/lib/sample-data";
import { BACK_LINK } from "@/lib/ui";
import TalkClient from "./TalkClient";

/** 처음 보는 사람에게 말을 거는 상황극: 첫 마디 앞에 「あの、すみません。」을 붙인다 */
const CALL_OUT_CHAPTERS = ["mission-evangelism"];
const CALL_OUT = { ja: "あの、すみません。", reading: "あの、すみません。", pron: "아노, 스미마셍.", ko: "저기, 실례합니다." };

// 샘플 데이터의 챕터는 모두 빌드 때 미리 만들어 둔다.
export async function generateStaticParams() {
  const chapters = await getAllChapters();
  return chapters.map((chapter) => ({ chapterId: chapter.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/chapters/[chapterId]/talk">): Promise<Metadata> {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);
  return { title: chapter ? `${chapter.title} AI 대화 | 니혼고 토크` : "니혼고 토크" };
}

export default function TalkPage({ params }: PageProps<"/chapters/[chapterId]/talk">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-0">
      {/* 주소(챕터)에 따라 바뀌는 부분은 Suspense 안에 둔다. 화면 틀이 먼저 바로 뜨고 내용이 이어서 채워진다. */}
      <Suspense
        fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}
      >
        <TalkContent params={params} />
      </Suspense>
    </main>
  );
}

async function TalkContent({ params }: Pick<PageProps<"/chapters/[chapterId]/talk">, "params">) {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);
  if (!chapter) notFound();

  const [scenario, items] = await Promise.all([
    getScenario(chapter.id),
    getItems(chapter.id),
  ]);
  const first = scenario?.opening_item_id ? await getItem(scenario.opening_item_id) : null;
  // 한 문장씩 나눈 카드(lib/sample-data.ts CARD_SPLITS)가 첫 문장이면 대화를 시작할 때는 뒤 문장까지 이어 말한다
  const next = first && SPLIT_NEXT[first.id] ? await getItem(SPLIT_NEXT[first.id]) : null;
  const card =
    first && next
      ? {
          ...first,
          ja: first.ja + next.ja,
          reading: first.reading + next.reading,
          pron_ko: `${first.pron_ko} ${next.pron_ko}`,
          meaning_ko: `${first.meaning_ko} ${next.meaning_ko}`,
        }
      : first;
  // 길에서 처음 보는 사람에게 말을 걸 때는 늘 「あの、すみません。」으로 시작한다 (2026-11-30 관리자)
  const openingItem =
    card && CALL_OUT_CHAPTERS.includes(chapter.id) && !card.ja.startsWith(CALL_OUT.ja)
      ? {
          ...card,
          ja: CALL_OUT.ja + card.ja,
          reading: CALL_OUT.reading + card.reading,
          pron_ko: `${CALL_OUT.pron} ${card.pron_ko}`,
          meaning_ko: `${CALL_OUT.ko} ${card.meaning_ko}`,
        }
      : card;
  const backHref = ptBackHref(chapter.id);

  return (
    <>
      {scenario && items.length > 0 ? (
        <TalkClient
          chapterId={chapter.id}
          // .env.local에 OPENAI_API_KEY가 있으면 서버 음성 인식(한국어·일본어 섞어 말하기)을 쓴다. 키 값은 넘기지 않는다.
          serverStt={Boolean(process.env.OPENAI_API_KEY)}
          chapterTitle={chapter.title}
          backHref={backHref}
          backLabel={ptBackLabel(chapter.id)}
          // 화면에 필요한 것만 넘긴다 (AI에게 보내는 상황 설명은 서버에만 둔다).
          scenario={{
            description_ko: scenario.description_ko,
            learner_role: scenario.learner_role,
            ai_role: scenario.ai_role,
            first_speaker: scenario.first_speaker,
            has_reactions: scenario.reactions !== null,
            steps_total: scenario.steps.length,
          }}
          opening={
            openingItem
              ? {
                  ja: openingItem.ja,
                  ko: openingItem.meaning_ko,
                  // 카드 문장이라 사람이 적은 읽기와 한글 발음을 쓴다.
                  display: {
                    ruby: await rubyFromReading(openingItem.ja, openingItem.reading),
                    pron: openingItem.pron_ko,
                  },
                }
              : null
          }
        />
      ) : (
        <>
          <Link href={backHref} prefetch className={`mt-4 ${BACK_LINK}`}>
            ← {ptBackLabel(chapter.id)}
          </Link>
          <h1 className="mt-1 text-3xl font-bold">{chapter.title}</h1>
          <p className="mt-8 rounded-2xl bg-brand-50 px-5 py-4 text-base text-slate-700">
            아직 준비 중인 챕터예요. 관리자가 문장을 넣으면 열려요.
          </p>
        </>
      )}
    </>
  );
}
