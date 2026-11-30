// 종이 인형 시험 2차: 관리자가 고른 부드러운 그림체(캐릭터 시트)를 기준 그림으로 쓴다
// 사용: node edit2.mjs <입력 png> <출력 이름> "<지시>" [마스크 rect x0,y0,x1,y1 ...]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
// 재료와 결과물 폴더 (프로젝트 폴더에서 실행한다)
const D = process.cwd().split("\\").join("/") + "/art/avatar/work";
process.loadEnvFile(".env.local");

export const STYLE =
  "Keep exactly the same art style as the input: soft, cute 3D chibi figure like a matte felt and vinyl toy, very soft lighting, gentle pastel colors, " +
  "simple small dark round eyes with a tiny highlight, small curved smile, soft pink cheeks, about 2.5 heads tall, same pose standing straight with arms down. " +
  "Same position and same size in the frame. Transparent background, no shadow, no text.";

export async function edit(input, outName, instruction, rects = []) {
  const form = new FormData();
  form.append("model", "gpt-image-2.5-sunburst");
  form.append("image", new Blob([readFileSync(input)], { type: "image/png" }), "input.png");
  if (rects.length) {
    const w = 1024, h = 1024;
    const buf = Buffer.alloc(w * h * 4, 255);
    for (const [x0, y0, x1, y1] of rects) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) buf[(y * w + x) * 4 + 3] = 0;
    const mask = await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
    form.append("mask", new Blob([mask], { type: "image/png" }), "mask.png");
  }
  form.append("prompt", `${instruction} ${STYLE}`);
  form.append("size", "1024x1024");
  form.append("quality", "medium");
  form.append("background", "transparent");
  form.append("output_format", "png");
  const res = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ""}` },
    body: form,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${outName}: ${JSON.stringify(json).slice(0, 300)}`);
  writeFileSync(`${D}/${outName}.png`, Buffer.from(json.data[0].b64_json, "base64"));
  return `${outName} ok (in ${json.usage?.input_tokens}, out ${json.usage?.output_tokens})`;
}

// 다른 스크립트(v6-gen.mjs)가 불러 쓸 때는 실행하지 않는다
if (process.argv[1]?.split("\\").join("/").endsWith("edit2.mjs") && process.argv[2]) {
  const [input, name, instruction, ...rectArgs] = process.argv.slice(2);
  const rects = rectArgs.map((r) => r.split(",").map(Number));
  console.log(await edit(input, name, instruction, rects));
}
