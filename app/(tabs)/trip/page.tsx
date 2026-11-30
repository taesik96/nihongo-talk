import type { Metadata } from "next";
import TripScene from "./TripScene";

export const metadata: Metadata = { title: "전도 여행 | 니혼고 토크" };

// 전도 탭 (Step 11 데모, 2026-11-30): 일본 거리에서 가상의 사람에게 말을 걸어 보는 게임 맛보기.
export default function TripPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-6 pb-8">
      <p className="text-base font-bold tracking-wide text-brand-600">전도 여행</p>
      <h1 className="mt-1 text-3xl font-bold">역 앞 거리</h1>
      <TripScene />
    </main>
  );
}
