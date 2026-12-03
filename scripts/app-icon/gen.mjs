// 앱 아이콘 시안 (2026-12-04 관리자: 앱 아이콘 만들어 줘). OpenAI 이미지 API로 3장을 그린다.
// 결과: art/app-icon/icon-<이름>.png (1024×1024) → 고른 것을 scripts/app-icon/apply.mjs로 app/icon.png 등에 넣는다.
// 사용 (프로젝트 폴더에서): node scripts/app-icon/gen.mjs [이름 ...]   이름이 없으면 셋 다
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
process.loadEnvFile(".env.local");

const OUT = "art/app-icon";
mkdirSync(OUT, { recursive: true });

const STYLE =
  "A mobile app icon, square, full-bleed with no border and no rounded-corner frame (the phone will round the corners). " +
  "Soft, cute 3D style like a matte felt and vinyl toy, very soft lighting, gentle pastel colors. " +
  "Background: a soft sky-blue gradient (#0EA5E9 to #7DD3FC) with a few tiny warm golden sparkles. " +
  "Main colors sky blue, white and warm gold (#F59E0B). Simple, bold, readable when small. No text, no letters, no logo, no religious symbols.";

const JOBS = {
  bubble: {
    ref: null,
    prompt:
      "Two overlapping rounded speech bubbles in the center: a big white one in front and a small warm-gold one behind, like a friendly conversation. " +
      "A small pink cherry blossom sits on the corner of the white bubble. " + STYLE,
  },
  me: {
    ref: "public/game/trip/me-front.webp",
    prompt:
      "Use the cute chibi girl from the reference image (same face, long brown hair, sky-blue cardigan, same 3D felt toy style). " +
      "Show only her head and shoulders, big and centered, smiling and waving one hand, with a small white speech bubble next to her head. " + STYLE,
  },
  house: {
    ref: null,
    prompt:
      "A small cute heavenly house with a warm golden roof sitting on a soft white cloud, with a round white speech bubble floating above it. " + STYLE,
  },
};

async function call(name, job) {
  const body = new FormData();
  let url = "https://api.openai.com/v1/images/generations";
  let init;
  if (job.ref) {
    url = "https://api.openai.com/v1/images/edits";
    const png = await sharp(job.ref).flatten({ background: "#ffffff" }).resize(1024, 1024, { fit: "contain", background: "#ffffff" }).png().toBuffer();
    body.append("model", "gpt-image-2.6-sunburst");
    body.append("image", new Blob([png], { type: "image/png" }), "ref.png");
    body.append("prompt", job.prompt);
    body.append("size", "1024x1024");
    body.append("quality", "medium");
    body.append("output_format", "png");
    init = { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ""}` }, body };
  } else {
    init = {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ""}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-image-2.6-sunburst", prompt: job.prompt, size: "1024x1024", quality: "medium", output_format: "png" }),
    };
  }
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, init);
    const json = await res.json();
    if (res.ok) {
      writeFileSync(`${OUT}/icon-${name}.png`, Buffer.from(json.data[0].b64_json, "base64"));
      return `${name} ok`;
    }
    if (attempt >= 3 || res.status < 429) throw new Error(`${name}: ${res.status} ${JSON.stringify(json).slice(0, 300)}`);
    await new Promise((r) => setTimeout(r, 4000 * attempt));
  }
}

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS);
await Promise.all(
  names.map(async (n) => {
    try {
      console.log(await call(n, JOBS[n]));
    } catch (e) {
      console.log("FAIL", e.message);
    }
  }),
);
