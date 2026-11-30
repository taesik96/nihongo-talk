// gen.mjs가 만든 그림(art/game/work)을 앱에서 쓰게 다듬는다 (2026-11-30).
// 사람·물건: 투명한 가장자리를 잘라내고 webp로 줄인다. 배경: webp로 줄인다.
// 크기 표(lib/game-sprites.ts)도 새로 쓴다. 사용: node scripts/game-art/prep.mjs
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const sharp = require("sharp");

const ROOT = process.cwd().split("\\").join("/");
const WORK = `${ROOT}/art/game/work`;
const PUB = `${ROOT}/public/game`;
mkdirSync(`${PUB}/trip`, { recursive: true });
mkdirSync(`${PUB}/home`, { recursive: true });

/** 거의 투명한 점(AI가 남긴 옅은 테두리)은 지운다 */
async function cleanAlpha(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) if (data[i] < 24) data[i] = 0;
  return sharp(data, { raw: info }).png().toBuffer();
}

const sizes = {};
// 앱 그림만: bg-(배경) p-(사람) me-(나) h-(집 물건). 시험용 그림은 건너뛴다
for (const file of readdirSync(WORK).filter((f) => f.endsWith(".png") && /^(bg|p|me|h)-/.test(f)).sort()) {
  const name = file.slice(0, -4);
  const src = `${WORK}/${file}`;
  if (name.startsWith("bg-")) {
    await sharp(src).resize(1024, 1536).webp({ quality: 80 }).toFile(`${PUB}/trip/${name}.webp`);
    continue;
  }
  const isHome = name.startsWith("h-");
  const id = isHome ? name.slice(2) : name;
  const trimmed = await sharp(await cleanAlpha(src)).trim({ threshold: 1 }).png().toBuffer();
  const meta = await sharp(trimmed).metadata();
  // 휴대폰 화면에서 크게 보여도 흐리지 않을 만큼 (긴 쪽 480px)
  const scale = Math.min(1, 480 / Math.max(meta.width, meta.height));
  const w = Math.round(meta.width * scale), h = Math.round(meta.height * scale);
  await sharp(trimmed).resize(w, h).webp({ quality: 86, alphaQuality: 90 }).toFile(`${PUB}/${isHome ? "home" : "trip"}/${id}.webp`);
  sizes[`${isHome ? "home" : "trip"}/${id}`] = [w, h];
}

const lines = Object.entries(sizes).map(([k, [w, h]]) => `  "${k}": [${w}, ${h}],`);
writeFileSync(
  `${ROOT}/lib/game-sprites.ts`,
  `// scripts/game-art/prep.mjs가 만든다. 손으로 고치지 않는다.\n// 게임 그림(public/game/…webp)의 크기 [가로, 세로] (가로세로 비율을 알려고)\nexport const SPRITE_SIZE: Record<string, [number, number]> = {\n${lines.join("\n")}\n};\n\nexport function spriteSrc(key: string): string {\n  return \`/game/\${key}.webp\`;\n}\n\nexport function spriteRatio(key: string): number {\n  const size = SPRITE_SIZE[key];\n  return size ? size[1] / size[0] : 1;\n}\n`,
);
console.log(Object.keys(sizes).length, "sprites", existsSync(`${PUB}/trip/bg-station.webp`) ? "+ bg" : "");
