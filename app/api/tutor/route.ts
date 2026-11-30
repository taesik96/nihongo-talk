import type { NextRequest } from "next/server";
import { isRequestUnlocked, lockedMessage } from "@/lib/access";
import { runTutor, TutorError } from "@/lib/tutor";
import { TutorRequestSchema } from "@/lib/tutor-schema";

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

  const parsed = TutorRequestSchema.safeParse(body);
  if (!parsed.success) {
    const fields = [
      ...new Set(parsed.error.issues.map((issue) => issue.path.map(String).join(".") || "(전체)")),
    ];
    return Response.json(
      { error: `입력값을 확인해 주세요: ${fields.join(", ")}` },
      { status: 400 },
    );
  }

  try {
    return Response.json(await runTutor(parsed.data));
  } catch (error) {
    if (error instanceof TutorError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("[api/tutor]", error);
    return Response.json({ error: "서버 오류가 났어요." }, { status: 500 });
  }
}
