import type { NextRequest } from "next/server";
import { z } from "zod";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { getTalkSetup } from "@/lib/content";
import { runReport, TutorError } from "@/lib/tutor";
import { ReportRequestSchema } from "@/lib/tutor-schema";

// Vercel 함수 실행 시간 한도 (초, 2026-12-13)
export const maxDuration = 30;

// 마무리 학습 리포트 API (2026-11-29 관리자 결정: 저장 없이 Step 8보다 먼저 보여 준다).
// 화면은 챕터 id, 목표를 이뤘는지, 대화 기록만 보낸다. 상황 설명은 서버가 채운다. 아무것도 저장하지 않는다.
const ReportBodySchema = z.object({
  chapter_id: z.string().min(1).max(100),
  goal_reached: z.boolean(),
  lines: ReportRequestSchema.shape.lines,
});

export async function POST(request: NextRequest) {
  // Proxy가 먼저 막지만, 공식 문서 권고대로 API 안에서도 한 번 더 확인한다.
  if (!(await isRequestUnlocked(request))) {
    return Response.json({ error: lockedMessage() }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "요청 내용이 JSON 형식이 아니에요." }, { status: 400 });
  }
  const parsed = ReportBodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "입력값을 확인해 주세요." }, { status: 400 });
  }
  const { chapter_id, goal_reached, lines } = parsed.data;
  if (!lines.some((line) => line.role === "user")) {
    return Response.json({ error: "내가 한 말이 없어서 리포트를 만들 수 없어요." }, { status: 400 });
  }

  const scenario = (await getTalkSetup(chapter_id))?.scenario;
  const input = ReportRequestSchema.safeParse({
    scenario: scenario ? `${scenario.setting} 학습자: ${scenario.learner_role}. 상대: ${scenario.ai_role}.`.slice(0, 300) : "",
    goal_reached,
    lines,
  });
  if (!input.success) {
    return Response.json({ error: "입력값을 확인해 주세요." }, { status: 400 });
  }

  try {
    const { reply, meta } = await runReport(input.data);
    const ids = new Set(lines.flatMap((line) => (line.role === "user" && line.id !== undefined ? [line.id] : [])));
    return Response.json({
      reply: {
        summary_ko: reply.summary_ko.slice(0, 3),
        // 대화에 있는 번호만, 최대 2개
        good_ids: [...new Set(reply.good_ids)].filter((id) => ids.has(id)).slice(0, 2),
        next_tip_ko: reply.next_tip_ko,
      },
      ms: meta.ms,
    });
  } catch (error) {
    if (error instanceof TutorError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("[api/talk/report]", error);
    return Response.json({ error: "서버 오류가 났어요." }, { status: 500 });
  }
}
