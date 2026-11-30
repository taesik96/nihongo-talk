import { ITEMS } from "@/lib/heaven";

// 천국의 집 그림 (2026-11-30 2차): 관리자가 고른 예시 그림체로 만든 AI 그림 (public/game/home/, scripts/game-art/).
// 장식 그림이라 화면 읽기 프로그램에는 숨긴다 (이름은 옆 글자로 읽는다).
/* eslint-disable @next/next/no-img-element -- 작은 그림이라 크기를 class로 맞춘다 */

/** 아이템 그림 */
export function ItemArt({ id, className = "size-12" }: { id: string; className?: string }) {
  const item = ITEMS.find((i) => i.id === id);
  if (!item) return null;
  return <img src={`/game/home/${item.sprite}.webp`} alt="" aria-hidden="true" className={`object-contain ${className}`} draggable={false} />;
}

/** 펫 그림 (lamb, dove, rabbit) */
export function PetArt({ kind, className = "size-24" }: { kind: string; className?: string }) {
  return <img src={`/game/home/${kind}.webp`} alt="" aria-hidden="true" className={`object-contain ${className}`} draggable={false} />;
}

export function CoinIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#fbbf24" stroke="#d97706" strokeWidth="2" />
      <path d="M12 6l1.6 3.6L17 10l-2.7 2.4.8 3.6L12 14.3 8.9 16l.8-3.6L7 10l3.4-.4z" fill="#fffbeb" />
    </svg>
  );
}
