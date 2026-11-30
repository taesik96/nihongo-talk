import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAdminState, isPreviewMode, readAdminContent } from "@/lib/admin";
import AdminGate from "../../AdminGate";
import ChapterEditor from "../../ChapterEditor";

export const metadata: Metadata = { title: "챕터 고치기 | 관리자" };

// 챕터 고치기 (Step 6). 지금 DB 값을 캐시 없이 읽어 편집 화면에 넘긴다.
export default function AdminChapterPage({ params }: PageProps<"/admin/chapters/[chapterId]">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4">
      <Suspense fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}>
        <EditorContent params={params} />
      </Suspense>
    </main>
  );
}

async function EditorContent({ params }: Pick<PageProps<"/admin/chapters/[chapterId]">, "params">) {
  const { chapterId } = await params;
  const state = await getAdminState();
  if (state.kind !== "admin" && !isPreviewMode(state)) return <AdminGate state={state} />;

  const content = await readAdminContent(state);
  const chapter = content.chapters.find((c) => c.id === chapterId);
  if (!chapter) notFound();
  const theme = content.themes.find((t) => t.id === chapter.theme_id);
  return (
    <ChapterEditor
      mode={state.kind === "admin" ? "admin" : "preview"}
      isNew={false}
      themeTitle={theme?.title ?? ""}
      chapter={chapter}
      items={content.items.filter((i) => i.chapter_id === chapter.id)}
      scenario={content.scenarios.find((s) => s.chapter_id === chapter.id) ?? null}
    />
  );
}
