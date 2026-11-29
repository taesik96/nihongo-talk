import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import TalkClient from "@/app/chapters/[chapterId]/talk/TalkClient";
import { getMate, getMates } from "@/lib/content";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { MATE_TONE_CLASS } from "@/lib/mates";

// MATE 자유 대화 화면 (2026-11-29). 챕터 AI 대화 화면(TalkClient)을 그대로 쓰고,
// 상황극 대신 캐릭터 설정으로 말한다 (서버가 getTalkSetup으로 채운다). 목표·장면이 없어서 진행 막대는 숨는다.

export async function generateStaticParams() {
  const mates = await getMates();
  return mates.map((mate) => ({ mateId: mate.id }));
}

export async function generateMetadata({ params }: PageProps<"/mate/[mateId]">): Promise<Metadata> {
  const { mateId } = await params;
  const mate = await getMate(mateId);
  return { title: mate ? `${mate.name_ko}와 대화 | 니혼고 토크` : "니혼고 토크" };
}

export default function MateTalkPage({ params }: PageProps<"/mate/[mateId]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-0">
      <Suspense fallback={<p className="mt-16 text-center text-base text-slate-600">불러오는 중…</p>}>
        <MateTalk params={params} />
      </Suspense>
    </main>
  );
}

async function MateTalk({ params }: Pick<PageProps<"/mate/[mateId]">, "params">) {
  const { mateId } = await params;
  const mate = await getMate(mateId);
  if (!mate) notFound();

  return (
    <TalkClient
      chapterId={mate.id}
      // .env.local에 OPENAI_API_KEY가 있으면 서버 음성 인식(한국어·일본어 섞어 말하기)을 쓴다. 키 값은 넘기지 않는다.
      serverStt={Boolean(process.env.OPENAI_API_KEY)}
      chapterTitle={`${mate.name_ko}와 자유 대화`}
      backHref="/mate"
      backLabel="MATE"
      scenario={{
        description_ko: mate.profile_ko,
        learner_role: "나 (일본어를 배우는 사람)",
        ai_role: `${mate.name_ko} · ${mate.speech_ko}`,
        first_speaker: "ai",
        has_reactions: false,
        steps_total: 0,
      }}
      opening={null}
      aiBadge={{ letter: mate.letter, className: MATE_TONE_CLASS[mate.tone] }}
      mateId={mate.id}
      // Supabase가 연결되어 있으면 대화 기억(요약)을 저장한다 (Step 5).
      memoryEnabled={isSupabaseConfigured()}
    />
  );
}
