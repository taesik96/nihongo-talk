// 전도바인더 그림에서 한글 발음 줄을 지운다 (2026-12-05 관리자: "현재 이미지에서 한국어 발음은 없애주고").
// 원본: art/binder/src/p0~p6.jpg (관리자가 보낸 사진, git에 올리지 않음)
// 결과: public/binder/speech-basic/p0~p6.webp (PT 그림 보며 연습 화면이 쓴다)
//
// 지우는 방법
//  - 단색·흐린 배경 위 글자(TEXT_BOXES): 상자 안에서 주변 색과 다른 글자 점만 골라, 주변 배경색(큰 창 중앙값)으로 칠하고 부드럽게 잇는다.
//    일본어 글자는 상자 밖에 두어 건드리지 않는다.
//  - 사진 위 흰 글자 상자(AI_FILLS): 그 자리만 OpenAI 이미지 편집으로 사진을 이어 그리고, 마스크 자리만 원본에 붙인다 (결과는 art/binder/work에 저장해 다시 부르지 않는다).
// 사용 (프로젝트 폴더에서): node scripts/binder/clean.mjs
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const sharp = require("sharp");

const SRC = "art/binder/src";
const WORK = "art/binder/work";
const OUT = "public/binder/speech-basic";
mkdirSync(WORK, { recursive: true });
mkdirSync(OUT, { recursive: true });

/** 원본 크기 1968×2784 기준 [x0, y0, x1, y1] */
const TEXT_BOXES = {
  0: [
    [275, 160, 850, 256, { srcBottom: 257 }], // 핫표오노 테에마와 (아래 빨간 상자 색을 끌어오지 않게)
    [345, 276, 630, 342], // 와자와이가
    [345, 480, 1020, 546], // 스키코스 바쇼오
    [360, 680, 840, 750], // 고존지데스카 데스
    [270, 1160, 1770, 1237, { halo: 45, tol: 999 }], // 와타시타치와 … (흐린 사진 위)
    [270, 1418, 1690, 1502, { halo: 45, tol: 999 }], // 와자와이오 사케루 … (흐린 사진·물보라 위)
  ],
  1: [
    [650, 240, 1470, 358, { solid: true }], // 와자와이노 뉴우스 니와
    [355, 610, 705, 700], // 카쿠센소오
    [1512, 1316, 1658, 1404], // 테로
    [292, 1990, 448, 2090], // 지신
    [14, 2388, 880, 2502], // 니혼데와 지싱가 …
  ],
  2: [
    [1315, 684, 1600, 770], // 덴센뵤오
    [875, 1236, 1875, 1330], // 코로나노 요오나 …
    [100, 1500, 672, 1598], // 인세키노 쇼오토츠
    [130, 1900, 640, 1992], // 나도가 아리마스
    [135, 2442, 1855, 2522], // 소레라와 스베테 … (빨간 띠, 흰 글자)
    [425, 2530, 1530, 2622, { solid: true }], // 지분니 … (흰 바탕)
    [425, 2626, 1560, 2730, { solid: true }], // 도코니 … (흰 바탕)
  ],
  3: [
    [445, 244, 1565, 328, { solid: true }], // 노아오 키이타 …
    [435, 334, 1580, 424, { solid: true }], // 노아와 카미사마오 …
    [260, 528, 1720, 616, { solid: true }], // 코노 토키니와 …
    [245, 2398, 1770, 2484], // 노아노 토키노 … (빨간 띠, 흰 글자)
  ],
  4: [
    [175, 196, 1795, 300, { solid: true }], // 데와 코노 지다이노 …
    [40, 2436, 480, 2778], // 왼쪽 아래 (빨간 띠)
    [1488, 2460, 1966, 2740], // 오른쪽 아래 (빨간 띠)
  ],
  5: [
    [445, 186, 1525, 254, { solid: true }], // 소레나라 …
    [495, 264, 1475, 346, { solid: true }], // 스쿠이오 우케라레루 …
    [55, 562, 1915, 654, { solid: true }], // 사키니 미타 …
    [485, 1222, 1485, 1304], // 코노 마츠리가 …
    [155, 2262, 1875, 2346], // 스기코시사이오 마모레바 … (빨간 띠, 흰 글자)
    [145, 2580, 1885, 2672], // 코코데, … (빨간 띠, 검은 글자)
    [415, 2684, 1615, 2782], // 이미오 모츠 …
  ],
  6: [
    [225, 190, 1720, 370, { solid: true }], // 코노 에오 미타 … / 코노 에노 나마에와 …
    [200, 1135, 1770, 1546, { solid: true }], // 스기코시사이오 마모루 바멘데스 … (네 줄)
    [65, 2140, 1855, 2240], // 마츠리오 마모루 시온데 … (빨간 띠, 흰 글자)
    [65, 2603, 1905, 2718, { solid: true }], // 스기코시사이오 마못테 …
  ],
};

/** 사진 위 흰 글자 상자: AI로 사진을 이어 그린다 */
const AI_FILLS = [
  {
    page: 1,
    name: "p1-label",
    crop: [984, 708, 984, 984], // left, top, width, height (정사각형 → 1024×1024)
    size: "1024x1024",
    hole: [1130, 1118, 1968, 1282],
    under: { r: 252, g: 225, b: 206 },
    prompt:
      "This is part of a printed magazine page. Inpaint the masked area so the page continues seamlessly: in the upper part continue the photo of grey rockets " +
      "and the cloudy grey sky, and in the lower part continue the plain flat light peach background. Match colors, lighting and grain of the surrounding image exactly. No text.",
  },
  {
    page: 4,
    name: "p4-labels",
    crop: [0, 1100, 1968, 1312], // 3:2 → 1536×1024
    size: "1536x1024",
    hole: [18, 1642, 1968, 1852],
    prompt:
      "Remove the two white rounded labels with black Korean text across the middle. Fill that area so the photo continues naturally: " +
      "green trees, pink azalea flowers, the street and the buildings behind, matching the rest of the photo. Keep everything else exactly the same. No text, no labels.",
  },
];

const W = 1968, H = 2784;

async function loadRaw(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) throw new Error(`${file}: ${info.width}x${info.height}`);
  return data;
}

/** 구멍(mask=1) 자리를 둘레 색으로 채운다 (밀고 당기기: 작게 줄이며 평균 → 크게 늘리며 채움) */
function pushPull(src, mask, w, h) {
  const levels = [];
  let cv = Float32Array.from(src), cw = new Float32Array(w * h), lw = w, lh = h;
  for (let k = 0; k < w * h; k++) cw[k] = mask[k] ? 0 : 1;
  levels.push({ v: cv, wt: cw, w: lw, h: lh });
  while (lw > 2 && lh > 2) {
    const nw = Math.ceil(lw / 2), nh = Math.ceil(lh / 2);
    const nv = new Float32Array(nw * nh * 3), nwt = new Float32Array(nw * nh);
    for (let y = 0; y < lh; y++)
      for (let x = 0; x < lw; x++) {
        const k = y * lw + x, t = cw[k];
        if (!t) continue;
        const j = (y >> 1) * nw + (x >> 1);
        nwt[j] += t;
        for (let c = 0; c < 3; c++) nv[j * 3 + c] += cv[k * 3 + c] * t;
      }
    for (let j = 0; j < nw * nh; j++) if (nwt[j] > 0) { for (let c = 0; c < 3; c++) nv[j * 3 + c] /= nwt[j]; nwt[j] = Math.min(1, nwt[j]); }
    cv = nv; cw = nwt; lw = nw; lh = nh;
    levels.push({ v: cv, wt: cw, w: lw, h: lh });
  }
  // 가장 거친 층에서 빈칸(빌려 올 점이 없던 곳)은 나머지 평균으로
  {
    const top = levels[levels.length - 1], sum = [0, 0, 0];
    let n = 0;
    for (let j = 0; j < top.w * top.h; j++) if (top.wt[j] > 0) { for (let c = 0; c < 3; c++) sum[c] += top.v[j * 3 + c]; n++; }
    for (let j = 0; j < top.w * top.h; j++) if (!(top.wt[j] > 0) && n) { for (let c = 0; c < 3; c++) top.v[j * 3 + c] = sum[c] / n; top.wt[j] = 1; }
  }
  for (let i = levels.length - 2; i >= 0; i--) {
    const fine = levels[i], coarse = levels[i + 1];
    for (let y = 0; y < fine.h; y++)
      for (let x = 0; x < fine.w; x++) {
        const k = y * fine.w + x, t = fine.wt[k];
        if (t >= 1) continue;
        // 거친 층을 부드럽게 늘려 쓴다 (이웃 칸과 섞음)
        const fx = Math.min(coarse.w - 1, (x - 0.5) / 2), fy = Math.min(coarse.h - 1, (y - 0.5) / 2);
        const x0 = Math.max(0, Math.floor(fx)), y0 = Math.max(0, Math.floor(fy));
        const x1 = Math.min(coarse.w - 1, x0 + 1), y1 = Math.min(coarse.h - 1, y0 + 1);
        const ax = Math.min(1, Math.max(0, fx - x0)), ay = Math.min(1, Math.max(0, fy - y0));
        for (let c = 0; c < 3; c++) {
          const v00 = coarse.v[(y0 * coarse.w + x0) * 3 + c], v10 = coarse.v[(y0 * coarse.w + x1) * 3 + c];
          const v01 = coarse.v[(y1 * coarse.w + x0) * 3 + c], v11 = coarse.v[(y1 * coarse.w + x1) * 3 + c];
          const up = (v00 * (1 - ax) + v10 * ax) * (1 - ay) + (v01 * (1 - ax) + v11 * ax) * ay;
          fine.v[k * 3 + c] = fine.v[k * 3 + c] * t + up * (1 - t);
        }
        fine.wt[k] = 1;
      }
  }
  return levels[0].v;
}

function dilate(mask, w, h, r, inside) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const yy = y + dy, xx = x + dx;
          if (dx * dx + dy * dy > r * r || !inside(xx, yy)) continue;
          out[yy * w + xx] = 1;
        }
    }
  return out;
}

/** 상자 안의 글자 점을 찾아 둘레 배경색으로 채운다 (두 번: 대강 찾고 채운 배경과 다시 비교해 남은 흐린 점까지) */
async function cleanBox(data, [x0, y0, x1, y1, opt = {}]) {
  const pad = 30;
  const L = Math.max(0, x0 - pad), T = Math.max(0, y0 - pad), R = Math.min(W, x1 + pad), B = Math.min(H, opt.srcBottom ?? y1 + pad);
  const w = R - L, h = B - T;
  const sub = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) data.copy(sub, y * w * 3, ((T + y) * W + L) * 3, ((T + y) * W + R) * 3);
  const src = Float32Array.from(sub);
  const inside = (x, y) => x >= x0 - L && x < x1 - L && y >= y0 - T && y < y1 - T;
  const med = await sharp(sub, { raw: { width: w, height: h, channels: 3 } }).median(41).raw().toBuffer();
  const pick = (bg, th) => {
    const m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!inside(x, y)) continue;
        const i = (y * w + x) * 3;
        if (Math.abs(src[i] - bg[i]) + Math.abs(src[i + 1] - bg[i + 1]) + Math.abs(src[i + 2] - bg[i + 2]) > th) m[y * w + x] = 1;
      }
    return m;
  };
  let mask = dilate(pick(med, 70), w, h, 5, inside);
  // 채울 때 빌려 올 점: 상자 배경과 비슷한 색만 (옆의 빨간 띠·흰 바탕·글자 둘레의 흐린 점을 끌어오지 않게)
  // 배경이 고른 단색(흰 바탕·빨간 띠)이면 아주 조금 다른 점(글자 둘레 흐린 점)까지 글자로 보고, 빌려 올 색도 좁게 고른다
  let flat = false;
  const source = () => {
    const vals = [[], [], []];
    for (let y = y0 - T; y < y1 - T; y++)
      for (let x = x0 - L; x < x1 - L; x++) {
        const k = y * w + x;
        if (mask[k]) continue;
        for (let c = 0; c < 3; c++) vals[c].push(src[k * 3 + c]);
      }
    const ref = vals.map((v) => v.sort((p, q) => p - q)[v.length >> 1] ?? 0);
    let dev = 0;
    for (let n = 0; n < vals[0].length; n++) dev += Math.abs(vals[0][n] - ref[0]) + Math.abs(vals[1][n] - ref[1]) + Math.abs(vals[2][n] - ref[2]);
    flat = vals[0].length > 0 && dev / vals[0].length < 6;
    const far = (th) => {
      const m = new Uint8Array(w * h);
      let n = 0;
      for (let k = 0; k < w * h; k++) {
        if (mask[k]) { m[k] = 1; continue; }
        const d = Math.abs(src[k * 3] - ref[0]) + Math.abs(src[k * 3 + 1] - ref[1]) + Math.abs(src[k * 3 + 2] - ref[2]);
        if (d > th) { m[k] = 1; n++; }
      }
      return { m, n };
    };
    const tight = far(opt.tol ?? (flat ? 12 : 30));
    return tight.n > w * h * 0.35 ? far(110).m : tight.m;
  };
  let fill = pushPull(src, source(), w, h);
  for (let pass = 0; pass < 3; pass++) {
    const more = dilate(pick(fill, opt.halo ?? (flat ? 10 : 20)), w, h, 5, inside);
    for (let k = 0; k < w * h; k++) mask[k] = mask[k] | more[k];
    fill = pushPull(src, source(), w, h);
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (!mask[k]) continue;
      const o = ((T + y) * W + L + x) * 3;
      for (let c = 0; c < 3; c++) data[o + c] = Math.round(fill[k * 3 + c]);
    }
  // solid: 아무것도 없는 흰 바탕이면 지운 뒤 상자 둘레 색 하나로 한 번 더 칠한다 (흐린 자국이 남지 않게)
  if (opt.solid) {
    const vals = [[], [], []];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) if (!inside(x, y)) for (let c = 0; c < 3; c++) vals[c].push(src[(y * w + x) * 3 + c]);
    // 둘레에 제목·회색 띠가 섞여도 바탕색(가장 흔한 밝은 색)을 쓰게 밝은 쪽 90%를 고른다
    const ref = vals.map((v) => v.sort((p, q) => p - q)[Math.floor(v.length * 0.9)]);
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const o = (y * W + x) * 3;
        // 진한 점(옆 제목 글자가 상자에 걸친 것)은 그대로 둔다. 흐린 자국만 칠한다.
        if (Math.abs(data[o] - ref[0]) + Math.abs(data[o + 1] - ref[1]) + Math.abs(data[o + 2] - ref[2]) > 150) continue;
        for (let c = 0; c < 3; c++) data[o + c] = ref[c];
      }
  }
}

async function aiFill(fill) {
  const out = `${WORK}/ai-${fill.name}.png`;
  if (existsSync(out)) return readFileSync(out);
  process.loadEnvFile(".env.local");
  const [left, top, width, height] = fill.crop;
  const [ow, oh] = fill.size.split("x").map(Number);
  const image = await sharp(`${SRC}/p${fill.page}.jpg`).extract({ left, top, width, height }).resize(ow, oh).png().toBuffer();
  const sx = ow / width, sy = oh / height;
  const m = Buffer.alloc(ow * oh * 4, 255);
  const [hx0, hy0, hx1, hy1] = fill.hole;
  for (let y = Math.floor((hy0 - top) * sy); y < Math.ceil((hy1 - top) * sy); y++)
    for (let x = Math.floor((hx0 - left) * sx); x < Math.ceil((hx1 - left) * sx); x++)
      if (y >= 0 && y < oh && x >= 0 && x < ow) m[(y * ow + x) * 4 + 3] = 0;
  const mask = await sharp(m, { raw: { width: ow, height: oh, channels: 4 } }).png().toBuffer();
  const form = new FormData();
  form.append("model", "gpt-image-2.6-sunburst");
  form.append("image", new Blob([image], { type: "image/png" }), "in.png");
  form.append("mask", new Blob([mask], { type: "image/png" }), "mask.png");
  form.append("prompt", fill.prompt);
  form.append("size", fill.size);
  form.append("quality", "medium");
  form.append("output_format", "png");
  for (let attempt = 1; ; attempt++) {
    const res = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ""}` },
      body: form,
    });
    const json = await res.json();
    if (res.ok) {
      const buf = Buffer.from(json.data[0].b64_json, "base64");
      writeFileSync(out, buf);
      console.log(fill.name, "AI ok");
      return buf;
    }
    if (attempt >= 3 || res.status < 429) throw new Error(`${fill.name}: ${res.status} ${JSON.stringify(json).slice(0, 300)}`);
    await new Promise((r) => setTimeout(r, 4000 * attempt));
  }
}

/** AI가 그린 자리(구멍)만 원본에 붙인다 (가장자리는 부드럽게) */
async function pasteFill(data, fill) {
  const ai = await aiFill(fill);
  const [left, top, width, height] = fill.crop;
  // AI가 투명하게 남긴 곳은 그 자리 배경색(under)으로 (1쪽: 미사일 사진 아래 연한 살구색 판)
  const back = await sharp(ai).flatten({ background: fill.under ?? "#ffffff" }).resize(width, height).raw().toBuffer();
  const [hx0, hy0, hx1, hy1] = fill.hole;
  const a = new Uint8Array(width * height);
  for (let y = hy0 - top; y < hy1 - top; y++) for (let x = hx0 - left; x < hx1 - left; x++) a[y * width + x] = 255;
  const alpha = await sharp(Buffer.from(a), { raw: { width, height, channels: 1 } }).blur(5).extractChannel(0).raw().toBuffer();
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const t = alpha[y * width + x] / 255;
      if (!t) continue;
      const o = ((top + y) * W + left + x) * 3, i = (y * width + x) * 3;
      for (let c = 0; c < 3; c++) data[o + c] = Math.round(data[o + c] * (1 - t) + back[i + c] * t);
    }
}

for (let p = 0; p <= 6; p++) {
  const data = await loadRaw(`${SRC}/p${p}.jpg`);
  for (const fill of AI_FILLS.filter((f) => f.page === p)) await pasteFill(data, fill);
  for (const box of TEXT_BOXES[p] ?? []) await cleanBox(data, box);
  const img = sharp(data, { raw: { width: W, height: H, channels: 3 } });
  await img.clone().resize(1400).webp({ quality: 82 }).toFile(`${OUT}/p${p}.webp`);
  await img.clone().resize(984).jpeg({ quality: 80 }).toFile(`${WORK}/clean-p${p}.jpg`);
  console.log("p" + p, "done");
}
