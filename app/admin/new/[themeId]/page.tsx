import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAdminState, isPreviewMode, readAdminContent } from "@/lib/admin";
import AdminGate from "../../AdminGate";
import ChapterEditor from "../../ChapterEditor";

export const metadata: Metadata = { title: "새 챕터 | 관리자" };

// 새 챕터 만들기 (Step 6). [저장]을 누르기 전에는 아무것도 만들어지지 않는다.
export default function AdminNewChapterPage({ params }: PageProps<"/admin/new/[themeId]">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4">
      <Suspense fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}>
        <NewContent params={params} />
      </Suspense>
    </main>
  );
}

async function NewContent({ params }: Pick<PageProps<"/admin/new/[themeId]">, "params">) {
  const { themeId } = await params;
  const state = await getAdminState();
  if (state.kind !== "admin" && !isPreviewMode(state)) return <AdminGate state={state} />;

  const content = await readAdminContent(state);
  const theme = content.themes.find((t) => t.id === themeId);
  if (!theme) notFound();
  const lastOrder = Math.max(0, ...content.chapters.filter((c) => c.theme_id === theme.id).map((c) => c.sort_order));
  // 챕터 id는 테마 이름 + 무작위 8글자 (사용자 화면 주소에 쓰인다)
  const id = `${theme.id}-${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`;
  return (
    <ChapterEditor
      mode={state.kind === "admin" ? "admin" : "preview"}
      isNew
      themeTitle={theme.title}
      chapter={{ id, theme_id: theme.id, title: "", description: "", sort_order: lastOrder + 1, ai_locked: false }}
      items={[]}
      scenario={null}
    />
  );
}
