import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { rubyFromReading } from "@/lib/furigana";
import { RESPONSE_BANK } from "@/lib/response-bank";
import { BACK_LINK } from "@/lib/ui";
import FieldCards, { type FieldSection } from "../cards/FieldCards";

export const metadata: Metadata = { title: "상황별 대답 | 니혼고 토크" };

// 상황별 대응 문장 (2026-12-04 관리자): 일본 사람이 자주 하는 말과 그때 쓸 짧은 대답 (lib/response-bank.ts).
// 같은 문장을 AI 대화 힌트에도 "확인된 대답"으로 쓴다.

async function load(): Promise<FieldSection[]> {
  const sections: FieldSection[] = [];
  for (const s of RESPONSE_BANK) {
    const lines = [];
    for (const a of s.answers) lines.push({ ja: a.ja, ruby: await rubyFromReading(a.ja, a.reading), pron: a.pron, ko: a.ko });
    sections.push({ title: s.title, note: s.they ? `상대: 「${s.they.ja}」 ${s.they.ko}` : "내가 먼저 하는 말", lines });
  }
  return sections;
}

export default function AnswersPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Link href="/trip/cards" prefetch className={BACK_LINK}>
        ← 현장 카드
      </Link>
      <h1 className="mt-1 text-3xl font-bold">상황별 대답</h1>
      <p className="mt-1 text-base text-slate-600">
        일본 사람이 이렇게 말하면 이렇게 대답해요. 문장을 누르면 들려줘요. AI 대화 힌트에도 이 문장이 먼저 나와요.
      </p>
      <Suspense fallback={<p className="mt-10 text-center text-base text-slate-600">불러오는 중…</p>}>
        <Answers />
      </Suspense>
    </main>
  );
}

async function Answers() {
  return <FieldCards sections={await load()} />;
}
