// 모자 맞추기 (2026-12-01): 앞·뒤·옆 모자 조각을 조금 키우고, 모자 위로 삐져나온 머리카락을 숨기는 가림판을 만든다.
// v6-layers.cjs(앞모습)와 v7-layers.cjs(뒷모습·옆모습)가 함께 쓴다. 그림은 모두 1024×1024 RGBA raw.
const sharp = require("sharp");
// v7-layers.cjs는 그림 위에 여백(PAD)을 붙여 세로가 더 길다 (setCanvas). 세로 좌표는 여백만큼 밀린다
let W = 1024, H = 1024;
const PAD = () => H - 1024;
function setCanvas(w, h) { W = w; H = h; }
function bbox(buf) {
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (buf[(y * W + x) * 4 + 3] > 8) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1 };
}

/**
 * 모자를 조금 키운다 (2026-12-01 관리자: 모자가 단발·숏컷·C컬처럼 부피 있는 머리보다 작아서 머리카락이 모자 밖으로 삐져나왔다).
 * 모자는 긴 생머리에 씌워 그린 그림이라 다른 머리에는 작다. 아래 끝 가운데를 붙잡고 키워서 모자 아래 끝 높이는 그대로 두고
 * 위와 양옆으로 넓힌다.
 */
const HAT_GROW = { beret: 1.14, straw: 1.08, knit: 1.2 };
// 앞모습 베레모는 키우니 머리보다 커 보였다 (2026-12-01 관리자: 정면 베레모만 딱 맞게). 앞모습에서만 이 값을 쓴다
const envNum = (k, d) => (process.env[k] ? +process.env[k] : d);
// 털모자·밀짚모자도 앞모습은 키우니 머리보다 커 보였다 (2026-12-01 관리자: 정면 털모자·밀짚모자도 딱 맞게. 크기를 견줘 보고 정했다)
const HAT_GROW_FRONT = { ...HAT_GROW, beret: envNum("BERET_FRONT", 0.97), knit: envNum("KNIT_FRONT", 1.0), straw: envNum("STRAW_FRONT", 0.96) };
/**
 * 머리 모양마다 따로 맞춘 모자 크기 (2026-12-01 관리자: 포니테일에 맞게 모자를 씌워 달라).
 * 포니테일은 머리통이 긴 머리와 같아서 키운 모자가 머리보다 훨씬 커 보였다. 여기 적은 머리는 모자 조각을 따로 만든다
 * (hat-<모자>-<머리>.webp, cut-<모자>-<머리>.webp). lib/avatar.ts HAT_SIZED_HAIRS와 맞춘다.
 */
const HAT_GROW_HAIR = {
  // 앞모습은 머리에 맞춘 크기(털모자 꼬리는 extend "bottom"으로 숨김). 뒤·옆은 v7-layers가 모자를 함께 그린 그림을 쓴다
  ponytail: { front: { beret: 0.97, straw: envNum("STRAW_PONY_FRONT", 0.92), knit: envNum("KNIT_PONY_FRONT", 1.0) }, back: { beret: 1.0, straw: 1.0, knit: 1.2 }, side: { beret: 1.0, straw: 1.0, knit: 1.0 } },
};
async function growHat(buf0, factor) {
  const buf = fillHoles(buf0);
  const b = bbox(buf);
  const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1;
  const nw = Math.round(w * factor), nh = Math.round(h * factor);
  const cx = (b.x0 + b.x1) / 2;
  const left = Math.round(cx - nw / 2), top = b.y1 + 1 - nh;
  const piece = await sharp(buf, { raw: { width: W, height: H, channels: 4 } })
    .extract({ left: b.x0, top: b.y0, width: w, height: h })
    .resize(nw, nh, { kernel: "lanczos3" })
    .png()
    .toBuffer();
  return sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: piece, left: Math.max(0, left), top: Math.max(0, top) }])
    .raw()
    .toBuffer();
}

/** 모자 속 작은 구멍(바늘구멍처럼 비친 곳) 메우기: 위아래·양옆 6px 안이 모두 모자이면 왼쪽 모자 색으로 채운다 */
function fillHoles(buf) {
  const out = Buffer.from(buf);
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && buf[(y * W + x) * 4 + 3] > 100;
  const hit = (x, y, dx, dy) => { for (let k = 1; k <= 6; k++) if (on(x + dx * k, y + dy * k)) return k; return 0; };
  for (let y = 0; y < 500 + PAD(); y++) for (let x = 0; x < W; x++) {
    if (on(x, y)) continue;
    const l = hit(x, y, -1, 0);
    if (!l || !hit(x, y, 1, 0) || !hit(x, y, 0, -1) || !hit(x, y, 0, 1)) continue;
    buf.copy(out, (y * W + x) * 4, (y * W + x - l) * 4, (y * W + x - l) * 4 + 4);
  }
  return out;
}

/**
 * 모자 가림판: 모자를 쓰면 머리카락 조각에 씌우는 마스크 (불투명 = 보임, 투명 = 숨김).
 * 모자가 덮는 가로 범위 안에서 모자 아래 끝보다 위쪽인데 모자가 아닌 곳의 머리카락을 숨긴다.
 * 털모자 꼭대기가 긴 머리에 맞춰 낮게 그려져서, 키워도 숏컷·포니테일의 윗머리가 모자 위로 보였다 (2026-12-01 관리자).
 * 모자 아래 끝보다 아래(앞머리, 옆머리, 뒤로 내려온 머리)는 그대로 보인다.
 */
async function hatCut(hat, { extend = false } = {}) {
  const bottom = new Int32Array(W).fill(-1);
  // 모자 = 거의 불투명한 곳 (털모자 밑 그림자(반투명)를 모자로 보면 그림자 밑 머리카락까지 숨겨 밝은 줄이 생겼다)
  for (let x = 0; x < W; x++) for (let y = 450 + PAD(); y >= 0; y--) if (hat[(y * W + x) * 4 + 3] > 160) { bottom[x] = y; break; }
  const cut = Buffer.alloc(W * H, 255);
  for (let x = 0; x < W; x++) {
    if (bottom[x] < 0) continue;
    // 아래 끝 2px 위까지만 숨긴다: 가장자리를 흐리게 하면 모자 바로 밑 머리카락까지 반투명해져 모자 아래에 밝은 줄이 생겼다
    for (let y = 0; y < bottom[x] - 2; y++) if (hat[(y * W + x) * 4 + 3] < 128) cut[y * W + x] = 0;
  }
  // extend (포니테일): 모자 양옆 바깥에서 모자 가장자리 꼭대기보다 높은 머리카락을 숨긴다.
  // 높이 묶은 꼬리가 모자 위로 솟아 보였다. 숨기면 꼬리가 모자 옆에서 나온 것처럼 보인다 (2026-12-01 관리자)
  if (extend) {
    const xs = []; for (let x = 0; x < W; x++) if (bottom[x] >= 0) xs.push(x);
    const x0 = xs[0], x1 = xs[xs.length - 1], edge = Math.max(4, Math.round((x1 - x0) * 0.15));
    const topAt = (x) => { for (let y = 0; y <= 450 + PAD(); y++) if (hat[(y * W + x) * 4 + 3] > 100) return y; return Infinity; };
    // extend가 "bottom"이면 꼭대기 대신 모자 아래 끝 높이까지 숨긴다 (앞모습 털모자: 꼬리가 모자 옆으로 솟아 보였다. 숨기면 꼬리가 모자 아래에서 나온다)
    let left = Infinity, right = Infinity; // 가장자리 15% 줄 중 가장 높은 꼭대기, bottom이면 맨 끝 줄의 아래 끝 (기운 모자는 양 끝 높이가 다르다)
    if (extend === "bottom") { left = bottom[x0 + 2] >= 0 ? bottom[x0 + 2] : bottom[x0]; right = bottom[x1 - 2] >= 0 ? bottom[x1 - 2] : bottom[x1]; }
    else { for (let x = x0; x < x0 + edge; x++) left = Math.min(left, topAt(x)); for (let x = x1 - edge; x <= x1; x++) right = Math.min(right, topAt(x)); }
    for (let x = Math.max(0, x0 - 220); x < x0; x++) for (let y = 0; y < left; y++) cut[y * W + x] = 0;
    for (let x = x1 + 1; x < Math.min(W, x1 + 221); x++) for (let y = 0; y < right; y++) cut[y * W + x] = 0;
  }
  // 가장자리를 살짝 부드럽게
  const soft = await sharp(cut, { raw: { width: W, height: H, channels: 1 } }).blur(1.5).extractChannel(0).raw().toBuffer(); // 한 채널로 받는다 (안 하면 3채널로 나와 줄무늬가 생겼다)
  const out = Buffer.alloc(W * H * 4, 0);
  for (let p = 0; p < W * H; p++) { out[p * 4] = out[p * 4 + 1] = out[p * 4 + 2] = 255; out[p * 4 + 3] = soft[p]; }
  return out;
}
/** 머리카락 조각에 가림판을 씌운 것 (확인 사진용. 앱은 CSS mask로 같은 일을 한다) */
function applyCut(hair, cut) {
  const out = Buffer.from(hair);
  for (let p = 0; p < W * H; p++) out[p * 4 + 3] = Math.round((hair[p * 4 + 3] * cut[p * 4 + 3]) / 255);
  return out;
}

/**
 * 털모자 아랫단 고르기: 아랫단이 실밥처럼 들쭉날쭉했다(길게 늘어진 줄, 짧게 파인 틈).
 * 세로 줄마다 아래 끝을 양옆 12줄의 가운데 값에 맞춘다: 길게 늘어진 것은 자르고, 파인 곳은 바로 위 색으로 채운다.
 * 리본 끈이 늘어진 밀짚모자에는 쓰지 않는다 (끈이 잘린다).
 */
function evenHatBottom(buf) {
  const out = Buffer.from(buf);
  const bottom = new Int32Array(W).fill(-1);
  for (let x = 0; x < W; x++) for (let y = 500 + PAD(); y >= 0; y--) if (buf[(y * W + x) * 4 + 3] > 100) { bottom[x] = y; break; }
  for (let x = 0; x < W; x++) {
    if (bottom[x] < 0) continue;
    const near = [];
    for (let k = x - 12; k <= x + 12; k++) if (k >= 0 && k < W && bottom[k] >= 0) near.push(bottom[k]);
    near.sort((a, b) => a - b);
    const target = near[Math.floor(near.length / 2)];
    if (bottom[x] > target + 2) for (let y = target + 3; y <= bottom[x]; y++) out.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 4);
    else if (bottom[x] < target) {
      const src = (bottom[x] * W + x) * 4;
      for (let y = bottom[x] + 1; y <= target; y++) buf.copy(out, (y * W + x) * 4, src, src + 4);
    }
  }
  return out;
}

/**
 * 털모자 양옆 끝 고르기 (앞모습): 왼쪽 끝에 가로줄처럼 삐죽 나온 픽셀이 흰 실밥처럼 보였다 (2026-12-01 관리자).
 * 줄마다 왼쪽·오른쪽 끝을 위아래 6줄의 가운데 값과 견줘, 2px보다 더 나온 것은 지우고, 덜 나온 줄(빈 줄처럼 보였다)은 그 줄 끝 색으로 채운다.
 */
function evenHatSides(buf) {
  const out = Buffer.from(buf);
  const L = new Int32Array(H).fill(-1), R = new Int32Array(H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (buf[(y * W + x) * 4 + 3] > 100) { if (L[y] < 0) L[y] = x; R[y] = x; }
  const med = (arr, y) => { const v = []; for (let k = y - 6; k <= y + 6; k++) if (k >= 0 && k < H && arr[k] >= 0) v.push(arr[k]); v.sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
  for (let y = 0; y < H; y++) {
    if (L[y] < 0) continue;
    const l = med(L, y), r = med(R, y);
    for (let x = 0; x < l - 2; x++) out.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 4);
    for (let x = r + 3; x < W; x++) out.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 4);
    const ls = (y * W + L[y] + 1) * 4, rs = (y * W + R[y] - 1) * 4;
    for (let x = l; x < L[y]; x++) buf.copy(out, (y * W + x) * 4, ls, ls + 4);
    for (let x = R[y] + 1; x <= r; x++) buf.copy(out, (y * W + x) * 4, rs, rs + 4);
  }
  return out;
}

/**
 * 모자 가장자리 다듬기 + 그림자 (앞모습 털모자, 2026-12-01 관리자: 머리와 모자의 경계가 자연스럽지 않았다).
 * 아래 끝이 계단처럼 꺾이고 반듯하게 잘린 데다 그림자가 없어 붙여 놓은 것처럼 보였다.
 * 1) 아래 끝을 양옆 18줄 평균으로 부드러운 곡선으로 맞추고(모자란 곳은 바로 위 색으로 채움) 끝 줄은 반투명으로,
 * 2) 양옆 끝도 위아래 6줄 평균으로 맞추고,
 * 3) 아래 끝 밑 14px에 옅은 그림자를 그린다 (모자 양끝 15%는 점점 옅게: 머리 밖 빈 곳에 그림자가 생기지 않게).
 */
function finishHatEdge(buf, { shadow = true, sides: evenSides = false } = {}) {
  const out = Buffer.from(buf);
  const on = (b, x, y) => b[(y * W + x) * 4 + 3] > 100;
  const bottom = new Int32Array(W).fill(-1);
  for (let x = 0; x < W; x++) for (let y = 450 + PAD(); y >= 0; y--) if (on(buf, x, y)) { bottom[x] = y; break; }
  const xs = []; for (let x = 0; x < W; x++) if (bottom[x] >= 0) xs.push(x);
  const x0 = xs[0], x1 = xs[xs.length - 1], span = x1 - x0;
  const t = new Float64Array(W);
  for (let x = x0; x <= x1; x++) { let s = 0, n = 0; for (let k = x - 18; k <= x + 18; k++) if (k >= x0 && k <= x1 && bottom[k] >= 0) { s += bottom[k]; n++; } t[x] = n ? s / n : bottom[x]; }
  for (let x = x0; x <= x1; x++) {
    if (bottom[x] < 0) continue;
    const yb = Math.floor(t[x]), frac = t[x] - yb, src = (Math.max(0, bottom[x] - 4) * W + x) * 4; // 끝 픽셀은 밝은 테라 4px 안쪽 색으로 채운다
    for (let y = bottom[x] + 1; y <= yb + 1; y++) buf.copy(out, (y * W + x) * 4, src, src + 4); // 모자란 곳 채우기
    for (let y = yb + 2; y <= bottom[x]; y++) out.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 4); // 늘어진 곳 자르기
    out[((yb + 1) * W + x) * 4 + 3] = Math.round(out[((yb + 1) * W + x) * 4 + 3] * frac);
  }
  // 양옆 끝
  const L = new Int32Array(H).fill(-1), R = new Int32Array(H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (out[(y * W + x) * 4 + 3] > 100) { if (L[y] < 0) L[y] = x; R[y] = x; }
  const avg = (arr, y) => { let s = 0, n = 0; for (let k = y - 6; k <= y + 6; k++) if (k >= 0 && k < H && arr[k] >= 0) { s += arr[k]; n++; } return s / n; };
  const sides = Buffer.from(out);
  // 양옆 고르기는 끈다(기본): 아랫단이 둥글게 내려오는 털모자에서 아래 줄 전체를 칠해 가로줄이 생겼다
  for (let y = 0; evenSides && y < H; y++) {
    if (L[y] < 0) continue;
    const l = avg(L, y), r = avg(R, y);
    for (let x = L[y]; x < Math.floor(l); x++) sides.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 4);
    for (let x = Math.ceil(r) + 1; x <= R[y]; x++) sides.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 4);
    const ls = (y * W + L[y]) * 4, rs = (y * W + R[y]) * 4;
    for (let x = Math.floor(l); x < L[y]; x++) out.copy(sides, (y * W + x) * 4, ls, ls + 4);
    for (let x = R[y] + 1; x <= Math.ceil(r); x++) out.copy(sides, (y * W + x) * 4, rs, rs + 4);
  }
  if (shadow) for (let x = x0; x <= x1; x++) {
    if (bottom[x] < 0) continue;
    const w = Math.max(0, Math.min(1, (x - x0) / (0.15 * span), (x1 - x) / (0.15 * span)));
    const yb = Math.floor(t[x]) + 1;
    // 반투명한 끝 줄부터 그림자를 깐다 (끝 줄을 비워 두면 모자와 그림자 사이에 빈 줄이 생겼다)
    for (let d = 0; d <= 14; d++) {
      const i = ((yb + d) * W + x) * 4, a = sides[i + 3] / 255, sa = (150 * w * (1 - d / 15) ** 1.4) / 255;
      if (a >= 1) continue;
      const na = a + sa * (1 - a);
      if (na <= 0) continue;
      for (const [c, v] of [[0, 90], [1, 50], [2, 48]]) sides[i + c] = Math.round((sides[i + c] * a + v * sa * (1 - a)) / na);
      sides[i + 3] = Math.round(na * 255);
    }
  }
  return sides;
}

module.exports = { finishHatEdge, evenHatSides, setCanvas, HAT_GROW, HAT_GROW_FRONT, HAT_GROW_HAIR, growHat, hatCut, applyCut, evenHatBottom };
