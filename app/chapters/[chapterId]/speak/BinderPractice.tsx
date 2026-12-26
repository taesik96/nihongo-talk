import { binderFigure, binderPage, binderWordPage } from "@/lib/binder";
import type { Chapter, Item } from "@/lib/content";
import { withRuby } from "@/lib/furigana";
import { isSpeechChapter } from "@/lib/trip";
import BinderPages, { type BinderPage } from "./BinderPages";

// 바인더 연습 (2026-12-05 관리자): 전도바인더 그림이 있는 챕터는 배우기와 말하기를 이 화면 하나로 한다.
// 배우기·말하기 주소 둘 다 이 화면을 보여 준다 (챕터 목록·HOME "오늘은 이것만"에서 어느 쪽으로 와도 같다).
// 문장은 바인더 쪽마다 묶는다 ("54문장이 한꺼번에 있으니 힘들다" → 쪽별 연습). 그림이 없는 문장(마무리 인사)은 맨 끝 묶음.
// 낱말은 lib/binder.ts wordPages로 쪽마다 나누고, 쪽마다 퀴즈(BinderQuiz)가 있다 (2026-12-06).

export default async function BinderPractice({ chapter, items, backHref }: { chapter: Chapter; items: Item[]; backHref: string }) {
  const [sentences, words] = await Promise.all([
    withRuby(items.filter((item) => item.kind === "sentence")),
    withRuby(items.filter((item) => item.kind === "word")),
  ]);
  if (sentences.length === 0) {
    return (
      <p className="mt-8 rounded-2xl bg-brand-50 px-5 py-4 text-base text-slate-700">
        아직 준비 중인 챕터예요. 관리자가 문장을 넣으면 열려요.
      </p>
    );
  }

  // 카드 순서대로 같은 쪽끼리 묶는다 (순서가 쪽 순서와 같아서 이어진 묶음이 된다)
  const pages: BinderPage[] = [];
  for (const item of sentences) {
    const figure = binderFigure(chapter.id, item.id);
    const key = figure ? String(figure.region.page) : "end";
    let page = pages.find((p) => p.key === key);
    if (!page) {
      page = {
        key,
        name: figure ? figure.pageName : "마무리 인사",
        full: figure ? binderPage(chapter.id, figure.region.page) : null,
        items: [],
        figures: [],
        words: [],
      };
      pages.push(page);
    }
    page.items.push(item);
    page.figures.push(figure);
  }
  // 쪽마다 주요 낱말 (2026-12-06): lib/binder.ts wordPages가 정한 쪽에 넣는다
  for (const word of words) {
    const where = binderWordPage(chapter.id, word.id);
    if (where === null) continue;
    pages.find((p) => p.key === String(where))?.words.push(word);
  }

  const intro = (
    <p className="mb-3 rounded-2xl bg-brand-50 px-4 py-3 text-base text-brand-900">
      바인더 한 쪽씩 공부해요. 쪽을 누르면 맨 위에서 [단어/문장]과 [공부/시험]을 골라요. 문장 공부는 확대한 부분을 보며 ① 한글
      발음을 보고 따라 읽고 ② 한글 발음 없이 한 번 더 읽어요. 시험은 한국어 뜻을 보고 일본어로 말해요.
    </p>
  );

  return (
    <BinderPages
      chapterId={chapter.id}
      chapterTitle={chapter.title}
      pages={pages}
      allWords={words}
      allSentences={sentences}
      intro={intro}
      backHref={backHref}
      presentHref={isSpeechChapter(chapter.id) ? `/chapters/${chapter.id}/present` : undefined}
    />
  );
}
