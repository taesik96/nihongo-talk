import type { NextRequest } from "next/server";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { checkAdminApi, checkCard, fillReading } from "@/lib/admin";
import { AdminFillSchema } from "@/lib/admin-schema";
import { runCheck, TutorError } from "@/lib/tutor";

// [읽기·발음 채우기] (Step 6, 2026-11-30): 관리자가 적은 일본어 문장은 바꾸지 않고,
// 읽기·한글 발음은 사전(kuromoji)으로, 뜻은 원하면 AI(check.md, 한국어 뜻만 쓴다)로 채운다.
// 잠금 챕터에서도 쓴다 (AI가 문장을 새로 만들거나 고치지 않는다). 저장은 관리자가 확인한 뒤 [저장]으로.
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
  const parsed = AdminFillSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "일본어를 적어 주세요 (200자까지)." }, { status: 400 });
  const { ja, with_meaning, chapter_title } = parsed.data;

  try {
    const [filled, checked] = await Promise.all([
      fillReading(ja),
      with_meaning
        ? runCheck({
            // 이 교회 용어로 옮기게 한다 (2026-11-30: 過越祭를 "과월절"로 옮긴 적이 있다)
            scenario: `관리자가 "${chapter_title || "배우기"}" 챕터의 배우기 카드에 넣을 일본어를 적었다. 상대와의 대화가 아니다. 뜻만 알려 준다. 교회 용어는 過越祭를 "유월절", バプテスマ를 "침례", 安息日을 "안식일"로 옮긴다.`,
            chapter_items: [],
            ai_locked: false,
            previous_ai: "",
            user_text: ja,
          })
        : null,
    ]);
    const meaning_ko = checked?.reply.user_ko ?? "";
    const warnings = await checkCard({ ja, ...filled, meaning_ko: meaning_ko || "-" });
    return Response.json({ ja, ...filled, meaning_ko, warnings });
  } catch (error) {
    if (error instanceof TutorError) return Response.json({ error: error.message }, { status: error.status });
    console.error("[api/admin/fill]", error);
    return Response.json({ error: "채우지 못했어요." }, { status: 500 });
  }
}
