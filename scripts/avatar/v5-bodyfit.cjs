// 몸 조각을 기준 그림의 턱 끝·발끝에 맞춘다 (몸 쪽 턱이 기준보다 14px 아래라 목이 어긋났다)
const sharp = require("sharp");
// 재료와 결과물 폴더 (프로젝트 폴더에서 실행한다)
const D = process.cwd().split("\\").join("/") + "/art/avatar/work";
const W = 1024;
const load = async (n) => sharp(`${D}/${n}.png`).ensureAlpha().raw().toBuffer();

/** 턱 끝: 가운데 줄에서 피부 폭이 목 폭(100px 아래)으로 좁아지는 첫 줄 (입 아래부터) */
function chinY(img) {
  const skin = (x, y) => { const i = (y * W + x) * 4; return img[i + 3] > 200 && img[i] > 180 && img[i] - img[i + 2] > 30 && img[i] - img[i + 2] < 120 && img[i + 1] > 120; };
  let mouth = 330;
  for (let y = 300; y < 460; y++) for (let x = 470; x < 540; x++) { const i = (y * W + x) * 4; if (img[i + 3] > 200 && img[i] > 120 && img[i] - img[i + 1] > 55 && img[i] - img[i + 2] > 55) mouth = Math.max(mouth, y); }
  for (let y = mouth + 10; y < 560; y++) {
    if (!skin(500, y)) continue;
    let l = 500, r = 500;
    while (l > 300 && skin(l - 1, y)) l--;
    while (r < 724 && skin(r + 1, y)) r++;
    if (r - l < 100) return y;
  }
  return null;
}
function feetY(img) { for (let y = W - 1; y >= 0; y--) for (let x = 0; x < W; x++) if (img[(y * W + x) * 4 + 3] > 128) return y; return W - 1; }
function centerX(img) { let s = 0, n = 0; for (let y = 700; y < 990; y++) for (let x = 0; x < W; x++) if (img[(y * W + x) * 4 + 3] > 128) { s += x; n++; } return s / n; }

(async () => {
  // 턱 끝은 줄마다 피부 폭을 재서 직접 정했다 (자동 찾기가 흔들렸다): 기준 386, 맨머리 몸 401, 원피스(목 그대로 다시 그림) 403, 기본 옷 404
  const ref = await load("ref-clean");
  const rc = 386, rf = feetY(ref);
  // 몸통 가운데를 얼굴 가운데(501)에 맞춘다 (다리 가운데로 맞췄더니 얼굴이 8px 오른쪽에 있었다)
  const rx = 501;
  const torsoCenter = (img) => { let s = 0, n = 0; for (let y = 450; y < 600; y++) { let l = -1, r = -1; for (let x = 0; x < W; x++) if (img[(y * W + x) * 4 + 3] > 128) { if (l < 0) l = x; r = x; } if (l >= 0) { s += (l + r) / 2; n++; } } return s / n; };
  for (const [src, out, bc] of [["v4-bald-al", "v5-body-cardigan", 401], ["v5-dress-al", "v5-body-dress", 403], ["v5-basic2-al", "v5-body-basic", 404]]) {
    const img = await load(src);
    // 세 몸 모두 같은 맨머리 몸에서 나왔으니 크기는 맨머리 몸 기준 하나로 (기본 옷은 발끝을 잘못 재 1.13배로 늘었었다)
    const bx = torsoCenter(img), bf = feetY(img);
    const s = (rf - rc) / (967 - 401);
    const buf = Buffer.alloc(W * W * 4, 0);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const fx = bx + (x - rx) / s, fy = bc + (y - rc) / s;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= W) continue;
      for (let c = 0; c < 4; c++) buf[(y * W + x) * 4 + c] = Math.round(
        img[(y0 * W + x0) * 4 + c] * (1 - tx) * (1 - ty) + img[(y0 * W + x0 + 1) * 4 + c] * tx * (1 - ty) +
        img[((y0 + 1) * W + x0) * 4 + c] * (1 - tx) * ty + img[((y0 + 1) * W + x0 + 1) * 4 + c] * tx * ty);
    }
    await sharp(buf, { raw: { width: W, height: W, channels: 4 } }).png().toFile(`${D}/${out}.png`);
    console.log(out, "턱", bc, "→", rc, "발", bf, "→", rf, "크기", s.toFixed(4));
  }
})();
