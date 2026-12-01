// 전도 거리에서 걷는 꾸민 캐릭터의 뒷모습·옆모습 조각 (2026-12-01 관리자: 전도할 때도 꾸민 모습으로).
// v7-gen.mjs가 그린 그림에서 몸·옷(맨머리 그대로), 머리카락(머리 색마다 한 장), 모자, 안경(옆모습만)을 떼어
// public/game/avatar/{back,side}/에 앞모습(v6)과 같은 이름으로 넣는다. 앱은 몸 → 머리 → 안경 → 모자 순서로 겹친다.
// 위치 정보(그림 크기, 기본 모습의 머리 끝·가운데)는 lib/avatar-views.ts에 적는다 (손으로 고치지 않는다).
// 사용 (프로젝트 폴더에서): node scripts/avatar/v7-layers.cjs   (먼저 v7-gen.mjs, 앞모습은 v6-layers.cjs)
const sharp = require("sharp");
const { mkdirSync, writeFileSync, readFileSync } = require("node:fs");

const ROOT = process.cwd().split("\\").join("/");
const D = `${ROOT}/art/avatar/work`;
const PUB = `${ROOT}/public/game/avatar`;
// 그림 위에 여백 PAD를 붙여 일한다: 머리를 맞추려고 키우거나 올리면 털모자 방울·올림머리 꼭대기가 그림 위로 잘려 나갔다.
// 그래서 아래 세로 좌표(문턱값)는 모두 + PAD (원래 그림 좌표 + PAD)
const PAD = 80;
const W = 1024, H = 1024 + PAD;
const SCALE = 0.55; // 앞모습 조각과 같은 비율
const { setCanvas, HAT_GROW, HAT_GROW_HAIR, growHat, hatCut, applyCut, evenHatBottom } = require("./hat-fit.cjs");

setCanvas(W, H);
const COLORS = { natural: null, black: [58, 50, 50], choco: [104, 68, 48], auburn: [170, 88, 52], honey: [214, 170, 104], gray: [196, 192, 190] };
const BODIES = ["cardigan", "dress", "basic", "blouse", "navy", "knit"];
const HAIRS = ["long", "bob", "ponytail", "bun", "ccurl", "short"];
const HATS = ["beret", "straw", "knit"];

const load = async (n) => sharp(`${D}/${n}.png`).ensureAlpha().extend({ top: PAD, background: { r: 0, g: 0, b: 0, alpha: 0 } }).raw().toBuffer();

/**
 * 머리 그림 자리 맞추기: AI가 머리만 맨머리 그림과 다른 자리에 그린 그림이 있다 (몸은 맞다).
 * 옆모습 올림머리는 얼굴이 오른쪽 아래로 약 45px 밀려 그려져, 머리카락이 맨머리 그림의 귀를 덮었다 (2026-12-01 관리자).
 * 눈·입·귀가 맨머리 그림과 겹치게 (500, 300)을 가운데로 가로 sx·세로 sy배 하고 dx·dy만큼 옮긴다. 값은 겹쳐 보기로 정했다.
 */
// 세로는 조금 줄인다(0.97): 그대로 올리면 올림머리 꼭대기가 그림 위로 잘려 나갔다
// 포니테일 + 모자 그림 맞추기 (값은 겹쳐 보기로 정했다. 옆: 눈·입·귀, 뒤: 두 귀)
const PONY_ALIGN = {
  side: { knit: { dx: -31, dy: -30, sx: 1.03, sy: 1.03 }, beret: { dx: -16, dy: -15, sx: 1.08, sy: 1.08 }, straw: { dx: -42, dy: -22, sx: 1.02, sy: 1.02 } },
  back: { knit: { dx: -2, dy: -41, sx: 1.14, sy: 1.14 }, beret: { dx: 1, dy: -44, sx: 1.12, sy: 1.12 }, straw: { dx: -2, dy: -26, sx: 1.14, sy: 1.14 } },
};
const ALIGN = { side: { bun: { dx: -45, dy: -38, sx: 1.04, sy: 0.97 } } };
function alignHead(buf, a) {
  if (!a) return buf;
  const out = Buffer.alloc(W * H * 4, 0), cx = 500, cy = 300 + PAD;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sx = (x - cx - a.dx) / a.sx + cx, sy = (y - cy - a.dy) / a.sy + cy;
    const x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0;
    if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= H) continue;
    const o = (y * W + x) * 4;
    for (let c = 0; c < 4; c++) {
      const v = (k, l) => buf[((y0 + l) * W + x0 + k) * 4 + c];
      out[o + c] = Math.round(v(0, 0) * (1 - fx) * (1 - fy) + v(1, 0) * fx * (1 - fy) + v(0, 1) * (1 - fx) * fy + v(1, 1) * fx * fy);
    }
  }
  return out;
}
const lum = (b, i) => (0.299 * b[i] + 0.587 * b[i + 1] + 0.114 * b[i + 2]) / 255;
const diffAt = (a, b, i) => (b[i + 3] < 100 ? 999 : Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]));
const skinLike = (b, i) => b[i] > 185 && b[i] - b[i + 2] > 30 && b[i] - b[i + 2] < 120 && b[i + 1] > 130;
const chroma = (b, i) => { const s = b[i] + b[i + 1] + b[i + 2] + 1; return [b[i] / s, b[i + 1] / s]; };

/** 머리카락 색 배우기: 머리 위쪽(맨머리 그림과 다른 곳)의 색. 밝은 윤기·그늘까지 머리카락으로 보려고 색(비율)과 밝기 범위로 본다 */
function hairModel(img, bald) {
  let top = H;
  for (let y = 0; y < 400 + PAD && top === H; y++) for (let x = 0; x < W; x++) if (img[(y * W + x) * 4 + 3] > 200) { top = y; break; }
  const ch = [], ls = [];
  for (let y = top + 12; y < top + 90; y++) for (let x = 380; x < 650; x++) {
    const i = (y * W + x) * 4;
    if (img[i + 3] < 200 || diffAt(img, bald, i) < 60) continue;
    ch.push(chroma(img, i));
    ls.push(lum(img, i));
  }
  // 머리끈(밝은 크림색) 같은 다른 색이 섞여도 흔들리지 않게, 가운데 색에서 먼 것은 빼고 잰다 (포니테일 그림의 베이지 옷이 머리카락으로 잡혔었다)
  const med = (k) => ch.map((c) => c[k]).sort((a, b) => a - b)[Math.floor(ch.length / 2)];
  const c0 = [med(0), med(1)];
  const near = ch.map((c, k) => [c, ls[k]]).filter(([c]) => Math.hypot(c[0] - c0[0], c[1] - c0[1]) < 0.05);
  const mr = near.reduce((s, [c]) => s + c[0], 0) / near.length, mg = near.reduce((s, [c]) => s + c[1], 0) / near.length;
  const spread = Math.sqrt(near.reduce((s, [c]) => s + (c[0] - mr) ** 2 + (c[1] - mg) ** 2, 0) / near.length);
  const nl = near.map(([, l]) => l).sort((a, b) => a - b);
  return { mr, mg, spread, lo: nl[Math.floor(nl.length * 0.02)] - 0.08, hi: Math.min(0.62, nl[Math.floor(nl.length * 0.95)] + 0.05) };
}
const hairLike = (b, i, m) => {
  const [r, g] = chroma(b, i), l = lum(b, i);
  if (l < 0.22 && r > g) return true; // 아주 어두운 그늘
  return Math.hypot(r - m.mr, g - m.mg) < Math.max(0.03, m.spread * 2.5) && l > m.lo && l < m.hi;
};

/** 덩어리 나누기 (8방향). 각 픽셀의 덩어리 번호와 덩어리 크기 */
function components(mask) {
  const label = new Int32Array(W * H), sizes = [0];
  for (let p0 = 0; p0 < W * H; p0++) {
    if (!mask[p0] || label[p0]) continue;
    const id = sizes.length, comp = [p0];
    label[p0] = id;
    for (let k = 0; k < comp.length; k++) {
      const p = comp[k], x = p % W;
      for (const q of [p - 1, p + 1, p - W, p + W, p - W - 1, p - W + 1, p + W - 1, p + W + 1]) {
        if (q < 0 || q >= W * H || label[q] || !mask[q] || Math.abs((q % W) - x) > 1) continue;
        label[q] = id;
        comp.push(q);
      }
    }
    sizes.push(comp.length);
  }
  return { label, sizes };
}

/** 작은 구멍 메우기: 이웃 8칸 중 5칸 이상이 조각이면 조각으로 (몇 번 되풀이) */
function close(mask, img, rounds = 3) {
  for (let r = 0; r < rounds; r++) {
    const add = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const p = y * W + x;
      if (mask[p] || img[p * 4 + 3] < 100) continue;
      let n = 0;
      for (const q of [p - 1, p + 1, p - W, p + W, p - W - 1, p - W + 1, p + W - 1, p + W + 1]) n += mask[q];
      if (n >= 5) add.push(p);
    }
    for (const p of add) mask[p] = 1;
  }
}

/** 머리카락: 맨머리 그림과 다르고 갈색인 픽셀 중 머리 위쪽에서 이어진 큰 덩어리 */
/** anywhere: 머리 위에 닿지 않은 큰 덩어리도 머리카락 (모자를 쓴 그림은 머리 위가 모자라서 꼬리가 따로 떨어져 있다) */
function hairMask(img, bald, model = hairModel(img, bald), { anywhere = false } = {}) {
  const cand = new Uint8Array(W * H);
  for (let y = 0; y < 760 + PAD; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (img[i + 3] < 100 || diffAt(img, bald, i) < 60 || !hairLike(img, i, model)) continue;
    cand[y * W + x] = 1;
  }
  const { label, sizes } = components(cand);
  // 머리 위쪽(맨머리 정수리 근처 y < 260)에 닿은 덩어리 중 큰 것만
  const top = new Set();
  for (let y = 0; y < 260 + PAD; y++) for (let x = 0; x < W; x++) { const l = label[y * W + x]; if (l && sizes[l] > 1500) top.add(l); }
  if (anywhere) for (let l = 1; l < sizes.length; l++) if (sizes[l] > 3000) top.add(l);
  const mask = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) if (top.has(label[p])) mask[p] = 1;
  close(mask, img);
  // 머리카락 결 사이의 밝은 윤기가 빠져 흰 점·줄로 보였다: 가로나 세로로 8px 안에서 양쪽이 머리카락이면 머리카락
  const gap = 8, add = [];
  for (let y = gap; y < H - gap; y++) for (let x = gap; x < W - gap; x++) {
    const p = y * W + x;
    if (mask[p] || img[p * 4 + 3] < 100 || skinLike(img, p * 4)) continue;
    let l = 0, r = 0, u = 0, d = 0;
    for (let k = 1; k <= gap; k++) { l ||= mask[p - k]; r ||= mask[p + k]; u ||= mask[p - k * W]; d ||= mask[p + k * W]; }
    if ((l && r) || (u && d)) add.push(p);
  }
  for (const p of add) mask[p] = 1;
  return mask;
}

/**
 * 맨머리가 삐져나오지 않게: 이 머리 그림의 머리통이 맨머리보다 작거나 아래에 그려졌으면(옆모습 긴 머리·올림머리)
 * 맨머리 피부가 머리카락 밖으로 보인다. 그 자리를 옆 머리카락 색으로 채워 머리카락 조각에 넣는다.
 * 얼굴·귀·목처럼 이 그림에서도 피부인 곳과, 옆모습의 눈 높이 아래는 건드리지 않는다.
 */
function coverScalp(img, bald, mask, view, skip) {
  const out = Buffer.from(img);
  const maxY = (view === "back" ? 395 : 235) + PAD;
  const todo = new Uint8Array(W * H);
  for (let y = 0; y < maxY; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x, i = p * 4;
    if (mask[p] || (skip && skip[p]) || bald[i + 3] < 100 || !skinLike(bald, i)) continue;
    if (img[i + 3] > 100 && skinLike(img, i)) continue;
    todo[p] = 1;
  }
  // 채울 자리마다 가장 가까운 머리카락 가장자리(src)를 찾는다 (한 칸씩 넓혀 가며)
  const orig = Uint8Array.from(mask);
  const src = new Int32Array(W * H).fill(-1);
  for (let p = 0; p < W * H; p++) if (orig[p]) src[p] = p;
  const filled = [];
  for (let round = 0; round < 80; round++) {
    const add = [];
    for (let p = 0; p < W * H; p++) {
      if (!todo[p]) continue;
      let best = -1, bd = Infinity;
      const px = p % W, py = (p - px) / W;
      for (const q of [p - 1, p + 1, p - W, p + W]) {
        if (q < 0 || q >= W * H || src[q] < 0) continue;
        const s = src[q], d = Math.hypot((s % W) - px, Math.floor(s / W) - py);
        if (d < bd) { bd = d; best = s; }
      }
      if (best >= 0) add.push([p, best]);
    }
    if (!add.length) break;
    for (const [p, s] of add) { src[p] = s; todo[p] = 0; filled.push(p); }
  }
  // 색은 가장자리 안쪽 머리카락을 거울처럼 비춰 가져온다: 전에는 가장자리 색을 번지게 칠해 결 없는 판이 되어,
  // 은발 올림머리 뒤·옆에서 머리통이 두 겹으로 보였다 (2026-12-01 관리자)
  for (const p of filled) {
    const s = src[p], px = p % W, py = (p - px) / W, sx = s % W, sy = (s - sx) / W;
    const t = Math.hypot(sx - px, sy - py) || 1, dx = (sx - px) / t, dy = (sy - py) / t;
    let from = s;
    for (const extra of [6, 3, 1]) {
      const mx = Math.round(sx + dx * (t + extra)), my = Math.round(sy + dy * (t + extra));
      if (mx < 0 || my < 0 || mx >= W || my >= H) continue;
      const m = my * W + mx;
      if (orig[m] && img[m * 4 + 3] > 230) { from = m; break; }
    }
    out[p * 4] = img[from * 4]; out[p * 4 + 1] = img[from * 4 + 1]; out[p * 4 + 2] = img[from * 4 + 2]; out[p * 4 + 3] = 255;
    mask[p] = 1;
  }
  // 원래 머리카락의 반투명한 가장자리가 채운 곳과 맞닿으면 불투명하게 (아래 맨머리 피부가 가는 줄로 비쳤다)
  for (const p of filled) for (const q of [p - 1, p + 1, p - W, p + W, p - 2, p + 2, p - 2 * W, p + 2 * W])
    if (q >= 0 && q < W * H && orig[q]) out[q * 4 + 3] = 255;
  return out;
}

/**
 * 올림머리 몸 가림판 (뒷모습·옆모습): 올림머리 그림은 머리카락을 바짝 묶어 머리통이 맨머리 그림보다 작다.
 * 그 밖으로 나온 맨머리를 머리카락으로 칠했더니 머리통이 두 겹으로 보였다 (2026-12-01 관리자: 은발 똥머리 뒤통수·옆통수).
 * 그래서 올림머리일 때는 몸 조각에서 올림머리 그림 밖으로 나온 정수리 피부를 숨긴다 (귀 높이 위만. 귀는 그대로).
 * 돌려주는 것: 숨길 자리(1) 표와 가림판 그림(불투명 = 보임).
 */
async function scalpCut(img, bodies, mask, view) {
  // 옷마다 몸 그림의 머리통 크기가 조금씩 달라서(남색 원피스 그림이 맨머리보다 컸다) 모든 몸 그림을 합친 자리를 본다
  const bald = Buffer.alloc(W * H * 4, 0);
  for (const b of bodies) for (let i = 3; i < b.length; i += 4) if (b[i] > bald[i]) bald[i] = b[i];
  // 옆모습은 귀 뒤 뒤통수도 숨긴다 (턱 위까지). 거기서는 올림머리 그림의 빈 곳만 숨긴다 (눈·눈썹·볼은 몸 그림 것)
  const topY = (view === "back" ? 250 : 235) + PAD, maxY = (view === "back" ? 250 : 352) + PAD;
  // 그림 바깥(빈 곳)에서 6px 안: 머리카락 가장자리의 밝은 테는 여기서만 찾는다 (얼굴 속 눈썹을 숨기지 않게)
  const nearBg = new Uint8Array(W * H);
  for (let y = 0; y < maxY + 6; y++) for (let x = 0; x < W; x++) if (img[(y * W + x) * 4 + 3] < 100)
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx += 3) { const q = (y + dy) * W + x + dx; if (q >= 0 && q < W * H) nearBg[q] = 1; }
  const hide = new Uint8Array(W * H);
  for (let y = 0; y < maxY; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x, i = p * 4;
    if (mask[p] || bald[i + 3] === 0) continue;
    // 올림머리 그림에서 빈 곳, 그리고 머리카락 가장자리의 밝은 테(피부가 아닌 곳)는 숨긴다
    const empty = img[i + 3] < 100, rim = y < topY && nearBg[p] && !skinLike(img, i);
    if (!empty && !rim) continue;
    hide[p] = 1;
  }
  // 맨머리 가장자리의 반투명한 테두리도 함께 숨긴다 (안 하면 가는 피부색 테가 남는다)
  for (let r = 0; r < 3; r++) {
    const add = [];
    for (let y = 1; y < maxY; y++) for (let x = 1; x < W - 1; x++) {
      const p = y * W + x;
      if (hide[p] || mask[p] || (img[p * 4 + 3] >= 100 && (skinLike(img, p * 4) || y >= topY || !nearBg[p])) || bald[p * 4 + 3] === 0) continue;
      if (hide[p - 1] || hide[p + 1] || hide[p - W] || hide[p + W]) add.push(p);
    }
    for (const p of add) hide[p] = 1;
  }
  const cut = Buffer.alloc(W * H, 255);
  // 맨머리 밖(빈 곳)도 0으로 두고 흐리게 해야, 바깥 테두리가 반쯤 되살아나 가는 선으로 남지 않는다
  for (let p = 0; p < W * H; p++) if (hide[p] || (p < maxY * W && bald[p * 4 + 3] < 20)) cut[p] = 0;
  // 머리카락 바로 옆은 흐리게 하지 않는다 (흐리면 머리카락 가장자리에 피부색 테가 비쳤다)
  const nearHair = (p) => { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const q = p + dy * W + dx; if (q >= 0 && q < W * H && mask[q]) return true; } return false; };
  const soft = await sharp(cut, { raw: { width: W, height: H, channels: 1 } }).blur(1.2).extractChannel(0).raw().toBuffer();
  const out = Buffer.alloc(W * H * 4, 0);
  for (let p = 0; p < W * H; p++) { out[p * 4] = out[p * 4 + 1] = out[p * 4 + 2] = 255; out[p * 4 + 3] = !hide[p] ? 255 : nearHair(p) ? 0 : soft[p]; }
  return { hide, cut: out };
}

function recolor(img, mask, color) {
  const ls = [];
  for (let p = 0; p < W * H; p++) if (mask[p]) ls.push(lum(img, p * 4));
  ls.sort((a, b) => a - b);
  const mean = ls[Math.floor(ls.length / 2)];
  const out = Buffer.alloc(W * H * 4, 0);
  for (let p = 0; p < W * H; p++) {
    if (!mask[p]) continue;
    const i = p * 4;
    let [r, g, b] = [img[i], img[i + 1], img[i + 2]];
    if (color) {
      const t = Math.min(1.2, (lum(img, i) / mean) * 0.7);
      [r, g, b] = color.map((c) => Math.max(0, Math.min(255, Math.round(c * t))));
    }
    out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = img[i + 3];
  }
  return out;
}

/** 모자: 긴 머리 그림과 다르고 머리카락이 아닌 픽셀 중 큰 덩어리 (위쪽만) */
/**
 * 색 분포로 모자 고르기 (모자를 함께 그린 그림용): 모자·피부·머리카락 색을 그림에서 배워(16단계 RGB 표),
 * 픽셀마다 가장 그럴듯한 쪽으로 나눈다. 분홍 털모자·밀짚은 피부와 색이 비슷해서 정해 둔 색 규칙으로는 구멍이 나거나 얼굴이 모자로 잡혔다.
 */
function colorModel(samples) {
  const h = new Float64Array(16 * 16 * 16).fill(0.5);
  let n = 16 * 16 * 16 * 0.5;
  for (const [buf, keep] of samples) for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    if (buf[i + 3] < 200 || !keep(p, i)) continue;
    h[(buf[i] >> 4) * 256 + (buf[i + 1] >> 4) * 16 + (buf[i + 2] >> 4)]++;
    n++;
  }
  return (b, i) => h[(b[i] >> 4) * 256 + (b[i + 1] >> 4) * 16 + (b[i + 2] >> 4)] / n;
}
/** classify가 있으면 그 함수로 모자 후보를 고른다 (색 분포) */
function hatLayer(img, base, model, { classify } = {}) {
  const cand = new Uint8Array(W * H);
  for (let y = 0; y < 400 + PAD; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (img[i + 3] < 100) continue;
    if (classify) { if (classify(i)) cand[y * W + x] = 1; continue; }
    const [r, g] = chroma(img, i);
    const farFromHair = Math.hypot(r - model.mr, g - model.mg) > 0.08;
    // 색이 머리카락과 확실히 다르면 조금만 달라도 모자다: 베레모 아랫부분의 어두운 와인색이 갈색 머리카락과 밝기가 비슷해
    // 차이가 작게 나와 빠졌고, 그 틈으로 머리카락이 모자를 뚫고 나온 것처럼 보였다 (2026-12-01 관리자)
    if (diffAt(img, base, i) < (farFromHair ? 25 : 70)) continue;
    if (!farFromHair && hairLike(img, i, model)) continue; // 머리카락
    // 모자 챙 아래 그늘진 어두운 갈색 머리카락
    if (lum(img, i) < 0.35 && !farFromHair) continue;
    // 피부(귀·얼굴)는 원래 그림에서도 피부였던 곳만 뺀다 (분홍 털모자 아랫단이 피부로 빠졌었다)
    // 단, 분홍 털모자처럼 피부와 비슷한 색은 원래 피부와 충분히 다르면 모자다 (이마를 덮는 아랫단이 잘렸었다)
    if (skinLike(img, i) && skinLike(base, i) && diffAt(img, base, i) < 50) continue;
    cand[y * W + x] = 1;
  }
  const { label, sizes } = components(cand);
  const biggest = Math.max(...sizes);
  const mask = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) if (label[p] && sizes[label[p]] > biggest * 0.15) mask[p] = 1;
  close(mask, img, 4);
  // 모자 아래 끝이 들쭉날쭉하면(챙 끝 그늘이 머리카락으로 잡힘) 그 틈으로 머리카락이 보인다.
  // 세로 줄마다 모자 아래 끝을 양옆 6줄의 가운데 값까지 내려 채운다
  const bottom = new Int32Array(W).fill(-1);
  for (let x = 0; x < W; x++) for (let y = 399 + PAD; y >= 0; y--) if (mask[y * W + x]) { bottom[x] = y; break; }
  for (let x = 0; x < W; x++) {
    if (bottom[x] < 0) continue;
    const near = [];
    for (let k = x - 6; k <= x + 6; k++) if (k >= 0 && k < W && bottom[k] >= 0) near.push(bottom[k]);
    near.sort((a, b) => a - b);
    const target = near[Math.floor(near.length / 2)];
    for (let y = bottom[x] + 1; y <= target; y++) if (img[(y * W + x) * 4 + 3] > 100) mask[y * W + x] = 1;
  }
  // 줄마다 모자 왼쪽~오른쪽 사이에서 위아래가 모자에 막힌 곳은 메운다 (모자 무늬 속 갈색)
  const out = Buffer.alloc(W * H * 4, 0);
  for (let y = 0; y < 400 + PAD; y++) {
    let l = -1, r = -1;
    for (let x = 0; x < W; x++) if (mask[y * W + x]) { if (l < 0) l = x; r = x; }
    for (let x = l; l >= 0 && x <= r; x++) {
      let fill = mask[y * W + x];
      if (!fill) {
        let up = false, down = false;
        for (let k = 1; k < 30 && !up; k++) if (y - k >= 0 && mask[(y - k) * W + x]) up = true;
        for (let k = 1; k < 30 && !down; k++) if (mask[(y + k) * W + x]) down = true;
        fill = up && down;
      }
      if (!fill) continue;
      const i = (y * W + x) * 4;
      for (let c = 0; c < 4; c++) out[i + c] = img[i + c];
    }
  }
  return out;
}

/** 안경(옆모습): 맨머리 그림과 다른 얼굴 근처 픽셀 중 피부가 아닌 큰 덩어리 */
function glassesLayer(img, bald) {
  const cand = new Uint8Array(W * H);
  for (let y = 140 + PAD; y < 420 + PAD; y++) for (let x = 300; x < 700; x++) {
    const i = (y * W + x) * 4;
    if (img[i + 3] < 100 || diffAt(img, bald, i) < 50 || skinLike(img, i)) continue;
    cand[y * W + x] = 1;
  }
  const { label, sizes } = components(cand);
  const biggest = Math.max(...sizes);
  const out = Buffer.alloc(W * H * 4, 0);
  for (let p = 0; p < W * H; p++) {
    if (!label[p] || sizes[label[p]] < biggest * 0.2) continue;
    for (let c = 0; c < 4; c++) out[p * 4 + c] = img[p * 4 + c];
  }
  return out;
}

function bbox(buf, w = W, h = H) {
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (buf[(y * w + x) * 4 + 3] > 8) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1 };
}
const raw = (buf) => ({ input: buf, raw: { width: W, height: H, channels: 4 } });
const compose = async (layers) =>
  sharp(await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers.map(raw)).png().toBuffer()).raw().toBuffer();

/** 기본 모습(가디건 + 긴 머리, 모자 없음)이 상자 안 어디에 있는지 (비율) */
const figureIn = (fig, box) => ({
  top: +((fig.y0 - box.top) / box.height).toFixed(4),
  bottom: +((fig.y1 - box.top) / box.height).toFixed(4),
  cx: +(((fig.x0 + fig.x1) / 2 - box.left) / box.width).toFixed(4),
});

(async () => {
  const views = {};
  for (const view of ["back", "side"]) {
    mkdirSync(`${PUB}/${view}`, { recursive: true });
    const bald = await load(`v7-${view}-bald`);
    const layers = {};
    for (const id of BODIES) layers[`body-${id}`] = id === "cardigan" ? bald : await load(`v7-${view}-body-${id}`);
    const cuts = {};
    for (const hid of HAIRS) {
      const drawn = alignHead(await load(`v7-${view}-hair-${hid}`), ALIGN[view]?.[hid]);
      const mask = hairMask(drawn, bald);
      let skip = null;
      if (hid === "bun") ({ hide: skip, cut: cuts["cut-bun"] } = await scalpCut(drawn, BODIES.map((id) => layers[`body-${id}`]), mask, view));
      // 올림머리 그림에서 빈 곳(귀 옆 등)은 머리카락으로 칠하지 않고 몸 그림(귀)을 그대로 보인다 (귀가 회색 머리 덩어리처럼 보였다)
      if (skip) for (let p = 0; p < W * H; p++) if (drawn[p * 4 + 3] < 100) skip[p] = 1;
      const img = coverScalp(drawn, bald, mask, view, skip);
      for (const [cid, color] of Object.entries(COLORS)) layers[`hair-${hid}-${cid}`] = recolor(img, mask, color);
    }
    const longHair = await load(`v7-${view}-hair-long`);
    const longModel = hairModel(longHair, bald);
    for (const id of HATS) {
      const raw0 = hatLayer(await load(`v7-${view}-hat-${id}`), longHair, longModel), raw = id === "knit" ? evenHatBottom(raw0) : raw0;
      layers[`hat-${id}`] = await growHat(raw, HAT_GROW[id]);
      cuts[`cut-${id}`] = await hatCut(layers[`hat-${id}`]);
      // 머리 모양마다 따로 맞춘 크기 (포니테일)
      for (const [hid, g] of Object.entries(HAT_GROW_HAIR)) {
        if (hid === "ponytail") continue; // 포니테일은 아래에서 모자를 함께 그린 그림으로
        layers[`hat-${id}-${hid}`] = await growHat(raw, g[view][id]);
        cuts[`cut-${id}-${hid}`] = await hatCut(layers[`hat-${id}-${hid}`], { extend: g[view][id] <= 1 }) /* 키운 모자는 꼬리를 덮으니 옆을 숨기지 않는다 */;
      }
    }
    // 포니테일 + 모자: 함께 그린 그림(v7-gen.mjs ponyhat)에서 머리카락과 모자를 떼어 낸다 (2026-12-01 관리자: 옆통수가 끊겨 보였다).
    // 그림은 AI가 다시 그려 머리가 작고 아래에 있어서, 맨머리 그림의 눈·귀(옆)나 두 귀(뒤)에 맞춘다 (PONY_ALIGN).
    // 머리카락 색 배우기는 포니테일 그림에서 한다 (모자 그림 위쪽은 모자라서).
    const pony = await load(`v7-${view}-hair-ponytail`);
    const ponyModel = hairModel(pony, bald);
    const ponyMask = hairMask(pony, bald);
    const skinP = colorModel([[bald, (p, i) => skinLike(bald, i) && p < (460 + PAD) * W], [pony, (p, i) => skinLike(pony, i) && !ponyMask[p] && p < (460 + PAD) * W]]);
    const hairP = colorModel([[pony, (p) => ponyMask[p]]]);
    for (const id of HATS) {
      const combo = alignHead(await load(`v7-${view}-ponyhat-${id}`), PONY_ALIGN[view][id]);
      const mask = hairMask(combo, bald, ponyModel, { anywhere: true });
      const img = coverScalp(combo, bald, mask, view);
      for (const [cid, color] of Object.entries(COLORS)) layers[`hair-ponytail-${id}-${cid}`] = recolor(img, mask, color);
      const hatP = colorModel([[layers[`hat-${id}`], () => true]]);
      // 피부는 얼굴·귀 높이 아래에만 있다 (그보다 위의 밝은 밀짚·방울이 피부로 빠졌다)
      const skinTop = (view === "side" ? 200 : 240) + PAD;
      const classify = (i) => { const a = hatP(combo, i); return (i / 4 < skinTop * W || a > skinP(combo, i)) && a > hairP(combo, i); };
      layers[`hat-${id}-ponytail`] = await growHat(hatLayer(combo, bald, ponyModel, { classify }), 1);
      // 가림판 = 모자 가림판 + 이 그림 밖으로 나온 맨머리 숨기기 (머리를 다시 그려 뒤통수가 몸 그림보다 작다. 털모자 옆모습 뒤에 피부색 초승달이 보였다)
      const hc = await hatCut(layers[`hat-${id}-ponytail`]);
      const sc = (await scalpCut(combo, BODIES.map((b) => layers[`body-${b}`]), mask, view)).cut;
      for (let i = 3; i < hc.length; i += 4) hc[i] = Math.min(hc[i], sc[i]);
      cuts[`cut-${id}-ponytail`] = hc;
    }
    if (view === "side") layers["acc-glasses"] = glassesLayer(await load("v7-side-glasses"), bald);

    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (const buf of Object.values(layers)) {
      const b = bbox(buf);
      x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1);
    }
    x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(W - 1, x1 + 4); y1 = Math.min(H - 1, y1 + 4);
    const box = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
    const outW = Math.round(box.width * SCALE), outH = Math.round(box.height * SCALE);
    for (const [name, buf] of [...Object.entries(layers), ...Object.entries(cuts)]) {
      await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).extract(box).resize(outW, outH).webp(name.startsWith("cut-") ? { lossless: true } : { quality: 86, alphaQuality: 90 }).toFile(`${PUB}/${view}/${name}.webp`);
    }
    const fig = bbox(await compose([layers["body-cardigan"], layers["hair-long-natural"]]));
    views[view] = { width: outW, height: outH, ...figureIn(fig, box) };
    console.log(view, "layers", Object.keys(layers).length, "box", box, "out", outW, outH);

    // 확인용 조합 사진
    const LOOKS = [
      ["long", "natural", "cardigan", null, false], ["ccurl", "natural", "blouse", null, false], ["short", "black", "navy", null, true], ["bob", "honey", "knit", "beret", false],
      ["long", "auburn", "dress", "straw", false], ["ponytail", "choco", "basic", "knit", true], ["ccurl", "gray", "navy", "straw", true], ["short", "natural", "knit", "knit", false],
      ["bob", "natural", "blouse", "straw", false], ["ponytail", "natural", "cardigan", "beret", false], ["long", "black", "knit", "beret", true], ["bun", "gray", "navy", null, true],
    ];
    const t = 300, tiles = [];
    for (const [h, c, b, hat, g] of LOOKS) {
      const useHat = hat && h !== "bun";
      const hk = useHat && HAT_GROW_HAIR[h] ? `${hat}-${h}` : hat;
      const hairKey = useHat && h === "ponytail" ? `hair-ponytail-${hat}-${c}` : `hair-${h}-${c}`;
      const ls = [h === "bun" ? applyCut(layers[`body-${b}`], cuts["cut-bun"]) : useHat ? applyCut(layers[`body-${b}`], cuts[`cut-${hk}`]) : layers[`body-${b}`], useHat ? applyCut(layers[hairKey], cuts[`cut-${hk}`]) : layers[hairKey]];
      if (g && layers["acc-glasses"]) ls.push(layers["acc-glasses"]);
      if (useHat) ls.push(layers[`hat-${hk}`]);
      const png = await sharp(await compose(ls), { raw: { width: W, height: H, channels: 4 } }).extract(box).png().toBuffer();
      tiles.push(await sharp(png).flatten({ background: "#fff7e6" }).resize(t, t, { fit: "contain", background: "#fff7e6" }).png().toBuffer());
    }
    await sharp({ create: { width: t * 6, height: t * 2, channels: 3, background: "#fff7e6" } })
      .composite(tiles.map((input, i) => ({ input, left: (i % 6) * t, top: Math.floor(i / 6) * t })))
      .jpeg({ quality: 90 })
      .toFile(`${D}/looks7-${view}.jpg`);
  }

  // 앞모습도 같은 정보를 적는다 (v6-layers.cjs가 만든 조각)
  const front = JSON.parse(readFileSync(`${D}/v6-box.json`, "utf8"));
  const fb = await sharp(`${PUB}/body-cardigan.webp`).ensureAlpha().raw().toBuffer();
  const fh = await sharp(`${PUB}/hair-long-natural.webp`).ensureAlpha().raw().toBuffer();
  const fw = front.outW, fhh = front.outH;
  const merged = Buffer.alloc(fw * fhh * 4, 0);
  for (let i = 0; i < merged.length; i += 4) merged[i + 3] = Math.max(fb[i + 3], fh[i + 3]);
  const f = bbox(merged, fw, fhh);
  views.front = { width: fw, height: fhh, ...figureIn(f, { left: 0, top: 0, width: fw, height: fhh }) };

  writeFileSync(
    `${ROOT}/lib/avatar-views.ts`,
    `// scripts/avatar/v7-layers.cjs가 만든다. 손으로 고치지 않는다.\n` +
      `// 방향마다 조각 그림 크기와, 그 안에서 기본 모습(가디건·긴 머리)의 머리 끝(top)·발끝(bottom)·가운데(cx) 비율.\n` +
      `export type AvatarView = "front" | "back" | "side";\n\n` +
      `export const AVATAR_VIEWS: Record<AvatarView, { width: number; height: number; top: number; bottom: number; cx: number }> = ${JSON.stringify(views, null, 2)};\n`,
  );
  console.log(views);
})();
