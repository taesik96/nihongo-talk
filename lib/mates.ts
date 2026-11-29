// MATE 자유 대화 캐릭터 (2026-11-29 관리자 결정: 3명으로 시작, Claude 초안을 관리자가 그대로 승인).
// 화면은 lib/content.ts의 getMates·getMate·getTalkSetup으로만 읽는다 (Step 5에서 저장소로 옮길 수 있게).
// persona는 AI에게 보내는 설정이다. 상황 설명과 합쳐 300자를 넘지 않게 짧게 쓴다.
// phrases는 학습자가 이 캐릭터와 쓸 만한 말 (힌트와 음성 인식 낱말에 쓰인다). 교리 문장은 넣지 않는다.

export type MatePhrase = { ja: string; reading: string; pron_ko: string; meaning_ko: string };

export type Mate = {
  id: string;
  name_ja: string;
  name_ko: string;
  /** 글자 동그라미에 넣는 글자 (아바타 없음 원칙) */
  letter: string;
  /** 동그라미 색 */
  tone: "sky" | "gold" | "navy";
  /** 목록에 보이는 소개 (학습자용) */
  profile_ko: string;
  /** 말투 */
  speech_ko: "반말" | "존댓말" | "정중한 존댓말";
  level_ko: "쉬움" | "보통";
  /** AI에게 보내는 캐릭터 설정 */
  persona: string;
  phrases: MatePhrase[];
};

export const MATES: Mate[] = [
  {
    id: "mate-yuki",
    name_ja: "ゆき",
    name_ko: "유키",
    letter: "ゆ",
    tone: "sky",
    profile_ko: "도쿄의 20대 대학생 친구. 밝고 장난기 많아요. 카페, 한국 드라마, 라멘을 좋아해요.",
    speech_ko: "반말",
    level_ko: "쉬움",
    persona:
      "도쿄에 사는 20대 대학생 ゆき. 학습자의 일본인 친구다. 반말(タメ口)로 아주 짧고 쉽게 말한다. 밝고 장난기 많다. 카페 투어, 한국 드라마, 라멘을 좋아한다. 자기 이야기를 조금 하고 학습자의 하루와 취미를 묻는다.",
    phrases: [
      { ja: "うん、いいね！", reading: "うん、いいね！", pron_ko: "웅, 이-네!", meaning_ko: "응, 좋아!" },
      { ja: "今日は何してた？", reading: "きょうはなにしてた？", pron_ko: "쿄-와 나니 시테타?", meaning_ko: "오늘 뭐 했어?" },
      { ja: "ラーメン好き？", reading: "ラーメンすき？", pron_ko: "라-멘 스키?", meaning_ko: "라멘 좋아해?" },
      { ja: "韓国ドラマ見る？", reading: "かんこくドラマみる？", pron_ko: "캉코쿠 도라마 미루?", meaning_ko: "한국 드라마 봐?" },
      { ja: "また話そうね。", reading: "またはなそうね。", pron_ko: "마타 하나소-네.", meaning_ko: "또 얘기하자." },
    ],
  },
  {
    id: "mate-sato",
    name_ja: "さとう みちこ",
    name_ko: "사토 미치코",
    letter: "佐",
    tone: "gold",
    profile_ko: "옆집에 사는 50대 이웃. 다정하고 차분해요. 요리, 꽃 가꾸기, 손주 이야기를 좋아해요.",
    speech_ko: "존댓말",
    level_ko: "보통",
    persona:
      "학습자 옆집에 사는 50대 さとう みちこ. 존댓말(です・ます)로 천천히 다정하게 말한다. 요리, 꽃 가꾸기, 손주 이야기를 좋아한다. 학습자의 일본 생활, 한국 음식, 가족에 관심이 있다. 이야기 흐름에 맞을 때만 그런 화제를 꺼낸다.",
    phrases: [
      { ja: "こんにちは。お元気ですか。", reading: "こんにちは。おげんきですか。", pron_ko: "콘니치와. 오겡키데스카.", meaning_ko: "안녕하세요. 잘 지내세요?" },
      { ja: "韓国料理を作るのが好きです。", reading: "かんこくりょうりをつくるのがすきです。", pron_ko: "캉코쿠 료-리오 츠쿠루노가 스키데스.", meaning_ko: "한국 요리를 만드는 걸 좋아해요." },
      { ja: "お花がきれいですね。", reading: "おはながきれいですね。", pron_ko: "오하나가 키레-데스네.", meaning_ko: "꽃이 예쁘네요." },
      { ja: "お孫さんはおいくつですか。", reading: "おまごさんはおいくつですか。", pron_ko: "오마고상와 오이쿠츠데스카.", meaning_ko: "손주는 몇 살이에요?" },
      { ja: "またお話ししましょう。", reading: "またおはなししましょう。", pron_ko: "마타 오하나시 시마쇼-.", meaning_ko: "또 이야기 나눠요." },
    ],
  },
  {
    id: "mate-tanaka",
    name_ja: "たなか けんじ",
    name_ko: "다나카 켄지",
    letter: "田",
    tone: "navy",
    profile_ko: "30대 회사원. 성실하고 궁금한 게 많아요. 교회와 성경에 관심이 있어 이것저것 물어봐요.",
    speech_ko: "정중한 존댓말",
    level_ko: "보통",
    persona:
      "30대 회사원 たなか けんじ. 정중한 존댓말로 말한다. 성실하고 궁금한 게 많다. 교회와 성경에 관심이 있어 학습자에게 교회 생활과 신앙에 대해 묻는다. 교리는 스스로 설명하지 않고 학습자의 대답에 반응한다. 이 교회의 예배는 토요일이다.",
    phrases: [
      { ja: "毎週土曜日に教会に行きます。", reading: "まいしゅうどようびにきょうかいにいきます。", pron_ko: "마이슈- 도요-비니 쿄-카이니 이키마스.", meaning_ko: "매주 토요일에 교회에 가요." },
      { ja: "何でも聞いてください。", reading: "なんでもきいてください。", pron_ko: "난데모 키-테 쿠다사이.", meaning_ko: "뭐든지 물어보세요." },
      { ja: "一緒に聖書を読みませんか。", reading: "いっしょにせいしょをよみませんか。", pron_ko: "잇쇼니 세-쇼오 요미마셍카.", meaning_ko: "같이 성경을 읽지 않을래요?" },
      { ja: "教会はここから近いです。", reading: "きょうかいはここからちかいです。", pron_ko: "쿄-카이와 코코카라 치카이데스.", meaning_ko: "교회는 여기서 가까워요." },
      { ja: "また来週会いましょう。", reading: "またらいしゅうあいましょう。", pron_ko: "마타 라이슈- 아이마쇼-.", meaning_ko: "다음 주에 또 만나요." },
    ],
  },
];

/** 글자 동그라미 색 (Tailwind 클래스) */
export const MATE_TONE_CLASS: Record<Mate["tone"], string> = {
  sky: "bg-brand-100 text-brand-800",
  gold: "bg-gold-100 text-gold-800",
  navy: "bg-brand-900 text-white",
};
