"use client";

import AvatarFigure from "@/components/heaven/AvatarFigure";
import { avatarStand, isDefaultLook } from "@/lib/avatar";
import { useHeaven } from "@/lib/heaven";
import { findTripPlace, type TripPerson } from "@/lib/trip";

// 전도 여행에서 말을 걸었을 때 대화 화면 위쪽 장면 (2026-11-30 예시 화면 2번).
// 카메라가 두 사람 쪽으로 다가간 모습: 그 장소 거리를 크게 보여 주고, 왼쪽 앞에 내 뒷모습, 오른쪽에 상대 앞모습.
/* eslint-disable @next/next/no-img-element -- 장면 그림은 겹쳐서 크기를 직접 맞춘다 */
export default function TripTalkScene({ person, compact = false, note }: { person: TripPerson; compact?: boolean; note?: string }) {
  const place = findTripPlace(person.place);
  const look = useHeaven()?.look;
  const back = avatarStand("back");
  return (
    <div
      className={`relative -mx-4 overflow-hidden bg-[#bc9e9b] ${compact ? "h-[clamp(150px,22vh,200px)]" : "h-[clamp(200px,32vh,280px)]"}`}
      aria-label={`${place.name}에서 ${person.name}에게 말을 거는 장면`}
      role="img"
    >
      <img
        src={place.bg}
        alt=""
        className="absolute inset-0 size-full object-cover"
        style={{ objectPosition: "50% 58%", transform: "scale(1.35)", transformOrigin: "50% 58%" }}
      />
      {/* 상대 */}
      <div className="absolute bottom-[7%] left-[67%] h-[68%] -translate-x-1/2">
        <span className="absolute bottom-0 left-1/2 h-[6%] w-[60%] -translate-x-1/2 translate-y-1/2 rounded-[50%] bg-[#5b3b3b]/25 blur-[2px]" />
        <img src={`/game/trip/p-${person.sprite}-front.webp`} alt="" className="relative h-full w-auto max-w-none" />
        <span className="absolute -top-1 left-1/2 -translate-x-1/2 -translate-y-full rounded-full bg-white/95 px-2.5 py-0.5 text-sm font-bold whitespace-nowrap text-slate-800 shadow-card">
          {person.name}
        </span>
      </div>
      {/* 나 (뒷모습, 화면 앞쪽이라 크고 아래가 잘린다) */}
      {look && !isDefaultLook(look) ? (
        // 옷가게에서 꾸민 모습 (기본 그림과 같은 키: 머리 끝~발끝이 장면 높이의 118%)
        <AvatarFigure
          look={look}
          view="back"
          className="absolute"
          style={{
            left: "24%",
            height: `${118 * back.scale}%`,
            bottom: `${-30 - 118 * back.drop}%`,
            transform: `translateX(${-back.cx * 100}%)`,
          }}
        />
      ) : (
        <img src="/game/trip/me-back.webp" alt="" className="absolute -bottom-[30%] left-[24%] h-[118%] w-auto max-w-none -translate-x-1/2" />
      )}
      {note && (
        <span className="absolute bottom-2 left-2 rounded-full bg-[#fffbeb]/95 px-3 py-1 text-[0.8rem] font-bold whitespace-nowrap text-[#92400e] shadow-card">
          {note}
        </span>
      )}
    </div>
  );
}
