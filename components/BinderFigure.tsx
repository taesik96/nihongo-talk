"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { BINDER_H, BINDER_W, type BinderFigureData } from "@/lib/binder";

// 전도바인더 그림의 한 부분을 확대해 보여 준다 (2026-12-05). 누르면 그 쪽 전체를 크게 본다.
// 확대: 그림 상자는 고른 부분의 가로세로 비율로 만들고, 쪽 그림 전체를 그만큼 키워 그 부분만 보이게 옮긴다.
// zoomIn (2026-12-05 관리자: "줌인 하듯이"): 처음에는 쪽 전체를 보여 주고, 잠깐 뒤 그 부분으로 카메라가 다가가듯 확대한다.
// 움직이는 동안만 px로 크기를 정하고, 다 움직이면 비율(%)로 돌아가 화면 폭이 바뀌어도 맞는다.

const ZOOM_PAUSE_MS = 600; // 쪽 전체를 보여 주는 시간
const ZOOM_MS = 1200; // 확대하는 시간

/* eslint-disable @next/next/no-img-element -- 쪽 그림의 일부만 잘라 보이게 크기·위치를 직접 정한다 */
/** maxVh: 화면 높이의 몇 %까지 그림을 키울지 (기본 42: 카드 글이 함께 보이게) */
export default function BinderFigure({
  figure,
  maxVh = 42,
  zoomIn: zoomWanted = false,
  onZoomed,
}: {
  figure: BinderFigureData;
  maxVh?: number;
  /** 쪽 전체에서 이 부분으로 확대해 들어가는 움직임을 보여 줄지 */
  zoomIn?: boolean;
  /** 확대가 끝나면 (움직임 없이 보여 주면 바로) 부른다 */
  onZoomed?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { x, y, w, h } = figure.region;
  // 쪽 전체를 보여 주는 카드는 확대할 곳이 없다
  const zoomIn = zoomWanted && !(w === BINDER_W && h === BINDER_H);
  /** 가로로 긴 띠 (글 두세 줄): "전체 보기" 표를 그림 위에 얹으면 글자를 가린다 */
  const wide = h / w < 0.45;
  const boxRef = useRef<HTMLButtonElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  /** whole: 쪽 전체(px) → zooming: 확대 중(px) → done: 끝(%) */
  const [stage, setStage] = useState<"whole" | "zooming" | "done">(zoomIn ? "whole" : "done");
  const [boxW, setBoxW] = useState(0);
  const onZoomedRef = useRef(onZoomed);
  useEffect(() => {
    onZoomedRef.current = onZoomed;
  });

  // 상자 폭을 잰다 (움직이는 동안 px로 계산하려고)
  useLayoutEffect(() => {
    if (!zoomIn) return;
    setBoxW(boxRef.current?.getBoundingClientRect().width ?? 0);
  }, [zoomIn]);

  // 그림을 다 받은 뒤 잠깐 쪽 전체를 보여 주고 확대한다. 움직임 줄이기 설정이면 바로 끝 모습.
  useEffect(() => {
    if (!zoomIn) {
      onZoomedRef.current?.();
      return;
    }
    if (!boxW) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 움직임 없이 끝 모습으로
      setStage("done");
      onZoomedRef.current?.();
      return;
    }
    let timer = 0;
    let doneTimer = 0;
    const start = () => {
      timer = window.setTimeout(() => {
        setStage("zooming");
        doneTimer = window.setTimeout(() => {
          setStage("done");
          onZoomedRef.current?.();
        }, ZOOM_MS + 50);
      }, ZOOM_PAUSE_MS);
    };
    const img = imgRef.current;
    if (!img || img.complete) start();
    else img.addEventListener("load", start, { once: true });
    return () => {
      img?.removeEventListener("load", start);
      window.clearTimeout(timer);
      window.clearTimeout(doneTimer);
    };
  }, [zoomIn, boxW]);

  const finalBox = { aspectRatio: `${w} / ${h}` };
  const finalImg = { width: `${(BINDER_W / w) * 100}%`, left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%` };
  let boxStyle: CSSProperties = finalBox;
  let imgStyle: CSSProperties = finalImg;
  if (stage !== "done") {
    if (!boxW) {
      // 폭을 재기 전: 쪽 전체 비율
      boxStyle = { aspectRatio: `${BINDER_W} / ${BINDER_H}` };
      imgStyle = { width: "100%", left: 0, top: 0 };
    } else if (stage === "whole") {
      boxStyle = { height: (boxW * BINDER_H) / BINDER_W };
      imgStyle = { width: boxW, left: 0, top: 0 };
    } else {
      const f = boxW / w; // 원본 1px → 화면 px
      const ease = `${ZOOM_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`;
      boxStyle = { height: h * f, transition: `height ${ease}` };
      imgStyle = { width: BINDER_W * f, left: -x * f, top: -y * f, transition: `width ${ease}, left ${ease}, top ${ease}` };
    }
  }

  // 전체 보기 창은 Esc로도 닫는다.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        ref={boxRef}
        onClick={() => setOpen(true)}
        aria-label={`바인더 ${figure.pageName} 전체 보기`}
        // 쪽 전체처럼 세로로 긴 부분도 화면 높이의 maxVh%를 넘지 않게 폭을 줄인다
        // 테두리는 ring(그림자)으로 그린다: border는 안쪽 크기를 줄여 % 위치가 어긋나, 얇은 띠(한 줄짜리 부분)에서 윗줄이 보이고 아랫부분이 잘렸다 (2026-12-24).
        style={{ ...boxStyle, width: `min(100%, calc(${maxVh}dvh * ${(w / h).toFixed(4)}))` }}
        className="relative mx-auto block overflow-hidden rounded-2xl bg-white ring-1 ring-brand-100"
      >
        <img
          ref={imgRef}
          src={figure.src}
          alt=""
          draggable={false}
          className="absolute max-w-none select-none"
          style={imgStyle}
        />
        {!wide && (
          <span className="absolute right-2 bottom-2 rounded-full bg-black/60 px-3 py-1 text-sm font-semibold text-white">
            전체 보기
          </span>
        )}
      </button>
      {/* 가로로 긴 부분은 글자를 가리지 않게 그림 아래에 */}
      {wide && (
        <p className="mt-1 text-right text-sm font-semibold text-slate-500">그림을 누르면 쪽 전체가 보여요</p>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`바인더 ${figure.pageName}`}
          className="fixed inset-0 z-50 flex flex-col bg-black/90"
          onClick={() => setOpen(false)}
        >
          <div className="flex items-center justify-between gap-3 px-4 py-2 text-white">
            <p className="text-base font-semibold">{figure.pageName}</p>
            <button type="button" onClick={() => setOpen(false)} className="min-h-12 rounded-xl bg-white/15 px-4 text-base font-semibold">
              닫기
            </button>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center p-2">
            <img src={figure.src} alt={`바인더 ${figure.pageName}`} className="max-h-full max-w-full object-contain" />
          </div>
        </div>
      )}
    </>
  );
}
