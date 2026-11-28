// kuroshiro와 분석기에는 TypeScript 형식 정보가 없어서, 이 앱이 쓰는 부분만 적어 둔다.

declare module "kuroshiro" {
  type ConvertOptions = {
    to?: "hiragana" | "katakana" | "romaji";
    mode?: "normal" | "spaced" | "okurigana" | "furigana";
  };

  export default class Kuroshiro {
    init(analyzer: unknown): Promise<void>;
    convert(text: string, options?: ConvertOptions): Promise<string>;
  }
}

declare module "kuroshiro-analyzer-kuromoji" {
  /** 형태소 하나 (kuromoji, IPADIC) */
  export type KuromojiToken = {
    surface_form: string;
    /** 품사 (명사, 助詞 등) */
    pos: string;
    /** 읽기 (가타카나). 사전에 없는 말이면 없다 */
    reading?: string;
    /** 소리 나는 대로 (は → ワ, 장음은 ー) */
    pronunciation?: string;
  };

  export default class KuromojiAnalyzer {
    constructor(options?: { dictPath?: string });
    parse(text: string): Promise<KuromojiToken[]>;
  }
}
