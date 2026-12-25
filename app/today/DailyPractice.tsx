"use client";

import Link from "next/link";
import { useState } from "react";
import { useCardAutoplay } from "@/components/AutoplaySwitch";
import SpeakPractice from "@/app/chapters/[chapterId]/speak/SpeakPractice";
import { markDailyMastered } from "@/lib/daily-sentence";
import { gain } from "@/lib/heaven";
import type { ItemView } from "@/lib/ruby";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

// 오늘의 한 문장 연습: 바인더 연습과 같은 두 번 읽기(SpeakPractice binder 모드, 그림 없음, 저절로 듣기).
// ②까지 통과하면 마스터: 이 기기에 적고 처음 마스터한 문장이면 +50 (heaven daily).

export default function DailyPractice({ item }: { item: ItemView }) {
  const [autoplay] = useCardAutoplay();
  const [result, setResult] = useState<"mastered" | "again" | null>(null);
  const [round, setRound] = useState(0);

  function finish(passed: string[]) {
    if (passed.includes(`${item.id}#1`)) {
      if (markDailyMastered(item.id)) gain("daily");
      setResult("mastered");
    } else {
      setResult("again");
    }
  }

  return (
    <SpeakPractice
      key={round}
      chapterId={item.chapter_id}
      items={[item]}
      backHref="/"
      binder={{ figures: [null], lastLabel: "마스터하기", autoplay, skipSecond: false }}
      onFinished={finish}
      finishedTitle={result === "mastered" ? "오늘의 문장을 마스터했어요! 🎉" : "② 발음 없이 말하기까지 통과하면 마스터예요"}
      finishedActions={
        result === "mastered" ? (
          <Link href="/" prefetch className={`w-full ${PRIMARY_BUTTON}`}>
            HOME으로
          </Link>
        ) : (
          <>
            <Link href="/" prefetch className={SECONDARY_BUTTON}>
              HOME으로
            </Link>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setRound((n) => n + 1);
              }}
              className={PRIMARY_BUTTON}
            >
              다시 해 보기
            </button>
          </>
        )
      }
    />
  );
}
