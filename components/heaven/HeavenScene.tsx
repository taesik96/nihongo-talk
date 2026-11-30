"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ITEMS, type HeavenState, type Stage } from "@/lib/heaven";
import { FOCUS_RING } from "@/lib/ui";
import { ItemArt } from "./HeavenArt";

// 천국의 집 장면: 집 단계 그림 + 마당 자리에 놓은 아이템 + (HOME이면) 그림 속 길 안내 표지판.
// 데모 (2026-11-30): 그림은 초가집 시안 한 장뿐이라, 다른 단계는 이름표만 보여 준다.

/** 마당 자리 (그림 위의 위치, %) */
export const SLOT_POSITIONS = [
  { left: 11, top: 58 },
  { left: 89, top: 58 },
  { left: 25, top: 75 },
  { left: 75, top: 75 },
];

export type Signpost = { href: string; label: string; sub: string; left: number; top: number; icon: ReactNode };

export default function HeavenScene({
  state,
  stage,
  signposts = [],
  onSlot,
  activeSlot,
}: {
  state: HeavenState;
  stage: Stage;
  signposts?: Signpost[];
  /** 꾸미기 화면: 자리를 누르면 */
  onSlot?: (slot: number) => void;
  activeSlot?: number | null;
}) {
  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-gradient-to-b from-brand-200 via-brand-100 to-gold-50 shadow-card">
      {stage.image ? (
        <Image src={stage.image} alt={`내 천국의 집: ${stage.name}`} fill sizes="(max-width: 448px) 100vw, 448px" className="object-cover" priority />
      ) : (
        <div className="absolute inset-x-0 top-[14%] flex flex-col items-center px-8 text-center">
          <p className="text-3xl font-bold text-brand-900">{stage.name}</p>
          <p lang="ja" className="mt-1 text-lg text-brand-800">
            {stage.ja}
          </p>
          <p className="mt-3 text-base text-slate-600">이 단계 그림은 그림체를 고른 뒤 만들어요.</p>
        </div>
      )}

      {state.slots.map((itemId, slot) => {
        const item = ITEMS.find((i) => i.id === itemId);
        const pos = SLOT_POSITIONS[slot];
        if (!onSlot && !item) return null;
        const body = item ? (
          <span className="flex size-14 items-center justify-center rounded-full bg-white/90 shadow-card ring-2 ring-gold-300">
            <ItemArt id={item.id} className="size-11" />
          </span>
        ) : (
          <span className="flex size-14 items-center justify-center rounded-full border-2 border-dashed border-white bg-white/50 text-2xl font-bold text-brand-700">
            +
          </span>
        );
        const style = { left: `${pos.left}%`, top: `${pos.top}%` };
        return onSlot ? (
          <button
            key={slot}
            type="button"
            aria-label={item ? `자리 ${slot + 1}: ${item.name}` : `자리 ${slot + 1}: 비어 있음`}
            aria-pressed={activeSlot === slot}
            onClick={() => onSlot(slot)}
            style={style}
            className={`absolute flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full ${FOCUS_RING} ${
              activeSlot === slot ? "outline-4 outline-gold-500" : ""
            }`}
          >
            {body}
          </button>
        ) : (
          <span key={slot} style={style} className="absolute -translate-x-1/2 -translate-y-1/2" title={item?.name}>
            {body}
          </span>
        );
      })}

      {signposts.map((sign) => (
        <Link
          key={sign.href}
          href={sign.href}
          prefetch
          style={{ left: `${sign.left}%`, top: `${sign.top}%` }}
          className={`absolute flex min-h-12 -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-2xl border-2 border-[#a16207] bg-[#fef3c7]/95 px-2.5 py-1 text-left whitespace-nowrap shadow-card active:scale-95 ${FOCUS_RING}`}
        >
          <span aria-hidden="true" className="text-[#92400e]">
            {sign.icon}
          </span>
          <span>
            <span className="block text-base leading-tight font-bold text-[#78350f]">{sign.label}</span>
            <span className="block text-sm leading-tight text-[#92400e]">{sign.sub}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
