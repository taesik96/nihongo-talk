"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CoinIcon } from "@/components/heaven/HeavenArt";
import { PersonArt } from "@/components/heaven/Person";
import { useHeaven } from "@/lib/heaven";
import { TRIP_CHAPTER, TRIP_PEOPLE, type TripPerson } from "@/lib/trip";
import { CARD, FOCUS_RING, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/lib/ui";

// 전도 여행 거리 장면 (Step 11 데모, 2026-11-30): 사람을 누르면 내 캐릭터가 걸어가서 말을 건다.
// 게임 라이브러리 없이 React와 CSS 움직임으로 만든다 (누르면 걸어가는 정도라서).

const START_X = 50;

function tendency(rate: number): string {
  if (rate >= 0.75) return "이야기를 잘 들어 주실 것 같아요";
  if (rate >= 0.5) return "들어 주실 수도, 아닐 수도 있어요";
  return "바빠서 거절하실 때가 많아요";
}

export default function TripScene() {
  const router = useRouter();
  const heaven = useHeaven();
  const [myX, setMyX] = useState(START_X);
  const [walking, setWalking] = useState(false);
  const [target, setTarget] = useState<TripPerson | null>(null);
  const [arrived, setArrived] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);

  // 걸어가서 도착하면 소개 카드가 보이게 내려 준다
  useEffect(() => {
    if (arrived) sheetRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [arrived, target]);

  function walkTo(person: TripPerson) {
    // 그 사람 옆(앞쪽)까지 걸어간다
    const x = person.x + (person.x > 50 ? -9 : 9);
    setTarget(person);
    setArrived(false);
    if (Math.abs(x - myX) < 0.5) {
      setArrived(true);
      return;
    }
    setWalking(true);
    setMyX(x);
  }

  function talk(person: TripPerson) {
    // 수락할지 거절할지는 그 사람 성격대로 지금 정한다 (대화하면서 알게 된다)
    const reaction = Math.random() < person.acceptRate ? "accept" : "refuse";
    router.push(`/chapters/${TRIP_CHAPTER}/talk?trip=${person.id}&reaction=${reaction}`);
  }

  const led = heaven?.led ?? [];

  return (
    <>
      <div className="relative mt-3 aspect-square w-full overflow-hidden rounded-3xl shadow-card">
        {/* 하늘 */}
        <div className="absolute inset-0 bg-gradient-to-b from-brand-300 via-brand-100 to-gold-50" />
        <div className="absolute top-[8%] left-[10%] h-6 w-20 rounded-full bg-white/80" />
        <div className="absolute top-[14%] right-[8%] h-5 w-16 rounded-full bg-white/70" />
        {/* 건물 (가게 이름·상표 없이) */}
        <div className="absolute bottom-[42%] left-[2%] h-[30%] w-[24%] rounded-t-2xl bg-[#fbcfe8]">
          <div className="m-[12%] grid grid-cols-2 gap-[10%]">
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} className="aspect-square rounded-md bg-white/80" />
            ))}
          </div>
        </div>
        <div className="absolute bottom-[42%] left-[28%] h-[26%] w-[44%] rounded-t-3xl bg-[#e0f2fe] ring-4 ring-[#7dd3fc]/60">
          <p lang="ja" className="mx-auto mt-[6%] w-fit rounded-lg bg-brand-800 px-3 py-0.5 text-lg font-bold text-white">
            駅
          </p>
          <div className="mx-auto mt-[8%] h-[40%] w-[36%] rounded-t-xl bg-brand-200" />
        </div>
        <div className="absolute bottom-[42%] right-[2%] h-[34%] w-[24%] rounded-t-2xl bg-[#fde68a]">
          <div className="m-[12%] grid grid-cols-2 gap-[10%]">
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className="aspect-square rounded-md bg-white/80" />
            ))}
          </div>
        </div>
        {/* 길 */}
        <div className="absolute inset-x-0 bottom-0 h-[42%] bg-[#e7e5e4]">
          <div className="absolute inset-x-0 top-0 h-2 bg-[#d6d3d1]" />
          <div className="absolute inset-x-[6%] top-[46%] flex justify-between">
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className="h-1.5 w-[10%] rounded-full bg-white/80" />
            ))}
          </div>
        </div>
        {/* 나무 */}
        <div className="absolute bottom-[40%] left-[24%] size-10 rounded-full bg-[#86efac]" />
        <div className="absolute bottom-[40%] right-[24%] size-10 rounded-full bg-[#86efac]" />

        {/* 일본 사람들 (가상의 인물) */}
        {TRIP_PEOPLE.map((person) => {
          const done = led.some((p) => p.id === person.id);
          return (
            <button
              key={person.id}
              type="button"
              onClick={() => walkTo(person)}
              aria-label={`${person.name}에게 다가가기`}
              style={{ left: `${person.x}%` }}
              className={`absolute bottom-[30%] flex -translate-x-1/2 flex-col items-center rounded-2xl px-1 pt-1 ${FOCUS_RING} ${
                target?.id === person.id ? "bg-white/40" : ""
              }`}
            >
              {done && (
                <span className="mb-0.5 rounded-full bg-gold-100 px-2 text-sm font-bold text-gold-800">인도함</span>
              )}
              <PersonArt coat={person.coat} hair={person.hair} look={person.look} className="h-20 w-14" />
              <span className="mt-0.5 rounded-full bg-white/90 px-1.5 text-sm font-bold whitespace-nowrap text-slate-800 shadow-sm">{person.name}</span>
            </button>
          );
        })}

        {/* 나 */}
        <div
          style={{ left: `${myX}%` }}
          onTransitionEnd={() => {
            setWalking(false);
            setArrived(true);
          }}
          className="absolute bottom-[4%] flex -translate-x-1/2 flex-col items-center transition-[left] duration-[900ms] ease-in-out"
        >
          <PersonArt coat="#0369a1" hair="#3f2a1e" look="me" className={`h-24 w-16 ${walking ? "animate-bounce" : ""}`} />
          <span className="rounded-full bg-brand-700 px-2 text-sm font-bold text-white">나</span>
        </div>
      </div>

      {!target && <p className="mt-3 text-base text-slate-600">말을 걸고 싶은 사람을 눌러 보세요. 내가 걸어가요.</p>}

      {target && arrived && (
        <section ref={sheetRef} className={`${CARD} mt-3 scroll-mb-28 px-5 py-4`}>
          <p className="text-xl font-bold">
            {target.name} <span lang="ja" className="text-base font-normal text-slate-600">{target.nameJa}</span>
          </p>
          <p className="mt-1 text-base text-slate-700">{target.about}</p>
          <p className="mt-1 text-sm font-semibold text-brand-700">{tendency(target.acceptRate)}</p>
          <p className="mt-2 text-base text-slate-600">
            「あの、すみません」으로 말을 걸고, 한국에서 왔다고 소개한 뒤 성경 발표를 들어 달라고 부탁해 보세요.
          </p>
          <div className="mt-3 grid grid-cols-[auto_1fr] gap-2">
            <button type="button" onClick={() => setTarget(null)} className={SECONDARY_BUTTON}>
              다음에
            </button>
            <button type="button" onClick={() => talk(target)} className={PRIMARY_BUTTON}>
              말 걸기
            </button>
          </div>
        </section>
      )}

      <section className={`${CARD} mt-4 px-5 py-4`}>
        <h2 className="text-lg font-bold">전도 수첩</h2>
        <p className="mt-1 flex items-center gap-1.5 text-base text-slate-700">
          <CoinIcon className="size-4" />
          수락하면 +50, 거절당해도 용기 포인트 +15
        </p>
        <p className="mt-2 text-base">
          인도한 분 <b>{led.length}</b>명 · 용기를 낸 횟수 <b>{heaven?.courage ?? 0}</b>번
        </p>
        {led.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {led.map((p) => (
              <li key={p.id} className="rounded-full bg-gold-50 px-3 py-1 text-sm font-semibold text-gold-800">
                {p.name} · {p.day}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-sm text-slate-500">
          데모에서는 첫 만남(발표 부탁)까지예요. 발표 → 유월절 → 교회 가는 길 → 침례 권면으로 이어지는 것은 다음에 만들어요. 인도한
          분은 나중에 내 천국 마을의 주민이 돼요.
        </p>
      </section>
    </>
  );
}
