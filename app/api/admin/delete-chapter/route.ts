import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { getAdminState } from "@/lib/admin";
import { ID_PATTERN } from "@/lib/admin-schema";
import { createUserClient } from "@/lib/supabase/server";

// 챕터 지우기 (Step 6, 2026-11-30). 카드·상황극, 사용자들의 그 챕터 진도도 함께 지워진다 (DB 외래 키).
// 화면에서 한 번 더 묻고 부른다. 관리자인지는 여기와 DB(RLS)에서 확인한다.
const BodySchema = z.object({ chapter_id: z.string().regex(ID_PATTERN) });

export async function POST(request: NextRequest) {
  if (!(await isRequestUnlocked(request))) {
    return Response.json({ error: lockedMessage() }, { status: 401 });
  }
  const state = await getAdminState();
  if (state.kind === "no-supabase") {
    return Response.json({ error: "저장소가 아직 연결되지 않았어요 (지금은 미리 보기예요)." }, { status: 501 });
  }
  if (state.kind !== "admin") return Response.json({ error: "관리자만 지울 수 있어요." }, { status: 403 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "요청 내용이 JSON 형식이 아니에요." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "챕터를 확인해 주세요." }, { status: 400 });

  const supabase = await createUserClient();
  const { data, error } = await supabase.from("chapters").delete().eq("id", parsed.data.chapter_id).select("id");
  if (error) return Response.json({ error: `지우지 못했어요: ${error.message}` }, { status: 502 });
  if (!data?.length) return Response.json({ error: "지울 챕터가 없거나 권한이 없어요." }, { status: 404 });
  revalidateTag("content", { expire: 0 });
  return Response.json({ deleted: true });
}
