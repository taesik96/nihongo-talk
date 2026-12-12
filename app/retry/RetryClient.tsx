"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import JaRuby from "@/components/JaRuby";
import { gain } from "@/lib/heaven";
import { loadRetry, markRetryDone, type RetryRow } from "@/lib/retry";
import { speakJa, stopSpeaking, useJapaneseVoice } from "@/lib/speech";
import { canRecognize, listenUntilStopped } from "@/lib/speech-recognition";
import { BOTTOM_BAR, CARD, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

type Practice =
  | { state: "idle" }
  | { state: "listening" }
  | { state: "checking" }
  | { state: "done"; pass: boolean; ratio: number; heard: string }
  | { state: "error"; message: string };

function subscribeNothing() {
  return () => {};
}

export default function RetryClient() {
  const voice = useJapaneseVoice();
  const recognition = useSyncExternalStore(subscribeNothing, canRecognize, () => null);
  const [rows, setRows] = useState<RetryRow[] | null>(null);
  const [index, setIndex] = useState(0);
  const [passed, setPassed] = useState(0);
  const [practice, setPractice] = useState<Practice>({ state: "idle" });
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let alive = true;
    void loadRetry().then((list) => alive && setRows(list.slice(0, 10)));
    return () => {
      alive = false;
      stopRef.current?.();
    };
  }, []);

  const row = rows?.[index] ?? null;

  function next() {
    stopRef.current?.();
    setPractice({ state: "idle" });
    setIndex((i) => i + 1);
  }

  async function say() {
    if (!row) return;
    if (practice.state === "listening") {
      stopRef.current?.();
      return;
    }
    stopSpeaking();
    setPractice({ state: "listening" });
    const session = listenUntilStopped("ja-JP");
    stopRef.current = session.stop;
    const outcome = await session.result;
    stopRef.current = null;
    if (!outcome.ok) {
      setPractice(
        outcome.reason === "aborted"
          ? { state: "idle" }
          : { state: "error", message: "알아듣지 못했어요. 마이크를 허용했는지 확인하고 다시 해 주세요." },
      );
      return;
    }
    setPractice({ state: "checking" });
    try {
      const res = await fetch("/api/speak/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_ja: row.ja, candidates: outcome.candidates }),
      });
      const data = (await res.json()) as { ratio: number; pass: boolean; heard: string; error?: string };
      if (!res.ok) throw new Error(data.error);
      setPractice({ state: "done", pass: data.pass, ratio: data.ratio, heard: data.heard });
      if (data.pass) {
        setPassed((n) => n + 1);
        void markRetryDone(row);
        gain("speak");
      }
    } catch {
      setPractice({ state: "error", message: "판정하지 못했어요. 다시 해 주세요." });
    }
  }

  if (rows === null) return <p className="mt-10 text-center text-base text-slate-600">불러오는 중…</p>;

  if (rows.length === 0) {
    return (
      <div className={`mt-6 ${CARD} px-5 py-5`}>
        <p className="text-xl font-bold">다시 말해 볼 문장이 없어요</p>
        <p className="mt-1 text-base text-slate-600">AI 대화나 발표에서 고친 문장이 생기면 여기에 모여요.</p>
        <Link href="/" prefetch className={`mt-4 w-full ${PRIMARY_BUTTON}`}>
          HOME으로
        </Link>
      </div>
    );
  }

  if (!row) {
    return (
      <div className={`mt-6 ${CARD} px-5 py-5 text-center`}>
        <p className="text-2xl font-bold">다 했어요! 🎉</p>
        <p className="mt-1 text-base text-slate-600">
          {rows.length}문장 중 {passed}문장을 맞게 말했어요. 못 한 문장은 다음에 다시 나와요.
        </p>
        <Link href="/" prefetch className={`mt-4 w-full ${PRIMARY_BUTTON}`}>
          HOME으로
        </Link>
      </div>
    );
  }

  const canSay = recognition === true;
  return (
    <div className="mt-4 flex flex-1 flex-col">
      <p className="text-base font-semibold text-brand-700">
        {index + 1} / {rows.length}
      </p>
      <section aria-live="polite" className={`mt-2 ${CARD} px-5 py-5`}>
        <p className="text-sm text-slate-500">{row.from || (row.source === "present" ? "발표" : "AI 대화")}에서 고친 문장</p>
        <p lang="ja" className={`mt-2 font-bold ${row.ja.length > 14 ? "text-2xl" : "text-3xl"}`}>
          {row.display ? <JaRuby segments={row.display.ruby} /> : row.ja}
        </p>
        {row.display?.pron && <p className="mt-1 text-base text-brand-800">{row.display.pron}</p>}
        {row.ko && <p className="text-base text-slate-600">{row.ko}</p>}
        {row.said && (
          <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-base text-slate-600">
            그때 내가 한 말: <span lang="ja">{row.said}</span>
          </p>
        )}
      </section>

      {practice.state === "done" && (
        <p
          role="status"
          className={`mt-4 rounded-xl px-4 py-3 text-base ${practice.pass ? "bg-emerald-50 font-semibold text-emerald-900" : "bg-amber-50 text-amber-900"}`}
        >
          {practice.pass ? "잘했어요! 며칠 뒤에 한 번 더 나와요 (복습 일정)." : `조금 달라요. 일치율 ${Math.round(practice.ratio * 100)}%`}
          {!practice.pass && (
            <>
              <br />
              들린 말: <span lang="ja">{practice.heard}</span>
            </>
          )}
        </p>
      )}
      {practice.state === "error" && (
        <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
          {practice.message}
        </p>
      )}
      {recognition === false && (
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
          이 브라우저에서는 말하기(음성 인식)를 쓸 수 없어요. 크롬이나 사파리로 열어 주세요. 지금은 듣고 따라 읽기만 할 수 있어요.
        </p>
      )}

      {canSay && !(practice.state === "done" && practice.pass) && (
        <button type="button" onClick={next} disabled={practice.state === "listening"} className="mt-3 min-h-12 self-center px-4 text-base font-semibold text-slate-500 underline">
          이 문장은 건너뛰기
        </button>
      )}

      <div className="flex-1" />
      <div className={BOTTOM_BAR}>
        <button type="button" disabled={voice !== "ok" || practice.state === "listening"} onClick={() => speakJa(row.ja, row.display?.ruby)} className={SECONDARY_BUTTON}>
          듣기
        </button>
        {practice.state === "done" && practice.pass ? (
          <button type="button" onClick={next} className={PRIMARY_BUTTON}>
            다음
          </button>
        ) : canSay ? (
          <button type="button" disabled={practice.state === "checking"} onClick={() => void say()} className={PRIMARY_BUTTON}>
            {practice.state === "listening" ? "■ 다 말했어요" : practice.state === "checking" ? "확인하는 중…" : "말하기"}
          </button>
        ) : (
          <button type="button" onClick={next} className={PRIMARY_BUTTON}>
            다음
          </button>
        )}
      </div>
    </div>
  );
}
