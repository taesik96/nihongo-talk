// 후리가나 조각 모양 (화면과 서버가 같이 쓴다). 만드는 코드는 lib/furigana.ts(서버 전용).

/** 화면에 그릴 조각. r이 있으면 t 위에 후리가나 r을 단다. */
export type RubySegment = { t: string; r?: string };

/** 일본어 한 줄을 화면에 보여 줄 때 필요한 것: 후리가나 조각과 한글 발음 */
export type JaDisplay = { ruby: RubySegment[]; pron: string };

import type { Item } from "./content";

/** 화면에 보낼 카드: 카드 + 일본어 후리가나 */
export type ItemView = Item & { ruby: RubySegment[] };
