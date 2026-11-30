// 머리 크기 고정: 머리 모양 그림의 얼굴을 기준 그림 얼굴(눈·코·입 상자)과 맞대 보며 (크기, 가로, 세로)를 찾는다.
// 맞춘 뒤 그림 전체를 그만큼 옮겨 "<이름>-face.png"로 저장한다.
const sharp = require("sharp");
// 재료와 결과물 폴더 (프로젝트 폴더에서 실행한다)
const D = process.cwd().split("\\").join("/") + "/art/avatar/work";
const W = 1024;
const C = [500, 305]; // 기준 얼굴 가운데

async function gray(name) {
  const { data } = await sharp(`${D}/${name}.png`).flatten({ background: "#fff7e6" }).greyscale().raw().toBuffer({ resolveWithObject: true });
  return data;
}
function sample(img, x, y) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= W) return 255;
  const tx = x - x0, ty = y - y0;
  return img[y0 * W + x0] * (1 - tx) * (1 - ty) + img[y0 * W + x0 + 1] * tx * (1 - ty) + img[(y0 + 1) * W + x0] * (1 - tx) * ty + img[(y0 + 1) * W + x0 + 1] * tx * ty;
}

(async () => {
  const ref = await gray("ref-clean");
  // 눈·코·입이 든 상자 (머리카락은 거의 없다)
  const T = [];
  for (let y = 258; y < 360; y += 2) for (let x = 415; x < 590; x += 2) T.push([x, y, ref[y * W + x]]);
  for (const name of process.argv.slice(2)) {
    const img = await gray(name);
    const err = (s, dx, dy) => {
      let e = 0;
      for (const [x, y, v] of T) e += Math.abs(sample(img, C[0] + (x - C[0]) * s + dx, C[1] + (y - C[1]) * s + dy) - v);
      return e;
    };
    let best = { e: Infinity };
    for (let s = 0.85; s <= 1.4; s += 0.02) for (let dx = -40; dx <= 40; dx += 4) for (let dy = -50; dy <= 50; dy += 4) {
      const e = err(s, dx, dy);
      if (e < best.e) best = { e, s, dx, dy };
    }
    const b0 = best;
    for (let s = b0.s - 0.02; s <= b0.s + 0.02; s += 0.005) for (let dx = b0.dx - 4; dx <= b0.dx + 4; dx++) for (let dy = b0.dy - 4; dy <= b0.dy + 4; dy++) {
      const e = err(s, dx, dy);
      if (e < best.e) best = { e, s, dx, dy };
    }
    // 그림 전체를 옮긴다: 기준 좌표 p ← 그림 좌표 C + (p - C)·s + d
    const src = await sharp(`${D}/${name}.png`).ensureAlpha().raw().toBuffer();
    const out = Buffer.alloc(W * W * 4, 0);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const fx = C[0] + (x - C[0]) * best.s + best.dx, fy = C[1] + (y - C[1]) * best.s + best.dy;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= W) continue;
      for (let c = 0; c < 4; c++) {
        out[(y * W + x) * 4 + c] = Math.round(
          src[(y0 * W + x0) * 4 + c] * (1 - tx) * (1 - ty) + src[(y0 * W + x0 + 1) * 4 + c] * tx * (1 - ty) +
          src[((y0 + 1) * W + x0) * 4 + c] * (1 - tx) * ty + src[((y0 + 1) * W + x0 + 1) * 4 + c] * tx * ty,
        );
      }
    }
    await sharp(out, { raw: { width: W, height: W, channels: 4 } }).png().toFile(`${D}/${name}-face.png`);
    console.log(name, `얼굴 크기 비 ${best.s.toFixed(3)} 가로 ${best.dx} 세로 ${best.dy} 차이 ${Math.round(best.e / T.length)}`);
  }
})();
