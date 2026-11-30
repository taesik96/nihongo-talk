import type { ReactNode } from "react";
import BottomNav from "@/components/BottomNav";

// 아래 탭이 있는 목록 화면들 (HOME · PT · 전도 · MATE · MY, 단어장은 MY 안). 주소에는 (tabs)가 들어가지 않는다.
// 아래 탭에 내용이 가리지 않게 아래쪽을 비워 둔다.
export default function TabsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="flex flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))]">{children}</div>
      <BottomNav />
    </>
  );
}
