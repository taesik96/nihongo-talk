// scripts/game-art/prep.mjs가 만든다. 손으로 고치지 않는다.
// 게임 그림(public/game/…webp)의 크기 [가로, 세로] (가로세로 비율을 알려고)
export const SPRITE_SIZE: Record<string, [number, number]> = {
  "home/bench": [480, 457],
  "home/bush": [480, 419],
  "home/cloud": [480, 294],
  "home/dove": [427, 480],
  "home/fawn": [455, 480],
  "home/fence": [480, 440],
  "home/fountain": [480, 478],
  "home/horse": [346, 480],
  "home/house": [480, 463],
  "home/kitten": [365, 480],
  "home/lamb": [437, 480],
  "home/lamp": [171, 480],
  "home/lion": [398, 480],
  "home/mailbox": [273, 480],
  "home/pot": [420, 480],
  "home/puppy": [351, 480],
  "home/rabbit": [466, 480],
  "home/sakura": [438, 480],
  "home/stage-city": [480, 457],
  "home/stage-country": [480, 475],
  "home/stage-garden": [480, 429],
  "home/stage-planet": [455, 480],
  "home/stage-tiled": [480, 438],
  "home/stage-village": [480, 430],
  "home/stones": [480, 243],
  "home/tulip": [480, 397],
  "home/well": [357, 480],
  "trip/me-back": [229, 480],
  "trip/me-front": [245, 480],
  "trip/me-side": [253, 480],
  "trip/p-boy-front": [238, 480],
  "trip/p-boy-side": [256, 480],
  "trip/p-cyclist-front": [251, 480],
  "trip/p-cyclist-side": [219, 480],
  "trip/p-father-front": [203, 480],
  "trip/p-father-side": [217, 480],
  "trip/p-grandma-front": [264, 480],
  "trip/p-grandma-side": [260, 480],
  "trip/p-grandpa-front": [329, 480],
  "trip/p-grandpa-side": [420, 480],
  "trip/p-jogger-front": [235, 480],
  "trip/p-jogger-side": [290, 480],
  "trip/p-mother-front": [360, 480],
  "trip/p-mother-side": [355, 480],
  "trip/p-officewoman-front": [231, 480],
  "trip/p-officewoman-side": [248, 480],
  "trip/p-salaryman-front": [215, 480],
  "trip/p-salaryman-side": [257, 480],
  "trip/p-shopkeeper-front": [220, 480],
  "trip/p-shopkeeper-side": [235, 480],
  "trip/p-shopper-front": [267, 480],
  "trip/p-shopper-side": [276, 480],
  "trip/p-stroller-front": [192, 480],
  "trip/p-stroller-side": [338, 480],
  "trip/p-student-front": [215, 480],
  "trip/p-student-side": [240, 480],
};

export function spriteSrc(key: string): string {
  return `/game/${key}.webp`;
}

export function spriteRatio(key: string): number {
  const size = SPRITE_SIZE[key];
  return size ? size[1] / size[0] : 1;
}
