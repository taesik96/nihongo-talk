import type { Metadata } from "next";
import { Suspense } from "react";
import HeavenEdit from "./HeavenEdit";

export const metadata: Metadata = { title: "천국의 집 꾸미기 | 니혼고 토크" };

// 천국의 집 꾸미기·펫·땅 넓히기 (Step 10 데모 2차, 2026-11-30). 데모라서 이 기기에만 저장한다.
// 2026-12-01: 아래 탭이 모든 화면에 생겼다. ?tab=items|pet|avatar|land로 처음 탭을 고른다 (HOME 땅 표지판).
export default function HeavenPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1">
      {/* 주소의 ?tab=을 읽어서 Suspense 안에 둔다 */}
      <Suspense fallback={<div className="h-[calc(100dvh-var(--nav-h))] w-full animate-pulse bg-brand-100" aria-label="불러오는 중" />}>
        <HeavenEdit />
      </Suspense>
    </main>
  );
}
