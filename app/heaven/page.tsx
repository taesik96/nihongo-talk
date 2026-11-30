import type { Metadata } from "next";
import HeavenEdit from "./HeavenEdit";

export const metadata: Metadata = { title: "천국의 집 꾸미기 | 니혼고 토크" };

// 천국의 집 꾸미기·펫·땅 넓히기 (Step 10 데모 2차, 2026-11-30). 데모라서 이 기기에만 저장한다.
// 화면 전체를 쓰는 꾸미기 화면이라 아래 탭 없이 왼쪽 위 [뒤로]로 HOME에 간다.
export default function HeavenPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1">
      <HeavenEdit />
    </main>
  );
}
