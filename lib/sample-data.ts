import type { Chapter, Item, Theme } from "./content";

// Step 2 샘플 데이터. 나중의 Supabase 표(themes, chapters, items)와 같은 모양이다.
//
// 선교 테마
//   - 문장·뜻·한글 발음은 jlpt-n2-game의 교회 선교 자료(300문장, 5분 스피치, mission.js)를
//     그대로 썼다 (2026-11-19 관리자가 사용을 허락함).
//   - 이 교회는 토요일(안식일)에 예배한다. 일요일 예배 표현은 쓰지 않는다.
//   - 교리 문장은 "우리 교회 성경진리"(ai_locked) 챕터에만 넣는다. 그 챕터는 관리자가 채운다.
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
  { id: "mission-evangelism", theme_id: "mission", title: "전도와 첫 만남", description: "처음 만난 분께 말을 걸 때 쓰는 말", sort_order: 1, ai_locked: false },
  { id: "mission-worship", theme_id: "mission", title: "예배와 기도", description: "함께 예배하고 기도할 때 쓰는 말", sort_order: 2, ai_locked: false },
  // 관리자가 넣은 문장만 쓰는 챕터. Step 2에서는 비워 둔다.
  { id: "mission-truth", theme_id: "mission", title: "우리 교회 성경진리", description: "관리자가 넣은 문장만 쓰는 챕터", sort_order: 9, ai_locked: true },
];

const CLAUDE_DRAFT = "Claude 초안";
const SRC_300_LV1 = "jlpt-n2-game · 300문장 LV1 인사";
const SRC_300_PRAYER = "jlpt-n2-game · 300문장";
const SRC_SPEECH_INTRO = "jlpt-n2-game · 5분 스피치 전도 시작 멘트 (원문은 히라가나)";
const SRC_MISSION_JS = "jlpt-n2-game · mission.js 인사 문장";
const SRC_VOCAB = "jlpt-n2-game · mission-vocab.js";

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

  /* ---------------- 선교 일본어 · 전도와 첫 만남 (jlpt-n2-game 자료) ---------------- */
  word("mission-evangelism", 1, "嬉しい", "うれしい", "우레시이", "기쁘다", SRC_VOCAB),
  word("mission-evangelism", 2, "韓国", "かんこく", "캉코쿠", "한국", SRC_VOCAB),
  word("mission-evangelism", 3, "聞く", "きく", "키쿠", "듣다 · 묻다", SRC_VOCAB),
  word("mission-evangelism", 4, "時間", "じかん", "지칸", "시간", SRC_VOCAB),
  word("mission-evangelism", 5, "教会", "きょうかい", "쿄-카이", "교회", SRC_VOCAB),
  sentence("mission-evangelism", 1, "こんにちは。お会いできて嬉しいです。", "こんにちは。おあいできてうれしいです。", "곤니치와. 오아이데키테 우레시이데스.", "안녕하세요. 만나서 반갑습니다.", SRC_300_LV1),
  sentence("mission-evangelism", 2, "わたしは韓国から来ました。", "わたしはかんこくからきました。", "와타시와 캉코쿠카라 키마시타", "저는 한국에서 왔습니다.", SRC_SPEECH_INTRO),
  sentence("mission-evangelism", 3, "すみません。ちょっとお聞きしてもいいですか?", "すみません。ちょっとおききしてもいいですか?", "스미마셍. 춋토 오키키시테모 이이데스카?", "실례합니다. 뭐 좀 여쭤봐도 될까요?", SRC_300_LV1),
  sentence("mission-evangelism", 4, "ちょっとお時間ありますか?", "ちょっとおじかんありますか?", "춋토 오지칸 아리마스카?", "시간 좀 내실 수 있어요?", SRC_300_LV1),
  sentence("mission-evangelism", 5, "教会に通っていますか?", "きょうかいにかよっていますか?", "쿄카이니 카욧테이마스카?", "교회를 다니시나요?", SRC_300_LV1),

  /* ---------------- 선교 일본어 · 예배와 기도 (jlpt-n2-game 자료) ---------------- */
  word("mission-worship", 1, "土曜日", "どようび", "도요-비", "토요일", SRC_VOCAB),
  word("mission-worship", 2, "一緒に", "いっしょに", "잇쇼니", "함께", SRC_VOCAB),
  word("mission-worship", 3, "礼拝", "れいはい", "레이하이", "예배", SRC_VOCAB),
  word("mission-worship", 4, "祈る", "いのる", "이노루", "기도하다", SRC_VOCAB),
  word("mission-worship", 5, "賛美", "さんび", "산비", "찬양", SRC_VOCAB),
  sentence("mission-worship", 1, "今度の土曜日、一緒に礼拝に行きませんか。", "こんどのどようび、いっしょにれいはいにいきませんか。", "콘도노 도요-비, 잇쇼니 레이하이니 이키마셍카", "이번 토요일에 같이 예배에 가지 않겠습니까?", SRC_MISSION_JS),
  sentence("mission-worship", 2, "一緒に祈りましょう。", "いっしょにいのりましょう。", "잇쇼니 이노리마쇼-", "함께 기도합시다", SRC_MISSION_JS),
  sentence("mission-worship", 3, "お祈りしてもいいですか。", "おいのりしてもいいですか。", "오이노리시테모 이이데스카", "기도해 드려도 될까요?", SRC_MISSION_JS),
  sentence("mission-worship", 4, "いつもあなたの為にお祈りしますね。", "いつもあなたのためにおいのりしますね。", "이츠모 아나타노 타메니 오이노리시마스네.", "항상 당신을 위해 기도할게요.", SRC_300_PRAYER),
  sentence("mission-worship", 5, "賛美しましょう。", "さんびしましょう。", "산비시마쇼-", "찬양합시다", "jlpt-n2-game · mission.js 단어 예문 (뜻·발음은 Claude)"),
];
