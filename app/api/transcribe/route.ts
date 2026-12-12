import type { NextRequest } from "next/server";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { getItems, getTalkSetup } from "@/lib/content";

// Vercel 함수 실행 시간 한도 (초, 2026-12-13)
export const maxDuration = 60;

// 말한 소리를 글자로 바꾸는 API (2026-11-29 관리자 결정: 한국어·일본어를 섞어 말해도 알아듣게).
// OpenAI 음성 인식 gpt-transcribe를 쓴다. 공식 문서(2026-11-29 확인):
//  - POST https://api.openai.com/v1/audio/transcriptions, multipart/form-data, file + model
//  - gpt-transcribe는 languages[](예상 언어, ISO-639-1)와 keywords[](들릴 낱말), prompt를 받는다.
//    singular language는 함께 보내지 않는다. 섞인 말(code-switching)을 지원한다고 적혀 있다.
//  - 파일 형식 flac, mp3, mp4, mpeg, mpga, m4a, ogg, wav, webm / 25MB까지 / 1분에 $0.0045
//  - gpt-4o-mini-transcribe 등은 2027-02-26에 끝나서 쓰지 않는다.
//  - 출처: https://developers.openai.com/api/docs/models/gpt-transcribe ,
//          https://developers.openai.com/api/docs/guides/speech-to-text , https://developers.openai.com/api/docs/pricing
// 소리 파일은 저장하지 않는다. OpenAI로 보내 글자를 받은 뒤 버린다.

const OPENAI_URL = "https://api.openai.com/v1/audio/transcriptions";
const MODEL = "gpt-transcribe";
/** 1분 녹음은 보통 1MB가 안 된다. 요금과 서버 보호를 위해 작게 막는다. */
const MAX_BYTES = 5 * 1024 * 1024;
/** 발표(long=1, 안전 한도 20분): 배포 서버(Vercel)가 받는 요청 크기 한도(4.5MB) 아래로. 화면은 낮은 품질(24kbps, 20분 약 3.6MB)로 녹음한다 */
const MAX_BYTES_LONG = 4 * 1024 * 1024;
const PROMPT =
  "日本語の会話練習です。話しているのは韓国人の学習者で、韓国語が混ざることがあります。" +
  "日本語は日本語の文字で、韓国語はハングルで書いてください。";

const EXTENSIONS: Record<string, string> = {
  "audio/webm": "webm",
  "video/webm": "webm",
  "audio/mp4": "mp4",
  "video/mp4": "mp4",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};

/** 챕터 단어를 들릴 낱말(keywords)로 보낸다. 過越祭, バプテスマ 같은 낱말을 바르게 적게 하려고. */
async function chapterKeywords(chapterId: string | null): Promise<string[]> {
  if (!chapterId || !/^[a-z0-9-]{1,100}$/.test(chapterId)) return [];
  // 챕터는 단어 카드, MATE는 연습 문장의 낱말을 들릴 말로 보낸다.
  const setup = await getTalkSetup(chapterId);
  // 상황극이 없는 발표 챕터(5분 스피치)는 챕터 카드에서 바로 고른다 (2026-11-30)
  const items = setup?.items ?? (await getItems(chapterId));
  const words = items.filter((item) => item.kind === "word");
  return (words.length > 0 ? words : items)
    .map((item) => item.ja.replace(/[<>\r\n]/g, "").trim())
    .filter(Boolean)
    .slice(0, 20);
}

export async function POST(request: NextRequest) {
  // Proxy가 먼저 막지만, 공식 문서 권고대로 API 안에서도 한 번 더 확인한다.
  if (!(await isRequestUnlocked(request))) {
    return Response.json({ error: lockedMessage() }, { status: 401 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "OPENAI_API_KEY가 비어 있어요. .env.local에 넣어 주세요." }, { status: 501 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "소리 파일을 읽지 못했어요." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof Blob) || file.size === 0) {
    return Response.json({ error: "소리가 비어 있어요. 다시 말해 주세요." }, { status: 400 });
  }
  // 발표 녹음(2026-11-30): 길게 받고, 글자도 길게 돌려준다
  const long = form.get("long") === "1";
  if (file.size > (long ? MAX_BYTES_LONG : MAX_BYTES)) {
    return Response.json({ error: "말이 너무 길어요. 조금 짧게 나눠 말해 주세요." }, { status: 413 });
  }
  const type = file.type.split(";")[0].trim().toLowerCase();
  const extension = EXTENSIONS[type];
  if (!extension) {
    return Response.json({ error: "이 브라우저의 녹음 형식은 아직 받을 수 없어요." }, { status: 415 });
  }
  const chapterId = typeof form.get("chapter_id") === "string" ? (form.get("chapter_id") as string) : null;

  const body = new FormData();
  body.append("file", new File([file], `speech.${extension}`, { type }));
  body.append("model", MODEL);
  body.append("languages[]", "ja");
  body.append("languages[]", "ko");
  for (const keyword of await chapterKeywords(chapterId)) body.append("keywords[]", keyword);
  body.append("prompt", PROMPT);

  let res: Response;
  try {
    res = await fetch(OPENAI_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body,
      signal: AbortSignal.timeout(long ? 120_000 : 30_000),
    });
  } catch {
    return Response.json({ error: "음성 인식 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요." }, { status: 502 });
  }

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    // 원인을 찾을 수 있게 OpenAI가 돌려준 오류 문구를 서버 기록에 남긴다 (키 값과 소리는 남기지 않는다).
    const message =
      data && typeof data === "object" && "error" in data && data.error && typeof data.error === "object" && "message" in data.error
        ? String(data.error.message)
        : "";
    console.warn(`[api/transcribe] OpenAI 오류 (${res.status}): ${message}`);
    if (res.status === 401) {
      return Response.json({ error: "OpenAI API 키가 맞지 않아요. .env.local의 OPENAI_API_KEY를 확인해 주세요." }, { status: 502 });
    }
    if (res.status === 429) {
      return Response.json({ error: "요청이 많거나 OpenAI 크레딧이 부족해요. 잠시 뒤 다시 해 주세요." }, { status: 429 });
    }
    return Response.json({ error: "말을 글자로 바꾸지 못했어요. 다시 말해 주세요." }, { status: 502 });
  }

  const text = data && typeof data === "object" && "text" in data && typeof data.text === "string" ? data.text.trim() : "";
  const languages =
    data && typeof data === "object" && "languages" in data && Array.isArray(data.languages)
      ? data.languages.flatMap((lang: unknown) =>
          lang && typeof lang === "object" && "code" in lang && typeof lang.code === "string" ? [lang.code] : [],
        )
      : [];
  return Response.json({ text: text.slice(0, long ? 8000 : 200), languages });
}
