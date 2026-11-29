import type { Metadata } from "next";
import { getMates } from "@/lib/content";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import MateMemories from "./MateMemories";
import MySettings from "./MySettings";

export const metadata: Metadata = { title: "MY | 니혼고 토크" };

// MY 탭: 보기 설정과 MATE 대화 기억(Step 5)을 모은다. 가입·내 기록은 Step 7·8에서 더한다.
export default async function MyPage() {
  const mates = (await getMates()).map((m) => ({ id: m.id, name_ko: m.name_ko }));
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-8 pb-8">
      <p className="text-base font-bold tracking-wide text-brand-600">MY</p>
      <h1 className="mt-1 text-3xl font-bold">내 설정</h1>
      <p className="mt-2 text-base text-slate-600">보기 설정은 이 휴대폰에만 기억해요.</p>
      <MySettings />
      {isSupabaseConfigured() && <MateMemories mates={mates} />}
    </main>
  );
}
