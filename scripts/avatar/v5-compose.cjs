// 3차 겹치기: 위치 맞춘 조각(-al) + 머리카락 색 배우기 + 눈 위치에 맞춘 안경
const sharp = require("sharp");
// 재료와 결과물 폴더 (프로젝트 폴더에서 실행한다)
const D = process.cwd().split("\\").join("/") + "/art/avatar/work";
const W = 1024, H = 1024, NECK = 384; // 몸은 기준 턱(386)에 맞췄다. 목은 아래 neckFix가 기준 그림 목으로 통일한다 // 기본 틀의 턱 끝(402)과 어깨(416) 사이 목 가운데. 이 줄에서 머리와 몸을 잇는다
const FEATHER = 3;
const load = async (n) => sharp(`${D}/${n}.png`).ensureAlpha().raw().toBuffer();
const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
const inFace = (x, y) => ((x - 500) / 112) ** 2 + ((y - 300) / 88) ** 2 < 1; // 기준 그림의 얼굴
const diffAt = (a, b, i) => (b[i + 3] < 100 ? 999 : Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]));

/** 머리카락 색 배우기: 정수리(기본 틀에서는 맨머리 피부)에서 색을 모은다 */
function hairModel(img, base) {
  const ch = [], ls = [];
  const fi = (232 * W + 500) * 4; // 이마 가운데 피부
  // 앞머리가 이마를 덮으면(v6 C컬·숏컷) 이마가 머리카락이라 피부 밝기를 기준 그림 이마에서 잰다 (머리 끝이 잘렸었다)
  const own = lum(img[fi], img[fi + 1], img[fi + 2]);
  const skinL = own > 0.6 ? own : lum(base[fi], base[fi + 1], base[fi + 2]);
  for (let y = 90; y < 170; y++) for (let x = 400; x < 600; x++) {
    const i = (y * W + x) * 4;
    if (img[i + 3] < 200 || lum(img[i], img[i + 1], img[i + 2]) > skinL - 0.12) continue; // 가르마 피부는 뺀다
    const sum = img[i] + img[i + 1] + img[i + 2] + 1;
    ch.push([img[i] / sum, img[i + 1] / sum]);
    ls.push(lum(img[i], img[i + 1], img[i + 2]));
  }
  ls.sort((a, b) => a - b);
  const mr = ch.reduce((s, c) => s + c[0], 0) / ch.length, mg = ch.reduce((s, c) => s + c[1], 0) / ch.length;
  const spread = Math.sqrt(ch.reduce((s, c) => s + (c[0] - mr) ** 2 + (c[1] - mg) ** 2, 0) / ch.length);
  return { mr, mg, spread, skinL, lo: ls[Math.floor(ls.length * 0.02)] - 0.06, hi: ls[Math.floor(ls.length * 0.98)] + 0.06, mean: ls[Math.floor(ls.length / 2)] };
}
function isHair(img, base, model, i, x, y) {
  if (img[i + 3] < 100 || inFace(x, y)) return false;
  const sum = img[i] + img[i + 1] + img[i + 2] + 1;
  const d = Math.hypot(img[i] / sum - model.mr, img[i + 1] / sum - model.mg);
  const l = lum(img[i], img[i + 1], img[i + 2]);
  if (l < model.skinL - 0.3) return true; // 그늘진 아주 어두운 머리카락 (색은 흐려도 머리카락)
  return d < Math.max(0.03, model.spread * 2.5) && l > model.lo && l < Math.min(model.hi, model.skinL - 0.08);
}

/** 눈 가운데 찾기 (안경 위치용): 얼굴 안의 아주 어두운 점들을 왼쪽·오른쪽으로 나눠 평균 */
function eyes(img) {
  const acc = [[0, 0, 0], [0, 0, 0]];
  for (let y = 250; y < 330; y++) for (let x = 405; x < 600; x++) {
    const i = (y * W + x) * 4;
    if (img[i + 3] > 200 && lum(img[i], img[i + 1], img[i + 2]) < 0.22) {
      const k = x < 512 ? 0 : 1;
      acc[k][0] += x; acc[k][1] += y; acc[k][2]++;
    }
  }
  return acc.map(([sx, sy, n]) => (n ? [sx / n, sy / n] : null));
}

/** 턱 끝 찾기: 가운데(x=512)에서 양옆으로 이어진 피부 폭이 목 폭(100px 아래)으로 좁아지는 첫 줄 */
function chinY(img) {
  const skin = (x, y) => {
    const i = (y * W + x) * 4;
    return img[i + 3] > 200 && img[i] > 185 && img[i] - img[i + 2] > 35 && img[i] - img[i + 2] < 120 && img[i + 1] > 130;
  };
  // 입(붉은 선)의 맨 아래를 먼저 찾고, 그 아래부터 본다 (입이 피부 줄을 끊어서 턱으로 잘못 알았다)
  let mouth = 330;
  for (let y = 300; y < 460; y++) for (let x = 470; x < 555; x++) {
    const i = (y * W + x) * 4;
    if (img[i + 3] > 200 && img[i] > 120 && img[i] - img[i + 1] > 55 && img[i] - img[i + 2] > 55) mouth = Math.max(mouth, y);
  }
  for (let y = mouth + 10; y < 560; y++) {
    if (!skin(512, y)) continue;
    let l = 512, r = 512;
    while (l > 300 && skin(l - 1, y)) l--;
    while (r < 724 && skin(r + 1, y)) r++;
    if (r - l < 100) return y;
  }
  return 404;
}

/** 머리 크기 맞추기: 이 그림의 두 눈이 기본 틀의 두 눈 자리에 오도록 키우거나 줄이고 옮긴다 (쌍선형 보간) */
function normalizeByEyes(src, from, to) {
  const s = Math.hypot(to[1][0] - to[0][0], to[1][1] - to[0][1]) / Math.hypot(from[1][0] - from[0][0], from[1][1] - from[0][1]);
  const fc = [(from[0][0] + from[1][0]) / 2, (from[0][1] + from[1][1]) / 2];
  const tc = [(to[0][0] + to[1][0]) / 2, (to[0][1] + to[1][1]) / 2];
  const out = Buffer.alloc(W * H * 4, 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const fx = fc[0] + (x - tc[0]) / s, fy = fc[1] + (y - tc[1]) / s;
    const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= H) continue;
    for (let c = 0; c < 4; c++) {
      const v = src[(y0 * W + x0) * 4 + c] * (1 - tx) * (1 - ty) + src[(y0 * W + x0 + 1) * 4 + c] * tx * (1 - ty) +
        src[((y0 + 1) * W + x0) * 4 + c] * (1 - tx) * ty + src[((y0 + 1) * W + x0 + 1) * 4 + c] * tx * ty;
      out[(y * W + x) * 4 + c] = Math.round(v);
    }
  }
  return { buf: out, scale: s };
}

async function head(hairName, color) {
  const img = await load(hairName === "ref-clean" ? "ref-clean" : `${hairName}-face`); // 얼굴을 기준 그림 얼굴에 맞춘 그림
  // 모든 머리를 기준 그림에 맞췄으니 턱은 기준 그림 턱(388) 근처에 있다. 엉뚱하게 찾으면 그 근처로 묶는다
  const CUT = 392; // 얼굴을 기준 그림에 맞췄으니 턱도 기준 그림 턱(388) 자리 // 이 머리 그림의 턱 끝 바로 아래에서 자른다 (머리 크기를 눈으로 맞추는 것은 전체 세트 때 다듬는다)
  const scale = 1;
  const base = await load("ref-clean");
  const model = hairModel(img, base);
  // 기준 그림의 얼굴 피부 자리 (턱 모양 틀). 피부색 픽셀 + 얼굴 타원 안
  const refFace = new Uint8Array(W * H);
  for (let y = 300; y < 400; y++) for (let x = 360; x < 640; x++) {
    const k = (y * W + x) * 4;
    const sk = base[k + 3] > 150 && base[k] > 170 && base[k] - base[k + 2] > 20 && base[k] - base[k + 2] < 125 && base[k + 1] > 110;
    if (sk) refFace[y * W + x] = 1; // 얼굴과 귀 (기준 그림의 피부 자리 전체)
  }
  // 머리카락 = 머리카락 색인 픽셀 중 정수리에서 이어진 것만 (옷깃 같은 떨어진 조각은 뺀다)
  const cand = new Uint8Array(W * H), hairMask = new Uint8Array(W * H);
  // 기준 그림의 피부 자리(얼굴·귀)에 있는 밝은 픽셀은 머리카락이 아니다 (귀가 적갈색으로 칠해졌었다)
  const refSkinAt = (x, y) => { const k = (y * W + x) * 4; return base[k + 3] > 150 && base[k] > 170 && base[k] - base[k + 2] > 20 && base[k] - base[k + 2] < 125 && base[k + 1] > 110; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (y * W + x) * 4;
    if (!isHair(img, base, model, k, x, y)) continue;
    // 피부색(붉은 기가 강하고 밝은) 픽셀은 머리카락이 아니다: 귀 옆 그늘이 적갈색으로 칠해졌었다
    const skinTone = img[k] > 150 && img[k] - img[k + 2] > 40;
    if (skinTone && (refSkinAt(x, y) || (y > 250 && y < 400 && Math.abs(x - 500) < 150))) continue;
    cand[y * W + x] = 1;
  }
  const stack = [];
  for (let y = 90; y < 170; y++) for (let x = 400; x < 600; x++) if (cand[y * W + x]) { hairMask[y * W + x] = 1; stack.push(y * W + x); }
  while (stack.length) {
    const p = stack.pop(), x = p % W, y = (p - x) / W;
    for (const q of [p - 1, p + 1, p - W, p + W]) {
      if (q < 0 || q >= W * H || hairMask[q] || !cand[q]) continue;
      if (Math.abs((q % W) - x) > 1) continue;
      hairMask[q] = 1; stack.push(q);
    }
  }
  // 턱 아래(385~)의 머리카락 덩어리 중 작은 것(300px 미만)은 잔조각이라 버린다 (긴 머리는 큰 덩어리라 남는다)
  const seen = new Uint8Array(W * H);
  for (let p0 = 385 * W; p0 < W * H; p0++) {
    if (!hairMask[p0] || seen[p0]) continue;
    const comp = [p0]; seen[p0] = 1;
    for (let k = 0; k < comp.length; k++) {
      const p = comp[k], x = p % W;
      for (const q of [p - 1, p + 1, p - W, p + W]) {
        if (q < 385 * W || q >= W * H || seen[q] || !hairMask[q] || Math.abs((q % W) - x) > 1) continue;
        seen[q] = 1; comp.push(q);
      }
    }
    if (comp.length < 300) for (const p of comp) hairMask[p] = 0;
  }
  const out = Buffer.alloc(W * H * 4, 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    let a = img[i + 3];
    if (!a) continue;
    const hair = hairMask[y * W + x] === 1;
    // 턱 근처(340 아래)에서는 얼굴(턱 타원)과 머리카락만 남긴다. 머리 그림 쪽 옷깃·어깨가 섞여 들지 않게
    const inJaw = ((x - 500) / 125) ** 2 + ((y - 300) / 97) ** 2 < 1;
    if (y > 340 && !hair && !inJaw && !refFace[y * W + x]) continue; // 귀는 기준 그림 피부 자리라 남긴다 (턱 타원 밖이라 귀 끝이 잘려 하얗게 보였다)
    // 턱 근처(330 아래)의 얼굴은 기준 그림 얼굴 모양 안쪽만 (옆으로 삐져나온 피부 "날개"가 가로 직선으로 보였다)
    if (y > 360 && !hair && !refFace[y * W + x]) continue; // 귀(~345)보다 아래부터만 (330부터 하니 귀 밑 머리카락이 잘려 하얀 틈이 났다)
    const tone = img[i] > 150 && img[i] - img[i + 2] > 40;
    if (y > 390 && y < 424 && Math.abs(x - 500) < 62 && !inJaw && !hair && tone) continue; // 목 둘레는 몸 쪽 목만 (머리카락 그늘은 남긴다)
    if (y > 392 && hair && Math.abs(x - 500) < 45) continue; // 목 앞에는 머리카락이 오지 않는다 (턱 밑 그늘이 잘못 잡힌 것)
    if (y > 440 && hair && Math.abs(x - 500) < 70) continue; // 가슴 가운데로 내려온 "머리카락"은 가방끈 그림자다
    if (!hair && refFace[y * W + x] && y > 378 && Math.abs(x - 501) < 44) {
      // 턱 끝을 목으로 부드럽게: 세로(378~392)로 옅어지되, 목 가운데에서 가장 많이, 목 밖(22~44px)으로 갈수록 덜 (경계에 계단이 생기지 않게)
      const v = Math.max(0, Math.min(1, (392 - y) / 14));
      const h = Math.max(0, Math.min(1, (Math.abs(x - 501) - 22) / 22));
      a = Math.round(a * (v + (1 - v) * h));
    } else if (inJaw && !hair) { /* 얼굴은 턱 곡선까지 그대로 */ }
    else if (y >= CUT + FEATHER) {
      if (!hair || y > 720) continue;
    } else if (y >= CUT - FEATHER && !hair) {
      a = Math.round(a * (1 - (y - (CUT - FEATHER)) / (2 * FEATHER)));
    }
    let [r, g, b] = [img[i], img[i + 1], img[i + 2]];
    if (color && hair) {
      const t = Math.min(1.2, (lum(r, g, b) / model.mean) * 0.7);
      [r, g, b] = color.map((c) => Math.max(0, Math.min(255, Math.round(c * t))));
    }
    out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = a;
  }
  // 눈·코·입·볼은 모든 모습이 기준 그림 얼굴 하나를 쓴다 (가장자리 14px은 부드럽게 섞는다)
  const ref = await load("ref-clean");
  const [fcx, fcy, frx, fry, feather] = [500, 308, 95, 72, 14];
  for (let y = fcy - fry - feather; y <= fcy + fry + feather; y++) for (let x = fcx - frx - feather; x <= fcx + frx + feather; x++) {
    const d = Math.sqrt(((x - fcx) / frx) ** 2 + ((y - fcy) / fry) ** 2); // 1 = 타원 테두리
    const w = d <= 1 ? 1 : Math.max(0, 1 - ((d - 1) * Math.min(frx, fry)) / feather);
    if (!w) continue;
    const i = (y * W + x) * 4;
    if (!out[i + 3] || ref[i + 3] < 200) continue;
    for (let c = 0; c < 3; c++) out[i + c] = Math.round(out[i + c] * (1 - w) + ref[i + c] * w);
  }
  return { buf: out, eyes: eyes(img) };
}

async function body(outfitName) {
  const img = await load(outfitName); // v3-body-* (맨머리 틀의 옷을 기준 그림 크기로 맞춘 것, 머리카락 없음)
  const out = Buffer.alloc(W * H * 4, 0);
  for (let y = 360; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    // 몸 쪽 머리(턱·목 윗부분 피부)는 버리고 옷(옷깃·어깨)만 남긴다. 평평하게 자르지 않는다
    const bodySkin = img[i] > 175 && img[i] - img[i + 2] > 25 && img[i] - img[i + 2] < 120 && img[i + 1] > 115;
    // 몸 쪽 턱 위 피부는 버리되, 목 기둥(가운데 ±30px)은 턱 밑(360)까지 올려 얼굴 뒤에 숨긴다 (목 윗모서리가 평평하게 보이지 않게)
    // 몸 쪽 머리(턱·귀 포함)는 피부든 아니든 모두 버린다. 귀 하이라이트(흰색)가 "옷"으로 남아 귀가 하얗게 보였다
    if (y < 388 && !(y >= 360 && Math.abs(x - 501) < 30 && bodySkin)) continue;
    const fade = 1;
    // 목 높이(어깨 시작 전)에서는 목 폭만: 맨머리 몸의 턱 양옆이 머리 아래로 삐져나오지 않게
    const neckW = 1;
    // 턱 바로 아래 목에 옅은 그늘 (기준 그림처럼). 그늘이 없으면 턱 끝이 칼로 자른 선처럼 보였다
    const shade = bodySkin && y >= 380 && y < 402 && Math.abs(x - 501) < 40 ? 1 - 0.16 * (1 - (y - 380) / 22) : 1;
    out[i] = Math.round(img[i] * shade); out[i + 1] = Math.round(img[i + 1] * shade); out[i + 2] = Math.round(img[i + 2] * shade);
    out[i + 3] = Math.round(img[i + 3] * fade * neckW);
  }
  return out;
}

/** 안경 테만 (렌즈 안쪽 눈 그림은 뺀다) + 그 그림의 눈 위치 */
async function glasses() {
  const img = await load("v3-acc-glasses-face");
  const base = await load("ref-clean");
  const e = eyes(base);
  const out = Buffer.alloc(W * H * 4, 0);
  for (let y = 200; y < 400; y++) for (let x = 330; x < 700; x++) {
    const i = (y * W + x) * 4;
    if (img[i + 3] < 100 || diffAt(img, base, i) < 45) continue;
    if (!(((x - 500) / 160) ** 2 + ((y - 290) / 70) ** 2 < 1)) continue; // 안경은 눈 높이 띠 안에만
    if (lum(img[i], img[i + 1], img[i + 2]) < 0.38) continue; // 어두운 머리카락 가장자리는 빼고 금색 테만
    // 렌즈 안쪽(기준 그림의 눈), 코, 입은 빼고 테만
    if (Math.hypot(x - 444, y - 283) < 33 || Math.hypot(x - 563, y - 283) < 33 || Math.hypot(x - 500, y - 328) < 18 || y > 336) continue;
    const max = Math.max(img[i], img[i + 1], img[i + 2]), min = Math.min(img[i], img[i + 1], img[i + 2]);
    const s = max ? (max - min) / max : 0, v = max / 255;
    // 금색 테만: 파란 기가 빨간 기의 55% 아래 (귀·볼 그늘 같은 피부는 65~75%라 빠진다)
    if (s > 0.3 && v > 0.25 && v < 0.92 && img[i + 2] < img[i] * 0.55) {
      out[i] = img[i]; out[i + 1] = img[i + 1]; out[i + 2] = img[i + 2]; out[i + 3] = 255;
    }
  }
  return { buf: out, eyes: e };
}
/** 안경을 그 머리의 눈 위치로 옮긴다 */
function shift(buf, dx, dy) {
  const out = Buffer.alloc(W * H * 4, 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sx = x - dx, sy = y - dy;
    if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
    buf.copy(out, (y * W + x) * 4, (sy * W + sx) * 4, (sy * W + sx) * 4 + 4);
  }
  return out;
}
const raw = (buf) => ({ input: buf, raw: { width: W, height: H, channels: 4 } });

/**
 * 턱 끝과 목 사이 이음새 다듬기 (2026-11-30 관리자: 모자이크처럼 보이고 직선이 있다)
 * 목 폭 안의 세로 줄마다, 턱 끝 바로 위(378) 색에서 목 윗부분(400) 색으로 부드럽게 이어 칠한다.
 * 피부색 픽셀만 바꾸고, 바깥(배경·머리카락·옷깃)은 그대로 둔다.
 */
async function smoothSeam(png) {
  const buf = await sharp(png).ensureAlpha().raw().toBuffer();
  const skin = (i) => buf[i + 3] > 200 && buf[i] > 150 && buf[i] - buf[i + 2] > 25 && buf[i] - buf[i + 2] < 125;
  // 턱 끝 바로 아래 좁은 띠(383~396)만, 목 폭(가운데 ±32) 안에서만. 턱선은 남긴다
  const Y0 = 383, Y1 = 396, X0 = 469, X1 = 533;
  // 위·아래 기준색은 옆 줄 7칸 평균 (줄마다 색이 튀어 세로 줄무늬가 생겼었다)
  const avg = (y, x) => {
    const s = [0, 0, 0]; let n = 0;
    for (let dx = -3; dx <= 3; dx++) { const i = (y * W + x + dx) * 4; if (skin(i)) { for (let k = 0; k < 3; k++) s[k] += buf[i + k]; n++; } }
    return n ? s.map((v) => v / n) : null;
  };
  const top = [], bottom = [];
  for (let x = X0; x <= X1; x++) { top[x] = avg(Y0, x); bottom[x] = avg(Y1, x); }
  for (let x = X0; x <= X1; x++) {
    if (!top[x] || !bottom[x]) continue;
    const edge = Math.min(1, (Math.min(x - X0, X1 - x) + 1) / 8); // 양옆 8px은 원래 색과 섞는다
    for (let y = Y0 + 1; y < Y1; y++) {
      const i = (y * W + x) * 4;
      if (buf[i + 3] < 30) continue;
      const t = (y - Y0) / (Y1 - Y0);
      const e = t * t * (3 - 2 * t);
      for (let k = 0; k < 3; k++) {
        const v = top[x][k] * (1 - e) + bottom[x][k] * e;
        buf[i + k] = Math.round(buf[i + k] * (1 - edge) + v * edge);
      }
      buf[i + 3] = 255;
    }
  }
  return sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
}

/**
 * 목 통일: 턱 끝(386)~어깨(424) 사이 목은 모든 모습이 기준 그림의 목 하나를 쓴다.
 *  - 기준 목 피부 자리: 기준 그림 픽셀 (단, 그 옷의 옷깃이 있으면 옷깃을 남긴다)
 *  - 기준 목 밖인데 몸 쪽이 피부: 지운다 (몸 쪽 목이 더 굵게 그려졌었다)
 */
async function neckFix(body) {
  const ref = await load("ref-clean");
  const skin = (b, i) => b[i + 3] > 150 && b[i] > 175 && b[i] - b[i + 2] > 25 && b[i] - b[i + 2] < 120 && b[i + 1] > 115;
  for (let y = 380; y < 426; y++) for (let x = 440; x < 560; x++) {
    const i = (y * W + x) * 4;
    const refSkin = skin(ref, i), bodySkin = skin(body, i), bodyCloth = body[i + 3] > 150 && !bodySkin;
    if (refSkin && !bodyCloth) { for (let c = 0; c < 4; c++) body[i + c] = ref[i + c]; }
    else if (!refSkin && bodySkin) {
      // 기준 목보다 굵은 부분: 기준 그림이 옷(티셔츠 깃)이면 그 픽셀, 비어 있으면 투명
      // 기준 그림이 흰 티셔츠 깃이면 그 픽셀, 아니면(가디건 등) 투명
      if (ref[i + 3] > 150 && ref[i] > 215 && ref[i + 1] > 215 && ref[i + 2] > 205) for (let k = 0; k < 4; k++) body[i + k] = ref[i + k];
      else body[i + 3] = 0;
    }
  }
  return body;
}

// v6-layers.cjs가 머리·몸·안경 만드는 함수를 불러 쓴다
module.exports = { head, body, glasses, smoothSeam, hairModel, isHair, inFace, W, H, load };
if (require.main === module) (async () => {
  const COLORS = { auburn: [170, 88, 52], black: [58, 50, 50], honey: [214, 170, 104], choco: [104, 68, 48], gray: [196, 192, 190] };
  const g = await glasses();
  const LOOKS = [
    ["ref-clean", null, "v5-body-cardigan", false],
    ["v3-hair-bob", null, "v5-body-dress", false],
    ["v3-hair-ponytail", null, "v5-body-cardigan", true],
    ["v3-hair-bun", "gray", "v5-body-dress", true],
    ["ref-clean", "auburn", "v5-body-dress", false],
    ["v3-hair-bob", "black", "v5-body-basic", true],
    ["v3-hair-ponytail", "honey", "v5-body-dress", false],
    ["v3-hair-bun", null, "v5-body-cardigan", false],
  ];
  const t = 340, tiles = [];
  for (const [k, [hair, color, outfit, withGlasses]] of LOOKS.entries()) {
    const h = await head(hair, color ? COLORS[color] : null);
    const layers = [raw(await body(outfit)), raw(h.buf)];
    if (withGlasses && h.eyes[0] && h.eyes[1] && g.eyes[0] && g.eyes[1]) {
      let dx = Math.round((h.eyes[0][0] + h.eyes[1][0] - g.eyes[0][0] - g.eyes[1][0]) / 2);
      let dy = Math.round((h.eyes[0][1] + h.eyes[1][1] - g.eyes[0][1] - g.eyes[1][1]) / 2);
      // 머리 크기를 기준 그림에 맞췄으니 크게 옮길 일이 없다. 눈을 잘못 찾은 경우(15px 넘게)에는 옮기지 않는다
      dx = 0; dy = 0; // 머리를 기준 그림에 고정했으므로 안경도 기준 그림 자리 그대로
      console.log(hair, "안경 이동", dx, dy);
      layers.push(raw(shift(g.buf, dx, dy)));
    }
    let full = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers).png().toBuffer();
    full = await smoothSeam(full);
    await sharp(full).toFile(`${D}/v5-look-${k + 1}.png`);
    tiles.push(await sharp(full).flatten({ background: "#fff7e6" }).resize(t, t).toBuffer());
    if (k === 2 || k === 7) await sharp(full).extract({ left: 260, top: 0, width: 504, height: 640 }).flatten({ background: "#fff7e6" }).jpeg({ quality: 92 }).toFile(`${D}/v5-zoom-${k + 1}.jpg`);
  }
  await sharp({ create: { width: t * 4, height: t * 2, channels: 3, background: "#fff7e6" } })
    .composite(tiles.map((input, i) => ({ input, left: (i % 4) * t, top: Math.floor(i / 4) * t })))
    .jpeg({ quality: 90 })
    .toFile(`${D}/looks5.jpg`);
  console.log("ok");
})();
