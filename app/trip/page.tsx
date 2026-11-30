import type { Metadata } from "next";
import TripGame from "./TripGame";

export const metadata: Metadata = { title: "전도 여행 | 니혼고 토크" };

// 전도 탭 (Step 11 데모 2차, 2026-11-30): 일본 거리를 걸으며 가상의 사람에게 말을 걸어 보는 게임.
// 화면 전체를 쓰는 게임이라 아래 탭 없이 왼쪽 위 [뒤로]로 HOME에 간다.
export default function TripPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1">
      <TripGame />
    </main>
  );
}
