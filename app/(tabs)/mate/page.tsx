import type { Metadata } from "next";
import Link from "next/link";
import { getMates } from "@/lib/content";
import { MATE_TONE_CLASS } from "@/lib/mates";
import { CARD_LINK } from "@/lib/ui";

// MATE 탭: 캐릭터와 주제 없이 자유롭게 이야기한다 (2026-11-29 관리자 결정, 맥스AI MATE를 본뜸).
// 대화 내용은 저장하지 않는다. 지난 대화를 기억하는 기능은 저장소가 생긴 뒤에 한다.

export const metadata: Metadata = { title: "MATE 자유 대화 | 니혼고 토크" };

export default async function MatePage() {
  const mates = await getMates();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-8 pb-8">
      <p className="text-base font-bold tracking-wide text-brand-600">MATE</p>
      <h1 className="mt-1 text-3xl font-bold">자유 대화</h1>
      <p className="mt-2 text-base text-slate-600">일본인 친구와 하고 싶은 이야기를 마음껏 해 보세요.</p>

      <ul className="mt-6 flex flex-col gap-4">
        {mates.map((mate) => (
          <li key={mate.id}>
            <Link href={`/mate/${mate.id}`} prefetch className={`${CARD_LINK} !flex-row !justify-start gap-4`}>
              <span
                aria-hidden="true"
                lang="ja"
                className={`flex size-16 shrink-0 items-center justify-center rounded-full text-2xl font-bold ${MATE_TONE_CLASS[mate.tone]}`}
              >
                {mate.letter}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-xl font-bold">{mate.name_ko}</span>
                  <span lang="ja" className="text-base text-slate-600">
                    {mate.name_ja}
                  </span>
                </span>
                <span className="mt-1 text-base text-slate-700">{mate.profile_ko}</span>
                <span className="mt-2 flex flex-wrap gap-2">
                  <span className="rounded-full bg-brand-100 px-3 py-0.5 text-base font-semibold text-brand-800">
                    {mate.speech_ko}
                  </span>
                  <span className="rounded-full bg-gold-100 px-3 py-0.5 text-base font-semibold text-gold-800">
                    {mate.level_ko}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
