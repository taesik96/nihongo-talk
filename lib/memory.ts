import "server-only";
import { isSupabaseConfigured } from "./supabase/config";
import { createUserClient, getUserId } from "./supabase/server";

// MATE 대화 기억 (Step 5, 2026-11-29 관리자 결정).
// 대화 전문은 저장하지 않고, 캐릭터마다 짧은 한국어 요약 하나만 mate_memories 표에 둔다 (RLS: 자기 것만).
// 요약은 docs/prompts/memory.md가 실명·연락처 없이 만들고, 여기서 전화번호·이메일 모양을 한 번 더 지운다.

export const MEMORY_MAX_CHARS = 600;

/** 전화번호·이메일·주소창 모양을 지운다 (프롬프트가 놓쳤을 때를 위한 두 번째 그물). */
export function scrubPersonal(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "(연락처)")
    // 숫자가 9개 이상 이어진 것만 전화번호로 본다 (「2026-11-29」 같은 날짜는 8개라 남긴다).
    .replace(/\+?\d[\d\s-]{7,}\d/g, (match) => (match.replace(/\D/g, "").length >= 9 ? "(연락처)" : match))
    .replace(/https?:\/\/\S+/g, "(주소)")
    .trim()
    .slice(0, MEMORY_MAX_CHARS);
}

/** 이 사람과 이 캐릭터의 지난 대화 요약. 없거나 읽지 못하면 "" */
export async function readMateMemory(mateId: string): Promise<string> {
  if (!isSupabaseConfigured()) return "";
  try {
    const supabase = await createUserClient();
    if (!(await getUserId(supabase))) return "";
    const { data, error } = await supabase
      .from("mate_memories")
      .select("summary")
      .eq("mate_id", mateId)
      .maybeSingle();
    if (error) {
      console.warn("[memory] 읽기 실패:", error.message);
      return "";
    }
    return data?.summary ?? "";
  } catch (error) {
    console.warn("[memory] 읽기 실패:", error instanceof Error ? error.message : error);
    return "";
  }
}
