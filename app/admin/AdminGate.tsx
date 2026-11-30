import Link from "next/link";
import type { AdminState } from "@/lib/admin";
import { loginIdFromEmail } from "@/lib/login-id";
import { PRIMARY_BUTTON } from "@/lib/ui";
import SignOutButton from "./SignOutButton";

/** 관리자가 아니면 보여 주는 안내 (관리자 화면의 내용은 보여 주지 않는다) */
export default function AdminGate({ state }: { state: AdminState }) {
  if (state.kind === "no-supabase") {
    return (
      <p className="mt-6 rounded-2xl bg-gold-50 px-5 py-4 text-base text-gold-800">
        저장소(Supabase)가 아직 연결되지 않아 관리자 화면을 쓸 수 없어요. docs/SUPABASE-SETUP.md를 따라 설정해 주세요.
      </p>
    );
  }
  if (state.kind === "not-admin") {
    return (
      <div className="mt-6 flex flex-col gap-4">
        <p className="rounded-2xl bg-gold-50 px-5 py-4 text-base text-gold-800">
          {loginIdFromEmail(state.email) ?? "이 계정"}은 관리자가 아니에요. 관리자 아이디로 다시 로그인해 주세요. (대시보드에서 admins 표에
          넣었는지도 확인해 주세요.)
        </p>
        <SignOutButton />
      </div>
    );
  }
  return (
    <div className="mt-6 flex flex-col gap-4">
      <p className="rounded-2xl bg-brand-50 px-5 py-4 text-base text-slate-700">관리자 계정으로 로그인해야 쓸 수 있어요.</p>
      <Link href="/login?next=/admin" className={PRIMARY_BUTTON}>
        관리자 아이디로 로그인
      </Link>
    </div>
  );
}
