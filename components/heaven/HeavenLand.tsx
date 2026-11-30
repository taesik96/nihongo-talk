"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import AvatarFigure from "@/components/heaven/AvatarFigure";
import { avatarStand, isDefaultLook, type AvatarView } from "@/lib/avatar";
import { spriteRatio } from "@/lib/game-sprites";
import { cellFree, HOUSE_CELLS, ITEMS, landSizeOf, LANDS, stageForLevel, levelFromXp, type HeavenState } from "@/lib/heaven";
import { FOCUS_RING } from "@/lib/ui";

// 천국의 집 타일 땅 (Step 10 데모 2차, 2026-11-30 관리자가 예시 화면을 보고 확정).
// 구름 위에 뜬 네모 땅을 위에서 비스듬히 본다. 칸마다 물건 하나. 집은 뒤쪽 가운데 2×2.
// 크기는 모두 cqw(감싼 상자 가로의 %)라 화면 폭이 달라도 같은 모양이다.
/* eslint-disable @next/next/no-img-element -- 겹쳐 그리는 그림이라 크기를 직접 맞춘다 */

export type Signpost = { href: string; label: string; sub: string; icon: ReactNode };
export type Ghost = { item: string; x: number; y: number; flip: boolean };

type Walker = { x: number; y: number; face: "front" | "back" | "side"; flip: boolean; moving: boolean };

const GRASS =
  "linear-gradient(to right, rgb(74 120 22 / 0.22) 0.3cqw, transparent 0.3cqw), linear-gradient(to bottom, rgb(74 120 22 / 0.22) 0.3cqw, transparent 0.3cqw), radial-gradient(circle at 30% 20%, #b9df5c, #a2cf45 60%, #94c23b)";

export default function HeavenLand({
  state,
  edit = false,
  ghost = null,
  marked = null,
  highlightFree = false,
  onCell,
  onGhostConfirm,
  onGhostFlip,
  onGhostCancel,
  signposts = [],
}: {
  state: HeavenState;
  edit?: boolean;
  ghost?: Ghost | null;
  /** 고른 칸 (놓은 물건을 고르거나 옮길 때) */
  marked?: { x: number; y: number } | null;
  /** 놓을 수 있는 빈칸을 밝게 */
  highlightFree?: boolean;
  onCell?: (x: number, y: number) => void;
  onGhostConfirm?: () => void;
  onGhostFlip?: () => void;
  onGhostCancel?: () => void;
  signposts?: Signpost[];
}) {
  const n = landSizeOf(state);
  const next = LANDS.find((l) => l.size > n);
  const ring = next ? 1 : 0;
  // 열릴 땅(둘레)은 가장자리에 조금만 보이게 해서 지금 땅을 크게 그린다 (예시 그림처럼)
  const g = n + ring * 0.9;
  const tw = 96 / g; // 칸 가로 (cqw)
  const th = tw * 0.56; // 칸 세로 (비스듬히 봐서 납작하다)
  const bx = (100 - n * tw) / 2;
  const top = tw * 2.5 + ring * th * 0.6;
  // 표지판이 3개를 넘으면 두 줄 (2026-12-01: 공방·목장·옷가게를 더함)
  const height = top + n * th + tw * (signposts.length > 3 ? 4.3 : signposts.length ? 2.9 : 1.8);
  const half = n / 2;
  const cellLeft = (x: number) => bx + (x + half) * tw;
  const cellTop = (y: number) => top + (y + half) * th;
  const level = levelFromXp(state.xp);
  const stage = stageForLevel(level);

  const walkers = useWalkers(state, !edit);

  /** 칸 위에 서는 그림 (아래 가운데가 칸 가운데보다 조금 아래) */
  const stand = (key: string, x: number, y: number, widthTiles: number, z: number, extra?: { flip?: boolean; opacity?: number; hop?: boolean; cx?: number; ratio?: number }) => {
    const w = widthTiles * tw;
    const h = w * (extra?.ratio ?? spriteRatio(key));
    const cx = extra?.cx ?? cellLeft(x) + tw / 2;
    const footY = cellTop(y) + th * 0.78;
    return {
      style: {
        left: `${cx - w / 2}cqw`,
        top: `${footY - h}cqw`,
        width: `${w}cqw`,
        height: `${h}cqw`,
        zIndex: z,
        opacity: extra?.opacity,
        transform: extra?.flip ? "scaleX(-1)" : undefined,
      },
    };
  };
  const zOf = (x: number, y: number) => 100 + (y + 10) * 30 + (x + 10);
  /** 꾸민 캐릭터: 기본 캐릭터 그림(키 0.78칸 폭의 me-front)과 같은 키로, 발끝을 칸에 맞춰 세운다 (모자는 위로 더 나온다) */
  const standAvatar = (view: AvatarView, x: number, y: number, z: number, flip: boolean) => {
    const v = avatarStand(view);
    const figH = 0.78 * tw * spriteRatio("trip/me-front");
    const h = figH * v.scale;
    const w = h / v.ratio;
    const footY = cellTop(y) + th * 0.78;
    return {
      style: {
        left: `${cellLeft(x) + tw / 2 - w * v.cx}cqw`,
        top: `${footY - h * v.bottom}cqw`,
        width: `${w}cqw`,
        height: `${h}cqw`,
        zIndex: z,
        transformOrigin: `${v.cx * 100}% ${v.bottom * 100}%`,
        transform: flip ? "scaleX(-1)" : undefined,
      },
    };
  };

  const cells: { x: number; y: number }[] = [];
  for (let y = -half; y < half; y++) for (let x = -half; x < half; x++) cells.push({ x, y });
  const ringCells: { x: number; y: number }[] = [];
  if (ring) {
    for (let y = -half - 1; y <= half; y++)
      for (let x = -half - 1; x <= half; x++) if (x < -half || x >= half || y < -half || y >= half) ringCells.push({ x, y });
  }

  return (
    <div className="@container relative isolate w-full overflow-hidden bg-gradient-to-b from-[#7db7fb] via-[#a8d0ff] to-[#d4e9ff]">
      <div className="relative" style={{ height: `${height}cqw` }}>
        {/* 먼 구름 */}
        <img src="/game/home/cloud.webp" alt="" className="absolute opacity-80" style={{ left: "2cqw", top: "3cqw", width: "24cqw" }} />
        <img src="/game/home/cloud.webp" alt="" className="absolute opacity-70" style={{ right: "4cqw", top: "9cqw", width: "20cqw" }} />

        {/* 땅 밑 구름 (땅 둘레를 감싼다) */}
        {[
          [-0.18, 0.62, 0.5],
          [0.22, 0.75, 0.55],
          [0.55, 0.7, 0.5],
          [-0.22, 0.25, 0.38],
          [0.86, 0.25, 0.38],
        ].map(([fx, fy, fw], i) => (
          <img
            key={i}
            src="/game/home/cloud.webp"
            alt=""
            className="absolute"
            style={{ left: `${bx + fx * n * tw}cqw`, top: `${top + fy * n * th}cqw`, width: `${fw * n * tw}cqw`, zIndex: 1 }}
          />
        ))}

        {/* 아직 안 열린 땅 (흐리게) */}
        {ringCells.map(({ x, y }) => (
          <div
            key={`r${x},${y}`}
            className="absolute rounded-[1cqw]"
            style={{
              left: `${cellLeft(x) + tw * 0.08}cqw`,
              top: `${cellTop(y) + th * 0.1}cqw`,
              width: `${tw * 0.84}cqw`,
              height: `${th * 0.8}cqw`,
              background: "#c9e7a0",
              opacity: 0.45,
              zIndex: 2,
            }}
          />
        ))}

        {/* 땅 */}
        <div
          className="absolute"
          style={{
            left: `${bx}cqw`,
            top: `${top}cqw`,
            width: `${n * tw}cqw`,
            height: `${n * th}cqw`,
            borderRadius: `${tw * 0.45}cqw`,
            backgroundImage: GRASS,
            backgroundSize: `${tw}cqw ${th}cqw, ${tw}cqw ${th}cqw, 100% 100%`,
            boxShadow: `0 ${th * 0.35}cqw 0 #7fb037, 0 ${th * 0.55}cqw ${th}cqw rgb(30 64 175 / 0.18)`,
            zIndex: 3,
          }}
        />

        {/* 고른 칸·놓을 칸 표시 */}
        {highlightFree &&
          cells
            .filter(({ x, y }) => cellFree(state, x, y))
            .map(({ x, y }) => (
              <span
                key={`f${x},${y}`}
                className="absolute rounded-[0.8cqw] bg-white/25"
                style={{ left: `${cellLeft(x) + tw * 0.06}cqw`, top: `${cellTop(y) + th * 0.08}cqw`, width: `${tw * 0.88}cqw`, height: `${th * 0.84}cqw`, zIndex: 4 }}
              />
            ))}
        {(ghost ?? marked) && (
          <span
            className="absolute rounded-[1cqw] border-[0.6cqw] border-dashed border-white bg-gold-200/60 shadow-[0_0_0_0.6cqw_#f59e0b]"
            style={{
              left: `${cellLeft((ghost ?? marked)!.x)}cqw`,
              top: `${cellTop((ghost ?? marked)!.y)}cqw`,
              width: `${tw}cqw`,
              height: `${th}cqw`,
              zIndex: 5,
            }}
          />
        )}

        {/* 집 (뒤쪽 가운데 2×2). 레벨이 오르면 그림이 바뀐다 (초가집 → … → 행성) */}
        <img
          src={`/game/home/${stage.sprite}.webp`}
          alt={`내 천국의 집: ${stage.name}`}
          className="absolute"
          {...stand(`home/${stage.sprite}`, -1, -2, stage.width, zOf(0, -2), { cx: cellLeft(0) })}
        />

        {/* 놓은 물건 */}
        {state.placed.map((p) => {
          const item = ITEMS.find((i) => i.id === p.item);
          if (!item) return null;
          const flat = item.sprite === "stones";
          return (
            <img
              key={p.uid}
              src={`/game/home/${item.sprite}.webp`}
              alt={item.name}
              className="absolute"
              {...stand(`home/${item.sprite}`, p.x, p.y, item.width, flat ? 6 : zOf(p.x, p.y), { flip: p.flip })}
            />
          );
        })}

        {/* 내 캐릭터와 펫 (꾸미기 중에는 서 있다). 옷가게에서 꾸민 모습이면 그 모습으로 걷는다 (앞·뒤·옆 조각) */}
        {isDefaultLook(state.look) ? (
          <img
            src={`/game/trip/me-${walkers.me.face}.webp`}
            alt="나"
            className={`absolute transition-[left,top] duration-[1600ms] ease-linear ${walkers.me.moving ? "land-hop" : ""}`}
            {...stand(`trip/me-${walkers.me.face}`, walkers.me.x, walkers.me.y, 0.78, zOf(walkers.me.x, walkers.me.y) + 1, { flip: walkers.me.flip })}
          />
        ) : (
          <span
            className={`absolute transition-[left,top] duration-[1600ms] ease-linear ${walkers.me.moving ? "land-hop" : ""}`}
            {...standAvatar(walkers.me.face, walkers.me.x, walkers.me.y, zOf(walkers.me.x, walkers.me.y) + 1, walkers.me.flip)}
          >
            <AvatarFigure look={state.look} view={walkers.me.face} className="w-full" label="나" />
          </span>
        )}
        {state.pet && (
          <img
            src={`/game/home/${state.pet.kind}.webp`}
            alt="내 펫"
            className={`absolute transition-[left,top] duration-[1600ms] ease-linear ${walkers.pet.moving ? "land-hop" : ""}`}
            {...stand(`home/${state.pet.kind}`, walkers.pet.x, walkers.pet.y, state.pet.growth >= 15 ? 0.95 : state.pet.growth >= 5 ? 0.85 : 0.75, zOf(walkers.pet.x, walkers.pet.y) + 1, {
              flip: walkers.pet.flip,
            })}
          />
        )}

        {/* 놓기 전에 미리 보기 */}
        {ghost &&
          (() => {
            const item = ITEMS.find((i) => i.id === ghost.item);
            if (!item) return null;
            return (
              <>
                <img
                  src={`/game/home/${item.sprite}.webp`}
                  alt=""
                  className="pointer-events-none absolute"
                  {...stand(`home/${item.sprite}`, ghost.x, ghost.y, item.width, 900, { flip: ghost.flip, opacity: 0.75 })}
                />
                <div
                  className="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center gap-[1cqw]"
                  style={{ left: `${cellLeft(ghost.x) + tw / 2}cqw`, top: `${cellTop(ghost.y) - item.width * tw * spriteRatio(`home/${item.sprite}`) * 0.75}cqw`, zIndex: 1000 }}
                >
                  <span className="rounded-full bg-white px-3 py-1 text-sm font-bold whitespace-nowrap text-slate-800 shadow-card">여기에 놓을까요?</span>
                  <span className="flex gap-2">
                    <button type="button" onClick={onGhostConfirm} aria-label="놓기" className={`flex size-12 items-center justify-center rounded-full bg-emerald-600 text-2xl font-extrabold text-white shadow-card ${FOCUS_RING}`}>
                      ✓
                    </button>
                    <button type="button" onClick={onGhostFlip} aria-label="좌우로 돌리기" className={`flex size-12 items-center justify-center rounded-full bg-white text-2xl font-extrabold text-brand-700 shadow-card ${FOCUS_RING}`}>
                      ↻
                    </button>
                    <button type="button" onClick={onGhostCancel} aria-label="취소" className={`flex size-12 items-center justify-center rounded-full bg-white text-2xl font-extrabold text-red-700 shadow-card ${FOCUS_RING}`}>
                      ✕
                    </button>
                  </span>
                </div>
              </>
            );
          })()}

        {/* 꾸미기: 칸 누르기 */}
        {edit &&
          cells.map(({ x, y }) => (
            <button
              key={`c${x},${y}`}
              type="button"
              aria-label={`칸 ${x + half + 1}, ${y + half + 1}`}
              onClick={() => onCell?.(x, y)}
              disabled={HOUSE_CELLS.some(([hx, hy]) => hx === x && hy === y)}
              className="absolute focus-visible:outline-3 focus-visible:outline-brand-600"
              style={{ left: `${cellLeft(x)}cqw`, top: `${cellTop(y)}cqw`, width: `${tw}cqw`, height: `${th}cqw`, zIndex: 950 }}
            />
          ))}

        {/* 넓힐 땅 안내 */}
        {next && (
          <span
            className="absolute flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-sm font-bold whitespace-nowrap text-slate-700 shadow-card"
            style={{ right: "3cqw", top: "3cqw", zIndex: 960 }}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Lv.{next.level}에 {next.size}×{next.size}
          </span>
        )}

        {/* HOME: 그림 아래 길 안내 표지판 */}
        {signposts.length > 0 && (
          <div className="absolute inset-x-0 grid grid-cols-3 gap-1.5 px-2" style={{ bottom: "2.5cqw", zIndex: 970 }}>
            {signposts.map((sign) => (
              <Link
                key={sign.href}
                href={sign.href}
                prefetch
                className={`flex min-h-12 min-w-0 items-center gap-1 rounded-2xl border-2 border-[#a16207] bg-[#fef3c7]/95 px-2 py-1 text-left whitespace-nowrap shadow-card active:scale-95 ${FOCUS_RING}`}
              >
                <span aria-hidden="true" className="text-[#92400e]">
                  {sign.icon}
                </span>
                <span className="min-w-0">
                  <span className="block text-base leading-tight font-bold text-[#78350f]">{sign.label}</span>
                  <span className="block truncate text-sm leading-tight text-[#92400e]">{sign.sub}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** 내 캐릭터와 펫이 빈칸을 천천히 돌아다닌다 (2~4초마다 옆 칸으로) */
function useWalkers(state: HeavenState, active: boolean) {
  const [walkers, setWalkers] = useState<{ me: Walker; pet: Walker }>({
    me: { x: 1, y: -1, face: "front", flip: false, moving: false },
    pet: { x: 1, y: 0, face: "front", flip: false, moving: false },
  });

  useEffect(() => {
    if (!active) return;
    const timers: number[] = [];
    const tick = (who: "me" | "pet") => {
      setWalkers((current) => {
        const w = current[who];
        const other = current[who === "me" ? "pet" : "me"];
        const steps = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].sort(() => Math.random() - 0.5);
        for (const [dx, dy] of steps) {
          const x = w.x + dx;
          const y = w.y + dy;
          const blocked = !cellFree(state, x, y) && !state.placed.some((p) => p.x === x && p.y === y && p.item === "C3");
          if (blocked || (other.x === x && other.y === y)) continue;
          const face = dx !== 0 ? "side" : dy < 0 ? "back" : "front";
          return { ...current, [who]: { x, y, face: who === "pet" ? "front" : face, flip: dx > 0 ? who === "me" : dx < 0 ? who === "pet" : w.flip, moving: true } };
        }
        return current;
      });
      timers.push(window.setTimeout(() => setWalkers((c) => ({ ...c, [who]: { ...c[who], moving: false, face: who === "me" ? "front" : c[who].face } })), 1600));
      timers.push(window.setTimeout(() => tick(who), 2600 + Math.random() * 2600));
    };
    timers.push(window.setTimeout(() => tick("me"), 1800));
    timers.push(window.setTimeout(() => tick("pet"), 1100));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [state, active]);

  return walkers;
}
