// 고른 앱 아이콘 시안을 앱에 넣는다 (2026-12-04).
// 사용: node scripts/app-icon/apply.mjs bubble   (art/app-icon/icon-<이름>.png → app/icon.png 512, app/apple-icon.png 180, app/favicon.ico 48)
// Next.js 파일 규칙: app/icon.png · app/apple-icon.png · app/favicon.ico 가 있으면 <link>를 저절로 붙인다.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const sharp = require("sharp");

const name = process.argv[2] ?? "bubble";
const src = `art/app-icon/icon-${name}.png`;
await sharp(src).resize(512, 512).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile("app/icon.png");
await sharp(src).resize(180, 180).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile("app/apple-icon.png");
// favicon.ico: PNG 한 장을 ICO 상자에 그대로 넣는다 (ICO는 PNG 그림을 담을 수 있다)
const png = await sharp(src).resize(48, 48).ensureAlpha().png({ palette: false }).toBuffer(); // ICO 속 PNG는 RGBA여야 한다 (아니면 Next.js가 못 읽는다)
const head = Buffer.alloc(22);
head.writeUInt16LE(0, 0); // reserved
head.writeUInt16LE(1, 2); // type: icon
head.writeUInt16LE(1, 4); // count
head.writeUInt8(48, 6); // width
head.writeUInt8(48, 7); // height
head.writeUInt8(0, 8); // colors
head.writeUInt8(0, 9); // reserved
head.writeUInt16LE(1, 10); // planes
head.writeUInt16LE(32, 12); // bits per pixel
head.writeUInt32LE(png.length, 14); // size
head.writeUInt32LE(22, 18); // offset
writeFileSync("app/favicon.ico", Buffer.concat([head, png]));
console.log("icon set:", name);
