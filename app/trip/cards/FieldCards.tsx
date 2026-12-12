"use client";

import JaRuby from "@/components/JaRuby";
import type { RubySegment } from "@/lib/ruby";
import { speakJa, useJapaneseVoice } from "@/lib/speech";
import { CARD, FOCUS_RING, PRESS } from "@/lib/ui";

export type FieldLine = { ja: string; ruby: RubySegment[]; pron: string; ko: string };
export type FieldSection = { title: string; note: string; lines: FieldLine[] };

/** 현장 카드: 문장을 크게. 카드 전체를 누르면 들려준다 (작은 버튼을 찾지 않아도 되게) */
export default function FieldCards({ sections }: { sections: FieldSection[] }) {
  const voice = useJapaneseVoice();
  return (
    <>
      {voice === "none" && (
        <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
          이 기기에는 일본어 읽어 주기 음성이 없어서 소리를 들려 드릴 수 없어요. 글자를 보고 읽어 주세요.
        </p>
      )}
      {sections.map((section) => (
        <section key={section.title} className="mt-7">
          <h2 className="text-2xl font-bold">{section.title}</h2>
          <p className="text-base text-slate-600">{section.note}</p>
          <ul className="mt-3 flex flex-col gap-3">
            {section.lines.map((line) => (
              <li key={line.ja}>
                <button
                  type="button"
                  disabled={voice !== "ok"}
                  onClick={() => speakJa(line.ja, line.ruby)}
                  className={`flex w-full items-start gap-3 ${CARD} px-5 py-4 text-left ${PRESS} active:bg-brand-50 disabled:active:scale-100 ${FOCUS_RING}`}
                >
                  <span className="min-w-0 flex-1">
                    <span lang="ja" className="block text-[1.4rem] leading-snug font-bold">
                      <JaRuby segments={line.ruby} />
                    </span>
                    <span className="mt-1 block text-base text-brand-800">{line.pron}</span>
                    <span className="block text-base text-slate-600">{line.ko}</span>
                  </span>
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-1 size-7 shrink-0 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5 6 9H3v6h3l5 4V5Z" strokeLinejoin="round" />
                    <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" strokeLinecap="round" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
