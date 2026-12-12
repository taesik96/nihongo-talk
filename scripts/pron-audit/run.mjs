// 발음 검수 실행기 (2026-12-13). lib/의 TypeScript 코드를 그대로 쓰려고 jiti로 audit.ts를 연다.
// lib/furigana.ts·reading.ts의 `import "server-only"`는 Next.js 밖에서는 없는 모듈이라 빈 파일로 바꿔 연다.
//
//   node scripts/pron-audit/run.mjs            사전 비교만 (돈 안 듦)
//   node scripts/pron-audit/run.mjs --audio    소리로 만들고 받아쓰기까지 (OpenAI 요금, 시작 전에 어림값을 보여 준다)
//   node scripts/pron-audit/run.mjs --audio --yes   확인 없이 바로
import { createJiti } from "jiti";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const jiti = createJiti(import.meta.url, {
  alias: { "server-only": path.join(here, "empty.mjs") },
  interopDefault: true,
});
const { main } = await jiti.import(path.join(here, "audit.ts"));
await main(process.argv.slice(2));
