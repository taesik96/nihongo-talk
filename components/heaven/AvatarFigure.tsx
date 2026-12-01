import type { CSSProperties } from "react";
import { AVATAR_VIEWS } from "@/lib/avatar-views";
import { avatarLayerMasks, avatarLayers, hairMaskStyle, type AvatarLook, type AvatarView } from "@/lib/avatar";

/* eslint-disable @next/next/no-img-element -- 같은 크기 투명 조각을 겹쳐 그린다 */

/**
 * 내 캐릭터 (조각을 겹친 그림). 크기는 className의 가로로 정하고, 세로는 그림 비율을 따른다
 * (style로 높이를 주면 가로가 비율을 따른다). view는 앞·뒤·옆 (전도 거리에서 걸을 때 뒤·옆).
 */
export default function AvatarFigure({
  look,
  view = "front",
  className = "w-24",
  style,
  label,
}: {
  look: AvatarLook;
  view?: AvatarView;
  className?: string;
  style?: CSSProperties;
  label?: string;
}) {
  const size = AVATAR_VIEWS[view];
  const masks = avatarLayerMasks(look, view);
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`relative block ${className}`}
      style={{ aspectRatio: `${size.width} / ${size.height}`, ...style }}
    >
      {avatarLayers(look, view).map((src, k) => (
        <img
          key={src}
          src={src}
          alt=""
          className="absolute inset-0 size-full"
          draggable={false}
          // 몸(올림머리일 때 정수리)과 머리카락(모자 위로 삐져나온 곳)은 가림판으로 숨긴다
          style={hairMaskStyle(masks[k] ?? null)}
        />
      ))}
    </span>
  );
}
