import type { NextRequest } from "next/server";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { checkAdminApi, checkCard, isStoredChapterLocked, tidyDraftCard } from "@/lib/admin";
import { AdminDraftSchema, type DraftedCard } from "@/lib/admin-schema";
import { THEMES } from "@/lib/sample-data";
import { runDraft, TutorError } from "@/lib/tutor";
import type { DraftCard } from "@/lib/tutor-schema";

// [AI로 초안 만들기] (Step 6, 2026-11-30): docs/prompts/draft.md, claude-sonnet-5-5.
// 초안은 저장하지 않고 돌려주기만 한다. 관리자가 미리보기에서 고친 뒤 [저장]을 눌러야 들어간다.
// 잠금(ai_locked) 챕터는 거절한다 (AI가 교리 문장을 만들지 않게).
export async function POST(request: NextRequest) {
  if (!(await isRequestUnlocked(request))) {
    return Response.json({ error: lockedMessage() }, { status: 401 });
  }
  const access = await checkAdminApi();
  if (!access.ok) return Response.json({ error: access.error }, { status: access.status });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "요청 내용이 JSON 형식이 아니에요." }, { status: 400 });
  }
  const parsed = AdminDraftSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "입력값을 확인해 주세요 (카드는 종류마다 10장까지)." }, { status: 400 });
  }
  const input = parsed.data;
  if (input.word_count + input.sentence_count === 0) {
    return Response.json({ error: "만들 카드 수를 1장 이상 정해 주세요." }, { status: 400 });
  }
  const locked = input.ai_locked || (input.chapter_id ? await isStoredChapterLocked(access.state, input.chapter_id) : false);
  if (locked) {
    return Response.json({ error: "잠금 챕터에서는 AI 초안을 만들지 않아요. 문장을 직접 적어 주세요." }, { status: 403 });
  }
  const theme = THEMES.find((t) => t.id === input.theme_id);
  if (!theme) return Response.json({ error: "없는 테마예요." }, { status: 400 });

  try {
    const { reply, meta } = await runDraft({
      theme: theme.title,
      chapter_title: input.chapter_title,
      chapter_description: input.chapter_description,
      level: input.level,
      word_count: input.word_count,
      sentence_count: input.sentence_count,
      existing: input.existing,
      note: input.note,
    });
    const tidy = (card: DraftCard, kind: DraftedCard["kind"]) => ({
      kind,
      ja: card.ja.trim(),
      reading: card.reading.trim(),
      pron_ko: card.pron_ko.trim(),
      meaning_ko: card.meaning_ko.trim(),
    });
    const raw = [
      ...reply.words.slice(0, input.word_count).map((c) => tidy(c, "word")),
      ...reply.sentences.slice(0, input.sentence_count).map((c) => tidy(c, "sentence")),
    ].filter((c) => c.ja);
    const cards: DraftedCard[] = await Promise.all(
      raw.map(async (c) => {
        const { notes, ...card } = await tidyDraftCard(c);
        return { ...card, warnings: [...notes, ...(await checkCard(card))] };
      }),
    );
    if (process.env.NODE_ENV !== "production") {
      console.log(`[api/admin/draft] ${meta.ms}ms, 입력 ${meta.inputTokens} · 출력 ${meta.outputTokens} 토큰, 약 $${meta.estimatedCostUsd.toFixed(4)}`);
    }
    return Response.json({ plan_ko: reply.plan_ko, cards, meta });
  } catch (error) {
    if (error instanceof TutorError) return Response.json({ error: error.message }, { status: error.status });
    console.error("[api/admin/draft]", error);
    return Response.json({ error: "초안을 만들지 못했어요." }, { status: 500 });
  }
}
