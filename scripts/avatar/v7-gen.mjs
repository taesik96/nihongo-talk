// 전도 거리에서 걷는 꾸민 캐릭터 (2026-12-01 관리자: 전도할 때도 꾸민 모습으로).
// 앞모습 조각(v6)처럼 뒷모습·옆모습도 조각으로 만든다: 맨머리 몸(옷만 바꿈) + 머리카락 + 모자(+ 옆모습 안경).
// 모두 같은 맨머리 그림(v7-<방향>-bald)에서 그 부분만 바꿔 그려서 자리가 맞는다 (모자는 맨머리에 긴 머리를 얹은 그림 위에).
// 사용 (프로젝트 폴더에서): node scripts/avatar/v7-gen.mjs [이름 ...]   이름이 없으면 아직 없는 것만 (맨머리 먼저)
// 결과: art/avatar/work/v7-*.png → 다음에 v7-layers.cjs가 public/game/avatar/에 조각으로 넣는다.
import { createRequire } from "node:module";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
process.loadEnvFile(".env.local");

const ROOT = process.cwd().split("\\").join("/");
const D = `${ROOT}/art/avatar/work`;
const GAME = `${ROOT}/art/game/work`;

const STYLE =
  "Keep exactly the same art style as the first input image: soft, cute 3D chibi figure like a matte felt and vinyl toy, very soft lighting, gentle pastel colors, " +
  "about 2.5 heads tall. Same pose, same position and same size in the frame as the first image. Transparent background, no shadow, no ground, no text.";

const VIEW = {
  back: { base: `${GAME}/me-back.png`, see: "seen from behind (back view)" },
  side: { base: `${GAME}/me-side.png`, see: "seen from the side, walking toward the left (side view)" },
};

/** 고칠 곳 (1024 그림 좌표 [x0,y0,x1,y1]) */
const HAIR_AREA = [[220, 0, 800, 700]];
const BODY_AREA = [[0, 405, 1024, 1024]];
const HAT_AREA = [[230, 0, 800, 330]];
const FACE_AREA = [[300, 140, 700, 420]];

async function call(name, images, prompt, rects) {
  const form = new FormData();
  form.append("model", "gpt-image-2.5-sunburst");
  images.forEach((buf, i) => form.append("image[]", new Blob([buf], { type: "image/png" }), `in${i}.png`));
  const w = 1024, h = 1024;
  const buf = Buffer.alloc(w * h * 4, 255);
  for (const [x0, y0, x1, y1] of rects) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) buf[(y * w + x) * 4 + 3] = 0;
  form.append("mask", new Blob([await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer()], { type: "image/png" }), "mask.png");
  form.append("prompt", `${prompt} ${STYLE}`);
  form.append("size", "1024x1024");
  form.append("quality", "medium");
  form.append("background", "transparent");
  form.append("output_format", "png");
  for (let attempt = 1; ; attempt++) {
    const res = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ""}` }, body: form });
    const json = await res.json();
    if (res.ok) {
      writeFileSync(`${D}/${name}.png`, Buffer.from(json.data[0].b64_json, "base64"));
      return `${name} ok (in ${json.usage?.input_tokens}, out ${json.usage?.output_tokens})`;
    }
    if (attempt >= 3 || res.status < 429) throw new Error(`${name}: ${res.status} ${JSON.stringify(json).slice(0, 300)}`);
    await new Promise((r) => setTimeout(r, 4000 * attempt));
  }
}

const file = (p) => readFileSync(p);
const bald = (view) => file(`${D}/v7-${view}-bald.png`);

/** 옷: 앞모습 조각 그림을 함께 보여 주고 같은 옷으로 */
const BODIES = {
  dress: ["v5-body-dress", "a soft pink short-sleeved dress with a white round collar, knee length, pink sneakers"],
  basic: ["v5-body-basic", "a plain white T-shirt, beige shorts, white sneakers (no bag)"],
  blouse: ["v6-body-blouse", "a white blouse with puff sleeves and a long flowing lavender skirt to the ankles, white flat shoes (no bag)"],
  navy: ["v6-body-navy", "a navy blue short-sleeved dress with a white round collar, knee length, white socks and black flat shoes (no bag)"],
  knit: ["v6-body-knit", "a cozy cream knit sweater, light blue jeans, white sneakers (no bag)"],
};
const HAIRS = {
  long: ["ref-clean", "long straight hair down to the middle of the back"],
  bob: ["v3-hair-bob-face", "a chin-length bob haircut"],
  ponytail: ["v3-hair-ponytail-face", "a high ponytail tied with a small hair tie"],
  bun: ["v3-hair-bun-face", "a neat round bun on top of the head"],
  ccurl: ["v6-hair-ccurl", "neat shoulder-length hair with soft inward C-curl ends"],
  short: ["v6-hair-short", "a neat short haircut above the ears"],
};
const HATS = {
  beret: ["v6-hat-beret", "a soft wine-red felt beret on top of her head, slightly tilted"],
  straw: ["v6-hat-straw", "a straw sun hat with a round brim and a sky-blue ribbon"],
  knit: ["v6-hat-knit", "a pastel pink knit beanie with a small white pom-pom, sitting snugly and low on the head, fully inside the image"],
};

const JOBS = {};
for (const [view, v] of Object.entries(VIEW)) {
  JOBS[`v7-${view}-bald`] = () =>
    call(
      `v7-${view}-bald`,
      [file(v.base), file(`${D}/v4-bald-al.png`)],
      `Remove all of her hair: she becomes completely bald with a smooth round bald head the same skin color as her ears, exactly like the bald character in the second image, but still ${v.see}. ` +
        "Show the neck and the back and shoulders of the sky-blue cardigan that the hair was covering. Keep the pose, body, clothes, tote bag, position and size exactly the same.",
      HAIR_AREA,
    );
  for (const [id, [ref, desc]] of Object.entries(BODIES)) {
    JOBS[`v7-${view}-body-${id}`] = async () =>
      call(
        `v7-${view}-body-${id}`,
        [bald(view), file(`${D}/${ref}.png`)],
        `Change only the clothes below the neck to the outfit worn by the character in the second image (front view, for reference only): ${desc}, ${v.see}. ` +
          "Keep the bald head, the neck and the neck width exactly the same. Keep the same pose and legs position.",
        BODY_AREA,
      );
  }
  for (const [id, [ref, desc]] of Object.entries(HAIRS)) {
    JOBS[`v7-${view}-hair-${id}`] = async () =>
      call(
        `v7-${view}-hair-${id}`,
        [bald(view), file(`${D}/${ref}.png`)],
        `Give her the same hairstyle as the character in the second image (front view, for reference only): ${desc}, medium brown hair, ${v.see}. ` +
          "Only add hair on the bald head. Keep the face, ears, body, clothes, tote bag, pose, position and size exactly the same.",
        HAIR_AREA,
      );
  }
  for (const [id, [ref, desc]] of Object.entries(HATS)) {
    JOBS[`v7-${view}-hat-${id}`] = async () =>
      call(
        `v7-${view}-hat-${id}`,
        [file(`${D}/v7-${view}-hair-long.png`), file(`${D}/${ref}.png`)],
        `Add only the same hat as the character in the second image (front view, for reference only): ${desc}, ${v.see}. ` +
          "Keep the hair, face, body, clothes, pose, position and size exactly the same.",
        HAT_AREA,
      );
  }
}
// 포니테일 + 모자를 함께 그린 그림 (2026-12-01 관리자: 포니테일에 모자를 자연스럽게).
// 모자를 따로 얹으면 높이 묶은 꼬리를 잘라 숨겨야 해서 옆통수가 끊겨 보였다. 포니테일 그림 위에 모자를 씌우고 꼬리는 모자 아래로 나오게 다시 그린다.
// v7-layers.cjs가 여기서 머리카락(hair-ponytail-<모자>-<색>)과 모자(hat-<모자>-ponytail)를 떼어 낸다.
// 고칠 곳은 머리 위와 뒤통수·꼬리만 (얼굴·귀는 빼야 그림체가 그대로다. 처음에 머리 전체를 열었더니 얼굴과 그림체가 바뀌었다)
const PONYHAT_AREA = { side: [[320, 0, 800, 235], [600, 235, 800, 720]], back: [[300, 0, 760, 240], [352, 240, 672, 720]] };
for (const [view, v] of Object.entries(VIEW)) {
  for (const [id, [ref, desc]] of Object.entries(HATS)) {
    JOBS[`v7-${view}-ponyhat-${id}`] = async () =>
      call(
        `v7-${view}-ponyhat-${id}`,
        [file(`${D}/v7-${view}-hair-ponytail.png`), file(`${D}/${ref}.png`)],
        `Put the same hat as the character in the second image (front view, for reference only) on her head: ${desc}, ${v.see}. ` +
          "She is really wearing the hat: the hat fits her head snugly and covers the top of her head. Because of the hat, her ponytail is tied a little lower at the back of the head " +
          "and comes out naturally from under the back edge of the hat, hanging down behind her. No hair above or through the hat. " +
          "Keep the same medium brown hair color and the same soft felt texture as the hair in the first image. Keep the face, ears, body, clothes, pose, position and size exactly the same.",
        PONYHAT_AREA[view],
      );
  }
}
JOBS["v7-side-glasses"] = async () =>
  call(
    "v7-side-glasses",
    [bald("side"), file(`${D}/v3-acc-glasses-face.png`)],
    "Add only the same thin round glasses as the character in the second image, seen from the side (the round lens in front of her eye and the thin temple arm going to her ear). Keep the bald head, face, body, pose, position and size exactly the same.",
    FACE_AREA,
  );

const asked = process.argv.slice(2);
let names = (asked.length ? asked : Object.keys(JOBS).filter((n) => !existsSync(`${D}/${n}.png`))).filter((n) => JOBS[n]);
// 맨머리 그림이 먼저, 모자는 맨머리에 긴 머리를 그린 그림(hair-long) 위에 그린다
const first = names.filter((n) => n.endsWith("-bald"));
const hats = names.filter((n) => n.includes("-hat-"));
const rest = names.filter((n) => !first.includes(n) && !hats.includes(n));
for (const group of [first, rest, hats]) {
  for (let i = 0; i < group.length; i += 6) {
    await Promise.all(
      group.slice(i, i + 6).map(async (n) => {
        try {
          console.log(await JOBS[n]());
        } catch (e) {
          console.log("FAIL", e.message);
        }
      }),
    );
  }
}
