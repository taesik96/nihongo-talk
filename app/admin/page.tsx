import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getAdminState, isPreviewMode, readAdminContent } from "@/lib/admin";
import { loginIdFromEmail } from "@/lib/login-id";
import { BACK_LINK, CARD, CARD_LINK, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";
import AdminGate from "./AdminGate";
import MembersPanel, { InvitePanel } from "./MembersPanel";
import SignOutButton from "./SignOutButton";

export const metadata: Metadata = { title: "관리자 | 니혼고 토크" };

// 관리자 화면 첫 페이지 (Step 6, 2026-11-30): 테마별 챕터 목록. 챕터를 눌러 고치고, [새 챕터]로 만든다.
// Step 7 (2026-12-01): 가입 코드와 회원 목록(비밀번호 새로 정하기). 2026-12-26부터 초대 링크는 맨 위, 회원 목록은 맨 아래.
export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-12">
      <Link href="/my" className={BACK_LINK}>
        ← 앱으로 돌아가기
      </Link>
      <h1 className="mt-1 text-3xl font-bold">관리자 화면</h1>
      {/* 로그인 쿠키를 읽는 부분은 Suspense 안에 둔다 */}
      <Suspense fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}>
        <AdminHome />
      </Suspense>
    </main>
  );
}

async function AdminHome() {
  const state = await getAdminState();
  if (state.kind !== "admin" && !isPreviewMode(state)) return <AdminGate state={state} />;

  const content = await readAdminContent(state);
  return (
    <>
      {state.kind === "admin" ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-base text-slate-600">{loginIdFromEmail(state.email) ?? "관리자"}로 로그인했어요.</p>
          <SignOutButton />
        </div>
      ) : (
        <PreviewNotice />
      )}

      {/* 초대 링크는 맨 위 (2026-12-26 관리자: 맨 아래에 있어서 안 보였다). MY의 관리자 카드가 #invite로 바로 온다 */}
      {state.kind === "admin" && <InvitePanel />}

      <p className="mt-8 rounded-2xl bg-brand-50 px-5 py-4 text-base text-slate-700">
        챕터를 눌러 카드와 상황극을 고쳐요. <b>[저장]을 누르기 전에는 사용자 화면이 바뀌지 않아요.</b>
      </p>

      {content.themes.map((theme) => {
        const chapters = content.chapters.filter((c) => c.theme_id === theme.id);
        return (
          <section key={theme.id} className="mt-10">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">{theme.title}</h2>
              <Link href={`/admin/new/${theme.id}`} className={SECONDARY_BUTTON}>
                + 새 챕터
              </Link>
            </div>
            <ul className="mt-4 flex flex-col gap-3">
              {chapters.map((chapter) => {
                const items = content.items.filter((i) => i.chapter_id === chapter.id);
                const words = items.filter((i) => i.kind === "word").length;
                const hasScenario = content.scenarios.some((s) => s.chapter_id === chapter.id);
                return (
                  <li key={chapter.id}>
                    <Link href={`/admin/chapters/${chapter.id}`} className={CARD_LINK}>
                      <span className="flex flex-wrap items-center gap-2 text-xl font-bold">
                        {chapter.title}
                        {chapter.ai_locked && (
                          <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-base font-semibold text-gold-800">
                            잠금
                          </span>
                        )}
                      </span>
                      <span className="mt-1 text-base text-slate-600">
                        단어 {words} · 문장 {items.length - words} · {hasScenario ? "상황극 있음" : "상황극 없음"}
                      </span>
                    </Link>
                  </li>
                );
              })}
              {chapters.length === 0 && <li className={`${CARD} px-5 py-4 text-base text-slate-600`}>챕터가 없어요.</li>}
            </ul>
          </section>
        );
      })}
      {/* 회원 목록 (Step 7). 저장소가 연결되어 있을 때만 */}
      {state.kind === "admin" && <MembersPanel />}

      <Link href="/lab" className={`${PRIMARY_BUTTON} mt-12`}>
        초안 프롬프트 시험하기 (/lab)
      </Link>
    </>
  );
}

function PreviewNotice() {
  return (
    <p className="mt-4 rounded-2xl bg-gold-50 px-5 py-4 text-base text-gold-800">
      <b>미리 보기 모드</b>예요. Supabase가 아직 연결되지 않아서 샘플 데이터를 보여 주고, 저장은 되지 않아요. AI 초안과 읽기
      채우기는 시험해 볼 수 있어요 (개발 서버에서만).
    </p>
  );
}
