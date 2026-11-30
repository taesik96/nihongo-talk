import type { NextRequest } from "next/server";
import { z } from "zod";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { getMate } from "@/lib/content";
import { readMateMemory, scrubPersonal } from "@/lib/memory";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createUserClient, getUserId } from "@/lib/supabase/server";
import { runMemory, TutorError } from "@/lib/tutor";

// MATE 대화 기억 저장 API (Step 5, 2026-11-29).
// 화면이 이번 대화(최근 60줄까지)를 보내면, 지난 요약과 합친 새 요약을 만들어 이 사람 것으로 저장한다.
// 대화 전문은 저장하지 않는다. 요약에는 실명·연락처를 넣지 않는다.
const MemoryBodySchema = z.object({
  mate_id: z.string().min(1).max(40),
  lines: z
    .array(z.object({ role: z.enum(["ai", "user"]), text: z.string().trim().min(1).max(300) }))
    .min(2)
    .max(60),
});

export async function POST(request: NextRequest) {
  if (!(await isRequestUnlocked(request))) {
    return Response.json({ error: lockedMessage() }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return Response.json({ error: "저장소가 아직 연결되지 않았어요." }, { status: 501 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "요청 내용이 JSON 형식이 아니에요." }, { status: 400 });
  }
  const parsed = MemoryBodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "입력값을 확인해 주세요." }, { status: 400 });
  }
  const { mate_id, lines } = parsed.data;
  const mate = await getMate(mate_id);
  if (!mate) return Response.json({ error: "없는 캐릭터예요." }, { status: 404 });
  // 학습자가 한 말이 없으면 기억할 것이 없다.
  if (!lines.some((line) => line.role === "user")) return Response.json({ saved: false });

  const supabase = await createUserClient();
  const userId = await getUserId(supabase);
  if (!userId) return Response.json({ error: "로그인 정보가 없어요. 화면을 새로고침해 주세요." }, { status: 401 });

  try {
    const previous = await readMateMemory(mate_id);
    const { reply } = await runMemory({
      mate: `${mate.name_ja}(${mate.name_ko}). ${mate.persona}`.slice(0, 400),
      previous_summary: previous?.summary ?? "",
      lines,
    });
    const summary = scrubPersonal(reply.summary_ko);
    if (!summary) return Response.json({ saved: false });
    const { error } = await supabase
      .from("mate_memories")
      .upsert(
        { user_id: userId, mate_id, summary, updated_at: new Date().toISOString() },
        { onConflict: "user_id,mate_id" },
      );
    if (error) {
      console.warn("[api/mate/memory] 저장 실패:", error.message);
      return Response.json({ error: "기억을 저장하지 못했어요." }, { status: 502 });
    }
    return Response.json({ saved: true, summary });
  } catch (error) {
    if (error instanceof TutorError) return Response.json({ error: error.message }, { status: error.status });
    console.error("[api/mate/memory]", error);
    return Response.json({ error: "기억을 저장하지 못했어요." }, { status: 500 });
  }
}
