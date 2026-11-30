import type { Metadata } from "next";
import Link from "next/link";
import { BACK_LINK } from "@/lib/ui";
import HeavenDecorate from "./HeavenDecorate";

export const metadata: Metadata = { title: "천국의 집 꾸미기 | 니혼고 토크" };

// 천국의 집 꾸미기·펫 고르기 (Step 10 데모, 2026-11-30). 데모라서 이 기기에만 저장한다.
export default function HeavenPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Link href="/" prefetch className={BACK_LINK}>
        ← HOME
      </Link>
      <h1 className="mt-1 text-3xl font-bold">천국의 집 꾸미기</h1>
      <HeavenDecorate />
    </main>
  );
}
