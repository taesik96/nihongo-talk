"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import JaRuby from "@/components/JaRuby";
import { gain } from "@/lib/heaven";
import { QUIZ_SIZE, type RefusalLine } from "@/lib/refusals";
import type { RubySegment } from "@/lib/ruby";
import { speakJa, useJapaneseVoice } from "@/lib/speech";
import { CARD, FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

type Line = RefusalLine & { ruby: RubySegment[] };
type Question = { line: Line; options: string[] };

function shuffle<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** 문제 만들기: 거절 6개 + 받아들이는 말 2개, 보기는 정답 + 다른 뜻 2개 (누를 때만 부른다) */
function makeQuestions(lines: Line[]): Question[] {
  const accepts = shuffle(lines.filter((l) => !l.refusal)).slice(0, 2);
  const refusals = shuffle(lines.filter((l) => l.refusal)).slice(0, QUIZ_SIZE - accepts.length);
  return shuffle([...refusals, ...accepts]).map((line) => ({
    line,
    options: shuffle([line.ko, ...shuffle(lines.filter((l) => l.id !== line.id).map((l) => l.ko)).slice(0, 2)]),
  }));
}

export default function QuizClient({ lines }: { lines: Line[] }) {
  const voice = useJapaneseVoice();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [showText, setShowText] = useState(false);

  const question = questions?.[index] ?? null;
  const finished = questions !== null && index >= questions.length;

  // 새 문제가 나오면 들려준다
  useEffect(() => {
    if (question && voice === "ok") speakJa(question.line.ja, question.line.ruby);
  }, [question, voice]);

  function start() {
    setQuestions(makeQuestions(lines));
    setIndex(0);
    setRight(0);
    setChosen(null);
    setShowText(false);
  }

  function choose(option: string) {
    if (!question || chosen) return;
    setChosen(option);
    if (option === question.line.ko) setRight((n) => n + 1);
  }

  function next() {
    if (!questions) return;
    const nextIndex = index + 1;
    setIndex(nextIndex);
    setChosen(null);
    setShowText(false);
    if (nextIndex >= questions.length) gain("quiz");
  }

  if (!questions) {
    return (
      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-base text-slate-700">
          전도할 때 일본 사람이 자주 하는 거절 말을 듣고, 뜻을 골라 봐요. 받아들이는 말도 섞여 있어요. {QUIZ_SIZE}문제예요.
        </p>
        {voice === "none" && (
          <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900">
            이 기기에는 일본어 읽어 주기 음성이 없어요. 글자를 보며 풀어 주세요.
          </p>
        )}
        <button type="button" onClick={start} className={`mt-6 ${PRIMARY_BUTTON}`}>
          퀴즈 시작
        </button>
        <details className="mt-8">
          <summary className="min-h-12 cursor-pointer py-3 text-base font-semibold text-brand-800">표현 미리 보기 ({lines.length}개)</summary>
          <LineList lines={lines} />
        </details>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="mt-4 flex flex-1 flex-col">
        <div className={`${CARD} px-5 py-5 text-center`}>
          <p className="text-base text-slate-600">결과</p>
          <p className="mt-1 text-3xl font-bold">
            {questions.length}문제 중 {right}개 맞았어요
          </p>
          <p className="mt-2 text-base text-gold-800">+50 포인트</p>
        </div>
        <button type="button" onClick={start} className={`mt-5 ${PRIMARY_BUTTON}`}>
          다시 풀기
        </button>
        <Link href="/trip" prefetch className={`mt-3 ${SECONDARY_BUTTON}`}>
          전도 거리로
        </Link>
        <h2 className="mt-8 text-xl font-bold">오늘 들은 표현</h2>
        <LineList lines={questions.map((q) => q.line)} />
      </div>
    );
  }

  if (!question) return null;
  const correct = chosen !== null && chosen === question.line.ko;
  return (
    <div className="mt-3 flex flex-1 flex-col">
      <p className="text-base font-semibold text-brand-700">
        {index + 1} / {questions.length}
      </p>
      <div className={`mt-2 ${CARD} px-5 py-4`}>
        <p className="text-base text-slate-600">이 말은 무슨 뜻일까요?</p>
        {showText || chosen ? (
          <p lang="ja" className="mt-2 text-2xl font-bold">
            <JaRuby segments={question.line.ruby} />
          </p>
        ) : (
          <button type="button" onClick={() => setShowText(true)} className={`mt-2 min-h-12 text-base font-semibold text-brand-700 underline ${FOCUS_RING}`}>
            글자로 보기
          </button>
        )}
        {chosen && <p className="text-base text-brand-800">{question.line.pron}</p>}
        <button
          type="button"
          disabled={voice !== "ok"}
          onClick={() => speakJa(question.line.ja, question.line.ruby)}
          className={`mt-3 w-full gap-2 ${SECONDARY_BUTTON}`}
        >
          한 번 더 듣기
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {question.options.map((option) => {
          const isAnswer = option === question.line.ko;
          const picked = option === chosen;
          const tone = !chosen
            ? "border-brand-200 bg-white active:bg-brand-50"
            : isAnswer
              ? "border-emerald-500 bg-emerald-50"
              : picked
                ? "border-red-400 bg-red-50"
                : "border-slate-200 bg-white text-slate-500";
          return (
            <button
              key={option}
              type="button"
              disabled={chosen !== null}
              onClick={() => choose(option)}
              className={`min-h-14 rounded-2xl border-2 px-4 py-2 text-left text-lg font-semibold ${tone} ${FOCUS_RING}`}
            >
              {chosen && isAnswer ? "✓ " : chosen && picked ? "✗ " : ""}
              {option}
            </button>
          );
        })}
      </div>

      {chosen && (
        <div role="status" className={`mt-4 rounded-2xl px-4 py-3 text-base ${correct ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
          <p className="font-bold">
            {correct ? "맞았어요!" : "아쉬워요."} {question.line.refusal ? "거절하는 말이에요." : "받아들이는 말이에요!"}
          </p>
          <p className="mt-1">{question.line.tip}</p>
        </div>
      )}

      <div className="flex-1" />
      {chosen && (
        <button type="button" onClick={next} className={`mt-5 ${PRIMARY_BUTTON}`}>
          {index + 1 >= questions.length ? "결과 보기" : "다음 문제"}
        </button>
      )}
    </div>
  );
}

function LineList({ lines }: { lines: Line[] }) {
  return (
    <ul className="mt-3 flex flex-col gap-2">
      {lines.map((line) => (
        <li key={line.id}>
          <button type="button" onClick={() => speakJa(line.ja, line.ruby)} className={`w-full ${CARD} px-4 py-3 text-left active:bg-brand-50 ${FOCUS_RING}`}>
            <span lang="ja" className="block text-lg font-bold">
              <JaRuby segments={line.ruby} />
            </span>
            <span className="block text-sm text-brand-800">{line.pron}</span>
            <span className="block text-base text-slate-600">
              {line.ko} {line.refusal ? "" : "· 받아들이는 말"}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
