"use client";

import { useChoicePref } from "@/lib/prefs";
import { SPEECH_RATES, SPEECH_RATE_KEY, type SpeechRate } from "@/lib/speech";
import { FOCUS_RING } from "@/lib/ui";

const SPEED_LABEL: Record<SpeechRate, string> = { "0.75": "느리게", "0.9": "보통", "1.1": "빠르게" };

/** 듣기 속도 [느리게 / 보통 / 빠르게] (MY, 처음 안내) */
export default function SpeechRatePicker() {
  const [rate, setRate] = useChoicePref<SpeechRate>(SPEECH_RATE_KEY, SPEECH_RATES, "0.9");
  return (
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
  );
}
