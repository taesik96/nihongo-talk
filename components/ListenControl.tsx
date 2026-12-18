import type { VoiceState } from "@/lib/speech";
import { SECONDARY_BUTTON } from "@/lib/ui";

/**
 * 듣기 버튼. 일본어 음성이 없는 기기에서는 버튼 대신 안내 문구를 보여 준다.
 * human: 사람 발표 녹음이 있는 카드 (2026-12-18). 기기 음성과 상관없이 녹음을 튼다.
 */
export default function ListenControl({
  state,
  onListen,
  disabled = false,
  human = false,
}: {
  state: VoiceState;
  onListen: () => void;
  disabled?: boolean;
  human?: boolean;
}) {
  if (human) state = "ok";
  if (state === "none") {
    return (
      <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
        이 기기에는 일본어 읽어 주기 음성이 없어서 소리를 들려 드릴 수 없어요. 한국어 음성으로
        읽으면 발음이 틀리기 때문이에요. 기기 설정에서 일본어 음성을 추가하거나, 크롬이나
        사파리로 열어 주세요.
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={onListen}
      disabled={disabled || state !== "ok"}
      className={`mt-4 w-full gap-2 ${SECONDARY_BUTTON}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M11 5 6 9H3v6h3l5 4V5Z" strokeLinejoin="round" />
        <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" strokeLinecap="round" />
      </svg>
      {state !== "ok" ? "음성 준비 중…" : human ? "듣기 (발표 녹음)" : "듣기"}
    </button>
  );
}
