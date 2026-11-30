import type { NextRequest } from "next/server";
import { z } from "zod";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { describeJa, describeJaWithReading } from "@/lib/furigana";
import { dropPunctuationOnlyCorrection } from "@/lib/talk";
import { runCheck, TutorError } from "@/lib/tutor";

// 단어장 "직접 적어 넣기" (2026-11-29, Step 4.5).
// 일본어를 적으면: 후리가나·한글 발음(사전, AI 안 부름) + 한국어 뜻과 고칠 곳(check.md, AI 한 번).
// 한국어를 적으면: check.md가 일본어로 옮기고, 그 일본어에 후리가나·발음을 붙인다.
// 아무것도 저장하지 않는다 (담기는 화면이 이 기기에 한다).
const BodySchema = z.object({ text: z.string().trim().min(1).max(200) });

const HANGUL = /[가-힣]/;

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
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "적은 말을 확인해 주세요 (200자까지)." }, { status: 400 });
  }
  const text = parsed.data.text;

  try {
    const { reply: raw } = await runCheck({
      scenario: "단어장에 외우고 싶은 말을 적었다. 상대와의 대화가 아니다.",
      chapter_items: [],
      ai_locked: false,
      previous_ai: "",
      user_text: text,
    });
    const reply = dropPunctuationOnlyCorrection(text, raw);
    const korean = HANGUL.test(text);
    // 한국어면 옮긴 일본어를 담는다. 일본어면 적은 말을 담고, 고칠 곳은 따로 알려 준다.
    const ja = korean ? (reply.correction?.corrected ?? "") : text;
    if (!ja) {
      return Response.json({ error: "일본어로 옮기지 못했어요. 다시 적어 주세요." }, { status: 422 });
    }
    const [display, correctedDisplay] = await Promise.all([
      korean ? describeJaWithReading(ja, reply.correction?.reading ?? "") : describeJa(ja),
      !korean && reply.correction
        ? describeJaWithReading(reply.correction.corrected, reply.correction.reading)
        : null,
    ]);
    return Response.json({
      ja,
      ko: korean ? text : reply.user_ko,
      display,
      // 일본어로 적었는데 고칠 곳이 있으면 (화면이 "고친 문장으로 담기"를 보여 준다)
      suggestion:
        !korean && reply.correction
          ? { ja: reply.correction.corrected, reason_ko: reply.correction.reason_ko, display: correctedDisplay }
          : null,
    });
  } catch (error) {
    if (error instanceof TutorError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("[api/words/describe]", error);
    return Response.json({ error: "서버 오류가 났어요." }, { status: 500 });
  }
}
