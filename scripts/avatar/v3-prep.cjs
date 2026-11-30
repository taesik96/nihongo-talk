// 3차: 관리자가 고른 그림(ref.png)을 기준 틀로. 배경(크림색)을 투명하게 빼고, 목 줄을 잰다.
const sharp = require("sharp");
// 재료와 결과물 폴더 (프로젝트 폴더에서 실행한다)
const D = process.cwd().split("\\").join("/") + "/art/avatar/work";
(async () => {
  const { data, info } = await sharp(`${D}/ref.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  // 가장자리 픽셀 평균 = 배경색
  let bg = [0, 0, 0], n = 0;
  for (let x = 0; x < W; x++) for (const y of [2, W - 3]) { const i = (y * W + x) * 4; bg[0] += data[i]; bg[1] += data[i + 1]; bg[2] += data[i + 2]; n++; }
  bg = bg.map((v) => v / n);
  // 배경에서 이어진 비슷한 색만 투명하게 (캐릭터 안의 크림색 바지·가방은 남긴다)
  const near = (i) => Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]);
  const seen = new Uint8Array(W * W), stack = [];
  for (let x = 0; x < W; x++) for (const y of [0, W - 1]) { stack.push(y * W + x); stack.push(x * W + y); }
  while (stack.length) {
    const p = stack.pop();
    if (p < 0 || p >= W * W || seen[p]) continue;
    const i = p * 4;
    if (near(i) > 26) continue;
    seen[p] = 1;
    const x = p % W;
    if (x > 0) stack.push(p - 1);
    if (x < W - 1) stack.push(p + 1);
    stack.push(p - W, p + W);
  }
  for (let p = 0; p < W * W; p++) if (seen[p]) data[p * 4 + 3] = 0;
  // 가장자리 부드럽게
  const alpha = await sharp(data, { raw: info }).extractChannel(3).blur(0.7).raw().toBuffer();
  for (let p = 0; p < W * W; p++) data[p * 4 + 3] = alpha[p];
  await sharp(data, { raw: info }).png().toFile(`${D}/ref-clean.png`);
  // 가운데 줄에서 피부 폭으로 턱·목 재기
  const skin = (x, y) => { const i = (y * W + x) * 4; return data[i + 3] > 200 && data[i] > 185 && data[i] - data[i + 2] > 35 && data[i] - data[i + 2] < 120; };
  const rows = [];
  for (let y = 300; y < 440; y += 4) {
    let l = 512, r = 512;
    if (skin(512, y)) { while (l > 300 && skin(l - 1, y)) l--; while (r < 724 && skin(r + 1, y)) r++; }
    rows.push(`${y}:${skin(512, y) ? r - l : "-"}`);
  }
  console.log("배경", bg.map(Math.round), "피부 폭", rows.join(" "));
  // 키(실루엣 위~아래)와 머리(머리카락 포함) 아래 끝
  let top = W, bottom = 0;
  for (let p = 0; p < W * W; p++) if (data[p * 4 + 3] > 128) { const y = Math.floor(p / W); top = Math.min(top, y); bottom = Math.max(bottom, y); }
  console.log("키", top, bottom, bottom - top);
})();
