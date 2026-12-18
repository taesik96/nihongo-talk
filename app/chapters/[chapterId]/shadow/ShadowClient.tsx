"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import JaRuby from "@/components/JaRuby";
import SaveWordButton from "@/components/SaveWordButton";
import { playClip, preloadRecording, stopClip } from "@/lib/human-audio";
import { useBooleanPref, useChoicePref } from "@/lib/prefs";
import { recordActivity } from "@/lib/progress";
import { canRecord, RecordError, startRecording, type RecordFailure, type RecordingSession } from "@/lib/recorder";
import { clipOf } from "@/lib/recordings";
import type { ItemView } from "@/lib/ruby";
import { stopSpeaking } from "@/lib/speech";
import { BOTTOM_BAR, CARD, FOCUS_RING, PRESS, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

// 발표 녹음 따라 하기 (2026-12-18).
// 배운 점: 섀도잉은 ① 원본을 듣고 ② 같은 길이만큼 쉬는 동안 따라 말하고 ③ 내 목소리와 비교할 때 가장 잘 는다.
// 녹음한 내 목소리는 이 화면 메모리에만 두고, 문장을 바꾸거나 떠나면 버린다 (저장하지 않는다).

const RATES = ["0.75", "0.9", "1"] as const;
const SUBTITLES = ["all", "ja", "none"] as const;
type Subtitle = (typeof SUBTITLES)[number];
const SUBTITLE_LABEL: Record<Subtitle, string> = { all: "모두", ja: "일본어만", none: "가리기" };

const RECORD_FAILURE: Record<RecordFailure, string> = {
  "not-supported": "이 브라우저에서는 녹음할 수 없어요. 크롬이나 사파리로 열어 주세요.",
  "not-allowed": "마이크 사용이 막혀 있어요. 브라우저 설정에서 이 사이트의 마이크를 허용해 주세요.",
  "no-mic": "마이크를 찾지 못했어요.",
  other: "녹음을 시작하지 못했어요. 잠시 뒤 다시 해 주세요.",
};

type Rec = { state: "idle" } | { state: "recording"; index: number } | { state: "ready"; url: string; index: number };

const noSubscribe = () => () => {};

export default function ShadowClient({ chapterId, items }: { chapterId: string; items: ItemView[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  /** 따라 말할 틈 (남은 초, 전체 초) */
  const [pause, setPause] = useState<{ total: number } | null>(null);
  const [rate, setRate] = useChoicePref("nt_shadow_rate", RATES, "0.9");
  const [subtitle, setSubtitle] = useChoicePref("nt_shadow_subtitle", SUBTITLES, "all");
  const [gap, setGap] = useBooleanPref("nt_shadow_gap", true);
  const [auto, setAuto] = useBooleanPref("nt_shadow_auto", false);
  const [repeat, setRepeat] = useChoicePref("nt_shadow_repeat", ["1", "3"] as const, "1");
  const [showMeaning, setShowMeaning] = useState(true);
  const [rec, setRec] = useState<Rec>({ state: "idle" });
  const [notice, setNotice] = useState("");
  const [showList, setShowList] = useState(false);
  const run = useRef(0);
  const session = useRef<RecordingSession | null>(null);
  const mine = useRef<HTMLAudioElement | null>(null);
  const item = items[index];
  const clip = item ? clipOf(item.id) : null;

  useEffect(() => {
    if (clip) preloadRecording(clip.src);
    // 화면을 떠나면 소리를 멈춘다
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- 떠날 때의 최신 값을 올려 돌던 재생을 끊는다
      run.current++;
      stopClip();
      session.current?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 녹음할 수 있는 브라우저인지 (서버에서 그릴 때는 모른다고 본다)
  const recordable = useSyncExternalStore(noSubscribe, canRecord, () => false);
  // 내 녹음은 녹음한 문장에서만 보인다 (문장을 넘기면 지운 것처럼)
  const myRec: Rec = rec.state !== "idle" && rec.index !== index ? { state: "idle" } : rec;

  function wait(ms: number, token: number): Promise<boolean> {
    return new Promise((resolve) => {
      const until = Date.now() + ms;
      const tick = () => {
        if (run.current !== token) return resolve(false);
        if (Date.now() >= until) return resolve(true);
        window.setTimeout(tick, 100);
      };
      tick();
    });
  }

  async function play(from: number) {
    const token = ++run.current;
    stopSpeaking();
    mine.current?.pause();
    setPlaying(true);
    const speed = Number(rate);
    for (let k = from; k < items.length; k++) {
      setIndex(k);
      const c = clipOf(items[k].id);
      if (!c) break;
      for (let r = 0; r < Number(repeat); r++) {
        const ok = await playClip(c, speed);
        if (!ok || run.current !== token) {
          if (run.current === token) setPlaying(false);
          return;
        }
        if (gap) {
          // 원본과 같은 길이만큼 쉬는 동안 따라 말한다 (+0.8초 여유)
          const ms = ((c.end - c.start) / speed) * 1000 + 800;
          setPause({ total: ms });
          const kept = await wait(ms, token);
          setPause(null);
          if (!kept) return;
        } else if (r < Number(repeat) - 1 && !(await wait(500, token))) return;
      }
      recordActivity("cards");
      if (!auto) break;
      if (k < items.length - 1 && !(await wait(600, token))) return;
    }
    if (run.current === token) setPlaying(false);
  }

  function stop() {
    run.current++;
    stopClip();
    setPlaying(false);
    setPause(null);
  }

  function go(next: number) {
    if (next < 0 || next >= items.length) return;
    stop();
    session.current?.cancel();
    setNotice("");
    setIndex(next);
  }

  async function toggleRecord() {
    if (myRec.state === "recording") {
      session.current?.stop();
      return;
    }
    stop();
    setNotice("");
    if (rec.state === "ready") URL.revokeObjectURL(rec.url);
    const at = index;
    try {
      const s = await startRecording({ maxMs: 90_000 });
      session.current = s;
      setRec({ state: "recording", index: at });
      const blob = await s.result;
      session.current = null;
      if (!blob) {
        setRec({ state: "idle" });
        return;
      }
      setRec({ state: "ready", url: URL.createObjectURL(blob), index: at });
    } catch (error) {
      setRec({ state: "idle" });
      setNotice(RECORD_FAILURE[error instanceof RecordError ? error.reason : "other"]);
    }
  }

  function playMine() {
    if (myRec.state !== "ready") return;
    stop();
    if (!mine.current) mine.current = new Audio();
    mine.current.src = myRec.url;
    void mine.current.play();
  }

  if (!item) return null;
  const hidden = subtitle === "none";

  return (
    <div className="mt-4">
      <p className="rounded-2xl bg-brand-50 px-4 py-3 text-base text-brand-900">
        ① 듣기 → ② 소리가 멈추면 <b>똑같이 따라 말하기</b> → ③ 내 목소리를 녹음해 원본과 비교해 보세요.
      </p>

      <section aria-live="polite" className={`mt-4 ${CARD} px-5 py-4`}>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-brand-100 px-3 py-1 text-base font-semibold text-brand-900">
            {index + 1} / {items.length}
          </span>
          <span className="ml-auto" />
          <SaveWordButton
            compact
            word={{
              ja: item.ja,
              ko: item.meaning_ko,
              display: { ruby: item.ruby, pron: item.pron_ko },
              source: "card",
              from: "발표 녹음 따라 하기",
            }}
          />
        </div>

        {hidden ? (
          <p className="mt-4 rounded-2xl bg-slate-100 px-4 py-6 text-center text-base text-slate-600">
            자막을 가렸어요. 소리만 듣고 따라 말해 보세요.
          </p>
        ) : (
          <>
            <p className={`mt-3 font-bold ${item.ja.length > 30 ? "text-xl" : "text-2xl"}`}>
              <JaRuby segments={item.ruby} />
            </p>
            {subtitle === "all" && <p className="mt-3 text-lg text-slate-700">{item.pron_ko}</p>}
          </>
        )}
        {showMeaning ? (
          <p className="mt-3 border-t border-brand-100 pt-3 text-lg text-slate-800">{item.meaning_ko}</p>
        ) : null}
        <button
          type="button"
          onClick={() => setShowMeaning((v) => !v)}
          className={`mt-2 min-h-12 text-base font-semibold text-brand-700 underline ${FOCUS_RING}`}
        >
          {showMeaning ? "뜻 가리기" : "뜻 보기"}
        </button>

        {pause && (
          <div className="mt-3" role="status">
            <p className="text-lg font-bold text-violet-700">지금 따라 말해 보세요!</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-violet-100">
              <div
                key={`${index}-${pause.total}`}
                className="h-full origin-left bg-violet-500"
                style={{ animation: `shadow-gap ${pause.total}ms linear forwards` }}
              />
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-[auto_1fr_auto] gap-2">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className={`${SECONDARY_BUTTON} whitespace-nowrap px-3`} aria-label="이전 문장">
            ‹ 이전
          </button>
          <button
            type="button"
            onClick={() => (playing ? stop() : void play(index))}
            className={`${PRIMARY_BUTTON} gap-2`}
          >
            {playing ? (
              <>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
                멈추기
              </>
            ) : (
              <>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
                  <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
                </svg>
                듣기
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            disabled={index === items.length - 1}
            className={`${SECONDARY_BUTTON} whitespace-nowrap px-3`}
            aria-label="다음 문장"
          >
            다음 ›
          </button>
        </div>

        {/* 내 목소리와 비교 */}
        {recordable && (
          <div className="mt-4 border-t border-brand-100 pt-4">
            <p className="text-base font-semibold text-slate-700">내 목소리와 비교하기</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void toggleRecord()}
                className={`${myRec.state === "recording" ? PRIMARY_BUTTON + " bg-rose-600 active:bg-rose-700" : SECONDARY_BUTTON} col-span-2`}
              >
                {myRec.state === "recording" ? "다 말했어요 (녹음 끝)" : myRec.state === "ready" ? "다시 녹음하기" : "내 목소리 녹음하기"}
              </button>
              {myRec.state === "ready" && (
                <>
                  <button type="button" onClick={playMine} className={SECONDARY_BUTTON}>
                    내 목소리 듣기
                  </button>
                  <button type="button" onClick={() => clip && void playClip(clip, 1)} className={SECONDARY_BUTTON}>
                    원본 듣기
                  </button>
                </>
              )}
            </div>
            <p className="mt-2 text-base text-slate-500">녹음은 저장하지 않아요. 문장을 넘기면 지워져요.</p>
          </div>
        )}
        {notice && (
          <p role="alert" className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
            {notice}
          </p>
        )}
      </section>

      {/* 듣는 방법 */}
      <section className={`mt-4 ${CARD} px-5 py-4`}>
        <h2 className="text-lg font-bold">듣는 방법</h2>
        <Choice label="빠르기" value={rate} options={RATES} names={{ "0.75": "느리게", "0.9": "조금 느리게", "1": "원래대로" }} onChange={setRate} />
        <Choice label="한 문장을" value={repeat} options={["1", "3"] as const} names={{ "1": "1번", "3": "3번 반복" }} onChange={setRepeat} />
        <Choice label="자막" value={subtitle} options={SUBTITLES} names={SUBTITLE_LABEL} onChange={setSubtitle} />
        <Toggle label="소리가 멈추면 따라 말할 틈 주기" value={gap} onChange={setGap} />
        <Toggle label="다음 문장으로 이어서 듣기" value={auto} onChange={setAuto} />
      </section>

      {/* 전체 문장 */}
      <section className={`mt-4 ${CARD} px-5 py-4`}>
        <button
          type="button"
          onClick={() => setShowList((v) => !v)}
          aria-expanded={showList}
          className={`flex min-h-12 w-full items-center justify-between text-lg font-bold ${FOCUS_RING}`}
        >
          전체 문장 ({items.length})
          <span aria-hidden="true">{showList ? "▲" : "▼"}</span>
        </button>
        {showList && (
          <ol className="mt-2 flex flex-col gap-2">
            {items.map((it, k) => (
              <li key={it.id}>
                <button
                  type="button"
                  onClick={() => {
                    stop();
                    void play(k);
                  }}
                  className={`w-full rounded-2xl px-3 py-2 text-left ${PRESS} ${FOCUS_RING} ${
                    k === index ? "bg-brand-100" : "bg-slate-50"
                  }`}
                >
                  <span className="text-base text-slate-500">{k + 1}. </span>
                  <span className="text-base">{it.ja}</span>
                  <span className="mt-1 block text-base text-slate-600">{it.meaning_ko}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className={BOTTOM_BAR}>
        <Link href={`/chapters/${chapterId}/speak`} prefetch className={SECONDARY_BUTTON}>
          말하기 연습
        </Link>
        <Link href={`/chapters/${chapterId}/present`} prefetch className={PRIMARY_BUTTON}>
          발표 연습
        </Link>
      </div>
    </div>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  names,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  names: Record<T, string>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="mt-3">
      <p className="text-base font-semibold text-slate-600">{label}</p>
      <div className="mt-1 flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={value === option}
            onClick={() => onChange(option)}
            className={`min-h-12 rounded-2xl px-4 text-base font-semibold ${PRESS} ${FOCUS_RING} ${
              value === option ? "bg-brand-700 text-white" : "border border-brand-200 bg-white text-brand-900"
            }`}
          >
            {names[option]}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="mt-3 flex min-h-12 cursor-pointer items-center justify-between gap-3">
      <span className="text-base font-semibold text-slate-700">{label}</span>
      <input
        type="checkbox"
        checked={value}
        onChange={(event) => onChange(event.target.checked)}
        className="size-6 accent-brand-700"
      />
    </label>
  );
}
