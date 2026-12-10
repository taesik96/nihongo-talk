import type { Metadata } from "next";
import Link from "next/link";
import { getMates } from "@/lib/content";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { CARD_LINK } from "@/lib/ui";
import MateMemories from "./MateMemories";
import MyAccount from "./MyAccount";
import MySettings from "./MySettings";

export const metadata: Metadata = { title: "MY | 니혼고 토크" };

// MY 탭: 보기 설정, MATE 대화 기억(Step 5), 내 계정(Step 7: 아이디·비밀번호 바꾸기·로그아웃)을 모은다. 내 기록(Step 8, /my/records).
export default async function MyPage() {
  const mates = (await getMates()).map((m) => ({ id: m.id, name_ko: m.name_ko }));
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-8 pb-8">
      <p className="text-base font-bold tracking-wide text-brand-600">MY</p>
      <h1 className="mt-1 text-3xl font-bold">내 설정</h1>
      <p className="mt-2 text-base text-slate-600">보기 설정은 이 휴대폰에만 기억해요.</p>
      {isSupabaseConfigured() && (
        <Link href="/my/records" prefetch className={`mt-6 ${CARD_LINK}`}>
          <span className="text-xl font-bold">내 기록</span>
          <span className="mt-1 text-base text-slate-600">말하기 일치율, 혼자 말한 비율, 대화 리포트, 챕터 진도</span>
        </Link>
      )}
      {/* 단어장은 아래 탭에서 MY 안으로 옮겼다 (2026-11-30, 전도 탭을 더하면서) */}
      {/* 처음 안내 (2026-12-11): 처음 로그인 때 한 번 나오고, 여기서 다시 볼 수 있다 */}
      <Link href="/welcome?next=/my" className={`mt-4 ${CARD_LINK}`}>
        <span className="text-xl font-bold">처음 안내 다시 보기</span>
        <span className="mt-1 text-base text-slate-600">글자 크기, 소리, 마이크 확인, 메뉴 소개</span>
      </Link>
      <Link href="/words" prefetch className={`mt-4 ${CARD_LINK}`}>
        <span className="text-xl font-bold">단어장</span>
        <span className="mt-1 text-base text-slate-600">★로 담은 말, 천국의 집에서 산 아이템 이름</span>
      </Link>
      <MySettings />
      {isSupabaseConfigured() && <MateMemories mates={mates} />}
      {isSupabaseConfigured() && <MyAccount />}
    </main>
  );
}
