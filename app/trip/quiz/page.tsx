import type { Metadata } from "next";
import Link from "next/link";
import { rubyFromReading } from "@/lib/furigana";
import { REFUSALS } from "@/lib/refusals";
import { BACK_LINK } from "@/lib/ui";
import QuizClient from "./QuizClient";

export const metadata: Metadata = { title: "거절 표현 듣기 퀴즈 | 니혼고 토크" };

// 거절 표현 듣기 퀴즈 (2026-12-01 관리자): 일본어를 듣고 뜻을 3개 중에서 고른다. 받아들이는 말도 섞여 있다.
export default async function RefusalQuizPage() {
  const lines = await Promise.all(REFUSALS.map(async (line) => ({ ...line, ruby: await rubyFromReading(line.ja, line.reading) })));
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-4 pb-4">
      <Link href="/trip/cards" prefetch className={BACK_LINK}>
        ← 현장 카드
      </Link>
      <h1 className="mt-1 text-3xl font-bold">거절 표현 듣기</h1>
      <QuizClient lines={lines} />
    </main>
  );
}
