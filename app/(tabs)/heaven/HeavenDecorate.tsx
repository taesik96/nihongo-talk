"use client";

import { useState } from "react";
import JaRuby from "@/components/JaRuby";
import { CoinIcon, ItemArt, PetArt } from "@/components/heaven/HeavenArt";
import HeavenScene from "@/components/heaven/HeavenScene";
import { buyItem, choosePet, ITEMS, josa, levelFromXp, PETS, placeItem, stageForLevel, useHeaven } from "@/lib/heaven";
import { kanaToKorean } from "@/lib/korean-pron";
import { CARD, FOCUS_RING } from "@/lib/ui";

// 집 꾸미기·펫 고르기 (Step 10 데모, 2026-11-30).
// 꾸미기는 정해진 자리에 고른 아이템을 넣는 방식 (끌어다 놓기 없음). 아이템을 사면 일본어 이름이 단어장에 들어간다.

const CHIP = `flex min-h-12 items-center justify-center rounded-xl border px-3 text-base font-semibold ${FOCUS_RING}`;

export default function HeavenDecorate() {
  const state = useHeaven();
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  if (!state) return <div className="mt-4 aspect-square w-full animate-pulse rounded-3xl bg-brand-100" />;

  const level = levelFromXp(state.xp);
  const stage = stageForLevel(level);
  const owned = ITEMS.filter((i) => state.owned.includes(i.id));

  return (
    <>
      <div className="mt-3 flex items-center justify-between">
        <p className="text-base font-semibold text-slate-600">
          Lv.{level} {stage.name}
        </p>
        <p className="flex items-center gap-1.5 text-lg font-bold text-gold-800">
          <CoinIcon />
          {state.points}
        </p>
      </div>

      <div className="mt-2">
        <HeavenScene state={state} stage={stage} onSlot={(slot) => setActiveSlot(slot === activeSlot ? null : slot)} activeSlot={activeSlot} />
      </div>
      <p className="mt-2 text-base text-slate-600">
        {activeSlot === null ? "그림의 + 자리를 누르면 산 아이템을 놓을 수 있어요." : `자리 ${activeSlot + 1}에 놓을 것을 골라 주세요.`}
      </p>

      {activeSlot !== null && (
        <section className={`${CARD} mt-2 px-4 py-3`}>
          {owned.length === 0 ? (
            <p className="text-base text-slate-600">아직 산 아이템이 없어요. 아래 가게에서 사 보세요.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {owned.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    placeItem(activeSlot, item.id);
                    setActiveSlot(null);
                  }}
                  className={`${CHIP} gap-1.5 border-brand-200 bg-white active:bg-brand-50`}
                >
                  <ItemArt id={item.id} className="size-8" />
                  {item.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  placeItem(activeSlot, null);
                  setActiveSlot(null);
                }}
                className={`${CHIP} border-slate-200 bg-white text-slate-600`}
              >
                비우기
              </button>
            </div>
          )}
        </section>
      )}

      {notice && (
        <p role="status" className="mt-3 rounded-xl bg-gold-50 px-4 py-3 text-base font-semibold text-gold-800">
          {notice}
        </p>
      )}

      <section className="mt-6">
        <h2 className="text-xl font-bold">아이템 가게</h2>
        <p className="text-base text-slate-600">사면 일본어 이름이 단어장에 들어가요.</p>
        <ul className="mt-3 grid grid-cols-2 gap-3">
          {ITEMS.map((item) => {
            const have = state.owned.includes(item.id);
            const locked = level < item.level;
            return (
              <li key={item.id} className={`${CARD} flex flex-col items-center px-3 py-3 text-center ${locked ? "opacity-60" : ""}`}>
                <ItemArt id={item.id} className="size-14" />
                <p className="mt-1 text-lg font-bold">
                  <JaRuby segments={item.ruby} />
                </p>
                <p className="text-sm text-slate-600">
                  {kanaToKorean(item.reading)} · {item.name}
                </p>
                {have ? (
                  <p className="mt-2 flex min-h-12 items-center text-base font-semibold text-brand-700">가지고 있어요</p>
                ) : locked ? (
                  <p className="mt-2 flex min-h-12 items-center text-sm font-semibold text-slate-600">
                    Lv.{item.level} {stageForLevel(item.level).name}부터
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={state.points < item.price}
                    onClick={() => {
                      if (buyItem(item.id)) setNotice(`「${item.ja}」(${josa(item.name, "을를")}) 샀어요. 단어장에도 넣었어요.`);
                    }}
                    className={`${CHIP} mt-2 w-full gap-1 border-gold-300 bg-gold-50 text-gold-800 active:bg-gold-100 disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400`}
                  >
                    <CoinIcon className="size-4" />
                    {item.price}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section id="pet" className="mt-8 scroll-mt-4">
        <h2 className="text-xl font-bold">펫</h2>
        <p className="text-base text-slate-600">하나를 골라 함께 지내요. 바꿔도 자란 만큼은 그대로예요.</p>
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {PETS.map((pet) => {
            const chosen = state.pet?.kind === pet.id;
            return (
              <li key={pet.id}>
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => {
                    choosePet(pet.id);
                    setNotice(`${josa(pet.name, "과와")} 함께해요! HOME에서 오늘의 한 문장을 같이 말해 보세요.`);
                  }}
                  className={`flex w-full flex-col items-center rounded-2xl border-2 px-2 py-3 ${FOCUS_RING} ${
                    chosen ? "border-gold-400 bg-gold-50" : "border-brand-100 bg-white active:bg-brand-50"
                  }`}
                >
                  <PetArt kind={pet.id} className="size-16" />
                  <span className="mt-1 text-base font-bold">{pet.name}</span>
                  <span className="text-sm text-slate-600">
                    <JaRuby segments={pet.ruby} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
