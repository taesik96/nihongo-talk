import type { Metadata } from "next";
import Link from "next/link";
import { BACK_LINK } from "@/lib/ui";
import RetryClient from "./RetryClient";

export const metadata: Metadata = { title: "다시 말해 보기 | 니혼고 토크" };

// 틀린 문장 다시 말하기 (2026-12-01 관리자): AI 대화·발표에서 고친 문장을 하나씩 듣고 다시 말한다.
// 맞게 말하면 목록에서 빠진다. 문장은 계정에 저장되어 있다 (docs/sql/005_retry.sql). 음성은 저장하지 않는다.
export default function RetryPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-4 pb-0">
      <Link href="/" prefetch className={BACK_LINK}>
        ← HOME
      </Link>
      <h1 className="mt-1 text-3xl font-bold">다시 말해 보기</h1>
      <p className="mt-1 text-base text-slate-600">전에 고친 문장이에요. 듣고 다시 말해 봐요.</p>
      <RetryClient />
    </main>
  );
}
