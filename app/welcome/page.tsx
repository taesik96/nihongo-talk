import type { Metadata } from "next";
import { Suspense } from "react";
import WelcomeClient from "./WelcomeClient";

export const metadata: Metadata = { title: "처음 안내 | 니혼고 토크" };

// 처음 안내 (2026-12-11 관리자: "처음 로그인때만 튜토리얼"): 글자 크기 → 소리 → 마이크 → 앱 소개.
// 처음 로그인한 회원은 proxy.ts가 여기로 보낸다. MY의 [처음 안내 다시 보기]로도 연다.
export default function WelcomePage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-6 pb-8">
      {/* 돌아갈 주소(?next=)를 읽는 부분은 Suspense 안에 둔다 */}
      <Suspense fallback={<p className="mt-8 text-base text-slate-600">불러오는 중…</p>}>
        <WelcomeClient />
      </Suspense>
    </main>
  );
}
