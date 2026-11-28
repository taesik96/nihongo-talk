import { CHAPTERS, ITEMS, SCENARIOS, THEMES } from "./sample-data";

// 화면은 테마·챕터·카드 데이터를 이 파일의 함수로만 읽는다.
// Step 5에서 Supabase로 옮길 때 이 파일만 바꾸면 화면은 그대로 둘 수 있다.
// 칸 이름은 나중의 Supabase 표(themes, chapters, items)와 같게 맞춘다.

/** themes 표 */
export type Theme = {
  id: string;
  title: string;
  description: string;
  sort_order: number;
};

/** chapters 표 */
export type Chapter = {
  id: string;
  theme_id: string;
  title: string;
  description: string;
  sort_order: number;
  /** true면 관리자가 넣은 문장만 쓰고 AI가 교리 문장을 만들지 않는다 */
  ai_locked: boolean;
};

/** items 표: 배우기 카드 한 장 (단어 또는 문장) */
export type Item = {
  id: string;
  chapter_id: string;
  kind: "word" | "sentence";
  /** 일본어 */
  ja: string;
  /** 읽기 (히라가나) */
  reading: string;
  /** 한글 발음 */
  pron_ko: string;
  /** 뜻 */
  meaning_ko: string;
  /** 단어(1~5)가 문장(6~10)보다 먼저 나오게 정한 순서 */
  sort_order: number;
  /** 출처 (관리자 확인용) */
  source: string | null;
};

/** scenarios 표: 챕터의 AI 대화 상황극 (챕터마다 하나) */
export type Scenario = {
  id: string;
  chapter_id: string;
  /** 시작 화면에 보이는 상황 설명 (학습자용, 한국어) */
  description_ko: string;
  /** 내 역할 */
  learner_role: string;
  /** AI(상대) 역할 */
  ai_role: string;
  /** AI에게 보내는 상황 설명 (튜터의 scenario 변수에 들어간다) */
  setting: string;
  /** 누가 먼저 말하나 */
  first_speaker: "ai" | "user";
  /** 내가 먼저 말할 때 보여 줄 첫 문장 (그 챕터의 문장 카드 id) */
  opening_item_id: string | null;
  /** 시작할 때 고르는 상대 반응. AI에게 보내는 지시 문장이다. 없으면 고르지 않는다. */
  reactions: { accept: string; refuse: string } | null;
  /** 대화 목표: 이 결과가 나오고 끝인사를 하면 대화가 끝난다 (AI에게 보낸다, 2026-11-23) */
  goal: string;
  /** 장면 순서 (AI에게 보낸다, 2026-11-23). 대화가 흩어지지 않고 한 걸음씩 나아가게 한다. */
  steps: string[];
};

function bySortOrder<T extends { sort_order: number }>(a: T, b: T): number {
  return a.sort_order - b.sort_order;
}

export async function getThemes(): Promise<Theme[]> {
  return [...THEMES].sort(bySortOrder);
}

export async function getTheme(id: string): Promise<Theme | null> {
  return THEMES.find((theme) => theme.id === id) ?? null;
}

export async function getChapters(themeId: string): Promise<Chapter[]> {
  return CHAPTERS.filter((chapter) => chapter.theme_id === themeId).sort(bySortOrder);
}

export async function getAllChapters(): Promise<Chapter[]> {
  return [...CHAPTERS].sort(bySortOrder);
}

export async function getChapter(id: string): Promise<Chapter | null> {
  return CHAPTERS.find((chapter) => chapter.id === id) ?? null;
}

export async function getItem(id: string): Promise<Item | null> {
  return ITEMS.find((item) => item.id === id) ?? null;
}

export async function getScenario(chapterId: string): Promise<Scenario | null> {
  return SCENARIOS.find((scenario) => scenario.chapter_id === chapterId) ?? null;
}

export async function getItems(chapterId: string): Promise<Item[]> {
  return ITEMS.filter((item) => item.chapter_id === chapterId).sort(bySortOrder);
}
