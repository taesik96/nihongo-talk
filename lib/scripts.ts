import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

// 상황극 대본 (docs/scripts/<챕터 id>.md). 관리자가 고치는 사람용 문서를 그대로 읽어
// AI에게 "이런 흐름으로 대답한다"는 본보기로 보낸다 (2026-11-23 관리자 아이디어).
// 대본이 없는 챕터는 보내지 않는다. Step 5에서 scenarios 표로 옮길 수 있다.

const SCRIPTS_DIR = path.join(process.cwd(), "docs", "scripts");
/** 튜터 입력 한도 (lib/tutor-schema.ts의 examples) */
export const SCRIPTS_MAX_CHARS = 4000;

const cache = new Map<string, string | null>();

/** 표의 한 줄 "| 누가 | 일본어 | 발음 | 뜻 |"에서 누가와 일본어를 꺼낸다 */
function parseRow(line: string): { who: string; ja: string } | null {
  const cells = line.split("|").map((cell) => cell.trim());
  // 앞뒤의 빈 칸을 빼면 [누가, 일본어, 발음, 뜻]
  const [who, ja] = cells.slice(1, -1);
  if (!who || !ja || (who !== "나" && who !== "상대")) return null;
  return { who, ja };
}

/**
 * 대본 문서를 AI용 짧은 글로 바꾼다.
 *  - "공통 첫 마디 (나)" 아래 첫 줄(일본어)을 모든 대본 맨 앞에 넣는다.
 *  - "## 대본 N. 제목" 마다 "학습자: … / 상대: …" 줄과 "끝: …" 줄을 만든다.
 */
export function formatScripts(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  let opening = "";
  const openingAt = lines.findIndex((line) => line.startsWith("공통 첫 마디"));
  if (openingAt !== -1) {
    const first = lines.slice(openingAt + 1).find((line) => line.trim().startsWith("- "));
    if (first) opening = first.trim().slice(2).trim();
  }

  const out: string[] = [];
  for (const line of lines) {
    const title = line.match(/^##\s+(.+)$/);
    if (title) {
      out.push("", `[${title[1].trim()}]`);
      if (opening) out.push(`학습자: ${opening}`);
      continue;
    }
    if (line.startsWith("|")) {
      const row = parseRow(line);
      if (row) out.push(`${row.who === "나" ? "학습자" : "상대"}: ${row.ja}`);
      continue;
    }
    if (line.startsWith("끝:")) out.push(line.trim());
  }
  return out.join("\n").trim();
}

/**
 * 고른 상대 반응에 맞는 대본만 남긴다. 제목에 "(수락)", "(거절)"처럼 적힌 것을 본다.
 * 수락 대본만 보이면 거절로 골라도 AI가 수락해 버렸다 (2026-11-23 시험, 거절 5번 중 2번).
 * 제목에 반응이 없는 대본은 그대로 둔다.
 */
export function pickScripts(text: string, reaction: "accept" | "refuse" | null): string {
  if (!reaction) return text;
  const want = reaction === "accept" ? "수락" : "거절";
  const other = reaction === "accept" ? "거절" : "수락";
  const blocks = text.split(/\n\s*\n/);
  const kept = blocks.filter((block) => {
    const title = block.split("\n")[0];
    return title.includes(want) || !title.includes(other);
  });
  return kept.join("\n\n");
}

/** 챕터의 대본을 읽는다. 없으면 null. 개발 모드에서는 매번 다시 읽어, 문서를 고치면 바로 반영된다. */
export async function loadScripts(chapterId: string): Promise<string | null> {
  if (!/^[a-z0-9-]+$/.test(chapterId)) return null;
  if (process.env.NODE_ENV === "production" && cache.has(chapterId)) return cache.get(chapterId) ?? null;

  let text: string | null = null;
  try {
    const raw = await readFile(path.join(SCRIPTS_DIR, `${chapterId}.md`), "utf8");
    text = formatScripts(raw) || null;
  } catch {
    text = null; // 대본이 없는 챕터
  }
  if (text && text.length > SCRIPTS_MAX_CHARS) {
    console.warn(`[scripts] ${chapterId} 대본이 ${SCRIPTS_MAX_CHARS}자를 넘어서 뒷부분을 뺐어요.`);
    text = text.slice(0, SCRIPTS_MAX_CHARS);
  }
  cache.set(chapterId, text);
  return text;
}
