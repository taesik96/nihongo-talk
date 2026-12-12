import type { NextRequest } from "next/server";
import { z } from "zod";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { getChapter, getItems } from "@/lib/content";
import { describeJa, describeJaWithReading, rubyFromReading } from "@/lib/furigana";
import type { JaDisplay } from "@/lib/ruby";
import { isSpeechChapter } from "@/lib/trip";
import { runReview, TutorError } from "@/lib/tutor";

// Vercel 함수 실행 시간 한도 (초, 2026-12-13)
export const maxDuration = 120;

// 발표 검수 API (2026-11-30 관리자 요청). 녹음 발표를 받아쓴 글을 원고(5분 스피치 챕터 문장)와 맞춰 보고,
// 뜻이 통하면 통과, 일본어가 틀린 문장은 학습자 표현을 살려 고치고, 뜻이 달라진 문장은 원고 문장을 보여 준다.
// 점수는 없다. 받아쓴 글과 결과는 저장하지 않는다. 원고는 서버가 챕터에서 채운다 (화면이 보낸 원고를 믿지 않는다).
const ReviewApiSchema = z.object({
  chapter_id: z.string().min(1).max(100),
  transcript: z.string().trim().min(1).max(8000),
});

export type ReviewCard = {
  /** fix: 내 표현을 살려 고침 / changed: 뜻이 달라져 원고 문장을 보여 줌 */
  kind: "fix" | "changed";
  said: string;
  saidView: JaDisplay;
  ja: string;
  view: JaDisplay;
  ko: string;
  note: string;
};

export type ReviewResult = {
  /** 원고 문장 수 */
  total: number;
  /** 뜻이 통한(고칠 것 없는) 문장 수 */
  ok: number;
  cards: ReviewCard[];
  /** 말하지 않은 원고 문장 */
  missing: { ja: string; view: JaDisplay; ko: string }[];
};

/** 문장부호·띄어쓰기를 뺀 글자 (고친 문장이 사실상 같은지 볼 때) */
function bare(text: string): string {
  return text.normalize("NFKC").replace(/[\s、。，．,.!！?？…・「」『』（）()〜~：:；;"'“”‘’]/g, "");
}

export async function POST(request: NextRequest) {
  if (!(await isRequestUnlocked(request))) {
    return Response.json({ error: lockedMessage() }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "요청 내용이 JSON 형식이 아니에요." }, { status: 400 });
  }
  const parsed = ReviewApiSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "발표 내용을 확인해 주세요." }, { status: 400 });
  }
  const { chapter_id, transcript } = parsed.data;
  const chapter = isSpeechChapter(chapter_id) ? await getChapter(chapter_id) : null;
  if (!chapter) {
    return Response.json({ error: "발표 원고를 찾지 못했어요." }, { status: 404 });
  }
  const items = (await getItems(chapter.id)).filter((item) => item.kind === "sentence");
  if (items.length === 0) {
    return Response.json({ error: "아직 원고가 없는 주제예요." }, { status: 404 });
  }

  try {
    const { reply, meta } = await runReview({
      script: items.map((item, i) => `${i + 1}. ${item.ja} (${item.meaning_ko})`),
      transcript,
      ai_locked: chapter.ai_locked,
    });
    if (process.env.NODE_ENV !== "production") {
      console.log(`[api/speech/review] tokens in ${meta.inputTokens} out ${meta.outputTokens} (${meta.ms}ms)`);
    }

    const used = new Set<number>();
    let ok = 0;
    const pending: Promise<ReviewCard>[] = [];
    for (const s of reply.sentences) {
      const no = s.script_no;
      const card = no >= 1 && no <= items.length ? items[no - 1] : null;
      if (card) used.add(no);
      if (s.verdict === "fix" && s.corrected.trim() && bare(s.corrected) !== bare(s.said)) {
        pending.push(
          (async () => ({
            kind: "fix" as const,
            said: s.said,
            saidView: await describeJa(s.said),
            ja: s.corrected,
            view: await describeJaWithReading(s.corrected, s.reading),
            ko: s.ko,
            note: s.note_ko,
          }))(),
        );
      } else if (s.verdict === "changed" && card) {
        // 뜻이 달라진 문장은 AI가 만든 문장이 아니라 원고 문장(사람이 적은 읽기·발음)을 보여 준다.
        pending.push(
          (async () => ({
            kind: "changed" as const,
            said: s.said,
            saidView: await describeJa(s.said),
            ja: card.ja,
            view: { ruby: await rubyFromReading(card.ja, card.reading), pron: card.pron_ko },
            ko: card.meaning_ko,
            note: s.note_ko,
          }))(),
        );
      } else if (card) {
        // 원고 문장을 뜻이 통하게 말했다 (원고에 없는 인사 같은 말은 세지 않는다)
        ok += 1;
      }
    }
    const cards = await Promise.all(pending);
    const missing = await Promise.all(
      items
        .filter((_, i) => !used.has(i + 1))
        .map(async (item) => ({
          ja: item.ja,
          view: { ruby: await rubyFromReading(item.ja, item.reading), pron: item.pron_ko },
          ko: item.meaning_ko,
        })),
    );
    const result: ReviewResult = { total: items.length, ok, cards, missing };
    return Response.json(result);
  } catch (error) {
    if (error instanceof TutorError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("[api/speech/review]", error);
    return Response.json({ error: "서버 오류가 났어요." }, { status: 500 });
  }
}
