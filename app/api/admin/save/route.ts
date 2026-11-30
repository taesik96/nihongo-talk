import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { checkCard, getAdminState } from "@/lib/admin";
import { AdminSaveSchema } from "@/lib/admin-schema";
import { createUserClient } from "@/lib/supabase/server";

// [저장] (Step 6, 2026-11-30): 챕터 정보, 카드 목록, 상황극을 DB 함수 admin_save_chapter로 한 번에 저장한다.
// 관리자인지는 여기서 한 번, DB(RLS와 함수 안의 is_admin)에서 한 번 더 확인한다.
// 저장하면 콘텐츠 캐시("content")를 바로 비워서 사용자 화면에 곧바로 나오게 한다.
export async function POST(request: NextRequest) {
  if (!(await isRequestUnlocked(request))) {
    return Response.json({ error: lockedMessage() }, { status: 401 });
  }
  const state = await getAdminState();
  if (state.kind === "no-supabase") {
    return Response.json({ error: "저장소가 아직 연결되지 않아 저장할 수 없어요 (지금은 미리 보기예요)." }, { status: 501 });
  }
  if (state.kind !== "admin") {
    return Response.json({ error: "관리자만 저장할 수 있어요. 관리자 계정으로 로그인해 주세요." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "요청 내용이 JSON 형식이 아니에요." }, { status: 400 });
  }
  const parsed = AdminSaveSchema.safeParse(body);
  if (!parsed.success) {
    const where = parsed.error.issues[0]?.path.join(".") ?? "";
    return Response.json({ error: `빈칸이나 너무 긴 칸이 있어요. 확인해 주세요 (${where}).` }, { status: 400 });
  }
  const { chapter, items, scenario } = parsed.data;
  const ids = new Set(items.map((item) => item.id));
  if (ids.size !== items.length) return Response.json({ error: "같은 카드 id가 두 번 있어요." }, { status: 400 });
  if (scenario?.opening_item_id && !ids.has(scenario.opening_item_id)) {
    return Response.json({ error: "상황극의 첫 문장 카드가 카드 목록에 없어요." }, { status: 400 });
  }

  const supabase = await createUserClient();
  const { error } = await supabase.rpc("admin_save_chapter", {
    p_chapter: chapter,
    // 화면에 보이는 순서대로 1부터 번호를 매긴다
    p_items: items.map((item, i) => ({ ...item, sort_order: i + 1, chapter_id: chapter.id })),
    p_scenario: scenario,
  });
  if (error) {
    console.warn("[api/admin/save] 저장 실패:", error.message);
    return Response.json({ error: `저장하지 못했어요: ${error.message}` }, { status: 502 });
  }
  // 다음 요청은 새 값을 기다려 읽는다 (옛 값을 보여 주지 않는다)
  revalidateTag("content", { expire: 0 });

  const warnings: Record<string, string[]> = {};
  for (const item of items) {
    const found = await checkCard(item);
    if (found.length) warnings[item.id] = found;
  }
  return Response.json({ saved: true, chapter_id: chapter.id, warnings });
}
