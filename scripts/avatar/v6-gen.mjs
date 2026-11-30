// 내 캐릭터 꾸미기 조각 늘리기 (2026-12-01 관리자: 머리·옷·모자 따로 섞기).
// 머리 모양·모자는 기준 그림(ref-clean)에서, 옷은 맨머리 몸(v4-bald-al)에서 그 부분만 바꿔 그린다.
// 사용 (프로젝트 폴더에서): node scripts/avatar/v6-gen.mjs [이름 ...]   이름이 없으면 아직 없는 것만
import { existsSync } from "node:fs";
import { edit } from "./edit2.mjs";

const D = process.cwd().split("\\").join("/") + "/art/avatar/work";
const HEAD = [[280, 20, 744, 470]];
const BODY = [[0, 400, 1024, 1024]];
const HAT = [[260, 0, 764, 300]];

const JOBS = {
  "v6-hair-ccurl": ["ref-clean", "Change only the hairstyle: neat shoulder-length hair with soft inward C-curl ends and soft side-swept bangs, soft medium brown color. Keep the face, eyes, body and clothes exactly the same.", HEAD],
  "v6-hair-short": ["ref-clean", "Change only the hairstyle: a neat short haircut above the ears with soft short bangs, soft medium brown color. Keep the face, eyes, body and clothes exactly the same.", HEAD],
  "v6-body-blouse": ["v4-bald-al", "Change only the clothes below the neck: a white blouse with a small round collar and puff sleeves, a long flowing lavender skirt to the ankles, white flat shoes. Keep the neck and the neck width exactly the same, change only below the neck. Keep the bald head exactly the same.", BODY],
  "v6-body-navy": ["v4-bald-al", "Change only the clothes below the neck: a neat navy blue dress with a white round collar and short sleeves, knee length, white socks and black flat shoes, for a church service. Keep the neck and the neck width exactly the same, change only below the neck. Keep the bald head exactly the same.", BODY],
  "v6-body-knit": ["v4-bald-al", "Change only the clothes below the neck: a cozy cream knit sweater, light blue jeans, white sneakers. Keep the neck and the neck width exactly the same, change only below the neck. Keep the bald head exactly the same.", BODY],
  "v6-hat-beret": ["ref-clean", "Add only a soft wine-red felt beret on top of her head, slightly tilted. Keep the hair, face, eyes, body and clothes exactly the same.", HAT],
  "v6-hat-straw": ["ref-clean", "Add only a straw sun hat with a round brim and a sky-blue ribbon on her head. Keep the hair, face, eyes, body and clothes exactly the same.", HAT],
  "v6-hat-knit": ["ref-clean", "Add only a pastel pink knit beanie with a small white pom-pom on her head. The beanie sits snugly and low on the head, and the whole hat including the pom-pom is fully inside the image with empty space above it. Keep the hair, face, eyes, body and clothes exactly the same.", HAT],
};

const asked = process.argv.slice(2);
const names = (asked.length ? asked : Object.keys(JOBS).filter((n) => !existsSync(`${D}/${n}.png`))).filter((n) => JOBS[n]);
await Promise.all(
  names.map(async (n) => {
    const [input, instruction, rects] = JOBS[n];
    try {
      console.log(await edit(`${D}/${input}.png`, n, instruction, rects));
    } catch (e) {
      console.log("FAIL", e.message);
    }
  }),
);
