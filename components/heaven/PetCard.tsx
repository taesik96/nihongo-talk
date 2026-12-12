"use client";

import Link from "next/link";
import { useState } from "react";
import JaRuby from "@/components/JaRuby";
import { feedPet, josa, koreaDay, PET_LINES, PETS, petStage, type HeavenState } from "@/lib/heaven";
import { speakJa, useJapaneseVoice } from "@/lib/speech";
import { canRecognize, listenOnce } from "@/lib/speech-recognition";
import { CARD, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";
import { PetArt } from "./HeavenArt";

// 펫 카드 (Step 10 데모, 2026-11-30): 펫이 "오늘의 한 문장"을 말하고, 따라 말해서 맞으면 간식(하루 한 번).
// 간식을 먹으면 자란다 (아기 → 어린 → 다 큰). 쉬어도 줄지 않는다.

function todayLine() {
  const day = Math.floor(Date.parse(koreaDay()) / 86_400_000);
  return PET_LINES[day % PET_LINES.length];
}

export default function PetCard({ state }: { state: HeavenState }) {
  const voice = useJapaneseVoice();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  if (!state.pet) {
    return (
      <section className={`${CARD} mt-4 flex items-center gap-4 px-5 py-4`}>
        <PetArt kind="lamb" className="size-16 opacity-60" />
        <div className="flex-1">
          <p className="text-lg font-bold">함께할 펫을 골라 주세요</p>
          <p className="text-base text-slate-600">매일 한 문장씩 같이 말하면 자라요.</p>
        </div>
        <Link href="/heaven" className={SECONDARY_BUTTON}>
          고르기
        </Link>
      </section>
    );
  }

  const kind = PETS.find((p) => p.id === state.pet?.kind) ?? PETS[0];
  const stage = petStage(state.pet.growth);
  const line = todayLine();
  const fed = state.petFedDay === koreaDay();

  async function practice() {
    if (!canRecognize()) {
      setMessage({ ok: false, text: "이 브라우저에서는 말하기를 쓸 수 없어요. 크롬이나 사파리로 열어 주세요." });
      return;
    }
    setBusy(true);
    setMessage({ ok: true, text: "듣고 있어요… 말해 보세요" });
    const heard = await listenOnce("ja-JP").result;
    if (!heard.ok) {
      setBusy(false);
      setMessage({ ok: false, text: heard.reason === "not-allowed" ? "마이크를 허용해 주세요." : "잘 들리지 않았어요. 다시 해 볼까요?" });
      return;
    }
    try {
      const res = await fetch("/api/speak/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_ja: line.ja, candidates: heard.candidates }),
      });
      const data = (await res.json()) as { pass?: boolean; ratio?: number; error?: string };
      if (!res.ok) throw new Error(data.error ?? "판정하지 못했어요.");
      if (data.pass) {
        feedPet();
        setMessage({ ok: true, text: `잘했어요! ${josa(kind.name, "이가")} 간식을 먹었어요. (+10 포인트)` });
      } else {
        setMessage({ ok: false, text: `조금 달라요 (일치율 ${Math.round((data.ratio ?? 0) * 100)}%). 한 번 더 해 봐요.` });
      }
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : "판정하지 못했어요." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${CARD} mt-4 px-5 py-4`}>
      <div className="flex items-start gap-3">
        <div className="flex size-24 shrink-0 items-end justify-center">
          <PetArt kind={kind.id} className="size-24 origin-bottom transition-transform duration-500" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold text-slate-600">
            {stage.name} {kind.name} <span lang="ja">({kind.ja})</span>
          </p>
          <div className="relative mt-1 rounded-2xl bg-brand-50 px-3 py-2">
            <p className="text-lg font-bold">
              <JaRuby segments={line.ruby} />
            </p>
            <p className="text-sm text-slate-700">{line.pron}</p>
            <p className="text-sm text-slate-600">{line.ko}</p>
          </div>
        </div>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-100" aria-hidden="true">
        <div
          className="h-full rounded-full bg-gold-400"
          style={{ width: stage.next ? `${Math.min(100, (state.pet.growth / stage.next) * 100)}%` : "100%" }}
        />
      </div>
      <p className="mt-1 text-sm text-slate-600">
        {stage.next ? `간식 ${state.pet.growth} / ${stage.next}번이면 자라요` : "다 자랐어요!"}
      </p>
      <div className="mt-3 grid grid-cols-[auto_1fr] gap-2">
        <button type="button" className={SECONDARY_BUTTON} disabled={voice !== "ok"} onClick={() => speakJa(line.ja, line.ruby)}>
          듣기
        </button>
        {fed ? (
          <p className="flex min-h-12 items-center justify-center rounded-2xl bg-gold-50 px-3 text-base font-semibold text-gold-800">
            오늘 간식을 먹었어요. 내일 또 만나요!
          </p>
        ) : (
          <button type="button" className={PRIMARY_BUTTON} disabled={busy} onClick={practice}>
            {busy ? "듣는 중…" : "따라 말하고 간식 주기"}
          </button>
        )}
      </div>
      {message && (
        <p role="status" className={`mt-2 text-base font-semibold ${message.ok ? "text-brand-800" : "text-amber-800"}`}>
          {message.text}
        </p>
      )}
    </section>
  );
}
