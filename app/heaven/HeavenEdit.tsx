"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import JaRuby from "@/components/JaRuby";
import { CoinIcon, PetArt } from "@/components/heaven/HeavenArt";
import AvatarShop from "@/components/heaven/AvatarShop";
import HeavenLand, { type Ghost } from "@/components/heaven/HeavenLand";
import {
  buyItem,
  cellFree,
  choosePet,
  expandLand,
  ITEMS,
  josa,
  landSizeOf,
  LANDS,
  levelFromXp,
  MAX_LEVEL,
  movePlaced,
  PETS,
  placeFromBag,
  readHeaven,
  STAGES,
  stageForLevel,
  storePlaced,
  useHeaven,
  xpForLevel,
} from "@/lib/heaven";
import { kanaToKorean } from "@/lib/korean-pron";
import { FOCUS_RING } from "@/lib/ui";

// 천국의 집 꾸미기 (Step 10 데모 2차, 2026-11-30 예시 화면 3번).
// 아래에서 물건을 고르고 땅의 빈칸을 누르면 미리 보기 → ✓ 놓기 / ↻ 돌리기 / ✕ 취소.
// 놓은 물건을 누르면 옮기기·돌리기·가방에 넣기. 땅은 레벨로 저절로, 포인트로 먼저 넓힌다.

type Tab = "items" | "pet" | "avatar" | "land";
const TABS: Tab[] = ["items", "pet", "avatar", "land"];
/* eslint-disable @next/next/no-img-element -- 작은 그림 */

export default function HeavenEdit() {
  const state = useHeaven();
  // HOME 땅의 표지판(공방·목장·옷가게)에서 ?tab=으로 바로 그 탭을 연다 (2026-12-01)
  const asked = useSearchParams().get("tab");
  const [tab, setTab] = useState<Tab>(TABS.includes(asked as Tab) ? (asked as Tab) : "items");
  const [item, setItem] = useState<string | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [moving, setMoving] = useState(false);
  const [notice, setNotice] = useState("");

  if (!state) return <div className="h-[calc(100dvh-var(--nav-h))] w-full animate-pulse bg-brand-100" aria-label="불러오는 중" />;

  const level = levelFromXp(state.xp);
  const stage = stageForLevel(level);
  const from = xpForLevel(level);
  const to = xpForLevel(level + 1);
  const progress = level >= MAX_LEVEL ? 1 : (state.xp - from) / (to - from);
  const size = landSizeOf(state);
  const nextLand = LANDS.find((l) => l.size > size);
  const chosen = ITEMS.find((i) => i.id === item) ?? null;
  const picked = state.placed.find((p) => p.uid === selected) ?? null;
  const pickedItem = picked ? ITEMS.find((i) => i.id === picked.item) : null;

  function clearAll() {
    setItem(null);
    setGhost(null);
    setSelected(null);
    setMoving(false);
  }

  function onCell(x: number, y: number) {
    setNotice("");
    if (picked && moving) {
      if (movePlaced(picked.uid, x, y, picked.flip)) {
        setMoving(false);
        setSelected(null);
      } else setNotice("그 칸에는 옮길 수 없어요. 빈칸을 눌러 주세요.");
      return;
    }
    if (chosen) {
      if (cellFree(readHeaven(), x, y)) setGhost({ item: chosen.id, x, y, flip: ghost?.flip ?? false });
      else setNotice("빈칸을 눌러 주세요.");
      return;
    }
    const there = state!.placed.find((p) => p.x === x && p.y === y);
    setSelected(there ? there.uid : null);
  }

  function confirmGhost() {
    if (!ghost || !chosen) return;
    const have = state!.inv[chosen.id] ?? 0;
    if (have <= 0) {
      if (state!.points < chosen.price) {
        setNotice(`포인트가 모자라요 (${chosen.price}P 필요). 공부하면 포인트가 쌓여요.`);
        return;
      }
      const first = !state!.owned.includes(chosen.id);
      buyItem(chosen.id);
      if (first) setNotice(`「${chosen.ja}」(${josa(chosen.name, "을를")}) 단어장에 넣었어요.`);
    }
    placeFromBag(chosen.id, ghost.x, ghost.y, ghost.flip);
    setGhost(null);
  }

  return (
    <div className="flex h-[calc(100dvh-var(--nav-h))] flex-col bg-[#a8d0ff]">
      {/* 위: 뒤로, 레벨, 포인트 */}
      <div className="flex items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
        <Link href="/" prefetch aria-label="HOME으로" className={`flex size-12 shrink-0 items-center justify-center rounded-full bg-white/90 shadow-card ${FOCUS_RING}`}>
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <div className="min-w-0 flex-1 rounded-2xl bg-white/90 px-3 py-1.5 shadow-card">
          <p className="truncate text-base font-bold">
            Lv.{level} {stage.name}
          </p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-brand-100" aria-hidden="true">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <p className="flex shrink-0 items-center gap-1 rounded-full bg-white/90 px-3 py-2 text-lg font-bold text-gold-800 shadow-card" aria-label={`포인트 ${state.points}`}>
          <CoinIcon />
          {state.points.toLocaleString()}
        </p>
      </div>

      {/* 땅 */}
      <div className="relative flex min-h-0 flex-1 items-center overflow-y-auto">
        <HeavenLand
          state={state}
          edit
          ghost={ghost}
          marked={picked ? { x: picked.x, y: picked.y } : null}
          highlightFree={!!chosen || moving}
          onCell={onCell}
          onGhostConfirm={confirmGhost}
          onGhostFlip={() => setGhost((g) => (g ? { ...g, flip: !g.flip } : g))}
          onGhostCancel={() => setGhost(null)}
        />
      </div>

      {/* 아래 판 */}
      <section className="rounded-t-3xl bg-white px-4 pt-3 pb-[max(0.75rem,var(--bar-safe))] shadow-[0_-8px_24px_rgb(12_74_110/0.15)]">
        <div className="grid grid-cols-4 gap-1.5" role="tablist">
          {(
            [
              ["items", "꾸미기"],
              ["pet", "펫"],
              ["avatar", "캐릭터"],
              ["land", "땅"],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => {
                setTab(id);
                clearAll();
                setNotice("");
              }}
              className={`min-h-12 rounded-xl text-base font-bold ${FOCUS_RING} ${tab === id ? "bg-brand-600 text-white" : "bg-brand-50 text-slate-600"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "items" && (
          <>
            <ul className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
              {ITEMS.map((it) => {
                const locked = level < it.level;
                const have = state.inv[it.id] ?? 0;
                const on = item === it.id;
                return (
                  <li key={it.id} className="w-[5.5rem] shrink-0">
                    <button
                      type="button"
                      disabled={locked}
                      aria-pressed={on}
                      onClick={() => {
                        setSelected(null);
                        setMoving(false);
                        setGhost(null);
                        setNotice("");
                        setItem(on ? null : it.id);
                      }}
                      className={`flex w-full flex-col items-center rounded-2xl border-2 px-1 pt-1 pb-1.5 text-center ${FOCUS_RING} ${
                        on ? "border-gold-400 bg-gold-50" : "border-brand-100 bg-white"
                      } ${locked ? "opacity-50" : ""}`}
                    >
                      <span className="flex size-16 items-center justify-center rounded-xl bg-brand-50">
                        <img src={`/game/home/${it.sprite}.webp`} alt="" className="max-h-14 max-w-14 object-contain" />
                      </span>
                      <span className="mt-1 text-sm leading-tight font-bold">{it.name}</span>
                      <span className="text-sm leading-tight font-semibold text-gold-800">
                        {locked ? `Lv.${it.level}` : have > 0 ? `가방 ${have}개` : `${it.price}P`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-2 min-h-12">
              {picked && pickedItem ? (
                moving ? (
                  <p className="text-base font-semibold text-brand-800">옮길 빈칸을 눌러 주세요.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <button type="button" onClick={() => setMoving(true)} className={`min-h-12 rounded-xl bg-brand-50 text-base font-bold text-brand-800 ${FOCUS_RING}`}>
                      옮기기
                    </button>
                    <button type="button" onClick={() => movePlaced(picked.uid, picked.x, picked.y, !picked.flip)} className={`min-h-12 rounded-xl bg-brand-50 text-base font-bold text-brand-800 ${FOCUS_RING}`}>
                      ↻ 돌리기
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        storePlaced(picked.uid);
                        setSelected(null);
                      }}
                      className={`min-h-12 rounded-xl bg-slate-100 text-base font-bold text-slate-700 ${FOCUS_RING}`}
                    >
                      가방에 넣기
                    </button>
                  </div>
                )
              ) : chosen ? (
                <p className="text-base text-slate-700">
                  <b>
                    <JaRuby segments={chosen.ruby} />
                  </b>{" "}
                  ({kanaToKorean(chosen.reading)} · {chosen.name}) 놓을 빈칸을 눌러 주세요
                </p>
              ) : (
                <p className="text-base text-slate-600">물건을 고르고 땅의 빈칸을 눌러요. 놓은 물건을 누르면 옮길 수 있어요.</p>
              )}
              {notice && (
                <p role="status" className="mt-1 text-base font-semibold text-gold-800">
                  {notice}
                </p>
              )}
            </div>
          </>
        )}

        {tab === "pet" && (
          <>
          {/* 2026-12-01 펫이 8마리라 옆으로 넘겨 본다 (땅이 가려지지 않게) */}
          <ul className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
            {PETS.map((pet) => {
              const on = state.pet?.kind === pet.id;
              return (
                <li key={pet.id} className="w-[5.5rem] shrink-0">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      choosePet(pet.id);
                      setNotice(`${josa(pet.name, "과와")} 함께해요!`);
                    }}
                    className={`flex w-full flex-col items-center rounded-2xl border-2 px-2 py-2 ${FOCUS_RING} ${on ? "border-gold-400 bg-gold-50" : "border-brand-100 bg-white"}`}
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
          <p role="status" className="mt-1 min-h-6 text-base font-semibold text-gold-800">
            {notice || "펫을 고르면 HOME 땅에서 함께 걸어요. 간식을 주면 자라요."}
          </p>
          </>
        )}

        {tab === "avatar" && <AvatarShop state={state} />}

        {tab === "land" && (
          <div className="mt-3 flex flex-col gap-2">
            <p className="text-lg font-bold">
              지금 땅: {size}×{size}칸
            </p>
            {nextLand ? (
              <>
                <p className="text-base text-slate-700">
                  Lv.{nextLand.level}이 되면 {nextLand.size}×{nextLand.size}칸으로 저절로 넓어져요 (지금 Lv.{level}).
                </p>
                <button
                  type="button"
                  disabled={state.points < nextLand.price}
                  onClick={() => {
                    if (expandLand()) setNotice(`땅이 ${nextLand.size}×${nextLand.size}칸이 됐어요!`);
                  }}
                  className={`flex min-h-12 items-center justify-center gap-1.5 rounded-2xl bg-gold-500 text-lg font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 ${FOCUS_RING}`}
                >
                  <CoinIcon />
                  {nextLand.price}P로 지금 넓히기
                </button>
              </>
            ) : (
              <p className="text-base text-slate-700">가장 넓은 땅이에요.</p>
            )}
            {/* 집이 자라는 길 (2026-12-01 단계 그림): 지난 단계·지금·앞으로 */}
            <p className="mt-2 text-lg font-bold">집이 자라는 길</p>
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {STAGES.map((st) => {
                const now = st.id === stage.id;
                const open = level >= st.from;
                return (
                  <li key={st.id} className={`flex w-[5.5rem] shrink-0 flex-col items-center rounded-2xl border-2 px-1 pt-1 pb-1.5 text-center ${now ? "border-gold-400 bg-gold-50" : "border-brand-100 bg-white"}`}>
                    <span className="flex size-16 items-center justify-center rounded-xl bg-brand-50">
                      <img src={`/game/home/${st.sprite}.webp`} alt="" className={`max-h-14 max-w-14 object-contain ${open ? "" : "opacity-40 grayscale"}`} />
                    </span>
                    <span className="mt-1 text-sm leading-tight font-bold">{st.name}</span>
                    <span className="text-sm leading-tight font-semibold text-gold-800">{now ? "지금" : `Lv.${st.from}`}</span>
                  </li>
                );
              })}
            </ul>
            {notice && (
              <p role="status" className="text-base font-semibold text-gold-800">
                {notice}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
