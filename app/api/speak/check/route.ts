import type { NextRequest } from "next/server";
import { z } from "zod";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { getItem } from "@/lib/content";
import { judgeSpeech, toHiragana } from "@/lib/reading";

// 말하기 판정 API: 화면은 인식된 글자만 보낸다 (음성은 보내지 않는다).
// 목표는 카드 문장(item_id) 또는 AI 대화의 힌트 문장(target_ja) 중 하나다.
// 힌트 문장은 AI가 적은 읽기 대신 서버가 같은 방법으로 읽기를 만들어 비교한다.
const candidates = z.array(z.string().trim().min(1).max(200)).min(1).max(5);
const SpeakCheckSchema = z.union([
  z.object({ item_id: z.string().min(1).max(100), candidates }),
  z.object({ target_ja: z.string().trim().min(1).max(200), candidates }),
]);

export async function POST(request: NextRequest) {
  // Proxy가 먼저 막지만, 공식 문서 권고대로 API 안에서도 한 번 더 확인한다.
  if (!(await isRequestUnlocked(request))) {
    return Response.json({ error: lockedMessage() }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "요청 내용이 JSON 형식이 아니에요." }, { status: 400 });
  }

  const parsed = SpeakCheckSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "입력값을 확인해 주세요." }, { status: 400 });
  }

  let targetReading: string | null = null;
  if ("item_id" in parsed.data) {
    const item = await getItem(parsed.data.item_id);
    if (!item) {
      return Response.json({ error: "연습할 문장을 찾지 못했어요." }, { status: 404 });
    }
    targetReading = item.reading;
  }

  try {
    if (targetReading === null && "target_ja" in parsed.data) {
      targetReading = await toHiragana(parsed.data.target_ja);
    }
    return Response.json(await judgeSpeech(targetReading ?? "", parsed.data.candidates));
  } catch (error) {
    console.error("[api/speak/check]", error);
    return Response.json({ error: "판정 중에 오류가 났어요. 다시 시도해 주세요." }, { status: 500 });
  }
}
