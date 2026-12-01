// scripts/avatar/v7-layers.cjs가 만든다. 손으로 고치지 않는다.
// 방향마다 조각 그림 크기와, 그 안에서 기본 모습(가디건·긴 머리)의 머리 끝(top)·발끝(bottom)·가운데(cx) 비율.
export type AvatarView = "front" | "back" | "side";

export const AVATAR_VIEWS: Record<AvatarView, { width: number; height: number; top: number; bottom: number; cx: number }> = {
  "back": {
    "width": 306,
    "height": 542,
    "top": 0.0639,
    "bottom": 0.9746,
    "cx": 0.5099
  },
  "side": {
    "width": 306,
    "height": 534,
    "top": 0.0505,
    "bottom": 0.9938,
    "cx": 0.4713
  },
  "front": {
    "width": 306,
    "height": 543,
    "top": 0.0626,
    "bottom": 0.989,
    "cx": 0.433
  }
};
