import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { BACK_LINK } from "@/lib/ui";

export const metadata: Metadata = { title: "관리자 로그인 | 니혼고 토크" };

// 관리자 로그인 (Step 6, 2026-11-30). Step 7(2026-12-01)부터 관리자도 회원처럼 아이디로 로그인한다 (/login).
// 예전 주소로 들어오면: 로그인하지 않았으면 proxy.ts가 로그인 화면으로 보내고, 로그인했으면 관리자 화면으로 간다.
export default function AdminLoginPage() {
  if (isSupabaseConfigured()) redirect("/admin");
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-12">
      <Link href="/admin" className={BACK_LINK}>
        ← 관리자 화면
      </Link>
      <h1 className="mt-1 text-3xl font-bold">관리자 로그인</h1>
      <p className="mt-6 rounded-2xl bg-gold-50 px-5 py-4 text-base text-gold-800">
        저장소(Supabase)가 아직 연결되지 않아 로그인할 수 없어요.
      </p>
    </main>
  );
}
