import { AVATAR_SIZE, avatarLayers, type AvatarLook } from "@/lib/avatar";

/* eslint-disable @next/next/no-img-element -- 같은 크기 투명 조각을 겹쳐 그린다 */

/** 내 캐릭터 (조각을 겹친 그림). 크기는 className의 가로로 정하고, 세로는 그림 비율을 따른다 */
export default function AvatarFigure({ look, className = "w-24", label }: { look: AvatarLook; className?: string; label?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`relative block ${className}`}
      style={{ aspectRatio: `${AVATAR_SIZE.width} / ${AVATAR_SIZE.height}` }}
    >
      {avatarLayers(look).map((src) => (
        <img key={src} src={src} alt="" className="absolute inset-0 size-full" draggable={false} />
      ))}
    </span>
  );
}
