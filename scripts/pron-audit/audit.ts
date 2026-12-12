// 발음 검수 (2026-12-13 관리자: 「何」를 엉뚱하게 읽었다. 모든 단어·대사를 소리로 만들어 다시 받아써서 비교해 줘).
// run.mjs가 연다. 결과는 scripts/pron-audit/report.md에 적고, 틀리게 읽히는 것만 목록으로 보여 준다.
//
// 1) 사전 비교 (돈 안 듦): 앱이 음성에 넘기는 글(한자 대신 후리가나)을 다시 히라가나로 바꿔 사람이 적은 읽기와 비교한다.
//    다르면 화면 후리가나와 소리가 모두 틀린 것이다. 함께, 한자 그대로 넘겼을 때 사전이 다르게 읽는 낱말도 적는다
//    (고치기 전 앱처럼 브라우저가 한자 읽기를 스스로 골랐다면 틀릴 수 있던 것).
// 2) 소리 비교 (--audio): 넘기는 글을 윈도 일본어 음성(Microsoft Haruka)으로 읽어 WAV를 만들고,
//    OpenAI gpt-transcribe로 받아쓴 뒤 히라가나로 바꿔 사람이 적은 읽기와 비교한다.
//    받아쓰기에는 낱말 힌트(keywords)·prompt를 주지 않는다 (힌트를 주면 틀린 소리도 맞게 적어 버린다).
//    휴대폰의 구글·삼성·애플 음성과는 다를 수 있다. 같은 글은 결과를 .cache에 남겨 다시 돌려도 돈이 들지 않는다.
//
// 대상: 모든 챕터 카드(단어·문장, Supabase 값이 있으면 Supabase, 없으면 lib/sample-data.ts),
//       상황별 대답(lib/response-bank.ts), 거절 표현(lib/refusals.ts).
// AI가 대화 중에 새로 만드는 말은 미리 알 수 없어서 넣지 않는다 (그 말은 AI가 준 읽기로 읽는다).

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { rubyFromReading } from "../../lib/furigana";
import { getAnalyzer, katakanaToHiragana, normalizeReading, similarity, toHiragana } from "../../lib/reading";
import { REFUSALS } from "../../lib/refusals";
import { RESPONSE_BANK } from "../../lib/response-bank";
import { ITEMS } from "../../lib/sample-data";

const ROOT = path.resolve(__dirname, "../..");
const CACHE_DIR = path.join(__dirname, ".cache");
const CACHE_FILE = path.join(CACHE_DIR, "transcripts.json");
const REPORT_FILE = path.join(__dirname, "report.md");
const WAV_DIR = path.join(os.tmpdir(), "nihongo-pron-audit");
/** 받아쓰기 1분 요금 (달러). gpt-transcribe, 2026-11-29 공식 문서 (CLAUDE.md) */
const USD_PER_MINUTE = 0.0045;
/** 이 일치율보다 낮으면 "틀리게 읽힘"으로 본다 */
const PASS = 0.9;

type Line = { id: string; where: string; ja: string; reading: string };

/** .env.local의 값을 읽는다 (값은 찍지 않는다) */
function loadEnv() {
  try {
    process.loadEnvFile(path.join(ROOT, ".env.local"));
  } catch {
    // 없으면 샘플 데이터만 쓴다
  }
}

async function loadCards(): Promise<{ lines: Line[]; source: string }> {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  if (rawUrl && key) {
    const url = rawUrl.trim().replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");
    try {
      const res = await fetch(`${url}/rest/v1/items?select=id,chapter_id,ja,reading&order=chapter_id,sort_order`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
      });
      if (res.ok) {
        const rows = (await res.json()) as { id: string; chapter_id: string; ja: string; reading: string }[];
        if (rows.length) {
          return {
            source: `Supabase 카드 ${rows.length}개`,
            lines: rows.map((r) => ({ id: r.id, where: r.chapter_id, ja: r.ja, reading: r.reading })),
          };
        }
      }
      console.warn(`Supabase에서 카드를 읽지 못했어요 (${res.status}). 샘플 데이터를 써요.`);
    } catch {
      console.warn("Supabase에 연결하지 못했어요. 샘플 데이터를 써요.");
    }
  }
  return {
    source: `샘플 카드 ${ITEMS.length}개`,
    lines: ITEMS.map((i) => ({ id: i.id, where: i.chapter_id, ja: i.ja, reading: i.reading })),
  };
}

function otherLines(): Line[] {
  const bank = RESPONSE_BANK.flatMap((situation, s) =>
    situation.answers.map((a, i) => ({ id: `bank-${s + 1}-${i + 1}`, where: "상황별 대답", ja: a.ja, reading: a.reading })),
  );
  const refusals = REFUSALS.map((r) => ({ id: r.id, where: "거절 표현", ja: r.ja, reading: r.reading }));
  return [...bank, ...refusals];
}

/** 사전(IPADIC)이 고침 없이 읽는 읽기. 브라우저 음성처럼 한자 읽기를 스스로 고를 때 무엇이 나올지 어림한다 */
async function rawDictionaryReading(text: string): Promise<string> {
  const analyzer = await getAnalyzer();
  const tokens = (await analyzer.parse(text)) as { surface_form: string; reading?: string }[];
  return normalizeReading(katakanaToHiragana(tokens.map((t) => (t.reading && t.reading !== "*" ? t.reading : t.surface_form)).join("")));
}

const sha = (text: string) => createHash("sha1").update(text).digest("hex").slice(0, 16);

function readCache(): Record<string, string> {
  try {
    return JSON.parse(readFileSync(CACHE_FILE, "utf8")) as Record<string, string>;
  } catch {
    return {};
  }
}

/** 윈도 일본어 음성으로 WAV를 만든다 (PowerShell 하나로 한꺼번에) */
function synthesize(jobs: { file: string; text: string }[]) {
  if (!jobs.length) return;
  mkdirSync(WAV_DIR, { recursive: true });
  const list = path.join(WAV_DIR, "jobs.json");
  writeFileSync(list, JSON.stringify(jobs), "utf8");
  const script = path.join(WAV_DIR, "say.ps1");
  writeFileSync(
    script,
    [
      "param([string]$List)",
      "Add-Type -AssemblyName System.Speech",
      "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer",
      "$voice = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -eq 'ja-JP' } | Select-Object -First 1",
      "if (-not $voice) { Write-Error 'No ja-JP voice'; exit 1 }",
      "$s.SelectVoice($voice.VoiceInfo.Name)",
      "$jobs = Get-Content -Raw -Encoding UTF8 $List | ConvertFrom-Json",
      "foreach ($j in $jobs) { $s.SetOutputToWaveFile($j.file); $s.Speak($j.text) }",
      "$s.SetOutputToNull()",
    ].join("\r\n"),
    "utf8",
  );
  execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script, list], { stdio: "inherit" });
}

/** WAV 길이(초): 헤더의 초당 바이트 수로 */
function wavSeconds(file: string): number {
  const header = readFileSync(file).subarray(0, 44);
  const byteRate = header.readUInt32LE(28) || 44100;
  return Math.max(0, statSync(file).size - 44) / byteRate;
}

async function transcribe(file: string, apiKey: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const body = new FormData();
    body.append("file", new File([readFileSync(file)], "speech.wav", { type: "audio/wav" }));
    body.append("model", "gpt-transcribe");
    body.append("languages[]", "ja");
    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body,
    });
    if (res.ok) return ((await res.json()) as { text?: string }).text ?? "";
    if ((res.status === 429 || res.status >= 500) && attempt < 4) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
      continue;
    }
    throw new Error(`받아쓰기 실패 (${res.status}): ${(await res.text()).slice(0, 200)}`);
  }
}

async function pool<T>(items: T[], size: number, work: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) await work(items[next++]);
    }),
  );
}

export async function main(args: string[]) {
  const audio = args.includes("--audio");
  const yes = args.includes("--yes");
  loadEnv();

  const cards = await loadCards();
  const lines = [...cards.lines, ...otherLines()].filter((l) => l.ja && l.reading);
  console.log(`검사할 말: ${lines.length}개 (${cards.source} + 상황별 대답·거절 표현)`);

  // 1) 사전 비교
  type Row = Line & { tts: string; ttsOk: boolean; kanjiGuess: string; kanjiRisk: boolean; heard?: string; heardReading?: string; ratio?: number };
  const rows: Row[] = [];
  for (const line of lines) {
    const ruby = await rubyFromReading(line.ja, line.reading);
    const tts = ruby.map((s) => s.r || s.t).join("");
    const expected = normalizeReading(line.reading);
    const ttsReading = await toHiragana(tts);
    const kanjiGuess = await rawDictionaryReading(line.ja);
    rows.push({
      ...line,
      tts,
      ttsOk: ttsReading === expected,
      kanjiGuess,
      kanjiRisk: /[一-龯々]/.test(line.ja) && kanjiGuess !== expected,
    });
  }
  const ttsBad = rows.filter((r) => !r.ttsOk);
  const kanjiRisk = rows.filter((r) => r.kanjiRisk);
  console.log(`\n[사전 비교] 음성에 넘기는 글이 읽기와 다른 것: ${ttsBad.length}개`);
  for (const r of ttsBad) console.log(`  ${r.id}  ${r.ja}\n     넘기는 글: ${r.tts}\n     바른 읽기: ${r.reading}`);
  console.log(`[사전 비교] 한자 그대로 넘기면 다르게 읽힐 수 있던 것 (이제는 후리가나로 넘겨서 괜찮음): ${kanjiRisk.length}개`);

  // 2) 소리 비교
  if (audio) {
    const apiKey = process.env.OPENAI_API_KEY ?? "";
    if (!apiKey) throw new Error(".env.local에 OPENAI_API_KEY가 없어요.");
    const cache = readCache();
    const unique = [...new Map(rows.map((r) => [sha(r.tts), r.tts])).entries()];
    const todo = unique.filter(([hash]) => cache[hash] === undefined);
    const jobs = todo.map(([hash, text]) => ({ file: path.join(WAV_DIR, `${hash}.wav`), text }));
    console.log(`\n[소리 비교] 서로 다른 글 ${unique.length}개 중 새로 받아쓸 것 ${todo.length}개. 윈도 음성으로 소리를 만드는 중…`);
    synthesize(jobs.filter((j) => !existsSync(j.file)));
    const seconds = jobs.reduce((sum, j) => sum + wavSeconds(j.file), 0);
    const cost = (seconds / 60) * USD_PER_MINUTE;
    console.log(`[소리 비교] 받아쓸 소리 ${Math.round(seconds / 60)}분, 어림 요금 $${cost.toFixed(3)} (약 ${Math.ceil(cost * 1450)}원)`);
    if (todo.length && !yes) {
      console.log("받아쓰려면 --yes를 붙여 다시 실행해 주세요.");
      return;
    }
    let done = 0;
    await pool(jobs, 4, async (job) => {
      const hash = path.basename(job.file, ".wav");
      cache[hash] = await transcribe(job.file, apiKey);
      done++;
      if (done % 25 === 0) {
        console.log(`  ${done}/${jobs.length}`);
        mkdirSync(CACHE_DIR, { recursive: true });
        writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1), "utf8");
      }
    });
    mkdirSync(CACHE_DIR, { recursive: true });
    writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1), "utf8");
    for (const r of rows) {
      r.heard = cache[sha(r.tts)] ?? "";
      r.heardReading = await toHiragana(r.heard);
      r.ratio = Math.round(similarity(r.heardReading, normalizeReading(r.reading)) * 100) / 100;
    }
  }

  const misread = rows.filter((r) => r.ratio !== undefined && r.ratio < PASS).sort((a, b) => (a.ratio ?? 0) - (b.ratio ?? 0));
  if (audio) {
    console.log(`\n[소리 비교] 틀리게 읽히는 것 (일치율 ${PASS * 100}% 미만): ${misread.length}개 / ${rows.length}개`);
    for (const r of misread) console.log(`  ${Math.round((r.ratio ?? 0) * 100)}%  ${r.id}  ${r.ja}\n     들린 말: ${r.heard}  (${r.heardReading})\n     바른 읽기: ${r.reading}`);
  }

  const md = [
    "# 발음 검수 결과",
    "",
    `- 날짜: ${new Date().toISOString().slice(0, 10)}`,
    `- 검사한 말: ${rows.length}개 (${cards.source} + 상황별 대답·거절 표현)`,
    "- 다시 돌리기: `node scripts/pron-audit/run.mjs --audio` (같은 글은 저장해 둔 결과를 써서 돈이 들지 않는다)",
    "",
    `## 1. 음성에 넘기는 글(후리가나)이 바른 읽기와 다른 것: ${ttsBad.length}개`,
    "",
    ...(ttsBad.length
      ? ["| id | 일본어 | 넘기는 글 | 바른 읽기 |", "|---|---|---|---|", ...ttsBad.map((r) => `| ${r.id} | ${r.ja} | ${r.tts} | ${r.reading} |`)]
      : ["없음"]),
    "",
    ...(audio
      ? [
          `## 2. 소리로 만들어 받아쓰니 틀리게 들린 것 (일치율 ${PASS * 100}% 미만): ${misread.length}개`,
          "",
          "윈도 일본어 음성(Microsoft Haruka)으로 읽고 OpenAI gpt-transcribe로 받아썼다. 받아쓰기 쪽 실수도 섞여 있을 수 있다.",
          "",
          ...(misread.length
            ? [
                "| 일치율 | id | 일본어 | 들린 말 | 바른 읽기 |",
                "|---|---|---|---|---|",
                ...misread.map((r) => `| ${Math.round((r.ratio ?? 0) * 100)}% | ${r.id} | ${r.ja} | ${r.heard} | ${r.reading} |`),
              ]
            : ["없음"]),
          "",
        ]
      : []),
    `## 3. 한자 그대로 넘기면 다르게 읽힐 수 있던 것 (참고, 이제는 후리가나로 넘김): ${kanjiRisk.length}개`,
    "",
    "| id | 일본어 | 사전 읽기 | 바른 읽기 |",
    "|---|---|---|---|",
    ...kanjiRisk.map((r) => `| ${r.id} | ${r.ja} | ${r.kanjiGuess} | ${r.reading} |`),
    "",
  ].join("\n");
  writeFileSync(REPORT_FILE, md, "utf8");
  console.log(`\n결과: ${path.relative(ROOT, REPORT_FILE)}`);
}
