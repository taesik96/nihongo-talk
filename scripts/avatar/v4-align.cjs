// 조각 위치·크기 맞추기: AI가 다시 그리면서 캐릭터를 조금 옮기거나 키운다.
// 바뀌지 않았어야 할 부분의 실루엣(투명도)을 기본 틀과 맞춰 (크기, 가로, 세로)를 찾는다.
//   머리·안경 조각 → 다리와 신발(y 680~1024)로 맞춤 / 옷 조각 → 머리(y 40~400)로 맞춤
const sharp = require("sharp");
// 재료와 결과물 폴더 (프로젝트 폴더에서 실행한다)
const D = process.cwd().split("\\").join("/") + "/art/avatar/work";
const W = 1024, S = 256, K = W / S;

async function alphaSmall(name) {
  return sharp(`${D}/${name}.png`).ensureAlpha().extractChannel(3).resize(S, S).raw().toBuffer();
}
async function rgba(name) {
  return sharp(`${D}/${name}.png`).ensureAlpha().raw().toBuffer();
}

/** 기본 틀 좌표 (x,y)가 조각 그림의 어디에 있는가: 조각 = 기본 틀을 중심(512, 1000) 기준으로 s배, (dx, dy) 이동 */
function mapPoint(x, y, s, dx, dy) {
  return [512 + (x - 512) * s + dx, 1000 + (y - 1000) * s + dy];
}

function score(baseA, partA, y0, y1, s, dx, dy) {
  let err = 0;
  for (let y = y0; y < y1; y += 2) for (let x = 0; x < S; x += 2) {
    const [px, py] = mapPoint(x * K, y * K, s, dx, dy).map((v) => Math.round(v / K));
    const a = baseA[y * S + x];
    const b = px >= 0 && px < S && py >= 0 && py < S ? partA[py * S + px] : 0;
    err += Math.abs(a - b);
  }
  return err;
}

async function align(name, regions) {
  const baseA = await alphaSmall(BASE);
  const partA = await alphaSmall(name);
  const parts = regions.map((r) => r.map((v) => Math.round(v / K)));
  const total = (s, dx, dy) => parts.reduce((sum, [a, b]) => sum + score(baseA, partA, a, b, s, dx, dy), 0);
  let best = { err: Infinity };
  for (let s = 0.9; s <= 1.101; s += 0.01) for (let dx = -40; dx <= 40; dx += 4) for (let dy = -60; dy <= 60; dy += 4) {
    const err = total(s, dx, dy);
    if (err < best.err) best = { err, s, dx, dy };
  }
  // 1px 단위로 다듬기
  const { s: s0, dx: dx0, dy: dy0 } = best;
  for (let s = s0 - 0.01; s <= s0 + 0.01; s += 0.0025) for (let dx = dx0 - 4; dx <= dx0 + 4; dx++) for (let dy = dy0 - 4; dy <= dy0 + 4; dy++) {
    const err = total(s, dx, dy);
    if (err < best.err) best = { err, s, dx, dy };
  }
  // 조각을 기본 틀 좌표로 옮겨 다시 그린다 (가까운 픽셀 둘을 섞는 쌍선형 보간)
  const src = await rgba(name);
  const out = Buffer.alloc(W * W * 4, 0);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const [fx, fy] = mapPoint(x, y, best.s, best.dx, best.dy);
    const x0 = Math.floor(fx), y0b = Math.floor(fy), tx = fx - x0, ty = fy - y0b;
    if (x0 < 0 || y0b < 0 || x0 + 1 >= W || y0b + 1 >= W) continue;
    for (let c = 0; c < 4; c++) {
      const v00 = src[(y0b * W + x0) * 4 + c], v10 = src[(y0b * W + x0 + 1) * 4 + c];
      const v01 = src[((y0b + 1) * W + x0) * 4 + c], v11 = src[((y0b + 1) * W + x0 + 1) * 4 + c];
      out[(y * W + x) * 4 + c] = Math.round(v00 * (1 - tx) * (1 - ty) + v10 * tx * (1 - ty) + v01 * (1 - tx) * ty + v11 * tx * ty);
    }
  }
  await sharp(out, { raw: { width: W, height: W, channels: 4 } }).png().toFile(`${D}/${name}-al.png`);
  console.log(name, `크기 ${best.s.toFixed(3)} 가로 ${best.dx} 세로 ${best.dy}`);
}

const BASE = process.env.BASE || "ref-clean";
(async () => {
  const [name, ...regionArgs] = process.argv.slice(2);
  const regions = regionArgs.map((r) => r.split(",").map(Number));
  await align(name, regions);
})();
