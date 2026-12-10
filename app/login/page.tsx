import type { Metadata } from "next";
import { Suspense } from "react";
import InAppBrowserNotice from "@/components/InAppBrowserNotice";
import FontSizePicker from "@/components/settings/FontSizePicker";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "로그인 | 니혼고 토크" };

// 로그인 (Step 7, 2026-12-01 관리자 결정): 아이디와 비밀번호만. 처음이면 가입 화면으로.
export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-6 pb-12">
      {/* 가입 전에도 글씨를 키울 수 있게 맨 위에 둔다 (2026-12-11 관리자 QA) */}
      <section aria-label="글자 크기" className="mb-6">
        <p className="mb-2 text-base font-semibold text-slate-700">글씨가 작으면 눌러서 키워요</p>
        <FontSizePicker compact />
      </section>
      <InAppBrowserNotice className="mb-6" />
      <p className="text-base font-bold tracking-wide text-brand-600">니혼고 토크</p>
      <h1 className="mt-1 text-3xl font-bold">로그인</h1>
      <p className="mt-2 text-base text-slate-700">한국 사람을 위한 일본어 회화 연습 앱이에요. 듣고, 따라 말하고, AI와 대화해요.</p>
      {isSupabaseConfigured() ? (
        // 돌아갈 주소(?next=)를 읽는 부분은 Suspense 안에 둔다
        <Suspense fallback={<p className="mt-8 text-base text-slate-600">불러오는 중…</p>}>
          <LoginForm />
        </Suspense>
      ) : (
        <p className="mt-6 rounded-2xl bg-gold-50 px-5 py-4 text-base text-gold-800">
          저장소(Supabase)가 아직 연결되지 않아 로그인할 수 없어요. 지금은 로그인 없이 쓸 수 있어요.
        </p>
      )}
    </main>
  );
}
