import type { Metadata } from "next";
import Link from "next/link";
import { BACK_LINK } from "@/lib/ui";
import ReviewClient from "./ReviewClient";

export const metadata: Metadata = { title: "카드로 외우기 | 니혼고 토크" };

// 단어장 카드로 외우기 (2026-11-29). 아래 탭 없이 화면 아래에 버튼 띠를 둔다.
export default function ReviewPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-4">
      <Link href="/words" prefetch className={BACK_LINK}>
        ← 단어장
      </Link>
      <h1 className="mt-1 text-3xl font-bold">카드로 외우기</h1>
      <ReviewClient />
    </main>
  );
}
