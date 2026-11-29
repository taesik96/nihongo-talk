import type { Metadata } from "next";
import WordsClient from "./WordsClient";

export const metadata: Metadata = { title: "단어장 | 니혼고 토크" };

// 단어장 탭 (2026-11-29 관리자 결정). 담은 말은 Supabase words 표에 저장하고 이 휴대폰에도 둔다 (Step 5, lib/wordbook.ts).
export default function WordsPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-8 pb-8">
      <p className="text-base font-bold tracking-wide text-brand-600">단어장</p>
      <h1 className="mt-1 text-3xl font-bold">외울 말 모음</h1>
      <p className="mt-2 text-base text-slate-600">★를 눌러 담은 단어와 문장을 카드로 외워요.</p>
      <WordsClient />
    </main>
  );
}
