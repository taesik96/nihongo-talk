// 내 캐릭터 꾸미기 조각을 앱에서 겹쳐 쓸 그림으로 만든다 (2026-12-01).
// 몸·옷, 머리(머리 색마다 한 장), 안경, 모자를 모두 같은 크기의 투명 그림으로 잘라 public/game/avatar/에 넣는다.
// 앱은 몸 → 머리 → 안경 → 모자 순서로 겹쳐 보여 주기만 한다 (AI를 부르지 않는다).
// 사용 (프로젝트 폴더에서): node scripts/avatar/v6-layers.cjs   (먼저 v6-gen.mjs, v4-face.cjs, v4-align.cjs)
const sharp = require("sharp");
const { mkdirSync, writeFileSync } = require("node:fs");
const { head, body, glasses, smoothSeam, hairModel, inFace, W, H, load } = require("./v5-compose.cjs");
const { finishHatEdge, evenHatSides, HAT_GROW_FRONT: HAT_GROW, HAT_GROW_HAIR, growHat, hatCut, applyCut, evenHatBottom } = require("./hat-fit.cjs");

const ROOT = process.cwd().split("\\").join("/");
const D = `${ROOT}/art/avatar/work`;
const PUB = `${ROOT}/public/game/avatar`;
mkdirSync(PUB, { recursive: true });

/** 머리 색 (null = 그린 색 그대로). 밝기는 살리고 색만 입힌다 */
const COLORS = { natural: null, black: [58, 50, 50], choco: [104, 68, 48], auburn: [170, 88, 52], honey: [214, 170, 104], gray: [196, 192, 190] };
const HAIRS = { long: "ref-clean", bob: "v3-hair-bob", ponytail: "v3-hair-ponytail", bun: "v3-hair-bun", ccurl: "v6-hair-ccurl", short: "v6-hair-short" };
const BODIES = { cardigan: "v5-body-cardigan", dress: "v5-body-dress", basic: "v5-body-basic", blouse: "v6-body-blouse-fit", navy: "v6-body-navy-fit", knit: "v6-body-knit-fit" };
const HATS = { beret: "v6-hat-beret", straw: "v6-hat-straw", knit: "v6-hat-knit" };

const feetY = (img) => { for (let y = H - 1; y >= 0; y--) for (let x = 0; x < W; x++) if (img[(y * W + x) * 4 + 3] > 128) return y; return H - 1; };
const torsoCenter = (img) => { let s = 0, n = 0; for (let y = 450; y < 600; y++) { let l = -1, r = -1; for (let x = 0; x < W; x++) if (img[(y * W + x) * 4 + 3] > 128) { if (l < 0) l = x; r = x; } if (l >= 0) { s += (l + r) / 2; n++; } } return s / n; };

/** 새 몸(맨머리 몸에 맞춘 -al)을 가디건 몸과 같은 방법으로 기준 그림 턱 끝(386)·발끝에 맞춘다 (v5-bodyfit.cjs와 같은 계산) */
async function fitBody(name) {
  const ref = await load("ref-clean");
  const bald = await load("v4-bald-al");
  const img = await load(`${name}-al`);
  const rc = 386, rf = feetY(ref), bc = 401, rx = 501;
  const bx = torsoCenter(bald); // 옷마다 몸통 폭이 달라서 맨머리 몸의 가운데 하나로 (가디건 몸과 같은 자리)
  const s = (rf - rc) / (967 - 401);
  const buf = Buffer.alloc(W * H * 4, 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const fx = bx + (x - rx) / s, fy = bc + (y - rc) / s;
    const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= H) continue;
    for (let c = 0; c < 4; c++) buf[(y * W + x) * 4 + c] = Math.round(
      img[(y0 * W + x0) * 4 + c] * (1 - tx) * (1 - ty) + img[(y0 * W + x0 + 1) * 4 + c] * tx * (1 - ty) +
      img[((y0 + 1) * W + x0) * 4 + c] * (1 - tx) * ty + img[((y0 + 1) * W + x0 + 1) * 4 + c] * tx * ty);
  }
  await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png().toFile(`${D}/${name}-fit.png`); // AI가 그린 원본(<이름>.png)은 덮어쓰지 않는다
}

/** 모자만 떼어 낸다: 기준 그림과 많이 다르고, 머리카락·얼굴이 아닌 픽셀 중 가장 큰 덩어리 */
async function hat(name) {
  const img = await load(`${name}-face`);
  const ref = await load("ref-clean");
  const model = hairModel(ref, ref);
  const cand = new Uint8Array(W * H);
  for (let y = 0; y < 330; y++) for (let x = 230; x < 800; x++) {
    const i = (y * W + x) * 4;
    if (img[i + 3] < 100) continue;
    const diff = ref[i + 3] < 100 ? 999 : Math.abs(img[i] - ref[i]) + Math.abs(img[i + 1] - ref[i + 1]) + Math.abs(img[i + 2] - ref[i + 2]);
    // 얼굴은 눈썹 위까지만 모자가 될 수 있다 (털모자 아랫단이 이마를 덮는다)
    if (diff < 70 || (inFace(x, y) && y > 250)) continue;
    // 머리카락 색인 픽셀은 뺀다. 어두운 픽셀을 머리카락으로 보는 규칙은 쓰지 않는다 (와인색 베레모가 통째로 빠졌었다)
    const sum = img[i] + img[i + 1] + img[i + 2] + 1, l = (0.299 * img[i] + 0.587 * img[i + 1] + 0.114 * img[i + 2]) / 255;
    if (Math.hypot(img[i] / sum - model.mr, img[i + 1] / sum - model.mg) < Math.max(0.03, model.spread * 2.5) && l > model.lo && l < model.hi) continue;
    // 모자 챙 아래 그늘진 어두운 갈색 머리카락도 뺀다 (밀짚모자·베레모 아래에 머리카락 술이 붙었었다)
    if (l < 0.35 && Math.hypot(img[i] / sum - model.mr, img[i + 1] / sum - model.mg) < 0.08) continue;
    const skin = img[i] > 175 && img[i] - img[i + 2] > 25 && img[i] - img[i + 2] < 120 && img[i + 1] > 115 && Math.abs(img[i] - img[i + 1]) > 25;
    if (skin && y > 200) continue;
    cand[y * W + x] = 1;
  }
  // 덩어리 나누기: 큰 덩어리(가장 큰 것의 15% 넘는 것)만 남긴다 (리본·방울도 모자에 붙어 있다)
  const label = new Int32Array(W * H), sizes = [0];
  for (let p0 = 0; p0 < W * H; p0++) {
    if (!cand[p0] || label[p0]) continue;
    const id = sizes.length, comp = [p0];
    label[p0] = id;
    for (let k = 0; k < comp.length; k++) {
      const p = comp[k], x = p % W;
      for (const q of [p - 1, p + 1, p - W, p + W, p - W - 1, p - W + 1, p + W - 1, p + W + 1]) {
        if (q < 0 || q >= W * H || label[q] || !cand[q] || Math.abs((q % W) - x) > 1) continue;
        label[q] = id; comp.push(q);
      }
    }
    sizes.push(comp.length);
  }
  const biggest = Math.max(...sizes);
  const keep = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) if (label[p] && sizes[label[p]] > biggest * 0.15) keep[p] = 1;
  // 아래로 이어 붙이기: 모자색이 피부와 비슷하면(분홍 털모자) 이마 위 아랫단이 빠졌다.
  // 세로 줄마다 모자 맨 위에서 아래로, 머리카락·아주 어두운 곳·눈썹 아래 얼굴을 만날 때까지를 모자로 본다
  for (let x = 230; x < 800; x++) {
    let y = 0;
    while (y < 330 && !keep[y * W + x]) y++;
    let prev = y < 330 ? (y * W + x) * 4 : -1;
    for (; y < 300 && prev >= 0; y++) {
      const i = (y * W + x) * 4;
      if (keep[y * W + x]) { prev = i; continue; }
      // 바로 위 모자 픽셀과 색이 비슷할 때만 (밀짚모자·베레모 아래 머리카락 그늘이 붙었었다)
      if (Math.abs(img[i] - img[prev]) + Math.abs(img[i + 1] - img[prev + 1]) + Math.abs(img[i + 2] - img[prev + 2]) > 60) break;
      const sum = img[i] + img[i + 1] + img[i + 2] + 1, l = (0.299 * img[i] + 0.587 * img[i + 1] + 0.114 * img[i + 2]) / 255;
      const hairLike = Math.hypot(img[i] / sum - model.mr, img[i + 1] / sum - model.mg) < Math.max(0.03, model.spread * 2.5) && l > model.lo && l < model.hi;
      if (img[i + 3] < 100 || hairLike || l < 0.2 || (inFace(x, y) && y > 250)) break;
      keep[y * W + x] = 1;
      prev = i;
    }
  }
  // 가는 세로 줄(폭 5px 미만)은 지운다: 털모자 아랫단 옆으로 물감이 흘러내린 것처럼 붙었었다
  for (let y = 150; y < 330; y++) {
    let x = 0;
    while (x < W) {
      if (!keep[y * W + x]) { x++; continue; }
      let e = x;
      while (e < W && keep[y * W + e]) e++;
      if (e - x < 5) for (let k = x; k < e; k++) keep[y * W + k] = 0;
      x = e;
    }
  }
  // 털모자 아랫단 살리기 (2026-12-01 관리자: 밑단이 잘리지 않고 다 보이게). 분홍 아랫단은 피부와 색이 비슷해 피부 규칙에 걸려
  // 아래쪽과 왼쪽이 잘려 나갔다. 모자 윗부분(확실히 모자인 곳)·얼굴 피부·머리카락의 색 분포를 배워 더 그럴듯한 쪽으로 나눈다.
  if (name.includes("knit")) {
    const hist = () => new Float64Array(4096).fill(0.5);
    const hat = hist(), skin = hist(), hairH = hist();
    const bin = (b, i) => (b[i] >> 4) * 256 + (b[i + 1] >> 4) * 16 + (b[i + 2] >> 4);
    let nh = 2048, ns = 2048, nr = 2048;
    for (let y = 0; y < 180; y++) for (let x = 230; x < 800; x++) if (keep[y * W + x]) { hat[bin(img, (y * W + x) * 4)]++; nh++; }
    for (let y = 250; y < 420; y++) for (let x = 300; x < 700; x++) {
      const i = (y * W + x) * 4;
      if (ref[i + 3] < 200) continue;
      const sum = ref[i] + ref[i + 1] + ref[i + 2] + 1;
      if (inFace(x, y) && ref[i] > 175 && ref[i] - ref[i + 2] > 25) { skin[bin(ref, i)]++; ns++; }
      else if (Math.hypot(ref[i] / sum - model.mr, ref[i + 1] / sum - model.mg) < 0.05) { hairH[bin(ref, i)]++; nr++; }
    }
    for (let y = 0; y < 330; y++) for (let x = 230; x < 800; x++) {
      const p = y * W + x, i = p * 4;
      if (keep[p] || img[i + 3] < 100) continue;
      const k = bin(img, i), ph = hat[k] / nh;
      if (ph > 1.5 * (skin[k] / ns) && ph > 1.5 * (hairH[k] / nr)) keep[p] = 2;
    }
    // 새로 넣은 픽셀은 원래 모자에 이어진 것만 (얼굴 속 분홍 볼이 붙지 않게)
    const seen = new Uint8Array(W * H), stack = [];
    for (let p = 0; p < W * H; p++) if (keep[p] === 1) { seen[p] = 1; stack.push(p); }
    while (stack.length) { const p = stack.pop(); for (const q of [p - 1, p + 1, p - W, p + W]) if (q >= 0 && q < W * H && keep[q] === 2 && !seen[q]) { seen[q] = 1; stack.push(q); } }
    for (let p = 0; p < W * H; p++) keep[p] = seen[p];
  }
  // 구멍 메우기 (모자 안쪽의 머리카락 색 무늬 등): 줄마다 모자 왼쪽 끝~오른쪽 끝 사이 중 위아래도 모자에 막힌 곳
  const out = Buffer.alloc(W * H * 4, 0);
  for (let y = 0; y < 330; y++) {
    let l = -1, r = -1;
    for (let x = 0; x < W; x++) if (keep[y * W + x]) { if (l < 0) l = x; r = x; }
    for (let x = l; l >= 0 && x <= r; x++) {
      let fill = keep[y * W + x];
      if (!fill) {
        let up = false, down = false;
        for (let k = 1; k < 40 && !up; k++) if (y - k >= 0 && keep[(y - k) * W + x]) up = true;
        for (let k = 1; k < 40 && !down; k++) if (y + k < H && keep[(y + k) * W + x]) down = true;
        fill = up && down ? 1 : 0;
      }
      if (!fill) continue;
      const i = (y * W + x) * 4;
      out[i] = img[i]; out[i + 1] = img[i + 1]; out[i + 2] = img[i + 2]; out[i + 3] = img[i + 3];
    }
  }
  return out;
}

const raw = (buf) => ({ input: buf, raw: { width: W, height: H, channels: 4 } });
const compose = async (layers) => sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers.map(raw)).png().toBuffer();

(async () => {
  for (const name of ["v6-body-blouse", "v6-body-navy", "v6-body-knit"]) await fitBody(name);

  const layers = {}; // 공개 이름 → raw RGBA
  for (const [id, file] of Object.entries(BODIES)) layers[`body-${id}`] = await body(file);

  // 턱 끝~목 이음새 다듬기(smoothSeam)는 가디건 몸과 겹친 그림에서 바뀐 목 띠를 머리 조각에 넣어 둔다 (몸이 달라도 목 가운데는 같은 피부)
  const neckBody = layers["body-cardigan"];
  for (const [hid, file] of Object.entries(HAIRS)) {
    for (const [cid, color] of Object.entries(COLORS)) {
      const h = (await head(file, color)).buf;
      // 가슴 앞(턱 아래 가운데)에는 머리카락이 없다. 긴 머리 그림의 가방끈 그늘이 가는 선으로 남았었다
      for (let y = 430; y < H; y++) for (let x = 420; x < 595; x++) h[(y * W + x) * 4 + 3] = 0;
      // 짧은 머리는 어깨 아래로 내려오지 않는다 (C컬 그림에 남은 가방끈이 머리카락으로 잡혔었다)
      // 턱 아래의 파란 픽셀은 머리카락이 아니다 (C컬 그림의 가디건 그늘이 붙어 남았었다)
      for (let y = 380; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (h[i + 2] > h[i] + 8) h[i + 3] = 0; }
      const maxY = { ccurl: 470, short: 430 }[hid];
      if (maxY) for (let y = maxY; y < H; y++) for (let x = 0; x < W; x++) h[(y * W + x) * 4 + 3] = 0;
      const before = await sharp(await compose([neckBody, h])).raw().toBuffer();
      const after = await sharp(await smoothSeam(await compose([neckBody, h]))).raw().toBuffer();
      for (let i = 0; i < before.length; i += 4) {
        if (before[i] === after[i] && before[i + 1] === after[i + 1] && before[i + 2] === after[i + 2] && before[i + 3] === after[i + 3]) continue;
        for (let c = 0; c < 4; c++) h[i + c] = after[i + c];
      }
      layers[`hair-${hid}-${cid}`] = h;
    }
  }
  layers["acc-glasses"] = (await glasses()).buf;
  const cuts = {}; // 모자 가림판 (모자 위로 삐져나온 머리카락 숨기기)
  for (const [id, file] of Object.entries(HATS)) {
    const raw0 = await hat(file), raw = id === "knit" ? evenHatBottom(raw0) : raw0; // 털모자 아랫단을 색 분포로 살린 뒤로 양옆 고르기(evenHatSides)는 쓰지 않는다
    // 털모자는 아랫단을 부드럽게 다듬고 옅은 그림자를 그린다 (머리와 모자 경계가 붙여 놓은 것처럼 보였다)
    const finish = (b) => (id === "knit" ? finishHatEdge(b) : b);
    layers[`hat-${id}`] = finish(await growHat(raw, HAT_GROW[id]));
    cuts[`cut-${id}`] = await hatCut(layers[`hat-${id}`], { extend: id === "knit" ? "bottom" : false }); // 털모자 옆으로 솟은 머리카락(숏컷 옆머리)도 숨긴다
    // 머리 모양마다 따로 맞춘 크기 (포니테일)
    for (const [hid, g] of Object.entries(HAT_GROW_HAIR)) {
      layers[`hat-${id}-${hid}`] = finish(await growHat(raw, g.front[id]));
      cuts[`cut-${id}-${hid}`] = await hatCut(layers[`hat-${id}-${hid}`], { extend: id === "knit" ? "bottom" : g.front[id] <= 1 }) /* 키운 모자는 꼬리를 덮으니 옆을 숨기지 않는다 */;
    }
  }

  // 모든 조각을 같은 상자로 자른다 (겹칠 때 자리가 맞게)
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const buf of Object.values(layers)) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (buf[(y * W + x) * 4 + 3] > 8) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(W - 1, x1 + 4); y1 = Math.min(H - 1, y1 + 4);
  const box = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
  const SCALE = 0.55; // 휴대폰에서 크게 보여도 흐리지 않을 만큼
  const outW = Math.round(box.width * SCALE), outH = Math.round(box.height * SCALE);
  for (const [name, buf] of [...Object.entries(layers), ...Object.entries(cuts)]) {
    await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).extract(box).resize(outW, outH).webp(name.startsWith("cut-") ? { lossless: true } : { quality: 86, alphaQuality: 90 }).toFile(`${PUB}/${name}.webp`);
  }
  writeFileSync(`${D}/v6-box.json`, JSON.stringify({ box, outW, outH }));
  console.log("layers", Object.keys(layers).length, "box", box, "out", outW, outH);

  // 확인용 조합 사진
  const LOOKS = [
    ["long", "natural", "cardigan", null, false], ["ccurl", "natural", "blouse", null, false], ["short", "black", "navy", null, true], ["bob", "honey", "knit", "beret", false],
    ["long", "auburn", "dress", "straw", false], ["ponytail", "choco", "basic", "knit", true], ["ccurl", "gray", "navy", "straw", true], ["short", "natural", "knit", "knit", false],
    ["bob", "natural", "blouse", "straw", false], ["ponytail", "natural", "cardigan", "beret", false], ["long", "black", "knit", "beret", true], ["bun", "gray", "navy", null, true],
  ];
  const t = 300, tiles = [];
  for (const [h, c, b, hatId, g] of LOOKS) {
    const hk = hatId && HAT_GROW_HAIR[h] ? `${hatId}-${h}` : hatId;
    // 모자를 쓰면 몸 조각에도 같은 가림판 (머리카락을 숨긴 자리로 맨머리 피부가 비쳤다)
    const ls = [hatId ? applyCut(layers[`body-${b}`], cuts[`cut-${hk}`]) : layers[`body-${b}`], hatId ? applyCut(layers[`hair-${h}-${c}`], cuts[`cut-${hk}`]) : layers[`hair-${h}-${c}`]];
    if (g) ls.push(layers["acc-glasses"]);
    if (hatId) ls.push(layers[`hat-${hk}`]);
    tiles.push(await sharp(await compose(ls)).extract(box).flatten({ background: "#fff7e6" }).resize(t, t, { fit: "contain", background: "#fff7e6" }).png().toBuffer());
  }
  await sharp({ create: { width: t * 6, height: t * 2, channels: 3, background: "#fff7e6" } })
    .composite(tiles.map((input, i) => ({ input, left: (i % 6) * t, top: Math.floor(i / 6) * t })))
    .jpeg({ quality: 90 })
    .toFile(`${D}/looks6.jpg`);
})();
