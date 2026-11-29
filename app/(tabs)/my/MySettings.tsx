"use client";

import { useEffect } from "react";
import { FONT_SIZES, FONT_SIZE_KEY, FONT_SIZE_LABEL, applyFontSize, type FontSize } from "@/lib/font-size";
import { useBooleanPref, useChoicePref } from "@/lib/prefs";
import { SPEECH_RATE_KEY, SPEECH_RATES, speakJa, useJapaneseVoice, type SpeechRate } from "@/lib/speech";
import { CARD, FOCUS_RING, SECONDARY_BUTTON } from "@/lib/ui";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useWords } from "@/lib/wordbook";

const SPEED_LABEL: Record<SpeechRate, string> = { "0.75": "느리게", "0.9": "보통", "1.1": "빠르게" };

/** 켜고 끄는 줄 하나 (스위치 모양, 높이 48px 이상) */
function SwitchRow({
  label,
  help,
  on,
  onChange,
}: {
  label: string;
  help: string;
  on: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`flex min-h-16 w-full items-center justify-between gap-4 px-5 py-3 text-left ${FOCUS_RING}`}
    >
      <span>
        <span className="block text-lg font-semibold">{label}</span>
        <span className="block text-base text-slate-600">{help}</span>
      </span>
      <span
        aria-hidden="true"
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-200 ${on ? "bg-brand-600" : "bg-slate-300"}`}
      >
        <span
          className={`absolute top-1 size-6 rounded-full bg-white shadow transition-transform duration-200 ${
            on ? "translate-x-7" : "translate-x-1"
          }`}
        />
      </span>
    </button>
  );
}

export default function MySettings() {
  const [showPron, setShowPron] = useBooleanPref("nt_talk_pron", true);
  const [autoListen, setAutoListen] = useBooleanPref("nt_talk_autoplay", true);
  const [rate, setRate] = useChoicePref<SpeechRate>(SPEECH_RATE_KEY, SPEECH_RATES, "0.9");
  const [fontSize, setFontSize] = useChoicePref<FontSize>(FONT_SIZE_KEY, FONT_SIZES, "md");
  const voice = useJapaneseVoice();
  const words = useWords();

  // 고르면 새로고침 없이 바로 화면 전체 글씨가 바뀐다.
  useEffect(() => applyFontSize(fontSize), [fontSize]);

  return (
    <div className="mt-6 flex flex-col gap-5">
      <section className={`${CARD} px-5 py-4`}>
        <h2 className="text-lg font-semibold">글자 크기</h2>
        <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="글자 크기">
          {FONT_SIZES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={fontSize === value}
              onClick={() => setFontSize(value)}
              className={`flex min-h-16 flex-col items-center justify-center rounded-2xl border px-1 font-semibold ${FOCUS_RING} ${
                fontSize === value
                  ? "border-brand-700 bg-brand-700 text-white"
                  : "border-brand-200 bg-white text-brand-900 active:bg-brand-50"
              }`}
            >
              {/* 고르기 전에도 크기 차이가 보이게 글자 "가"를 그 크기로 그린다 (지금 크기 기준이 아닌 px). */}
              <span aria-hidden="true" style={{ fontSize: `${FONT_SIZE_LABEL[value].px}px` }} className="leading-tight">
                가
              </span>
              <span className="text-sm font-normal whitespace-nowrap">{FONT_SIZE_LABEL[value].name}</span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-base text-slate-600">앱 전체 글씨가 바로 바뀌어요. 이 휴대폰에만 기억해요.</p>
      </section>

      <section className={`${CARD} divide-y divide-brand-100 overflow-hidden`}>
        <SwitchRow
          label="한글 발음"
          help="일본어 아래에 한글로 읽는 법을 보여요"
          on={showPron}
          onChange={setShowPron}
        />
        <SwitchRow
          label="자동 듣기"
          help="AI 대화에서 상대 말을 바로 읽어 줘요"
          on={autoListen}
          onChange={setAutoListen}
        />
      </section>

      <section className={`${CARD} px-5 py-4`}>
        <h2 className="text-lg font-semibold">듣기 속도</h2>
        <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="듣기 속도">
          {SPEECH_RATES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={rate === value}
              onClick={() => setRate(value)}
              className={`flex min-h-12 flex-col items-center justify-center rounded-2xl border px-2 text-base font-semibold ${FOCUS_RING} ${
                rate === value
                  ? "border-brand-700 bg-brand-700 text-white"
                  : "border-brand-200 bg-white text-brand-900 active:bg-brand-50"
              }`}
            >
              {SPEED_LABEL[value]}
              <span className="text-sm font-normal">{value}배</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={voice !== "ok"}
          onClick={() => speakJa("こんにちは。よろしくお願いします。")}
          className={`mt-3 w-full ${SECONDARY_BUTTON}`}
        >
          이 속도로 들어 보기
        </button>
        {voice === "none" && (
          <p className="mt-2 text-base text-amber-800">이 기기에는 일본어 읽어 주기 음성이 없어요.</p>
        )}
      </section>

      <section className={`${CARD} px-5 py-4`}>
        <h2 className="text-lg font-semibold">저장 안내</h2>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-base text-slate-700">
          {isSupabaseConfigured() ? (
            <>
              {/* Step 5: 이름 없는 사용자로 저장한다. 가입(Step 7) 전에는 이 휴대폰(브라우저)과 이어져 있다. */}
              <li>진도와 단어장은 앱 저장소에 저장돼요. 지금 단어장에 {words.length}개가 있어요.</li>
              <li>이름·연락처는 받지 않아요. 가입 기능이 생기기 전까지는 이 휴대폰 브라우저로만 이어서 볼 수 있어요.</li>
              <li>대화 전문과 말한 소리는 저장하지 않아요. MATE는 짧은 요약만 저장해요.</li>
            </>
          ) : (
            <>
              <li>단어장은 이 휴대폰에만 저장돼요. 지금 {words.length}개가 있어요.</li>
              <li>대화 내용과 말한 소리는 저장하지 않아요.</li>
            </>
          )}
        </ul>
      </section>
    </div>
  );
}
