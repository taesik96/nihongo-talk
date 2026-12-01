// scripts/avatar/v7-layers.cjs가 만든다. 손으로 고치지 않는다.
// 방향마다 조각 그림 크기와, 그 안에서 기본 모습(가디건·긴 머리)의 머리 끝(top)·발끝(bottom)·가운데(cx) 비율.
export type AvatarView = "front" | "back" | "side";

export const AVATAR_VIEWS: Record<AvatarView, { width: number; height: number; top: number; bottom: number; cx: number }> = {
  "back": {
    "width": 313,
    "height": 581,
    "top": 0.1268,
    "bottom": 0.9763,
    "cx": 0.5202
  },
  "side": {
    "width": 327,
    "height": 558,
    "top": 0.0926,
    "bottom": 0.9941,
    "cx": 0.505
  },
  "front": {
    "width": 279,
    "height": 536,
    "top": 0.0504,
    "bottom": 0.9888,
    "cx": 0.4391
  }
};
