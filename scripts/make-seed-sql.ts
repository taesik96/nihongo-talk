// lib/sample-data.ts의 콘텐츠를 Supabase에 넣는 SQL로 바꾼다 (Step 5).
// 실행: node scripts/make-seed-sql.ts  → docs/sql/002_seed.sql
// 카드를 sample-data.ts에서 고쳤으면 다시 실행해서 SQL Editor에 붙여 넣는다 (같은 id는 새 내용으로 바뀐다).
import { writeFileSync } from "node:fs";
import { CHAPTERS, ITEMS, SCENARIOS, THEMES } from "../lib/sample-data.ts";

const q = (v: unknown): string => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "object") return `${q(JSON.stringify(v))}::jsonb`;
  return `'${String(v).replace(/'/g, "''")}'`;
};

function upsert(table: string, rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const cols = Object.keys(rows[0]);
  const values = rows.map((r) => `  (${cols.map((c) => q(r[c])).join(", ")})`).join(",\n");
  const updates = cols.filter((c) => c !== "id").map((c) => `${c} = excluded.${c}`).join(", ");
  return `insert into public.${table} (${cols.join(", ")}) values\n${values}\non conflict (id) do update set ${updates};\n`;
}

const sql = [
  "-- nihongo-talk 샘플 콘텐츠 넣기 (scripts/make-seed-sql.ts가 lib/sample-data.ts로 만든 파일. 손으로 고치지 않는다)",
  "-- 001_tables.sql을 먼저 실행한 뒤, SQL Editor에 붙여 넣고 Run. 여러 번 실행해도 된다.",
  "begin;",
  upsert("themes", THEMES),
  upsert("chapters", CHAPTERS),
  upsert("items", ITEMS),
  upsert("scenarios", SCENARIOS),
  "commit;",
  "",
].join("\n");

writeFileSync(new URL("../docs/sql/002_seed.sql", import.meta.url), sql, "utf8");
console.log(`themes ${THEMES.length}, chapters ${CHAPTERS.length}, items ${ITEMS.length}, scenarios ${SCENARIOS.length}`);
