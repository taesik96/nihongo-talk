// 발표 챕터를 내용 흐름대로 나눈 부분 (2026-12-26 관리자: "발표 챕터도 쪽별로 나눠줘").
// 발표 챕터에는 바인더 쪽이 없어서, 발표 흐름(주제가 바뀌는 곳)으로 나눴다 (Claude 초안, 관리자 확인 전).
// start는 그 부분의 첫 문장 카드 번호(카드 id의 챕터 id 뒤). 문장은 카드 순서대로 다음 start가 나올 때까지 같은 부분이다.
// 카드 순서를 바꾸거나 문장을 더해도 start 카드만 그대로 있으면 된다. 낱말은 그 낱말이 처음 나오는 문장의 부분에 넣는다.

export type SpeechPart = { start: string; label: string };

const SPEECH_PARTS: Record<string, SpeechPart[]> = {
  "mission-speech-eternal": [
    { start: "s1", label: "1부 · 누가 유월절을 명하셨나" },
    { start: "s10", label: "2부 · 신약 시대의 유월절과 영생" },
    { start: "s17", label: "3부 · 예수님의 살과 피를 먹는 법" },
    { start: "s24", label: "4부 · 천국과 하나님의 뜻, 마무리" },
  ],
  "mission-heaven-family": [
    { start: "s1", label: "1부 · 모형과 그림자" },
    { start: "s17", label: "2부 · 영의 아버지" },
    { start: "s27", label: "3부 · 영의 자녀, 형제자매" },
    { start: "s37", label: "4부 · 영의 어머니" },
    { start: "s48", label: "5부 · 영의 어머니를 믿어야" },
    { start: "s55", label: "6부 · 하늘 부모의 피, 유월절" },
    { start: "s68", label: "7부 · 천국의 후사" },
    { start: "s81", label: "8부 · 고난과 영광, 마무리" },
  ],
};

/** 이 챕터를 부분으로 나눠 두었으면 그 목록, 아니면 null */
export function speechParts(chapterId: string): SpeechPart[] | null {
  return SPEECH_PARTS[chapterId] ?? null;
}

/**
 * 카드를 부분으로 나눈다. 문장은 카드 순서대로, 낱말은 처음 나오는 문장의 부분에(못 찾으면 첫 부분).
 * 돌려주는 것: 부분마다 카드 목록 (부분 순서 그대로, 비어 있는 부분은 뺀다)
 */
export function splitBySpeechParts<T extends { id: string; kind: "word" | "sentence"; ja: string }>(
  chapterId: string,
  parts: SpeechPart[],
  cards: T[],
): { part: SpeechPart; cards: T[] }[] {
  const groups = parts.map((part) => ({ part, cards: [] as T[] }));
  const sentencePart = new Map<string, number>();
  let current = 0;
  for (const card of cards.filter((c) => c.kind === "sentence")) {
    const key = card.id.slice(chapterId.length + 1);
    const found = parts.findIndex((p) => p.start === key);
    if (found >= 0) current = found;
    sentencePart.set(card.id, current);
    groups[current].cards.push(card);
  }
  const sentences = cards.filter((c) => c.kind === "sentence");
  for (const word of cards.filter((c) => c.kind === "word")) {
    // 낱말이 그대로 든 문장을 찾고, 없으면 끝 글자(활용 어미)를 뗀 앞부분으로 찾는다
    const stem = [...word.ja].length > 2 ? [...word.ja].slice(0, -1).join("") : word.ja;
    const hit = sentences.find((s) => s.ja.includes(word.ja)) ?? sentences.find((s) => s.ja.includes(stem));
    groups[hit ? (sentencePart.get(hit.id) ?? 0) : 0].cards.push(word);
  }
  return groups.filter((g) => g.cards.length > 0);
}
