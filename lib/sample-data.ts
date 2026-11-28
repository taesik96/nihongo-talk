import type { Chapter, Item, Scenario, Theme } from "./content";

// Step 2 샘플 데이터. 나중의 Supabase 표(themes, chapters, items)와 같은 모양이다.
//
// 선교 테마
//   - 문장·뜻·한글 발음은 jlpt-n2-game의 교회 선교 자료(300문장, 5분 스피치, mission.js)를
//     그대로 썼다 (2026-11-19 관리자가 사용을 허락함).
//   - 이 교회는 토요일(안식일)에 예배한다. 일요일 예배 표현은 쓰지 않는다.
//   - 교리 문장은 잠금(ai_locked) 챕터에만 넣는다. 잠금 챕터에서 AI는 교리 내용을 이 문장으로만 말한다.
//   - Step 4(2026-11-22): 관리자가 정한 상황극 7개에 맞춰 선교 챕터를 7개로 나눴다.
//     문장 한글 발음은 자료에 사람이 적은 것을 쓰고, 문장과 맞지 않는 곳만 고쳤다 (source에 적어 둠).
// 생활·비즈니스 테마: Claude 초안이다. 관리자가 화면에서 보고 고친다.
// 단어 한글 발음: jlpt-n2-game의 변환 규칙(src/engine/romaji.js)으로 만든 값이다.

export const THEMES: Theme[] = [
  { id: "life", title: "생활 일본어", description: "일상에서 바로 쓰는 회화", sort_order: 1 },
  { id: "business", title: "비즈니스 일본어", description: "회사와 업무에서 쓰는 회화", sort_order: 2 },
  { id: "mission", title: "선교 일본어", description: "전도와 예배, 교회 생활 회화", sort_order: 3 },
];

export const CHAPTERS: Chapter[] = [
  { id: "life-greetings", theme_id: "life", title: "인사와 자기소개", description: "처음 만났을 때 쓰는 말", sort_order: 1, ai_locked: false },
  { id: "life-shopping", theme_id: "life", title: "식당과 가게", description: "주문하고 계산할 때 쓰는 말", sort_order: 2, ai_locked: false },
  { id: "business-greetings", theme_id: "business", title: "회사 인사와 자기소개", description: "회사에서 처음 인사할 때 쓰는 말", sort_order: 1, ai_locked: false },
  { id: "business-phone", theme_id: "business", title: "전화와 약속", description: "전화를 받고 약속을 잡을 때 쓰는 말", sort_order: 2, ai_locked: false },
  { id: "mission-evangelism", theme_id: "mission", title: "첫 만남과 발표 부탁", description: "자기소개를 하고 성경 발표를 들어 달라고 부탁해요", sort_order: 1, ai_locked: false },
  { id: "mission-passover", theme_id: "mission", title: "유월절 이야기", description: "발표가 어땠는지 묻고 유월절을 함께 지키자고 해요", sort_order: 2, ai_locked: true },
  { id: "mission-walk", theme_id: "mission", title: "교회 가는 길", description: "교회로 걸어가며 일상 이야기를 나눠요", sort_order: 3, ai_locked: false },
  { id: "mission-baptism", theme_id: "mission", title: "침례 권면", description: "침례를 받아 보자고 권해요", sort_order: 4, ai_locked: true },
  { id: "mission-cafe", theme_id: "mission", title: "카페에서", description: "함께 간 분께 음료를 권하고 주문해요", sort_order: 5, ai_locked: false },
  { id: "mission-contact", theme_id: "mission", title: "연락처 교환과 약속", description: "오늘 못 가는 분과 라인을 교환하고 약속을 잡아요", sort_order: 6, ai_locked: false },
  { id: "mission-worship", theme_id: "mission", title: "예배와 기도 설명", description: "토요일 예배와 기도를 소개해요", sort_order: 7, ai_locked: true },
  // 관리자가 넣은 문장만 쓰는 챕터. 아직 비워 둔다.
  { id: "mission-truth", theme_id: "mission", title: "우리 교회 성경진리", description: "관리자가 넣은 문장만 쓰는 챕터", sort_order: 9, ai_locked: true },
];

const CLAUDE_DRAFT = "Claude 초안";
const SRC_300_PRAYER = "jlpt-n2-game · 300문장";
const SRC_SPEECH_INTRO = "jlpt-n2-game · 5분 스피치 전도 시작 멘트 (원문은 히라가나)";
const SRC_MISSION_JS = "jlpt-n2-game · mission.js 인사 문장";
const SRC_VOCAB = "jlpt-n2-game · mission-vocab.js";
const SRC_SPEECH = "jlpt-n2-game · 5분 스피치 (원문은 히라가나)";
const SRC_SPEECH_KANJI = "jlpt-n2-game · 5분 스피치";
const src300 = (part: string) => `jlpt-n2-game · 300문장 ${part}`;
/** 자료의 한글 발음이 문장과 맞지 않아 한 곳을 고친 카드 */
const fixedPron = (from: string, what: string) => `${from} · 한글 발음 고침: ${what}`;

/** 단어 카드 (순서 1~5) */
function word(
  chapter_id: string,
  n: number,
  ja: string,
  reading: string,
  pron_ko: string,
  meaning_ko: string,
  source: string | null,
): Item {
  return { id: `${chapter_id}-w${n}`, chapter_id, kind: "word", ja, reading, pron_ko, meaning_ko, sort_order: n, source };
}

/** 문장 카드 (순서 6~10, 단어 다음에 나온다) */
function sentence(
  chapter_id: string,
  n: number,
  ja: string,
  reading: string,
  pron_ko: string,
  meaning_ko: string,
  source: string | null,
): Item {
  return { id: `${chapter_id}-s${n}`, chapter_id, kind: "sentence", ja, reading, pron_ko, meaning_ko, sort_order: 5 + n, source };
}

export const ITEMS: Item[] = [
  /* ---------------- 생활 일본어 · 인사와 자기소개 (Claude 초안) ---------------- */
  word("life-greetings", 1, "名前", "なまえ", "나마에", "이름", CLAUDE_DRAFT),
  word("life-greetings", 2, "韓国人", "かんこくじん", "캉코쿠진", "한국 사람", CLAUDE_DRAFT),
  word("life-greetings", 3, "日本語", "にほんご", "니홍고", "일본어", CLAUDE_DRAFT),
  word("life-greetings", 4, "少し", "すこし", "스코시", "조금", CLAUDE_DRAFT),
  word("life-greetings", 5, "よろしく", "よろしく", "요로시쿠", "잘 부탁해요 (인사말)", CLAUDE_DRAFT),
  sentence("life-greetings", 1, "はじめまして。", "はじめまして。", "하지메마시테.", "처음 뵙겠습니다.", CLAUDE_DRAFT),
  sentence("life-greetings", 2, "お名前は何ですか。", "おなまえはなんですか。", "오나마에와 난데스카.", "이름이 뭐예요?", CLAUDE_DRAFT),
  sentence("life-greetings", 3, "わたしは韓国人です。", "わたしはかんこくじんです。", "와타시와 캉코쿠진데스.", "저는 한국 사람이에요.", CLAUDE_DRAFT),
  sentence("life-greetings", 4, "日本語を少し話します。", "にほんごをすこしはなします。", "니홍고오 스코시 하나시마스.", "일본어를 조금 해요.", CLAUDE_DRAFT),
  sentence("life-greetings", 5, "よろしくお願いします。", "よろしくおねがいします。", "요로시쿠 오네가이시마스.", "잘 부탁드립니다.", CLAUDE_DRAFT),

  /* ---------------- 생활 일본어 · 식당과 가게 (Claude 초안) ---------------- */
  word("life-shopping", 1, "これ", "これ", "코레", "이것", CLAUDE_DRAFT),
  word("life-shopping", 2, "水", "みず", "미즈", "물", CLAUDE_DRAFT),
  word("life-shopping", 3, "いくら", "いくら", "이쿠라", "얼마", CLAUDE_DRAFT),
  word("life-shopping", 4, "カード", "カード", "카-도", "카드", CLAUDE_DRAFT),
  word("life-shopping", 5, "お会計", "おかいけい", "오카이케이", "계산 (식당·가게에서)", CLAUDE_DRAFT),
  sentence("life-shopping", 1, "これをください。", "これをください。", "코레오 쿠다사이.", "이것을 주세요.", CLAUDE_DRAFT),
  sentence("life-shopping", 2, "お水をください。", "おみずをください。", "오미즈오 쿠다사이.", "물 좀 주세요.", CLAUDE_DRAFT),
  sentence("life-shopping", 3, "これはいくらですか。", "これはいくらですか。", "코레와 이쿠라데스카.", "이것은 얼마예요?", CLAUDE_DRAFT),
  sentence("life-shopping", 4, "カードでお願いします。", "カードでおねがいします。", "카-도데 오네가이시마스.", "카드로 할게요.", CLAUDE_DRAFT),
  sentence("life-shopping", 5, "お会計をお願いします。", "おかいけいをおねがいします。", "오카이케이오 오네가이시마스.", "계산해 주세요.", CLAUDE_DRAFT),

  /* ---------------- 비즈니스 일본어 · 회사 인사와 자기소개 (Claude 초안) ---------------- */
  word("business-greetings", 1, "来る", "くる", "쿠루", "오다", CLAUDE_DRAFT),
  word("business-greetings", 2, "申す", "もうす", "모-스", "말씀드리다 (자기를 낮춰 말할 때)", CLAUDE_DRAFT),
  word("business-greetings", 3, "名刺", "めいし", "메이시", "명함", CLAUDE_DRAFT),
  word("business-greetings", 4, "営業", "えいぎょう", "에이교-", "영업", CLAUDE_DRAFT),
  word("business-greetings", 5, "担当", "たんとう", "탄토-", "담당", CLAUDE_DRAFT),
  sentence("business-greetings", 1, "おはようございます。", "おはようございます。", "오하요- 고자이마스.", "안녕하세요. (아침 인사)", CLAUDE_DRAFT),
  sentence("business-greetings", 2, "お疲れさまです。", "おつかれさまです。", "오츠카레사마데스.", "수고 많으십니다.", CLAUDE_DRAFT),
  sentence("business-greetings", 3, "韓国から来たキムと申します。", "かんこくからきたキムともうします。", "캉코쿠카라 키타 키무토 모-시마스.", "한국에서 온 김이라고 합니다.", CLAUDE_DRAFT),
  sentence("business-greetings", 4, "こちらが名刺です。", "こちらがめいしです。", "코치라가 메이시데스.", "이것이 제 명함입니다.", CLAUDE_DRAFT),
  sentence("business-greetings", 5, "営業を担当しています。", "えいぎょうをたんとうしています。", "에이교-오 탄토-시테 이마스.", "영업을 담당하고 있습니다.", CLAUDE_DRAFT),

  /* ---------------- 비즈니스 일본어 · 전화와 약속 (Claude 초안) ---------------- */
  word("business-phone", 1, "明日", "あした", "아시타", "내일", CLAUDE_DRAFT),
  word("business-phone", 2, "会議", "かいぎ", "카이기", "회의", CLAUDE_DRAFT),
  word("business-phone", 3, "三時", "さんじ", "산지", "세 시", CLAUDE_DRAFT),
  word("business-phone", 4, "都合", "つごう", "츠고-", "사정, 형편 (시간이 괜찮은지)", CLAUDE_DRAFT),
  word("business-phone", 5, "電話", "でんわ", "덴와", "전화", CLAUDE_DRAFT),
  sentence("business-phone", 1, "もしもし、キムです。", "もしもし、キムです。", "모시모시, 키무데스.", "여보세요, 김입니다.", CLAUDE_DRAFT),
  sentence("business-phone", 2, "明日、会議があります。", "あした、かいぎがあります。", "아시타, 카이기가 아리마스.", "내일 회의가 있습니다.", CLAUDE_DRAFT),
  sentence("business-phone", 3, "三時はご都合いかがですか。", "さんじはごつごういかがですか。", "산지와 고츠고- 이카가데스카.", "세 시는 괜찮으십니까?", CLAUDE_DRAFT),
  sentence("business-phone", 4, "少々お待ちください。", "しょうしょうおまちください。", "쇼-쇼- 오마치 쿠다사이.", "잠시만 기다려 주세요.", CLAUDE_DRAFT),
  sentence("business-phone", 5, "また電話します。", "またでんわします。", "마타 덴와시마스.", "다시 전화하겠습니다.", CLAUDE_DRAFT),

  /* ---------------- 선교 ① 첫 만남과 발표 부탁 ---------------- */
  word("mission-evangelism", 1, "韓国", "かんこく", "캉코쿠", "한국", SRC_VOCAB),
  word("mission-evangelism", 2, "日本語", "にほんご", "니홍고", "일본어", SRC_VOCAB),
  word("mission-evangelism", 3, "発表", "はっぴょう", "핫표-", "발표", SRC_VOCAB),
  word("mission-evangelism", 4, "聖書", "せいしょ", "세이쇼", "성경", SRC_VOCAB),
  word("mission-evangelism", 5, "大丈夫", "だいじょうぶ", "다이조-부", "괜찮다", SRC_VOCAB),
  sentence("mission-evangelism", 1, "わたしは韓国から来ました。", "わたしはかんこくからきました。", "와타시와 캉코쿠카라 키마시타", "저는 한국에서 왔습니다.", SRC_SPEECH_INTRO),
  sentence("mission-evangelism", 2, "今、日本語の勉強をしています。", "いま、にほんごのべんきょうをしています。", "이마 니혼고노 벤쿄오 오 시테이마스", "지금 일본어 공부를 하고 있습니다.", SRC_SPEECH),
  sentence("mission-evangelism", 3, "聖書に関する日本語の発表を一つ聞いてください。", "せいしょにかんするにほんごのはっぴょうをひとつきいてください。", "쎄에쇼니 칸스루 니혼고노 핟표오 오 히토츠 키이테 쿠다사이", "성경에 관한 일본어 발표를 하나 들어주세요.", fixedPron(SRC_SPEECH, "구다사이 → 쿠다사이")),
  sentence("mission-evangelism", 4, "五分ぐらいかかります。大丈夫ですか?", "ごふんぐらいかかります。だいじょうぶですか?", "고훈 구라이 카카리마스. 다이죠오부 데스카?", "5분 정도 걸립니다. 괜찮으세요?", fixedPron(SRC_SPEECH, "가카리마스 → 카카리마스")),
  sentence("mission-evangelism", 5, "また今度お願いします。", "またこんどおねがいします。", "마타 콘도 오네가이 시마스", "다음에 부탁드립니다.", SRC_SPEECH),

  /* ---------------- 선교 ② 유월절 이야기 (잠금) ---------------- */
  word("mission-passover", 1, "内容", "ないよう", "나이요-", "내용", SRC_VOCAB),
  word("mission-passover", 2, "過越祭", "すぎこしさい", "스기코시사이", "유월절", SRC_VOCAB),
  word("mission-passover", 3, "重要", "じゅうよう", "주-요-", "중요", SRC_VOCAB),
  word("mission-passover", 4, "守る", "まもる", "마모루", "지키다", SRC_VOCAB),
  word("mission-passover", 5, "教会", "きょうかい", "쿄-카이", "교회", SRC_VOCAB),
  sentence("mission-passover", 1, "発表の内容はどうでしたか?", "はっぴょうのないようはどうでしたか?", "핟표오노 나이요오와 도오데시타카?", "발표의 내용은 어땠나요?", SRC_SPEECH),
  sentence("mission-passover", 2, "過越祭についてはどう思われましたか?", "すぎこしさいについてはどうおもわれましたか?", "스기코시사이니 츠이테와 도오 오모와레 마시타카?", "유월절에 대해서는 어떻게 생각하시나요?", SRC_SPEECH),
  sentence("mission-passover", 3, "とっても大事な内容なので、この過越祭を伝えるために日本に来ました。", "とってもだいじなないようなので、このすぎこしさいをつたえるためににほんにきました。", "톳떼모 다이지나 나이요오 나노데, 코노 스기코시사이오 츠타에루 타메니 니혼니 키마시타", "너무 소중한 내용이라 이 유월절을 전하러 일본에 왔습니다.", fixedPron(SRC_SPEECH, "고노 → 코노, 츠타에르 → 츠타에루, 기마시타 → 키마시타")),
  sentence("mission-passover", 4, "過越祭はとっても重要です。今日ぜひ守ってみてください。", "すぎこしさいはとってもじゅうようです。きょうぜひまもってみてください。", "스기코시사이와 톳떼모 주우요오데스. 쿄오 제히 마못테 미테쿠다사이", "유월절은 너무 중요한 거라 오늘 꼭 지켜보셨으면 좋겠습니다.", fixedPron(SRC_SPEECH_KANJI, "미테구다사이 → 미테쿠다사이")),
  sentence("mission-passover", 5, "一緒に教会に行って、過越祭をぜひ守ってほしいです。", "いっしょにきょうかいにいって、すぎこしさいをぜひまもってほしいです。", "잇쇼니 쿄오카이니 잇떼, 스기코시사이오 제히 마못테 호시이데스", "같이 교회에 가서 유월절을 꼭 지키셨으면 좋겠습니다.", `${SRC_SPEECH} · 가운데 '하나님의 특별한 선물인'을 줄임`),

  /* ---------------- 선교 ③ 교회 가는 길 ---------------- */
  word("mission-walk", 1, "天気", "てんき", "텡키", "날씨", SRC_VOCAB),
  word("mission-walk", 2, "家族", "かぞく", "카조쿠", "가족", SRC_VOCAB),
  word("mission-walk", 3, "好き", "すき", "스키", "좋아함", SRC_VOCAB),
  word("mission-walk", 4, "料理", "りょうり", "료-리", "요리", SRC_VOCAB),
  word("mission-walk", 5, "近く", "ちかく", "치카쿠", "근처", SRC_VOCAB),
  sentence("mission-walk", 1, "今日はいい天気ですね!", "きょうはいいてんきですね!", "쿄오와 이이 텐키데스네!", "오늘 좋은 날이네요!", src300("LV7 날씨")),
  sentence("mission-walk", 2, "ご家族と一緒にお住まいですか?", "ごかぞくといっしょにおすまいですか?", "고카조쿠토 잇쇼니 오스마이데스카?", "가족과 다 같이 사나요?", src300("LV6 분위기 전환")),
  sentence("mission-walk", 3, "韓国はお好きですか?", "かんこくはおすきですか?", "캉코쿠와 오스키데스카?", "한국 좋아하신가요?", SRC_SPEECH),
  sentence("mission-walk", 4, "韓国料理を食べたことがありますか?", "かんこくりょうりをたべたことがありますか?", "캉코쿠 료오리오 타베타 코토가 아리마스카?", "한국 음식은 먹어본 적 있나요?", src300("LV22 식사")),
  sentence("mission-walk", 5, "わたしたちの教会がここからタクシーで10分ぐらいのところにあります。", "わたしたちのきょうかいがここからタクシーでじっぷんぐらいのところにあります。", "와타시타치노 쿄카이가 코코카라 탁시이데 짓푼구라이노 토코로니 아리마스.", "저희 교회가 여기에서 택시로 10분 거리에 있어요.", src300("LV17 교회 소개")),

  /* ---------------- 선교 ④ 침례 권면 (잠금) ---------------- */
  word("mission-baptism", 1, "バプテスマ", "バプテスマ", "바푸테스마", "침례", SRC_VOCAB),
  word("mission-baptism", 2, "水", "みず", "미즈", "물", SRC_VOCAB),
  word("mission-baptism", 3, "受ける", "うける", "우케루", "받다", SRC_VOCAB),
  word("mission-baptism", 4, "約束", "やくそく", "야쿠소쿠", "약속", SRC_VOCAB),
  word("mission-baptism", 5, "方法", "ほうほう", "호-호-", "방법", SRC_VOCAB),
  sentence("mission-baptism", 1, "過越祭を守るためにはバプテスマを受けなければなりません。", "すぎこしさいをまもるためにはバプテスマをうけなければなりません。", "스기코시사이오 마모루 타메니와 바프테스마오 우케나케레바 나리마셍", "유월절을 지키기 위해서는 침례를 받아야 합니다.", fixedPron(SRC_SPEECH_KANJI, "'(신레이)'를 뺌")),
  sentence("mission-baptism", 2, "バプテスマは水で受けます。", "バプテスマはみずでうけます。", "바프테스마와 미즈데 우케마스", "침례는 물로 받습니다.", SRC_SPEECH_KANJI),
  sentence("mission-baptism", 3, "バプテスマは救いを下さる神様の尊い約束です。", "バプテスマはすくいをくださるかみさまのとうといやくそくです。", "바프테스마와 스쿠이오 쿠다사루 카미사마노 토오토이 야크소쿠 데스", "침례는 구원주시는 하나님의 귀한 약속입니다.", SRC_SPEECH_KANJI),
  sentence("mission-baptism", 4, "10分ぐらいしかかかりません。", "じゅっぷんぐらいしかかかりません。", "쥽푼그라이 시카 카카리마셍", "10분밖에 안 걸립니다.", SRC_SPEECH_KANJI),
  sentence("mission-baptism", 5, "教会に行ってバプテスマを受けてみませんか?", "きょうかいにいってバプテスマをうけてみませんか?", "쿄오카이니 잇떼 바프테스마오 우케테 미마셍카?", "교회에 가서 침례를 받아보시겠어요?", SRC_SPEECH_KANJI),

  /* ---------------- 선교 ⑤ 카페에서 ---------------- */
  word("mission-cafe", 1, "お茶", "おちゃ", "오차", "차", SRC_VOCAB),
  word("mission-cafe", 2, "コーヒー", "コーヒー", "코-히-", "커피", SRC_VOCAB),
  word("mission-cafe", 3, "ミルク", "ミルク", "미루쿠", "우유", SRC_VOCAB),
  word("mission-cafe", 4, "砂糖", "さとう", "사토-", "설탕", SRC_VOCAB),
  word("mission-cafe", 5, "飲み物", "のみもの", "노미모노", "마실 것", CLAUDE_DRAFT),
  sentence("mission-cafe", 1, "何か飲み物をさしあげましょうか?", "なにかのみものをさしあげましょうか?", "나니카 노미모노오 사시아게마쇼오카?", "뭐 마실 것 좀 드릴까요?", src300("LV12 호별하기")),
  sentence("mission-cafe", 2, "お茶とコーヒーどちらにされますか?", "おちゃとコーヒーどちらにされますか?", "오챠토 코오히이 도치라니 사레마스카?", "녹차와 커피 중 어떤 것을 드시겠어요?", src300("LV22 티타임")),
  sentence("mission-cafe", 3, "コーヒーにミルクと砂糖は入れますか?", "コーヒーにミルクとさとうはいれますか?", "코오히이니 미루쿠토 사토오와 이레마스카?", "커피에 우유와 설탕을 넣을까요?", src300("LV22 티타임")),
  sentence("mission-cafe", 4, "お勧めの料理は何ですか?", "おすすめのりょうりはなんですか?", "오스스메노 료오리와 난데스카?", "추천해 주고 싶은 음식은 무엇입니까?", src300("LV22 식사")),
  sentence("mission-cafe", 5, "お味はいかがですか?", "おあじはいかがですか?", "오아지와 이카가데스카?", "맛이 어때요?", src300("LV22 식사")),

  /* ---------------- 선교 ⑥ 연락처 교환과 약속 ---------------- */
  word("mission-contact", 1, "ライン", "ライン", "라인", "라인 (메신저)", SRC_VOCAB),
  word("mission-contact", 2, "交換", "こうかん", "코-칸", "교환", CLAUDE_DRAFT),
  word("mission-contact", 3, "時間", "じかん", "지칸", "시간", SRC_VOCAB),
  word("mission-contact", 4, "連絡", "れんらく", "렌라쿠", "연락", SRC_VOCAB),
  word("mission-contact", 5, "待ち合わせ", "まちあわせ", "마치아와세", "만나기로 한 약속", CLAUDE_DRAFT),
  sentence("mission-contact", 1, "今じゃなくても大丈夫です。", "いまじゃなくてもだいじょうぶです。", "이마쟈 나쿠테모 다이죠오부 데스", "지금이 아니어도 괜찮아요.", SRC_SPEECH),
  sentence("mission-contact", 2, "ライン交換しませんか?", "ラインこうかんしませんか?", "라인 코오칸 시마셍카?", "라인 교환 하실래요?", SRC_SPEECH),
  sentence("mission-contact", 3, "いつお時間ありますか?", "いつおじかんありますか?", "이츠 오지캉 아리마스카?", "언제 시간 되세요?", SRC_SPEECH),
  sentence("mission-contact", 4, "待ち合わせ場所はどこにしましょうか?", "まちあわせばしょはどこにしましょうか?", "마치아와세 바쇼와 도코니 시마쇼오카?", "약속 장소는 어디로 할까요?", SRC_SPEECH),
  sentence("mission-contact", 5, "行く前に連絡します。", "いくまえにれんらくします。", "이쿠 마에니 렌라쿠시마스.", "출발 전에 연락을 드릴게요.", src300("LV15 약속하기")),

  /* ---------------- 선교 ⑦ 예배와 기도 설명 (잠금) ---------------- */
  word("mission-worship", 1, "土曜日", "どようび", "도요-비", "토요일", SRC_VOCAB),
  word("mission-worship", 2, "安息日", "あんそくび", "안소쿠비", "안식일", SRC_VOCAB),
  word("mission-worship", 3, "礼拝", "れいはい", "레이하이", "예배", SRC_VOCAB),
  word("mission-worship", 4, "祈る", "いのる", "이노루", "기도하다", SRC_VOCAB),
  word("mission-worship", 5, "賛美", "さんび", "산비", "찬양", SRC_VOCAB),
  sentence("mission-worship", 1, "神様の教会は安息日を守ります。", "かみさまのきょうかいはあんそくびをまもります。", "카미사마노 쿄카이와 안소쿠비오 마모리마스.", "하나님의 교회는 안식일을 지킵니다.", fixedPron(src300("LV17 교회 소개"), "쿄카이는 → 쿄카이와")),
  sentence("mission-worship", 2, "七日目の日は土曜日です。", "なのかめのひはどようびです。", "나노카메노 히와 도요오비데스.", "일곱째 날은 토요일입니다.", src300("LV18 안식일")),
  sentence("mission-worship", 3, "今度の土曜日、一緒に礼拝に行きませんか。", "こんどのどようび、いっしょにれいはいにいきませんか。", "콘도노 도요-비, 잇쇼니 레이하이니 이키마셍카", "이번 토요일에 같이 예배에 가지 않겠습니까?", SRC_MISSION_JS),
  sentence("mission-worship", 4, "一緒に祈りましょう。", "いっしょにいのりましょう。", "잇쇼니 이노리마쇼-", "함께 기도합시다", SRC_MISSION_JS),
  sentence("mission-worship", 5, "いつもあなたの為にお祈りしますね。", "いつもあなたのためにおいのりしますね。", "이츠모 아나타노 타메니 오이노리시마스네.", "항상 당신을 위해 기도할게요.", SRC_300_PRAYER),
];

/* ---------------- 상황극 (scenarios 표) ----------------
   setting은 AI에게 보내는 설명이라 짧게 쓴다 (튜터 입력은 300자까지).
   선교 상황극은 관리자가 정한 7가지다 (2026-11-22). 생활·비즈니스는 Claude 초안이다. */

function scenario(s: Omit<Scenario, "id">): Scenario {
  return { id: `${s.chapter_id}-talk`, ...s };
}

export const SCENARIOS: Scenario[] = [
  scenario({
    chapter_id: "life-greetings",
    description_ko: "모임에서 처음 만난 일본인과 인사하고 자기소개를 해요.",
    learner_role: "한국에서 온 사람",
    ai_role: "모임에서 처음 만난 일본인",
    setting: "모임에서 처음 만난 사람끼리 인사하고 이름, 나라, 일본어 실력을 묻는다.",
    first_speaker: "ai",
    opening_item_id: null,
    reactions: null,
    goal: "서로 이름과 나라를 알고 「よろしくお願いします」를 주고받으면 끝.",
    steps: [
      "상대가 はじめまして로 인사하고 이름을 묻는다.",
      "학습자가 이름을 말하면 상대도 자기 이름을 말하고, 어느 나라 사람인지 묻는다.",
      "학습자가 한국 사람이라고 하면 상대가 반응하고, 일본어를 하는지 묻는다.",
      "학습자가 답하면 상대가 격려하고, 서로 よろしくお願いします로 인사한다.",
    ],
  }),
  scenario({
    chapter_id: "life-shopping",
    description_ko: "식당에서 주문하고 계산해요.",
    learner_role: "손님",
    ai_role: "식당 점원",
    setting: "식당에서 점원이 손님을 맞고 주문, 물, 계산을 묻는다.",
    first_speaker: "ai",
    opening_item_id: null,
    reactions: null,
    goal: "손님이 계산을 마치고 점원이 감사 인사를 하면 끝.",
    steps: [
      "점원이 いらっしゃいませ로 맞고 주문을 묻는다.",
      "손님이 메뉴를 고르면 점원이 확인하고, 물 같은 부탁에 답한다.",
      "손님이 값을 묻거나 계산을 부탁하면 점원이 금액을 말하고 결제 방법을 묻는다.",
      "결제가 끝나면 점원이 ありがとうございました로 인사한다.",
    ],
  }),
  scenario({
    chapter_id: "business-greetings",
    description_ko: "일본 회사에 처음 출근해서 동료와 인사해요.",
    learner_role: "새로 온 직원 김",
    ai_role: "일본 회사 동료",
    setting: "일본 회사 첫 출근 날. 동료가 새 직원에게 인사하고 출신, 담당 업무, 명함을 묻는다.",
    first_speaker: "ai",
    opening_item_id: null,
    reactions: null,
    goal: "자기소개와 명함 교환을 마치고 よろしくお願いします로 인사하면 끝.",
    steps: [
      "동료가 아침 인사를 하고 새로 온 사람인지 묻는다.",
      "새 직원이 자기소개를 하면 동료도 이름을 말하고 반응한다.",
      "동료가 맡은 일을 묻는다.",
      "명함을 주고받고 서로 よろしくお願いします로 인사한다.",
    ],
  }),
  scenario({
    chapter_id: "business-phone",
    description_ko: "거래처와 전화로 회의 약속을 잡아요.",
    learner_role: "약속을 잡는 직원 김",
    ai_role: "거래처 담당자",
    setting: "거래처 담당자가 전화를 받고, 직원과 내일 회의 시간을 정한다.",
    first_speaker: "ai",
    opening_item_id: null,
    reactions: null,
    goal: "내일 회의 시간이 정해지고 서로 끝인사를 하면 끝.",
    steps: [
      "담당자가 회사 이름을 말하며 전화를 받는다.",
      "직원이 이름을 말하고 내일 회의 이야기를 하면 담당자가 용건을 확인한다.",
      "직원이 시간을 제안하면 담당자가 괜찮다고 하거나 다른 시간을 말한다.",
      "시간이 정해지면 담당자가 내용을 확인하고 끝인사를 한다.",
    ],
  }),
  scenario({
    chapter_id: "mission-evangelism",
    description_ko: "길에서 처음 만난 일본인에게 자기소개를 하고, 성경에 관한 짧은 발표를 들어 달라고 부탁해요.",
    learner_role: "한국에서 온 교회 성도",
    ai_role: "길에서 처음 만난 일본인",
    setting: "길에서 한국인 성도가 일본인에게 말을 건다. 성도는 자기소개를 하고 성경에 관한 5분 정도의 일본어 발표를 들어 달라고 부탁한다.",
    first_speaker: "user",
    opening_item_id: "mission-evangelism-s1",
    reactions: {
      accept: "상대는 망설이거나 궁금한 것을 물을 수는 있지만, 결국 발표를 들어 주겠다고 한다.",
      refuse: "상대는 바쁘거나 관심이 없다며 공손하게 거절한다.",
    },
    goal: "수락이면 상대가 발표를 들어 주겠다고 하면 끝. 거절이면 학습자가 「また今度お願いします」 같은 말을 하고 상대가 끝인사를 하면 끝.",
    steps: [
      "학습자가 말을 걸고 한국에서 왔다고 하면, 상대는 반응하고 짧게 묻는다 (무슨 일인지, 여행인지 등).",
      "학습자가 일본어를 공부한다고 하면, 상대는 칭찬하거나 반응한다.",
      "학습자가 발표를 들어 달라고 부탁하면, 상대는 부탁받은 사람으로서 어떤 발표인지나 얼마나 걸리는지 묻는다.",
      "학습자가 성경 발표이고 5분 정도라고 하면, 상대는 정해진 반응대로 들어 줄지 말지 답한다.",
      "거절이면 학습자의 다음 인사를 받고 상대가 끝인사를 한다.",
    ],
  }),
  scenario({
    chapter_id: "mission-passover",
    description_ko: "유월절 발표가 끝났어요. 내용이 어땠는지 묻고, 유월절이 중요해서 한국에서 왔다고 말한 뒤 함께 교회에 가자고 제안해요.",
    learner_role: "유월절 발표를 마친 한국인 성도",
    ai_role: "발표를 들은 일본인",
    setting: "성도의 유월절 발표가 막 끝났다. 성도는 발표가 어땠는지 묻고, 유월절이 중요해서 한국에서 왔다고 말하며, 함께 교회에 가서 유월절을 지키자고 제안한다.",
    first_speaker: "user",
    opening_item_id: "mission-passover-s1",
    reactions: {
      accept: "상대는 유월절에 관심을 보이며 궁금한 것을 묻고, 학습자가 교회에 가자고 하면 함께 가겠다고 한다.",
      refuse: "상대는 오늘은 시간이 없다며 공손하게 거절한다.",
    },
    goal: "상대가 함께 교회에 가겠다고 하거나, 오늘은 어렵다고 공손히 거절하고 끝인사를 하면 끝.",
    steps: [
      "학습자가 발표 내용이 어땠는지 물으면, 상대는 감상을 짧게 말한다.",
      "학습자가 유월절에 대해 어떻게 생각하는지 물으면, 상대는 짧게 답하거나 궁금해한다.",
      "학습자가 유월절을 전하러 일본에 왔다고 하면, 상대는 놀라거나 반응한다.",
      "학습자가 함께 교회에 가자고 하면, 상대는 정해진 반응대로 답하고 끝인사를 한다.",
    ],
  }),
  scenario({
    chapter_id: "mission-walk",
    description_ko: "교회로 함께 걸어가면서 날씨, 가족, 한국 음식 같은 일상 이야기를 나눠요.",
    learner_role: "한국인 성도",
    ai_role: "함께 교회로 걸어가는 일본인",
    setting: "성도와 일본인이 교회로 함께 걸어가며 날씨, 가족, 한국, 음식 같은 일상 이야기를 한다. 교리 이야기는 하지 않는다.",
    first_speaker: "ai",
    opening_item_id: null,
    reactions: null,
    goal: "학습자가 교회가 어디쯤인지 말하고 상대가 반응하면 끝.",
    steps: [
      "상대가 날씨 이야기로 말을 건다.",
      "가족, 한국, 한국 음식 이야기를 하나씩 주고받는다. 상대도 자기 이야기를 조금 한다.",
      "상대가 교회까지 얼마나 걸리는지 묻는다.",
      "학습자가 답하면 상대가 반응하고 대화를 마친다.",
    ],
  }),
  scenario({
    chapter_id: "mission-baptism",
    description_ko: "교회에 온 일본인에게 유월절을 지키려면 침례가 필요하다고 말하고, 침례를 받아 보자고 권해요.",
    learner_role: "한국인 성도",
    ai_role: "교회에 온 일본인",
    setting: "교회에 함께 온 일본인에게 성도가 유월절을 지키려면 침례를 받아야 한다고 말하고, 침례를 받아 보자고 권한다.",
    first_speaker: "user",
    opening_item_id: "mission-baptism-s1",
    reactions: {
      accept: "상대는 침례에 대해 궁금한 것을 묻고, 학습자가 권하면 받아 보겠다고 한다.",
      refuse: "상대는 아직 마음의 준비가 안 됐다며 공손하게 거절한다.",
    },
    goal: "상대가 침례를 받아 보겠다고 하거나, 아직 준비가 안 됐다고 공손히 거절하면 끝.",
    steps: [
      "학습자가 유월절을 지키려면 침례가 필요하다고 하면, 상대는 놀라거나 침례가 무엇인지 묻는다.",
      "학습자가 물로 받는다고 하면, 상대는 얼마나 걸리는지 묻는다.",
      "학습자가 짧게 끝난다고 하고 침례를 권하면, 상대는 정해진 반응대로 답한다.",
    ],
  }),
  scenario({
    chapter_id: "mission-cafe",
    description_ko: "함께 카페에 간 일본인에게 마실 것을 권하고 주문을 도와요.",
    learner_role: "한국인 성도",
    ai_role: "함께 카페에 온 일본인",
    setting: "성도와 일본인이 함께 카페에 왔다. 성도가 마실 것을 권하고 차와 커피, 우유와 설탕, 추천 메뉴, 맛을 묻는다.",
    first_speaker: "user",
    opening_item_id: "mission-cafe-s1",
    reactions: null,
    goal: "상대가 맛에 대해 답하고 고맙다고 하면 끝.",
    steps: [
      "학습자가 마실 것을 권하면 상대가 고맙다고 한다.",
      "학습자가 차와 커피 중 무엇으로 할지 물으면 상대가 하나를 고른다.",
      "커피를 고르면 우유와 설탕 이야기를 한다. 차를 고르면 넘어간다.",
      "학습자가 추천 메뉴를 물으면 상대가 하나 추천한다.",
      "음식이 나왔다고 치고 학습자가 맛을 물으면 상대가 답하고 고맙다고 한다.",
    ],
  }),
  scenario({
    chapter_id: "mission-contact",
    description_ko: "오늘은 교회에 못 간다는 일본인과 라인을 교환하고 다음 약속을 잡아요.",
    learner_role: "한국인 성도",
    ai_role: "오늘은 교회에 갈 수 없는 일본인",
    setting: "일본인이 오늘은 교회에 갈 수 없다고 말한다. 성도는 지금이 아니어도 괜찮다고 하며 라인 교환을 제안하고, 다음에 만날 시간과 장소를 정한다.",
    first_speaker: "ai",
    opening_item_id: null,
    reactions: {
      accept: "상대는 라인 교환과 다음 약속에 응한다.",
      refuse: "상대는 연락처 교환은 곤란하다며 공손하게 거절한다.",
    },
    goal: "수락이면 다음에 만날 시간과 장소가 정해지고 끝인사를 하면 끝. 거절이면 서로 공손히 인사하면 끝.",
    steps: [
      "상대가 오늘은 교회에 갈 수 없다고 미안해한다.",
      "학습자가 지금이 아니어도 괜찮다고 하고 라인 교환을 제안하면, 상대는 정해진 반응대로 답한다.",
      "수락이면 언제 시간이 되는지, 어디서 만날지 정한다.",
      "학습자가 가기 전에 연락하겠다고 하면 상대가 끝인사를 한다. 거절이면 학습자의 인사를 받고 끝인사를 한다.",
    ],
  }),
  scenario({
    chapter_id: "mission-worship",
    description_ko: "예배와 기도가 궁금한 일본인에게 토요일 예배와 기도를 소개해요.",
    learner_role: "한국인 성도",
    ai_role: "예배와 기도가 궁금한 일본인",
    setting: "일본인이 교회의 예배와 기도에 대해 묻는다. 성도는 토요일(안식일)에 예배한다고 설명하고, 함께 예배하고 기도하자고 한다.",
    first_speaker: "ai",
    opening_item_id: null,
    reactions: null,
    goal: "상대가 토요일 예배에 대해 답하고, 학습자가 함께 기도하자고 하거나 기도하겠다고 한 말에 고맙다고 하면 끝.",
    steps: [
      "상대가 이 교회는 언제 예배하는지 묻는다.",
      "학습자가 안식일, 토요일에 예배한다고 하면 상대가 놀라거나 궁금해한다.",
      "학습자가 이번 토요일에 같이 예배에 가자고 하면 상대가 답한다.",
      "학습자가 함께 기도하자고 하거나 기도하겠다고 하면 상대가 고맙다고 한다.",
    ],
  }),
];
