import type { Metadata } from "next";
import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { BACK_LINK } from "@/lib/ui";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "관리자 로그인 | 니혼고 토크" };

// 관리자 로그인 (Step 6, 2026-11-30): Supabase 대시보드에서 직접 만든 이메일·비밀번호 계정.
// 일반 사용자 가입은 Step 7에서 따로 만든다.
export default function AdminLoginPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-12">
      <Link href="/admin" className={BACK_LINK}>
        ← 관리자 화면
      </Link>
      <h1 className="mt-1 text-3xl font-bold">관리자 로그인</h1>
      {isSupabaseConfigured() ? (
        <LoginForm />
      ) : (
        <p className="mt-6 rounded-2xl bg-gold-50 px-5 py-4 text-base text-gold-800">
          저장소(Supabase)가 아직 연결되지 않아 로그인할 수 없어요.
        </p>
      )}
    </main>
  );
}
