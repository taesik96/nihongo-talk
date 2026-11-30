// 전도 거리·천국의 집 게임 그림 만들기 (2026-11-30). 관리자가 고른 예시 그림(art/game/src)과 똑같은 그림체로,
// 배경은 예시에서 사람만 지우고, 사람·물건은 예시에서 하나씩 떼어 투명 배경 그림으로 다시 그린다.
// 사용: node scripts/game-art/gen.mjs [이름 ...]   (이름이 없으면 아직 없는 것만 모두)
// 결과: art/game/work/<이름>.png  → 다음에 prep.mjs가 다듬어 public/game/에 넣는다.
import { createRequire } from "node:module";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
process.loadEnvFile(".env.local");

const ROOT = process.cwd().split("\\").join("/");
const SRC = `${ROOT}/art/game/src`;
const OUT = `${ROOT}/art/game/work`;

const STYLE =
  "Exactly the same art style as the input image: cute 3D rendered toy-like chibi look (big round heads, small bodies, about 2.5 heads tall), " +
  "smooth matte vinyl and felt materials, soft warm lighting, gentle pastel colors, cozy life-simulation mobile game. No text, no letters, no logos.";
const SPRITE =
  " Show it alone as a single game sprite: whole figure fully visible with a little margin, centered, feet or base at the bottom, " +
  "transparent background, no ground, no floor, no cast shadow, nothing else in the image.";

/** 사람 (가상 인물). crop은 예시 거리 그림에서 그 사람이 있는 곳 [x0,y0,x1,y1] */
const PEOPLE = {
  grandma: { crop: [150, 380, 300, 710], desc: "the grandmother with gray curly hair, pink cardigan and brown flower skirt" },
  salaryman: { crop: [355, 410, 480, 625], desc: "the young office worker man in a dark suit with a briefcase" },
  student: {
    crop: [650, 455, 780, 685],
    desc: "a university student young woman (not a school uniform: cream knit sweater, navy long skirt, shoulder bag), with the same hair as the girl in the image",
  },
  mother: { crop: [55, 645, 315, 960], desc: "the mother in a beige skirt holding hands with her small son in a yellow cap (keep both together)" },
  grandpa: { crop: [690, 650, 940, 960], desc: "the old man with round glasses and flat cap walking his small brown and white dog on a leash (keep both together)" },
};
/** 새 사람: 예시 거리 그림의 사람 하나를 그림체 기준으로 넣고 새로 그린다 */
const NEW_PEOPLE = {
  shopper: "a cheerful middle-aged Japanese woman with short permed brown hair, lavender blouse, carrying a woven shopping basket with leeks",
  boy: "a Japanese college student young man with messy black hair, green hoodie, jeans, headphones around his neck",
  officewoman: "a young Japanese office woman with a neat bob, light gray blazer, white blouse, holding a takeaway coffee cup",
  shopkeeper: "a friendly Japanese man in his fifties wearing a navy apron over a white shirt and a towel headband, fish shop owner",
  jogger: "a young Japanese woman jogging in a coral sports jacket and black leggings with a ponytail and sneakers",
  cyclist: "a Japanese man in his thirties walking beside his city bicycle with a front basket, light blue shirt, beige chinos",
  stroller: "a young Japanese mother with a long braid, mint green cardigan, pushing a baby stroller",
  father: "a young Japanese father with glasses, striped shirt, holding a smiling baby in a carrier on his chest",
};

/** 천국의 집 물건: crop은 예시 집 그림에서 [x0,y0,x1,y1] */
const HOME_CROPS = {
  house: { crop: [215, 200, 820, 680], desc: "the small thatched-roof Japanese cottage with its wooden porch, flower window box and paper lantern" },
  sakura: { crop: [80, 300, 380, 640], desc: "the pink cherry blossom tree" },
  tulip: { crop: [60, 650, 295, 845], desc: "the wooden flower bed with pink and orange tulips" },
  bench: { crop: [700, 610, 905, 775], desc: "the wooden bench" },
  bush: { crop: [790, 720, 965, 845], desc: "the round green bush with small white flowers" },
  fence: { crop: [75, 840, 240, 995], desc: "the short white picket fence piece" },
  lamb: { crop: [615, 800, 780, 960], desc: "the fluffy white lamb pet with a blue collar and a golden bell, sitting" },
};
const NEW_HOME = {
  pot: "a round terracotta flower pot with pink and white flowers",
  well: "a small cute wooden water well with a little roof and a bucket",
  mailbox: "a cute red mailbox on a wooden post",
  fountain: "a small round white stone fountain with sparkling water",
  lamp: "a cute old-fashioned garden street lamp with a warm glowing light, dark green post",
  stones: "three round flat stepping stones in a short row lying on the ground",
  dove: "a fluffy round white dove pet bird sitting, with a tiny blue ribbon",
  rabbit: "a fluffy cream-colored bunny pet sitting, with a tiny yellow star on its forehead",
  cloud: "one fluffy soft white cloud puff, wide and low, like the clouds around the floating island",
};

async function crop(file, [x0, y0, x1, y1]) {
  // 정사각형으로 여백을 두고 잘라 1024로 키운다 (AI가 크게 보고 다시 그리게)
  const w = x1 - x0, h = y1 - y0, side = Math.round(Math.max(w, h) * 1.15);
  const meta = await sharp(file).metadata();
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const left = Math.max(0, Math.round(cx - side / 2)), top = Math.max(0, Math.round(cy - side / 2));
  const width = Math.min(side, meta.width - left), height = Math.min(side, meta.height - top);
  return sharp(file).extract({ left, top, width, height }).resize(1024, 1024, { fit: "contain", background: "#ffffff" }).png().toBuffer();
}

async function callEdit({ name, images, prompt, mask, size = "1024x1024", transparent = true, model }) {
  const form = new FormData();
  form.append("model", model ?? (transparent ? "gpt-image-2.5-sunburst" : "gpt-image-2.6-sunburst"));
  images.forEach((buf, i) => form.append(images.length > 1 ? "image[]" : "image", new Blob([buf], { type: "image/png" }), `in${i}.png`));
  if (mask) form.append("mask", new Blob([mask], { type: "image/png" }), "mask.png");
  form.append("prompt", prompt);
  form.append("size", size);
  form.append("quality", "medium");
  if (transparent) form.append("background", "transparent");
  form.append("output_format", "png");
  for (let attempt = 1; ; attempt++) {
    const res = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ""}` },
      body: form,
    });
    const json = await res.json();
    if (res.ok) {
      writeFileSync(`${OUT}/${name}.png`, Buffer.from(json.data[0].b64_json, "base64"));
      const u = json.usage ?? {};
      return `${name} ok (in ${u.input_tokens ?? "?"}, out ${u.output_tokens ?? "?"})`;
    }
    if (attempt >= 3 || res.status < 429) throw new Error(`${name}: ${res.status} ${JSON.stringify(json).slice(0, 300)}`);
    await new Promise((r) => setTimeout(r, 4000 * attempt));
  }
}

/** 예시 거리에서 사람 자리만 다시 그리는 마스크 (투명한 곳 = 다시 그림) */
async function stationMask() {
  const W = 1024, H = 1536;
  const buf = Buffer.alloc(W * H * 4, 255);
  const holes = [...Object.values(PEOPLE).map((p) => p.crop), [395, 770, 615, 1215]];
  for (const [x0, y0, x1, y1] of holes) {
    for (let y = Math.max(0, y0 - 10); y < Math.min(H, y1 + 25); y++) for (let x = Math.max(0, x0 - 12); x < Math.min(W, x1 + 30); x++) buf[(y * W + x) * 4 + 3] = 0;
  }
  return sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
}

const JOBS = {};
const trip = `${SRC}/example-trip.jpg`;
const home = `${SRC}/example-home.jpg`;

JOBS["bg-station"] = async () =>
  callEdit({
    name: "bg-station",
    images: [await sharp(trip).png().toBuffer()],
    mask: await stationMask(),
    size: "1024x1536",
    transparent: false,
    prompt:
      "Remove every person and the dog from this street scene. Fill those places with the empty street, crosswalk, sidewalk and planters so it looks natural. " +
      "Keep everything else exactly the same: same camera, buildings, trees, station, colors and lighting. Empty street with nobody in it. " + STYLE,
  });
const otherPlace = (name, what) => async () =>
  callEdit({
    name,
    images: [readFileSync(`${OUT}/bg-station.png`)],
    size: "1024x1536",
    transparent: false,
    prompt:
      `Using the input image as the exact reference for camera angle (three-quarter view from above and behind, a street running from the bottom of the image toward the top), ` +
      `scale, lighting and art style, draw a different place: ${what} ` +
      "The street in the middle stays wide, open and empty so game characters can walk on it, with sidewalks on both sides. Nobody in the scene, no people, no animals. " +
      "Leave the top 12% as sky and the bottom 25% as plain empty street. No signs with writing. " + STYLE,
  });
JOBS["bg-shop"] = otherPlace(
  "bg-shop",
  "a cozy Japanese shopping street (shotengai) with pastel little shops: a bakery with a striped awning, a flower shop with buckets of flowers, a vegetable stand, a small cafe with a round lantern, string lights across the street.",
);
JOBS["bg-church"] = otherPlace(
  "bg-church",
  "a quiet tree-lined residential street that ends at a small, modern, bright white two-story church building with large windows, a glass entrance and flower beds in front. " +
    "The building has no cross, no bell tower and no religious symbols at all (it looks like a clean modern community hall).",
);

for (const [id, p] of Object.entries(PEOPLE)) {
  JOBS[`p-${id}-front`] = async () =>
    callEdit({ name: `p-${id}-front`, images: [await crop(trip, p.crop)], prompt: `Draw ${p.desc} from this image, standing, facing the viewer (front view), smiling.${SPRITE} ${STYLE}` });
  JOBS[`p-${id}-side`] = async () =>
    callEdit({ name: `p-${id}-side`, images: [await crop(trip, p.crop)], prompt: `Draw ${p.desc} from this image walking, full side view facing left.${SPRITE} ${STYLE}` });
}
for (const [id, desc] of Object.entries(NEW_PEOPLE)) {
  const ref = async () => [await crop(trip, PEOPLE.salaryman.crop), await crop(trip, PEOPLE.grandma.crop)];
  JOBS[`p-${id}-front`] = async () =>
    callEdit({ name: `p-${id}-front`, images: await ref(), prompt: `New character in exactly the same style and size proportions as the people in the input images: ${desc}. Standing, facing the viewer (front view), friendly smile.${SPRITE} ${STYLE}` });
}
// 새 사람 옆모습은 앞모습을 보고 그린다 (같은 사람으로 보이게)
for (const id of Object.keys(NEW_PEOPLE)) {
  JOBS[`p-${id}-side`] = async () =>
    callEdit({ name: `p-${id}-side`, images: [readFileSync(`${OUT}/p-${id}-front.png`)], prompt: `The exact same character as the input, walking, full side view facing left.${SPRITE} ${STYLE}` });
}

// 내 캐릭터: 앞은 기준 그림, 뒤는 예시 거리의 뒷모습, 옆은 기준 그림을 보고
JOBS["me-back"] = async () =>
  callEdit({
    name: "me-back",
    images: [await crop(trip, [395, 770, 615, 1215]), readFileSync(`${ROOT}/art/avatar/work/ref-clean.png`)],
    prompt: `Draw the girl from the first image seen from behind (back view), standing, the same character as the second image: long straight dark brown hair, sky-blue cardigan, beige pants, cream tote bag on her right shoulder.${SPRITE} ${STYLE}`,
  });
JOBS["me-side"] = async () =>
  callEdit({
    name: "me-side",
    images: [readFileSync(`${ROOT}/art/avatar/work/ref-clean.png`)],
    prompt: `The exact same girl as the input (same face, long straight dark brown hair, sky-blue cardigan, white tee, beige pants, cream tote bag), walking, full side view facing left.${SPRITE} ${STYLE}`,
  });

for (const [id, p] of Object.entries(HOME_CROPS)) {
  JOBS[`h-${id}`] = async () => callEdit({ name: `h-${id}`, images: [await crop(home, p.crop)], prompt: `Draw ${p.desc} from this image, same angle (seen from the front and a little above).${SPRITE} ${STYLE}` });
}
for (const [id, desc] of Object.entries(NEW_HOME)) {
  JOBS[`h-${id}`] = async () =>
    callEdit({
      name: `h-${id}`,
      images: [await crop(home, HOME_CROPS.bench.crop), await crop(home, HOME_CROPS.tulip.crop)],
      prompt: `New object in exactly the same style, angle (seen from the front and a little above) and scale as the objects in the input images: ${desc}.${SPRITE} ${STYLE}`,
    });
}

/**
 * 집 단계 (2026-12-01 관리자: 초가집 → 기와집 → 정원 있는 큰 집 → 천국 마을 → 도시 → 나라 → 행성).
 * 초가집은 h-house. 나머지는 지금 초가집과 같은 각도·크기의 "작은 모형(디오라마)"으로 그린다.
 * 종교 상징(십자가 등)은 넣지 않는다.
 */
const STAGE_ART = {
  tiled:
    "a cute traditional house with a curved dark gray clay tile roof (giwa roof), white plaster walls with wooden beams, a wooden porch, " +
    "paper lantern and flower boxes. A step up from a small thatched cottage: a little bigger and sturdier.",
  garden:
    "a lovely bigger two-story house with a soft sky-blue roof and cream walls, round windows, a front door with a small arch of pink roses, " +
    "a little front garden with flower beds, a tiny pond and round hedges around it, all on one small patch of lawn.",
  village:
    "a tiny heavenly village as one miniature diorama on a small round patch of green lawn: four or five cute pastel cottages (cream, peach, mint, sky blue) " +
    "around a little square with a blossoming tree, a tiny well and flower beds, soft golden light. Seen from the front and a little above.",
  city:
    "a miniature heavenly city as one diorama on a small round base: gleaming white and gold buildings with round pearl-white domes and slender towers, " +
    "a street of gold, a big gate made of pearl, small trees and a crystal clear little river, soft golden glow and a few tiny clouds around the base.",
  country:
    "a miniature heavenly kingdom as one diorama on a round floating island: a shining white and gold palace on a gentle hill in the center, " +
    "a crystal river flowing down, small towns of white houses, green meadows, fruit trees and flower fields around it, soft golden light, tiny clouds under the island.",
  planet:
    "a small round cute planet floating in space, seen from a little above: green meadows, fruit trees, tiny white and gold houses and a shining palace on top, " +
    "a crystal blue river and little lakes, a soft golden ring of light around the planet, a few tiny clouds and sparkles.",
};
for (const [id, desc] of Object.entries(STAGE_ART)) {
  JOBS[`h-stage-${id}`] = async () =>
    callEdit({
      name: `h-stage-${id}`,
      images: [await crop(home, HOME_CROPS.house.crop), readFileSync(`${OUT}/h-house.png`)],
      prompt:
        `New building for the same game, in exactly the same style, angle (seen from the front and a little above), lighting and scale as the thatched cottage in the input images: ${desc} ` +
        "No crosses and no religious symbols." + SPRITE + " " + STYLE,
    });
}

/** 펫 (2026-12-01 관리자: 백마 + 귀여운 동물 4마리). 어린 양·토끼와 같은 크기·그림체 */
const NEW_PETS = {
  horse: "a cute baby white horse (white foal) pet with a soft fluffy cream mane and tail, big gentle eyes, a tiny golden bell on a sky-blue collar, standing",
  lion: "a cute fluffy baby lion cub pet with a small round light-golden mane, big friendly eyes, a tiny red ribbon collar, sitting",
  fawn: "a cute baby deer fawn pet, light brown with white spots, big ears, big eyes, a tiny pink flower behind one ear, sitting with legs folded",
  puppy: "a cute fluffy cream and white puppy pet (shiba-like round face), curly tail, a tiny sky-blue scarf, sitting",
  kitten: "a cute fluffy baby kitten pet, white with soft orange patches, round face, a tiny golden bell on a pink collar, sitting",
};
for (const [id, desc] of Object.entries(NEW_PETS)) {
  JOBS[`h-${id}`] = async () =>
    callEdit({
      name: `h-${id}`,
      images: [readFileSync(`${OUT}/h-lamb.png`), readFileSync(`${OUT}/h-rabbit.png`)],
      prompt: `New pet in exactly the same style, angle (seen from the front and a little above) and size as the pets in the input images: ${desc}.` + SPRITE + " " + STYLE,
    });
}

// 순서: 다른 그림을 보고 그리는 것은 뒤에
const LATER = new Set(["bg-shop", "bg-church", ...Object.keys(NEW_PEOPLE).map((id) => `p-${id}-side`)]);
const asked = process.argv.slice(2);
const names = (asked.length ? asked : Object.keys(JOBS).filter((n) => !existsSync(`${OUT}/${n}.png`))).filter((n) => JOBS[n]);

async function run(list, limit = 5) {
  const queue = [...list];
  const workers = Array.from({ length: limit }, async () => {
    while (queue.length) {
      const n = queue.shift();
      try {
        console.log(await JOBS[n]());
      } catch (e) {
        console.log("FAIL", e.message);
      }
    }
  });
  await Promise.all(workers);
}
await run(names.filter((n) => !LATER.has(n)));
await run(names.filter((n) => LATER.has(n)));
