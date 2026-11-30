"use client";

import { useState } from "react";
import JaRuby from "@/components/JaRuby";
import AvatarFigure from "@/components/heaven/AvatarFigure";
import { CoinIcon } from "@/components/heaven/HeavenArt";
import {
  AVATAR_PARTS,
  hatFits,
  type AvatarKind,
  type AvatarLook,
  type AvatarPart,
} from "@/lib/avatar";
import {
  buyAvatarPart,
  josa,
  ownsPart,
  setLook,
  type HeavenState,
} from "@/lib/heaven";
import { kanaToKorean } from "@/lib/korean-pron";
import { FOCUS_RING } from "@/lib/ui";

// 옷가게: 내 캐릭터 꾸미기 (2026-12-01 관리자: 머리·옷·모자 따로 섞기).
// 조각을 누르면 바로 입어 보고, 가진 것이면 그대로 입는다. 안 가진 것은 [포인트로 사기]를 눌러야 내 것이 된다.

type Cat = "hair" | "color" | "body" | "acc";
const CATS: [Cat, string][] = [
  ["hair", "머리"],
  ["color", "머리 색"],
  ["body", "옷"],
  ["acc", "모자·안경"],
];

/** 이 조각을 입었을 때의 모습 */
function wear(
  look: AvatarLook,
  part: AvatarPart | null,
  kind: AvatarKind,
): AvatarLook {
  if (kind === "hat") return { ...look, hat: part?.id ?? null };
  if (kind === "glasses") return { ...look, glasses: !!part };
  if (!part) return look;
  const next = { ...look, [kind]: part.id };
  if (next.hat && !hatFits(next.hair)) next.hat = null;
  return next;
}

function isWorn(look: AvatarLook, part: AvatarPart): boolean {
  if (part.kind === "hat") return look.hat === part.id;
  if (part.kind === "glasses") return look.glasses;
  return look[part.kind] === part.id;
}

export default function AvatarShop({ state }: { state: HeavenState }) {
  const [cat, setCat] = useState<Cat>("hair");
  /** 입어 보는 중인 안 가진 조각 */
  const [trying, setTrying] = useState<AvatarPart | null>(null);
  const [notice, setNotice] = useState("");
  const shown = trying ? wear(state.look, trying, trying.kind) : state.look;
  const parts = AVATAR_PARTS.filter((p) =>
    cat === "acc" ? p.kind === "hat" || p.kind === "glasses" : p.kind === cat,
  );

  function pick(part: AvatarPart) {
    setNotice("");
    if (part.kind === "hat" && !hatFits(state.look.hair)) {
      setTrying(null);
      setNotice(
        "올림머리에는 모자를 쓸 수 없어요. 다른 머리 모양을 먼저 골라 주세요.",
      );
      return;
    }
    if (ownsPart(state, part.id)) {
      setTrying(null);
      // 쓰고 있는 모자·안경을 다시 누르면 벗는다
      if (
        (part.kind === "hat" || part.kind === "glasses") &&
        isWorn(state.look, part)
      )
        setLook(wear(state.look, null, part.kind));
      else setLook(wear(state.look, part, part.kind));
      return;
    }
    setTrying(trying?.id === part.id ? null : part);
  }

  function buy() {
    if (!trying) return;
    if (state.points < trying.price) {
      setNotice(
        `포인트가 모자라요 (${trying.price.toLocaleString()}P 필요). 공부하면 포인트가 쌓여요.`,
      );
      return;
    }
    if (buyAvatarPart(trying.id)) {
      setLook(wear(state.look, trying, trying.kind));
      setNotice(
        `「${trying.ja}」(${josa(trying.name, "을를")}) 단어장에 넣었어요.`,
      );
      setTrying(null);
    }
  }

  return (
    <div className="mt-3">
      <div className="flex gap-3">
        <div className="flex w-[5.5rem] shrink-0 flex-col items-center rounded-2xl bg-gradient-to-b from-brand-50 to-gold-50 px-1 pt-1 pb-1.5">
          <AvatarFigure
            look={shown}
            className="w-[4.6rem]"
            label="내 캐릭터 미리 보기"
          />
          {trying && (
            <span className="mt-0.5 text-sm font-semibold text-brand-700">
              입어 보는 중
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="grid grid-cols-2 gap-1.5"
            role="tablist"
            aria-label="꾸밀 곳"
          >
            {CATS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={cat === id}
                onClick={() => {
                  setCat(id);
                  setTrying(null);
                  setNotice("");
                }}
                className={`min-h-12 rounded-xl text-base font-bold ${FOCUS_RING} ${cat === id ? "bg-gold-100 text-gold-900" : "bg-slate-100 text-slate-600"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-2 min-h-12">
            {trying ? (
              <button
                type="button"
                onClick={buy}
                className={`flex min-h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-gold-500 px-2 text-lg font-bold text-white active:bg-gold-600 ${FOCUS_RING}`}
              >
                <CoinIcon />
                {trying.price.toLocaleString()}P로 사기
              </button>
            ) : (
              <p className="text-base leading-snug text-slate-600">
                누르면 바로 입어 봐요. 산 것은 옷장에 남아요.
              </p>
            )}
          </div>
        </div>
      </div>

      <ul className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
        {parts.map((part) => {
          const owned = ownsPart(state, part.id);
          const worn = isWorn(state.look, part);
          const on = trying?.id === part.id || (!trying && worn);
          const blocked = part.kind === "hat" && !hatFits(state.look.hair);
          return (
            <li key={part.id} className="w-[5.5rem] shrink-0">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => pick(part)}
                className={`flex w-full flex-col items-center rounded-2xl border-2 px-1 pt-1 pb-1.5 text-center ${FOCUS_RING} ${
                  on
                    ? "border-gold-400 bg-gold-50"
                    : "border-brand-100 bg-white"
                } ${blocked ? "opacity-50" : ""}`}
              >
                <span
                  className={`flex h-16 w-full justify-center overflow-hidden rounded-xl bg-brand-50 ${part.swatch || part.kind === "body" ? "items-center" : "items-start pt-1"}`}
                >
                  {part.swatch ? (
                    <span
                      className="size-10 rounded-full border-2 border-white shadow-card"
                      style={{ background: part.swatch }}
                    />
                  ) : (
                    // 머리·모자는 위쪽을, 옷은 몸 전체를 보여 준다
                    <AvatarFigure
                      look={wear(state.look, part, part.kind)}
                      className={
                        part.kind === "body"
                          ? "w-[2.1rem]"
                          : "w-[4.2rem] shrink-0"
                      }
                    />
                  )}
                </span>
                <span className="mt-1 text-sm leading-tight font-bold">
                  {part.name}
                </span>
                <span className="text-sm leading-tight font-semibold text-gold-800">
                  {worn
                    ? "입는 중"
                    : owned
                      ? "가짐"
                      : `${part.price.toLocaleString()}P`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-1 min-h-6 text-base text-slate-700" role="status">
        {notice ||
          (trying ? (
            <>
              <b>
                <JaRuby segments={trying.ruby} />
              </b>{" "}
              ({kanaToKorean(trying.reading)} · {trying.name})
            </>
          ) : (
            "HOME 땅에서 이 모습으로 걸어요. 전도 거리에서는 아직 기본 모습이에요."
          ))}
      </p>
    </div>
  );
}
