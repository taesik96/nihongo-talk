import type { ReactNode } from "react";

// 아래 탭이 있는 목록 화면들 (HOME · PT · MATE · MY, 단어장은 MY 안). 주소에는 (tabs)가 들어가지 않는다.
// 2026-12-01: 아래 탭은 모든 화면에 두려고 app/layout.tsx로 옮겼다 (아래 여백은 globals.css의 --nav-h).
export default function TabsLayout({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col pb-4">{children}</div>;
}
