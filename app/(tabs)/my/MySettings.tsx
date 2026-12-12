"use client";

import FontSizePicker from "@/components/settings/FontSizePicker";
import SpeechRatePicker from "@/components/settings/SpeechRatePicker";
import { useBooleanPref } from "@/lib/prefs";
import { speakJa, useJapaneseVoice } from "@/lib/speech";
import { CARD, FOCUS_RING, SECONDARY_BUTTON } from "@/lib/ui";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useWords } from "@/lib/wordbook";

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
  const voice = useJapaneseVoice();
  const words = useWords();

  return (
    <div className="mt-6 flex flex-col gap-5">
      <section className={`${CARD} px-5 py-4`}>
        <h2 className="text-lg font-semibold">글자 크기</h2>
        <FontSizePicker />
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
        <SpeechRatePicker />
        <button
          type="button"
          disabled={voice !== "ok"}
          onClick={() => speakJa("こんにちは。よろしくおねがいします。")}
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
