import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getItem } from "@/lib/content";
import { rubyFromReading } from "@/lib/furigana";
import { HELP_LINES } from "@/lib/survival";
import { BACK_LINK, SECONDARY_BUTTON } from "@/lib/ui";
import FieldCards, { type FieldSection } from "./FieldCards";

export const metadata: Metadata = { title: "현장 카드 | 니혼고 토크" };

// 전도 현장 카드 (2026-12-01 관리자: 실제 전도 나가기 전에 볼 한 장 요약).
// 첫 마디 → 발표 부탁 → 초대 → 라인 교환 문장을 챕터 카드에서 모아 큰 글씨로 보여 주고, 누르면 들려준다.
// 문장은 관리자 화면에서 고친 챕터 카드를 그대로 읽는다 (여기서 새로 만들지 않는다).

const SECTIONS: { title: string; note: string; ids: string[]; callOut?: string }[] = [
  {
    title: "① 말 걸기",
    note: "처음에는 늘 「あの、すみません」으로",
    ids: ["mission-evangelism-s1", "mission-evangelism-s2", "mission-evangelism-s3", "mission-evangelism-s4", "mission-evangelism-s6"],
    callOut: "mission-evangelism-s1",
  },
  { title: "바쁘다고 하면", note: "웃으며 인사하고 다음 사람에게", ids: ["mission-evangelism-s5"] },
  {
    title: "② 발표 뒤 초대",
    note: "어땠는지 묻고, 교회와 한국 문화 체험을 소개해요",
    ids: [
      "mission-passover-s1",
      "mission-passover-s5",
      "mission-passover-s6",
      "mission-passover-s7",
      "mission-passover-s8",
      "mission-passover-s9",
      "mission-passover-s10",
    ],
  },
  { title: "③ 시간이 없다고 하면", note: "라인을 교환하고 다음에 만나요", ids: ["mission-contact-s1", "mission-contact-s2", "mission-contact-s3", "mission-contact-s5"] },
];

const CALL_OUT = { ja: "あの、すみません。", reading: "あの、すみません。", pron: "아노, 스미마셍.", ko: "저기, 실례합니다." };

async function load(): Promise<FieldSection[]> {
  const sections: FieldSection[] = [];
  for (const section of SECTIONS) {
    const lines = [];
    for (const id of section.ids) {
      const item = await getItem(id);
      if (!item) continue;
      const call = section.callOut === id && !item.ja.startsWith(CALL_OUT.ja);
      const ja = call ? CALL_OUT.ja + item.ja : item.ja;
      const reading = call ? CALL_OUT.reading + item.reading : item.reading;
      lines.push({
        ja,
        ruby: await rubyFromReading(ja, reading),
        pron: call ? `${CALL_OUT.pron} ${item.pron_ko}` : item.pron_ko,
        ko: call ? `${CALL_OUT.ko} ${item.meaning_ko}` : item.meaning_ko,
      });
    }
    if (lines.length) sections.push({ title: section.title, note: section.note, lines });
  }
  sections.push({
    title: "못 알아들었을 때",
    note: "언제든 이 말로 다시 부탁해요",
    lines: HELP_LINES.map((l) => ({ ja: l.ja, ruby: l.display.ruby, pron: l.display.pron, ko: l.ko })),
  });
  return sections;
}

export default function FieldCardsPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Link href="/trip" prefetch className={BACK_LINK}>
        ← 전도 거리
      </Link>
      <h1 className="mt-1 text-3xl font-bold">현장 카드</h1>
      <p className="mt-1 text-base text-slate-600">전도 나가기 전에 한 번 읽어 봐요. 문장을 누르면 들려줘요.</p>
      {/* 거절 표현 듣기 퀴즈 (2026-12-01) */}
      <Link href="/trip/quiz" prefetch className={`mt-4 ${SECONDARY_BUTTON}`}>
        거절 표현 듣기 퀴즈
      </Link>
      {/* 상황별 대답 (2026-12-04): 일본 사람이 자주 하는 말과 그때 쓸 대답 */}
      <Link href="/trip/answers" prefetch className={`mt-3 ${SECONDARY_BUTTON}`}>
        상황별 대답 모음
      </Link>
      {/* 카드와 후리가나를 읽는 부분은 Suspense 안에 (배포 빌드의 미리 만들기) */}
      <Suspense fallback={<p className="mt-10 text-center text-base text-slate-600">불러오는 중…</p>}>
        <Cards />
      </Suspense>
    </main>
  );
}

async function Cards() {
  return <FieldCards sections={await load()} />;
}
