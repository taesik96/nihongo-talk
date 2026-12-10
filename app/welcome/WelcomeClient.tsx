"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import InAppBrowserNotice from "@/components/InAppBrowserNotice";
import FontSizePicker from "@/components/settings/FontSizePicker";
import SpeechRatePicker from "@/components/settings/SpeechRatePicker";
import { safeNextPath } from "@/lib/login-id";
import { canRecognize, isInAppBrowser, listenOnce, type ListenFailure } from "@/lib/speech-recognition";
import { speakJa, stopSpeaking, useJapaneseVoice } from "@/lib/speech";
import { CARD, FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";
import { markWelcomeDone } from "@/lib/welcome";

const subscribeNothing = () => () => {};
const STEPS = ["글자 크기", "소리", "마이크", "앱 소개"] as const;
/** 처음 안내를 마치면 시작하는 챕터 (왕초보 첫걸음) */
const FIRST_LESSON = "/chapters/life-survival/learn";

type MicState =
  | { kind: "idle" }
  | { kind: "listening" }
  | { kind: "ok"; heard: string }
  | { kind: "failed"; reason: ListenFailure };

/**
 * 처음 안내 4단계 (2026-12-11 관리자 QA: 40대 입문자가 처음에 막히는 곳을 먼저 같이 해 본다).
 * 단계마다 건너뛸 수 있다. 마치거나 건너뛰면 계정과 이 휴대폰에 적어 다시 나오지 않는다 (lib/welcome.ts).
 */
export default function WelcomeClient() {
  const next = safeNextPath(useSearchParams().get("next"));
  const [step, setStep] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [step]);

  async function finish(to: string) {
    if (leaving) return;
    setLeaving(true);
    stopSpeaking();
    await markWelcomeDone();
    // 화면 전체를 새로 열어 새 로그인 토큰(안내를 마친 표시)으로 다시 읽는다
    window.location.replace(to);
  }

  return (
    <div ref={topRef} className="scroll-mt-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-base font-bold tracking-wide text-brand-600">
          처음 안내 {step + 1} / {STEPS.length}
        </p>
        <button
          type="button"
          onClick={() => void finish(next)}
          disabled={leaving}
          className={`min-h-12 rounded-full px-3 text-base font-semibold text-slate-600 underline underline-offset-4 ${FOCUS_RING}`}
        >
          안내 건너뛰기
        </button>
      </div>
      <ol aria-label="안내 단계" className="mt-2 grid grid-cols-4 gap-1.5">
        {STEPS.map((name, k) => (
          <li key={name} aria-current={k === step ? "step" : undefined} className="flex flex-col items-center gap-1">
            <span className={`h-2 w-full rounded-full ${k <= step ? "bg-brand-600" : "bg-brand-100"}`} />
            <span className={`text-sm ${k === step ? "font-bold text-brand-800" : "text-slate-500"}`}>{name}</span>
          </li>
        ))}
      </ol>

      {step === 0 && <FontStep />}
      {step === 1 && <SoundStep />}
      {step === 2 && <MicStep />}
      {step === 3 && <AppStep />}

      <div className="mt-6 grid grid-cols-2 gap-3">
        {step > 0 ? (
          <button type="button" onClick={() => setStep(step - 1)} className={SECONDARY_BUTTON}>
            이전
          </button>
        ) : (
          <span />
        )}
        {step < STEPS.length - 1 ? (
          <button type="button" onClick={() => setStep(step + 1)} className={PRIMARY_BUTTON}>
            다음
          </button>
        ) : (
          <button type="button" onClick={() => void finish(next === "/" ? FIRST_LESSON : next)} disabled={leaving} className={PRIMARY_BUTTON}>
            시작하기
          </button>
        )}
      </div>
      {step === STEPS.length - 1 && next === "/" && (
        <button type="button" onClick={() => void finish("/")} disabled={leaving} className={`mt-3 w-full ${SECONDARY_BUTTON}`}>
          먼저 HOME 둘러보기
        </button>
      )}
    </div>
  );
}

function StepCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${CARD} mt-5 px-5 py-5`}>
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
    </section>
  );
}

/** ① 글자 크기: 누르면 이 화면 글씨가 바로 바뀌어서 그대로 미리 보기가 된다 */
function FontStep() {
  return (
    <StepCard title="글자 크기를 골라 주세요">
      <p className="mt-2 text-base text-slate-700">눌러 보면 바로 바뀌어요. 읽기 편한 크기를 고르세요.</p>
      <FontSizePicker />
      {/* 미리 보기: 배우기 카드처럼 (한자가 없는 문장이라 후리가나가 필요 없다) */}
      <div className="mt-4 rounded-2xl bg-brand-50 px-4 py-4">
        <p className="text-sm font-semibold text-brand-700">미리 보기</p>
        <p lang="ja" className="mt-1 text-3xl font-bold text-brand-950">
          こんにちは。
        </p>
        <p className="mt-1 text-lg text-slate-700">곤니치와.</p>
        <p className="text-base text-slate-600">안녕하세요.</p>
      </div>
      <p className="mt-3 text-base text-slate-600">나중에 MY에서 언제든 바꿀 수 있어요.</p>
    </StepCard>
  );
}

/** ② 소리: 일본어 읽어 주기가 들리는지, 듣기 속도 */
function SoundStep() {
  const voice = useJapaneseVoice();
  return (
    <StepCard title="소리가 들리는지 확인해요">
      <p className="mt-2 text-base text-slate-700">
        아래 버튼을 누르면 일본어를 읽어 줘요. 소리가 안 나면 휴대폰 <b>소리 크기</b>를 올리고 <b>무음</b>을 꺼 주세요.
      </p>
      <button
        type="button"
        disabled={voice !== "ok"}
        onClick={() => speakJa("こんにちは。はじめまして。")}
        className={`mt-4 w-full ${PRIMARY_BUTTON}`}
      >
        <SpeakerIcon /> 일본어 들어 보기
      </button>
      {voice === "loading" && <p className="mt-2 text-base text-slate-600">음성을 준비하는 중이에요…</p>}
      {voice === "none" && (
        <p className="mt-2 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
          이 휴대폰에는 일본어 읽어 주기 음성이 없어요. 크롬이나 사파리로 열면 대부분 들려요.
        </p>
      )}
      <h2 className="mt-5 text-lg font-semibold">듣기 속도</h2>
      <SpeechRatePicker />
      <p className="mt-2 text-base text-slate-600">처음에는 &lsquo;느리게&rsquo;도 좋아요. 고른 뒤 다시 들어 보세요.</p>
    </StepCard>
  );
}

/** ③ 마이크: 허락 창이 뜨기 전에 무엇을 누를지 먼저 알려 주고, 한 번 말해 본다 */
function MicStep() {
  const supported = useSyncExternalStore(subscribeNothing, canRecognize, () => null);
  const inApp = useSyncExternalStore(subscribeNothing, isInAppBrowser, () => false);
  const [mic, setMic] = useState<MicState>({ kind: "idle" });
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  async function test() {
    stopSpeaking();
    setMic({ kind: "listening" });
    const session = listenOnce("ja-JP");
    stopRef.current = session.stop;
    const outcome = await session.result;
    stopRef.current = null;
    setMic(outcome.ok ? { kind: "ok", heard: outcome.candidates[0] ?? "" } : { kind: "failed", reason: outcome.reason });
  }

  return (
    <StepCard title="마이크를 확인해요">
      <p className="mt-2 text-base text-slate-700">말하기 연습은 마이크로 내 말을 들어요. 말한 소리는 저장하지 않아요.</p>
      {inApp ? (
        <InAppBrowserNotice className="mt-4" />
      ) : supported === false ? (
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
          이 브라우저에서는 말하기 연습을 할 수 없어요. 휴대폰의 <b>크롬</b>(아이폰은 <b>사파리</b>)으로 열어 주세요. 글자로 적어서 연습할 수는 있어요.
        </p>
      ) : (
        <>
          {/* 허락 창을 미리 보여 준다: 처음 보는 창이라 '차단'을 누르기 쉬워서 */}
          <div className="mt-4 rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50 px-4 py-4">
            <p className="text-base font-semibold text-brand-900">곧 이런 창이 떠요</p>
            <div aria-hidden="true" className="mt-2 rounded-xl bg-white px-4 py-3 shadow-card">
              <p className="text-base text-slate-800">마이크를 사용하도록 허용할까요?</p>
              <div className="mt-2 flex justify-end gap-2 text-base font-semibold">
                <span className="rounded-lg px-3 py-1 text-slate-500">차단</span>
                <span className="rounded-lg bg-brand-700 px-3 py-1 text-white ring-4 ring-gold-400">허용</span>
              </div>
            </div>
            <p className="mt-2 text-base text-brand-900">
              <b>허용</b>(또는 &lsquo;방문하는 동안 허용&rsquo;)을 눌러 주세요.
            </p>
          </div>
          <button
            type="button"
            onClick={() => (mic.kind === "listening" ? stopRef.current?.() : void test())}
            disabled={supported === null}
            className={`mt-4 w-full ${mic.kind === "listening" ? "flex min-h-12 items-center justify-center rounded-2xl bg-red-600 px-5 text-base font-bold text-white animate-pulse" : PRIMARY_BUTTON}`}
          >
            {mic.kind === "listening" ? "듣고 있어요… 「こんにちは」라고 말해 보세요" : "마이크 확인하기"}
          </button>
          {mic.kind === "idle" && (
            <p className="mt-2 text-base text-slate-600">
              누른 뒤 <span lang="ja">こんにちは</span>(곤니치와)라고 말해 보세요.
            </p>
          )}
          <MicResult mic={mic} />
        </>
      )}
    </StepCard>
  );
}

function MicResult({ mic }: { mic: MicState }) {
  if (mic.kind === "ok") {
    return (
      <p role="status" className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-base text-emerald-900">
        잘 들려요! 들은 말: <span lang="ja" className="font-bold">{mic.heard || "…"}</span>
      </p>
    );
  }
  if (mic.kind !== "failed" || mic.reason === "aborted") return null;
  if (mic.reason === "not-allowed") return <MicBlockedHelp />;
  const message: Partial<Record<ListenFailure, string>> = {
    "no-speech": "소리가 들리지 않았어요. 휴대폰을 입 가까이 대고 다시 눌러 말해 보세요.",
    "no-mic": "마이크를 찾지 못했어요. 이어폰을 뺐다가 다시 해 보세요.",
    network: "인터넷 연결이 약해요. 와이파이나 데이터를 확인하고 다시 해 보세요.",
    "not-supported": "이 브라우저에서는 말하기 연습을 할 수 없어요. 크롬이나 사파리로 열어 주세요.",
  };
  return (
    <p role="status" className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
      {message[mic.reason] ?? "잘 되지 않았어요. 다시 눌러 해 보세요."}
    </p>
  );
}

/** 마이크가 막혔을 때: 휴대폰별로 따라 하는 순서 */
function MicBlockedHelp() {
  return (
    <div role="status" className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
      <p className="font-bold">마이크가 막혀 있어요. 이렇게 풀어 주세요.</p>
      <p className="mt-2 font-semibold">갤럭시 (크롬)</p>
      <ol className="list-decimal pl-5">
        <li>주소 칸 왼쪽의 작은 아이콘을 눌러요</li>
        <li>&lsquo;권한&rsquo; → &lsquo;마이크&rsquo;를 눌러 허용해요</li>
        <li>화면을 새로 고침하고 다시 눌러요</li>
      </ol>
      <p className="mt-2 font-semibold">아이폰 (사파리)</p>
      <ol className="list-decimal pl-5">
        <li>주소 칸 왼쪽의 &lsquo;가가&rsquo;를 눌러요</li>
        <li>&lsquo;웹 사이트 설정&rsquo; → &lsquo;마이크&rsquo;를 &lsquo;허용&rsquo;으로 바꿔요</li>
        <li>화면을 새로 고침하고 다시 눌러요</li>
      </ol>
      <p className="mt-2">지금 못 해도 괜찮아요. 글자로 적어서 연습할 수도 있어요.</p>
    </div>
  );
}

/** ④ 앱 소개: 아래 탭 다섯 개가 무엇인지 */
function AppStep() {
  const tabs: { name: string; what: string; detail: string }[] = [
    { name: "PT", what: "공부", detail: "주제별 레슨. 배우기(카드) → 말하기(따라 말하기) → AI 대화 순서로 해요." },
    { name: "전도", what: "연습", detail: "일본 거리를 걸으며 사람들에게 말을 거는 연습이에요." },
    { name: "MATE", what: "친구", detail: "일본인 친구 3명과 자유롭게 이야기해요. 존댓말을 쓰는 사토 씨부터 추천해요." },
    { name: "HOME", what: "내 집", detail: "공부하면 포인트가 쌓이고, 내 천국의 집이 초가집부터 자라요." },
    { name: "MY", what: "설정", detail: "글자 크기·듣기 속도, 단어장, 내 기록이 있어요." },
  ];
  return (
    <StepCard title="이렇게 쓰는 앱이에요">
      <p className="mt-2 text-base text-slate-700">화면 맨 아래에 메뉴 다섯 개가 있어요.</p>
      <ul className="mt-4 flex flex-col gap-3">
        {tabs.map((tab) => (
          <li key={tab.name} className="flex gap-3">
            <span className="flex h-14 w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-50 px-2 leading-tight">
              <span className="text-base font-bold text-brand-800">{tab.name}</span>
              <span className="text-sm text-slate-600">{tab.what}</span>
            </span>
            <span className="text-base text-slate-800">{tab.detail}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-xl bg-gold-50 px-4 py-3 text-base text-gold-900">
        처음이면 <b>왕초보 첫걸음</b>부터 해요. 못 알아들었을 때 쓰는 말 6문장이에요.
      </p>
    </StepCard>
  );
}

function SpeakerIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="mr-2 size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}
