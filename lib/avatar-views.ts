// scripts/avatar/v7-layers.cjs가 만든다. 손으로 고치지 않는다.
// 방향마다 조각 그림 크기와, 그 안에서 기본 모습(가디건·긴 머리)의 머리 끝(top)·발끝(bottom)·가운데(cx) 비율.
export type AvatarView = "front" | "back" | "side";

export const AVATAR_VIEWS: Record<AvatarView, { width: number; height: number; top: number; bottom: number; cx: number }> = {
  "back": {
    "width": 284,
    "height": 532,
    "top": 0.0465,
    "bottom": 0.9742,
    "cx": 0.5087
  },
  "side": {
    "width": 284,
    "height": 524,
    "top": 0.0336,
    "bottom": 0.9937,
    "cx": 0.468
  },
  "front": {
    "width": 284,
    "height": 536,
    "top": 0.0504,
    "bottom": 0.9888,
    "cx": 0.4278
  }
};
