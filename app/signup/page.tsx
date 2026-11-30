import type { Metadata } from "next";
import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import SignupForm from "./SignupForm";

export const metadata: Metadata = { title: "가입하기 | 니혼고 토크" };

// 가입 (Step 7, 2026-12-01 관리자 결정): 가입 코드, 아이디, 닉네임, 비밀번호. 실명·이메일·전화번호는 받지 않는다.
// 가입 코드는 DB가 확인한다 (docs/sql/004_members.sql).
export default function SignupPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-10 pb-12">
      <p className="text-base font-bold tracking-wide text-brand-600">니혼고 토크</p>
      <h1 className="mt-1 text-3xl font-bold">가입하기</h1>
      {isSupabaseConfigured() ? (
        <Suspense fallback={<p className="mt-8 text-base text-slate-600">불러오는 중…</p>}>
          <SignupForm />
        </Suspense>
      ) : (
        <p className="mt-6 rounded-2xl bg-gold-50 px-5 py-4 text-base text-gold-800">
          저장소(Supabase)가 아직 연결되지 않아 가입할 수 없어요. 지금은 가입 없이 쓸 수 있어요.
        </p>
      )}
    </main>
  );
}
