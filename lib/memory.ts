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

export type MateMemory = { summary: string; updatedAt: string };

/** 이 사람과 이 캐릭터의 지난 대화 요약. 없거나 읽지 못하면 null */
export async function readMateMemory(mateId: string): Promise<MateMemory | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createUserClient();
    if (!(await getUserId(supabase))) return null;
    const { data, error } = await supabase
      .from("mate_memories")
      .select("summary, updated_at")
      .eq("mate_id", mateId)
      .maybeSingle();
    if (error) {
      console.warn("[memory] 읽기 실패:", error.message);
      return null;
    }
    return data?.summary ? { summary: data.summary, updatedAt: data.updated_at } : null;
  } catch (error) {
    console.warn("[memory] 읽기 실패:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** 한국 날짜 (YYYY-MM-DD) */
function koreaDay(time: number): string {
  return new Date(time + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * 튜터에게 보낼 기억: 맨 위에 "언제 나눈 이야기인지"를 붙인다 (2026-11-30).
 * 메모의 "다음 주 여행" 같은 말을 몇 달 뒤에도 "다음 주"로 묻지 않게.
 */
export function memoryForTutor(memory: MateMemory | null, now = Date.now()): string {
  if (!memory) return "";
  const then = Date.parse(memory.updatedAt);
  if (!Number.isFinite(then)) return memory.summary;
  const days = Math.round((Date.parse(koreaDay(now)) - Date.parse(koreaDay(then))) / 86_400_000);
  // 날짜 계산은 AI가 자주 틀려서(2026-11-30 시험: 30일 뒤에 "다음 주 여행 준비는?") 여기서 풀어서 적는다.
  const note =
    days <= 1
      ? `${days <= 0 ? "오늘" : "어제"}. 오랜만이 아니니 「久しぶり」라고 하지 않는다. 메모 속 "다음 주" 일은 아직 오지 않았다`
      : days < 7
        ? `${days}일 전. 메모 속 "내일" 일은 지났고, "다음 주" 일은 아직 오지 않았다`
        : `${days}일 전. 오랜만이다. 메모 속 "내일"·"다음 주"·"예정" 일은 이미 지났으니 「準備はどう？」가 아니라 「どうだった？」로 묻는다`;
  return `(지난 대화: ${note})\n${memory.summary}`;
}
