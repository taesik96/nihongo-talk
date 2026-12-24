import type { Chapter, Item, Scenario, Theme } from "./content";

// Step 2 샘플 데이터. 나중의 Supabase 표(themes, chapters, items)와 같은 모양이다.
//
// 선교 테마
//   - 문장·뜻·한글 발음은 jlpt-n2-game의 교회 선교 자료(300문장, 5분 스피치, mission.js)를
//     그대로 썼다 (2026-11-19 관리자가 사용을 허락함).
//   - 이 교회는 토요일(안식일)에 예배한다. 일요일 예배 표현은 쓰지 않는다.
//   - 교리 문장은 잠금(ai_locked) 챕터에만 넣는다. 잠금 챕터에서 AI는 교리 내용을 이 문장으로만 말한다.
//   - Step 4(2026-11-22): 관리자가 정한 상황극 7개에 맞춰 선교 챕터를 7개로 나눴다.
//   - 2026-11-29: 5분 스피치 1~3편과 마무리 멘트를 잠금 챕터 4개로 더했다 (상황극 없음, 배우기·말하기만).
//     문장 한글 발음은 자료에 사람이 적은 것을 쓰고, 문장과 맞지 않는 곳만 고쳤다 (source에 적어 둠).
// 생활·비즈니스 테마: Claude 초안이다. 관리자가 화면에서 보고 고친다.
// 단어 한글 발음: jlpt-n2-game의 변환 규칙(src/engine/romaji.js)으로 만든 값이다.

export const THEMES: Theme[] = [
  { id: "life", title: "생활 일본어", description: "일상에서 바로 쓰는 회화", sort_order: 1 },
  { id: "business", title: "비즈니스 일본어", description: "회사와 업무에서 쓰는 회화", sort_order: 2 },
  { id: "mission", title: "선교 일본어", description: "전도와 예배, 교회 생활 회화", sort_order: 3 },
];

export const CHAPTERS: Chapter[] = [
  // 왕초보 생존 문장 (2026-12-01 관리자: 못 알아들었을 때 쓰는 말을 맨 먼저)
  { id: "life-survival", theme_id: "life", title: "왕초보 첫걸음", description: "못 알아들었을 때 쓰는 생존 문장", sort_order: 0, ai_locked: false },
  { id: "life-greetings", theme_id: "life", title: "인사와 자기소개", description: "처음 만났을 때 쓰는 말", sort_order: 1, ai_locked: false },
  { id: "life-shopping", theme_id: "life", title: "식당과 가게", description: "주문하고 계산할 때 쓰는 말", sort_order: 2, ai_locked: false },
  { id: "business-greetings", theme_id: "business", title: "회사 인사와 자기소개", description: "회사에서 처음 인사할 때 쓰는 말", sort_order: 1, ai_locked: false },
  { id: "business-phone", theme_id: "business", title: "전화와 약속", description: "전화를 받고 약속을 잡을 때 쓰는 말", sort_order: 2, ai_locked: false },
  { id: "mission-evangelism", theme_id: "mission", title: "첫 만남과 발표 부탁", description: "자기소개를 하고 성경 발표를 들어 달라고 부탁해요", sort_order: 1, ai_locked: false },
  { id: "mission-passover", theme_id: "mission", title: "유월절 이야기", description: "발표가 어땠는지 묻고 유월절을 함께 지키자고 해요", sort_order: 3, ai_locked: true },
  { id: "mission-walk", theme_id: "mission", title: "교회 가는 길", description: "교회로 걸어가며 일상 이야기를 나눠요", sort_order: 4, ai_locked: false },
  { id: "mission-baptism", theme_id: "mission", title: "유월절 함께 지키기와 침례 권면", description: "시온에서 유월절을 함께 지키자고 하고 침례를 권해요", sort_order: 8, ai_locked: true },
  { id: "mission-cafe", theme_id: "mission", title: "카페에서", description: "함께 간 분께 음료를 권하고 주문해요", sort_order: 20, ai_locked: false },
  { id: "mission-contact", theme_id: "mission", title: "연락처 교환과 약속", description: "오늘 못 가는 분과 라인을 교환하고 약속을 잡아요", sort_order: 5, ai_locked: false },
  // 2026-12-05 관리자: 전도 순서(발표 부탁 → 발표 → 교회 안내·연락처·약속 → 유월절과 침례)에 맞춰 두 챕터를 더했다.
  { id: "mission-followup", theme_id: "mission", title: "다시 연락해 약속 잡기", description: "며칠 뒤 전화나 라인으로 다시 연락해 만날 날을 정해요", sort_order: 6, ai_locked: true },
  { id: "mission-meetup", theme_id: "mission", title: "약속 확인하고 교회로 안내", description: "전날 약속을 확인하고, 만나서 교회를 소개해요", sort_order: 7, ai_locked: false },
  { id: "mission-worship", theme_id: "mission", title: "예배와 기도 설명", description: "토요일 예배와 기도를 소개해요", sort_order: 21, ai_locked: true },
  // 5분 스피치 (2026-11-29 관리자 요청): 혼자 하는 발표라 상황극이 없다. 배우기·말하기만 한다 (AI 대화 단계는 숨긴다).
  // 2026-12-05 관리자: 전도바인더 대본으로 만든 1편 기본판 (초심자는 이것부터, 전도 거리 발표도 이것부터)
  { id: "mission-speech-basic", theme_id: "mission", title: "5분 스피치 1편 기본 · 재앙과 유월절 (바인더)", description: "전도바인더 대본 그대로, 처음 발표하는 분을 위한 기본판", sort_order: 2, ai_locked: true },
  // 영생의 길 유월절 (2026-12-18 관리자가 준 발표 녹음). 카드마다 원본 녹음 구간이 있다 (lib/recordings.ts)
  { id: "mission-speech-eternal", theme_id: "mission", title: "영생의 길 유월절 (발표 녹음)", description: "실제 발표 녹음을 문장마다 듣고 따라 해요", sort_order: 22, ai_locked: true },
  // 천국 가족과 지상 가족 (2026-12-24 관리자가 준 WATV 외국어 교육 [일본어 261224] 발표 원고). 한 카드에 한 문장 (관리자: 초보에게 두 문장은 힘들다)
  { id: "mission-heaven-family", theme_id: "mission", title: "천국 가족과 지상 가족 (발표)", description: "지상 가족을 통해 천국 가족을 알아보는 발표를 한 문장씩 익혀요", sort_order: 23, ai_locked: true },
  { id: "mission-speech-1", theme_id: "mission", title: "5분 스피치 1편 · 재앙과 유월절", description: "재앙이 넘어가는 곳, 시온과 유월절을 발표해요", sort_order: 24, ai_locked: true },
  { id: "mission-speech-2", theme_id: "mission", title: "5분 스피치 2편 · 하나님의 존재", description: "성경과 과학, 천국과 영생을 발표해요", sort_order: 25, ai_locked: true },
  { id: "mission-speech-3", theme_id: "mission", title: "5분 스피치 3편 · 침례", description: "유월절을 지키려면 침례를 받아야 한다고 발표해요", sort_order: 26, ai_locked: true },
  { id: "mission-speech-closing", theme_id: "mission", title: "5분 스피치 마무리 멘트", description: "발표를 마치고 교회 소개, 약속, 인사를 해요", sort_order: 27, ai_locked: true },
  // 관리자가 넣은 문장만 쓰는 챕터. 아직 비워 둔다.
  { id: "mission-truth", theme_id: "mission", title: "우리 교회 성경진리", description: "관리자가 넣은 문장만 쓰는 챕터", sort_order: 28, ai_locked: true },
];

const CLAUDE_DRAFT = "Claude 초안";
const SRC_300_PRAYER = "jlpt-n2-game · 300문장";
const SRC_SPEECH_INTRO = "jlpt-n2-game · 5분 스피치 전도 시작 멘트 (원문은 히라가나)";
const SRC_MISSION_JS = "jlpt-n2-game · mission.js 인사 문장";
const SRC_VOCAB = "jlpt-n2-game · mission-vocab.js";
const SRC_SPEECH = "jlpt-n2-game · 5분 스피치 (원문은 히라가나)";
const SRC_SPEECH_KANJI = "jlpt-n2-game · 5분 스피치";
const SRC_BINDER = "전도바인더 (관리자 제공 2026-12-05)";
const SRC_BINDER_PAGE = "전도바인더 그림의 한글 발음 줄 (일본어는 Claude가 옮김)";
const SRC_BINDER_WORD = "Claude 초안 · 바인더 쪽 낱말 (관리자 확인 전)";
const SRC_ETERNAL = "영생의 길 유월절 발표 녹음 (관리자 제공 2026-12-17, 받아쓰기. 뜻·발음은 Claude 초안, 관리자 확인 전)";
const SRC_ETERNAL_WORD = "Claude 초안 · 영생의 길 유월절 낱말 (관리자 확인 전)";
const SRC_FAMILY = "WATV 외국어 교육 [일본어 261224] 천국 가족과 지상 가족 (관리자 제공 2026-12-24). 성경 책 이름은 줄이지 않고 적음, 한 카드에 한 문장. 한글 발음은 Claude 초안, 관리자 확인 전";
const SRC_FAMILY_WORD = "Claude 초안 · 천국 가족과 지상 가족 낱말 (관리자 확인 전)";
const SRC_BINDER_VERSE = "전도바인더 성경 구절 (바인더에 적힌 부분만, 책 이름은 줄이지 않음)";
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

/** 문장 카드 (순서 6부터, 단어 다음에 나온다) */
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
  // 왕초보 첫걸음 (2026-12-01 Claude 초안, 관리자 확인 전)
  word("life-survival", 1, "もう一度", "もういちど", "모-이치도", "한 번 더", CLAUDE_DRAFT),
  word("life-survival", 2, "ゆっくり", "ゆっくり", "윳쿠리", "천천히", CLAUDE_DRAFT),
  word("life-survival", 3, "分かる", "わかる", "와카루", "알다, 이해하다", CLAUDE_DRAFT),
  word("life-survival", 4, "待つ", "まつ", "마츠", "기다리다", CLAUDE_DRAFT),
  word("life-survival", 5, "何", "なに", "나니", "무엇", CLAUDE_DRAFT),
  sentence("life-survival", 1, "すみません、もう一度お願いします。", "すみません、もういちどおねがいします。", "스미마셍, 모-이치도 오네가이시마스.", "죄송해요, 한 번 더 말해 주세요.", CLAUDE_DRAFT),
  sentence("life-survival", 2, "ゆっくりお願いします。", "ゆっくりおねがいします。", "윳쿠리 오네가이시마스.", "천천히 말해 주세요.", CLAUDE_DRAFT),
  sentence("life-survival", 3, "すみません、分かりません。", "すみません、わかりません。", "스미마셍, 와카리마셍.", "죄송해요, 모르겠어요.", CLAUDE_DRAFT),
  sentence("life-survival", 4, "ちょっと待ってください。", "ちょっとまってください。", "춋토 맛테 쿠다사이.", "잠깐만 기다려 주세요.", CLAUDE_DRAFT),
  sentence("life-survival", 5, "これは日本語で何ですか。", "これはにほんごでなんですか。", "코레와 니홍고데 난데스카.", "이건 일본어로 뭐예요?", CLAUDE_DRAFT),
  sentence("life-survival", 6, "日本語は少しだけです。", "にほんごはすこしだけです。", "니홍고와 스코시 다케데스.", "일본어는 조금만 해요.", CLAUDE_DRAFT),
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
  // 초대 문장 (2026-11-30 관리자 요청: 발표 뒤 한국 문화 체험·음식·가까움으로 설득한다). 교리 문장이 아니다. Claude 초안, 관리자 확인 전
  sentence("mission-passover", 6, "教会で韓国文化体験ができます。", "きょうかいでかんこくぶんかたいけんができます。", "쿄오카이데 캉코쿠 붕카 타이켄가 데키마스", "교회에서 한국 문화 체험을 할 수 있어요.", CLAUDE_DRAFT),
  sentence("mission-passover", 7, "ハンボクを着て写真も撮れます。", "ハンボクをきてしゃしんもとれます。", "함보쿠오 키테 샤신모 토레마스", "한복을 입고 사진도 찍을 수 있어요.", CLAUDE_DRAFT),
  sentence("mission-passover", 8, "投壺やメンコ、コマ回しもあります。", "とうこやメンコ、こままわしもあります。", "토오코야 멩코, 코마마와시모 아리마스", "투호랑 딱지, 팽이치기도 있어요.", CLAUDE_DRAFT),
  sentence("mission-passover", 9, "トッポッキや韓国のお菓子も用意しています。", "トッポッキやかんこくのおかしもよういしています。", "톳폭키야 캉코쿠노 오카시모 요오이 시테 이마스", "떡볶이랑 한국 과자도 준비해 놨어요.", CLAUDE_DRAFT),
  sentence("mission-passover", 10, "教会はここから歩いて5分ぐらいです。", "きょうかいはここからあるいてごふんぐらいです。", "쿄오카이와 코코카라 아루이테 고훈 구라이데스", "교회는 여기서 걸어서 5분 정도예요.", CLAUDE_DRAFT),
  // 초대 이어 가기 (2026-12-01 관리자: 발표를 들은 사람에게 유월절 → 못 지키면 한국 문화 체험 → 이번에 시간이 안 되면 라인 교환). Claude 초안, 관리자 확인 전
  sentence("mission-passover", 11, "過越祭が難しければ、韓国文化体験だけでもどうですか?", "すぎこしさいがむずかしければ、かんこくぶんかたいけんだけでもどうですか?", "스기코시사이가 무즈카시케레바, 캉코쿠 붕카 타이켄다케데모 도오데스카?", "유월절이 어려우시면 한국 문화 체험만이라도 어떠세요?", CLAUDE_DRAFT),
  sentence("mission-passover", 12, "少しの時間でも大丈夫です。", "すこしのじかんでもだいじょうぶです。", "스코시노 지칸데모 다이죠오부데스", "잠깐이라도 괜찮아요.", CLAUDE_DRAFT),
  sentence("mission-passover", 13, "今日が難しければ、ラインを交換しませんか?", "きょうがむずかしければ、ラインをこうかんしませんか?", "쿄오가 무즈카시케레바, 라잉오 코오칸 시마셍카?", "오늘이 어려우시면 라인을 교환할까요?", CLAUDE_DRAFT),
  sentence("mission-passover", 14, "時間があるときに、ぜひ教会に来てください。", "じかんがあるときに、ぜひきょうかいにきてください。", "지캉가 아루 토키니, 제히 쿄오카이니 키테 쿠다사이", "시간 있을 때 꼭 교회에 오세요.", CLAUDE_DRAFT),
  sentence("mission-passover", 15, "次は一緒に聖書の勉強もしませんか?", "つぎはいっしょにせいしょのべんきょうもしませんか?", "츠기와 잇쇼니 세이쇼노 벤쿄오모 시마셍카?", "다음에는 같이 성경 공부도 할래요?", CLAUDE_DRAFT),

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
  // 2026-12-05 관리자: 유월절을 함께 지키자는 말, 5분 스피치 3편, 망설일 때 하는 말을 더했다 (순서는 BAPTISM_ORDER).
  sentence("mission-baptism", 6, "わたしたちは過越祭を守ることによって災いを免れることができます。", "わたしたちはすぎこしさいをまもることによってわざわいをまぬかれることができます。", "와타시타치와 스기코시사이오 마모루 코토니 욧테 와자와이오 마누카레루 코토가 데키마스.", "우리는 유월절을 지킴으로써 재앙을 면할 수 있습니다.", src300("LV19 유월절")),
  sentence("mission-baptism", 7, "ですから、過越祭を守れば永遠の命を得て天国に行けます。", "ですから、すぎこしさいをまもればえいえんのいのちをえててんごくにいけます。", "데스카라 스기코시사이오 마모레바, 에이엔노 이노치오 에테 텐고쿠니 이케마스", "그러므로 유월절을 지키면 영생을 얻어 천국에 갈 수 있습니다.", SRC_SPEECH_KANJI),
  sentence("mission-baptism", 8, "過越祭はとっても重要です。今日ぜひ守ってみてください。", "すぎこしさいはとってもじゅうようです。きょうぜひまもってみてください。", "스기코시사이와 톳떼모 주우요오데스. 쿄오 제히 마못테 미테쿠다사이", "유월절은 너무 중요한 거라 오늘 꼭 지켜보셨으면 좋겠습니다.", fixedPron(SRC_SPEECH_KANJI, "미테구다사이 → 미테쿠다사이")),
  sentence("mission-baptism", 9, "食事をするときも、手をきれいに洗って食べるように、神様の肉と血を食べて飲むためには、私たちの体を清めなければなりません。", "しょくじをするときも、てをきれいにあらってたべるように、かみさまのにくとちをたべてのむためには、わたしたちのからだをきよめなければなりません。", "쇼쿠지오 스루토키모, 테오 키레이니 아랏떼 타베루요오니, 카미사마노 니쿠토 치오 타베테 노무타메니와, 와타시타치노 카라다오 키요메 나케레바 나리마셍", "식사를 할 때도 손을 깨끗하게 씻고 먹는 것처럼, 하나님의 살과 피를 먹고 마시기 위해서는 우리 몸을 정결하게 해야 합니다.", `${SRC_SPEECH_KANJI} · 두 줄을 한 문장으로 합침`),
  sentence("mission-baptism", 10, "その方法がまさにバプテスマです。", "そのほうほうがまさにバプテスマです。", "소노 호오호오가 마사니 바프테스마데스", "그 방법이 바로 침례입니다.", SRC_SPEECH_KANJI),
  sentence("mission-baptism", 11, "一緒に行ってバプテスマを受けましょう。", "いっしょにいってバプテスマをうけましょう。", "잇쇼니 잇테 바푸테스마오 우케마쇼오.", "함께 가서 침례 받읍시다.", `${src300("LV17 교회 소개")} · 괄호 속 洗礼·浸礼를 빼고 バプテスマ만 씀`),
  sentence("mission-baptism", 12, "何か心配なことがありますか?", "なにかしんぱいなことがありますか?", "나니카 신파이나 코토가 아리마스카?", "뭔가 걱정되는 게 있으세요?", CLAUDE_DRAFT),
  sentence("mission-baptism", 13, "わたしも一緒にいますから、安心してください。", "わたしもいっしょにいますから、あんしんしてください。", "와타시모 잇쇼니 이마스카라, 안신시테 쿠다사이.", "저도 같이 있으니까 안심하세요.", CLAUDE_DRAFT),
  sentence("mission-baptism", 14, "ゆっくり考えても大丈夫です。", "ゆっくりかんがえてもだいじょうぶです。", "윳쿠리 캉가에테모 다이죠오부데스.", "천천히 생각하셔도 괜찮아요.", CLAUDE_DRAFT),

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

  /* ---------------- 선교 · 다시 연락해 약속 잡기 (잠금: 유월절 낱말이 있어서) ---------------- */
  word("mission-followup", 1, "電話", "でんわ", "덴와", "전화", CLAUDE_DRAFT),
  word("mission-followup", 2, "元気", "げんき", "겡키", "건강함, 잘 지냄", CLAUDE_DRAFT),
  word("mission-followup", 3, "覚える", "おぼえる", "오보에루", "기억하다", CLAUDE_DRAFT),
  word("mission-followup", 4, "親切", "しんせつ", "신세츠", "친절", CLAUDE_DRAFT),
  word("mission-followup", 5, "休み", "やすみ", "야스미", "쉬는 날", CLAUDE_DRAFT),
  sentence("mission-followup", 1, "もしもし、こんにちは。わたしは何日か前にお会いしたキムと申します。", "もしもし、こんにちは。わたしはなんにちかまえにおあいしたキムともうします。", "모시모시, 곤니치와. 와타시와 난니치카 마에니 오아이시타 키무토 모오시마스.", "여보세요, 안녕하세요. 저는 며칠 전에 만났던 김이라고 합니다.", `${src300("LV23 전화 A 연결된 사람 연락")} · 이름 ヘレン을 예시 이름 キム로 바꾸고 「アキさんですね?」를 뺌 (자기 이름으로 바꿔 말해요)`),
  sentence("mission-followup", 2, "お元気でしたか?", "おげんきでしたか?", "오겐키데시타카?", "그동안 잘 지냈어요?", src300("LV23 전화 A 연결된 사람 연락")),
  sentence("mission-followup", 3, "とても親切にしてもらったので覚えていました。", "とてもしんせつにしてもらったのでおぼえていました。", "토테모 신세츠니 시테 모랏타노데 오보에테이마시타.", "너무나 친절하게 대해 주셔서 기억에 남았어요.", src300("LV23 전화 A 연결된 사람 연락")),
  sentence("mission-followup", 4, "今お時間ありますか?", "いまおじかんありますか?", "이마 오지칸 아리마스카?", "지금 시간 괜찮으세요?", src300("LV23 전화 A 연결된 사람 연락")),
  sentence("mission-followup", 5, "過越祭についてお知らせしたくてお電話しました。", "すぎこしさいについておしらせしたくておでんわしました。", "스기코시사이니 츠이테 오시라세시타쿠테 오덴와시마시타.", "유월절에 대해 알려 드리고 싶어서 전화했어요.", src300("LV23 전화 A 연결된 사람 연락")),
  sentence("mission-followup", 6, "会って詳しくお話ししたいです。", "あってくわしくおはなししたいです。", "앗테 쿠와시쿠 오하나시 시타이데스.", "만나서 자세히 이야기하고 싶어요.", CLAUDE_DRAFT),
  sentence("mission-followup", 7, "お時間、いつなら空いていますか?", "おじかん、いつならあいていますか?", "오지칸, 이츠나라 아이테이마스카?", "언제 시간이 되세요?", src300("LV23 전화 A 연결된 사람 연락")),
  sentence("mission-followup", 8, "お休みの日はいつですか?", "おやすみのひはいつですか?", "오야스미노 히와 이츠데스카?", "쉬는 날이 언제예요?", `${src300("LV16 약속하기")} · 괄호 속 다른 말을 뺌`),
  sentence("mission-followup", 9, "どこでお会いしましょうか?", "どこでおあいしましょうか?", "도코데 오아이시마쇼오카?", "어디에서 만날까요?", src300("LV16 약속하기")),
  sentence("mission-followup", 10, "分かりました。ではその時に会いましょう。", "わかりました。ではそのときにあいましょう。", "와카리마시타. 데와 소노 토키니 아이마쇼오.", "알겠어요. 그럼 그때 만나요.", `${src300("LV16 약속하기")} · 괄호 속 「いいですね」를 뺌`),
  sentence("mission-followup", 11, "また会えたら本当にいいですね。", "またあえたらほんとうにいいですね。", "마타 아에타라 혼토오니 이이데스네.", "다시 만나면 정말 좋겠어요.", src300("LV15 약속하기")),

  /* ---------------- 선교 · 약속 확인하고 교회로 안내 ---------------- */
  word("mission-meetup", 1, "迎え", "むかえ", "무카에", "마중", CLAUDE_DRAFT),
  word("mission-meetup", 2, "終わる", "おわる", "오와루", "끝나다", CLAUDE_DRAFT),
  word("mission-meetup", 3, "必ず", "かならず", "카나라즈", "꼭, 반드시", CLAUDE_DRAFT),
  word("mission-meetup", 4, "紹介", "しょうかい", "쇼-카이", "소개", CLAUDE_DRAFT),
  word("mission-meetup", 5, "夕食", "ゆうしょく", "유-쇼쿠", "저녁 식사", CLAUDE_DRAFT),
  sentence("mission-meetup", 1, "明日はお時間ありますか?", "あしたはおじかんありますか?", "아시타와 오지칸 아리마스카?", "내일 시간 되세요?", `${src300("LV16 약속하기")} · 괄호 속 낱말 중 明日를 고름`),
  sentence("mission-meetup", 2, "お仕事は何時に終わりますか?", "おしごとはなんじにおわりますか?", "오시고토와 난지니 오와리마스카?", "일이 몇 시에 끝나요?", src300("LV23 출석 인도하기")),
  sentence("mission-meetup", 3, "お仕事が終わったらご連絡ください。", "おしごとがおわったらごれんらくください。", "오시고토가 오왓타라 고렌라쿠 쿠다사이.", "일 끝나는 대로 연락 주세요.", src300("LV23 출석 인도하기")),
  sentence("mission-meetup", 4, "わたしが明日車でバス停までお迎えに行きます。", "わたしがあしたくるまでバスていまでおむかえにいきます。", "와타시가 아시타 쿠루마데 바스테이마데 오무카에니 이키마스.", "제가 내일 차를 가지고 버스 정류장으로 마중 나갈게요.", src300("LV23 출석 인도하기")),
  sentence("mission-meetup", 5, "遅くてもいいですから、必ず来てください。", "おそくてもいいですから、かならずきてください。", "오소쿠테모 이이데스카라, 카나라즈 키테 쿠다사이.", "늦더라도 꼭 오세요.", src300("LV23 출석 인도하기")),
  sentence("mission-meetup", 6, "すぐ到着します。", "すぐとうちゃくします。", "스구 토오차쿠시마스.", "곧 도착해요.", src300("LV15 약속하기")),
  sentence("mission-meetup", 7, "来てくださってありがとうございます。", "きてくださってありがとうございます。", "키테 쿠다삿테 아리가토오 고자이마스.", "와 주셔서 감사합니다.", `${src300("LV3 인사")} · 끝에 「。」를 붙임`),
  sentence("mission-meetup", 8, "わたしたちの教会を紹介したいと思います。", "わたしたちのきょうかいをしょうかいしたいとおもいます。", "와타시타치노 쿄카이오 쇼오카이시타이토 오모이마스.", "우리 교회를 소개하고 싶어요.", src300("LV17 교회 소개")),
  sentence("mission-meetup", 9, "教会を紹介するビデオがあります。一緒に見てみませんか?", "きょうかいをしょうかいするビデオがあります。いっしょにみてみませんか?", "쿄카이오 쇼오카이스루 비데오가 아리마스. 잇쇼니 미테 미마셍카?", "교회를 소개하는 영상이 있어요. 함께 보실래요?", src300("LV17 교회 소개")),
  sentence("mission-meetup", 10, "30分しかかかりません。", "さんじっぷんしかかかりません。", "산짓푼 시카 카카리마셍.", "30분밖에 걸리지 않아요.", src300("LV17 교회 소개")),
  sentence("mission-meetup", 11, "夕食はシオンに来て一緒に食べましょう。", "ゆうしょくはシオンにきていっしょにたべましょう。", "유우쇼쿠와 시온니 키테 잇쇼니 타베마쇼오.", "저녁은 시온에 와서 같이 드세요.", fixedPron(src300("LV23 출석 인도하기"), "유우쇼쿠는 → 유우쇼쿠와")),
  sentence("mission-meetup", 12, "大丈夫です。また連絡しますね。", "だいじょうぶです。またれんらくしますね。", "다이죠오부데스. 마타 렌라쿠시마스네.", "괜찮아요. 또 연락할게요.", CLAUDE_DRAFT),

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

  /* 5분 스피치 (2026-11-29): jlpt-n2-game의 5분스피치.txt · mission-generated.js를 그대로 썼다.
     자료의 읽기·뜻·한글 발음 오타만 고치고 source에 적었다. 숫자(175개국 등)는 자료 그대로다. */
  /* ---------------- 선교 · 5분 스피치 1편 기본 (바인더) · 재앙과 유월절 (잠금) ----------------
     2026-12-05 관리자가 전도바인더 사진을 주고 "1차적, 기본, 초심자 버전"으로 연습하고 싶다고 함. 문장은 바인더 그대로 (손글씨 메모는 뺌, 5페이지 롯 이야기는 X 표시라 뺌).
     성경 구절은 바인더에 적힌 부분만, 책 이름은 줄이지 않고 적었다 (ニペト → ペテロの第二の手紙, 創 → 創世記 등). 한글 발음은 Claude가 적음. */
  word("mission-speech-basic", 1, "災い", "わざわい", "와자와이", "재앙", SRC_VOCAB),
  word("mission-speech-basic", 2, "箱舟", "はこぶね", "하코부네", "방주", SRC_VOCAB),
  word("mission-speech-basic", 3, "シオン", "シオン", "시온", "시온", SRC_VOCAB),
  word("mission-speech-basic", 4, "祭り", "まつり", "마츠리", "축제 · 절기", SRC_VOCAB),
  word("mission-speech-basic", 5, "救い", "すくい", "스쿠이", "구원", SRC_VOCAB),
  // 바인더 쪽마다 주요 낱말 (2026-12-06 관리자 요청, Claude 초안). 어느 쪽 낱말인지는 lib/binder.ts wordPages
  word("mission-speech-basic", 6, "過ぎ越す", "すぎこす", "스기코스", "넘어가다", SRC_BINDER_WORD),
  word("mission-speech-basic", 7, "場所", "ばしょ", "바쇼", "장소", SRC_BINDER_WORD),
  word("mission-speech-basic", 8, "主題", "しゅだい", "슈다이", "주제", SRC_BINDER_WORD),
  word("mission-speech-basic", 9, "発表", "はっぴょう", "핫표-", "발표", SRC_BINDER_WORD),
  word("mission-speech-basic", 10, "毎日", "まいにち", "마이니치", "매일", SRC_BINDER_WORD),
  word("mission-speech-basic", 11, "避ける", "さける", "사케루", "피하다", SRC_BINDER_WORD),
  word("mission-speech-basic", 12, "ニュース", "にゅーす", "뉴-스", "뉴스, 소식", SRC_BINDER_WORD),
  word("mission-speech-basic", 13, "いろいろ", "いろいろ", "이로이로", "여러 가지", SRC_BINDER_WORD),
  word("mission-speech-basic", 14, "核戦争", "かくせんそう", "카쿠센소-", "핵전쟁", SRC_BINDER_WORD),
  word("mission-speech-basic", 15, "テロ", "てろ", "테로", "테러", SRC_BINDER_WORD),
  word("mission-speech-basic", 16, "地震", "じしん", "지신", "지진", SRC_BINDER_WORD),
  word("mission-speech-basic", 17, "伝染病", "でんせんびょう", "덴센뵤-", "전염병", SRC_BINDER_WORD),
  word("mission-speech-basic", 18, "隕石", "いんせき", "인세키", "운석", SRC_BINDER_WORD),
  word("mission-speech-basic", 19, "衝突", "しょうとつ", "쇼-토츠", "충돌", SRC_BINDER_WORD),
  word("mission-speech-basic", 20, "襲う", "おそう", "오소-", "덮치다, 닥치다", SRC_BINDER_WORD),
  word("mission-speech-basic", 21, "助かる", "たすかる", "타스카루", "살아나다, 구조되다", SRC_BINDER_WORD),
  word("mission-speech-basic", 22, "聖書", "せいしょ", "세이쇼", "성경", SRC_BINDER_WORD),
  word("mission-speech-basic", 23, "答え", "こたえ", "코타에", "답, 해답", SRC_BINDER_WORD),
  word("mission-speech-basic", 24, "探す", "さがす", "사가스", "찾다", SRC_BINDER_WORD),
  word("mission-speech-basic", 25, "信じる", "しんじる", "신지루", "믿다", SRC_BINDER_WORD),
  word("mission-speech-basic", 26, "水", "みず", "미즈", "물", SRC_BINDER_WORD),
  word("mission-speech-basic", 27, "裁く", "さばく", "사바쿠", "심판하다", SRC_BINDER_WORD),
  word("mission-speech-basic", 28, "歴史", "れきし", "레키시", "역사", SRC_BINDER_WORD),
  word("mission-speech-basic", 29, "正しい", "ただしい", "타다시이", "옳다, 의롭다", SRC_BINDER_WORD),
  word("mission-speech-basic", 30, "生き延びる", "いきのびる", "이키노비루", "살아남다, 생명을 보전하다", SRC_BINDER_WORD),
  word("mission-speech-basic", 31, "時代", "じだい", "지다이", "시대", SRC_BINDER_WORD),
  word("mission-speech-basic", 32, "火", "ひ", "히", "불", SRC_BINDER_WORD),
  word("mission-speech-basic", 33, "最後", "さいご", "사이고", "마지막", SRC_BINDER_WORD),
  word("mission-speech-basic", 34, "滅ぼす", "ほろぼす", "호로보스", "멸망시키다", SRC_BINDER_WORD),
  word("mission-speech-basic", 35, "避難", "ひなん", "히난", "피난, 도피", SRC_BINDER_WORD),
  word("mission-speech-basic", 36, "守る", "まもる", "마모루", "지키다", SRC_BINDER_WORD),
  word("mission-speech-basic", 37, "過越祭", "すぎこしさい", "스기코시사이", "유월절", SRC_BINDER_WORD),
  word("mission-speech-basic", 38, "神様", "かみさま", "카미사마", "하나님", SRC_BINDER_WORD),
  word("mission-speech-basic", 39, "受ける", "うける", "우케루", "받다", SRC_BINDER_WORD),
  word("mission-speech-basic", 40, "意味", "いみ", "이미", "의미, 뜻", SRC_BINDER_WORD),
  word("mission-speech-basic", 54, "通して", "とおして", "토오시테", "~을 통해서", SRC_BINDER_WORD),
  word("mission-speech-basic", 41, "絵", "え", "에", "그림", SRC_BINDER_WORD),
  word("mission-speech-basic", 42, "名前", "なまえ", "나마에", "이름", SRC_BINDER_WORD),
  word("mission-speech-basic", 43, "最後の晩餐", "さいごのばんさん", "사이고노반산", "최후의 만찬", SRC_BINDER_WORD),
  word("mission-speech-basic", 44, "弟子", "でし", "데시", "제자", SRC_BINDER_WORD),
  word("mission-speech-basic", 45, "パン", "ぱん", "판", "빵 (떡)", SRC_BINDER_WORD),
  word("mission-speech-basic", 46, "ぶどう酒", "ぶどうしゅ", "부도-슈", "포도주", SRC_BINDER_WORD),
  word("mission-speech-basic", 47, "血", "ち", "치", "피", SRC_BINDER_WORD),
  word("mission-speech-basic", 48, "契約", "けいやく", "케이야쿠", "언약, 계약", SRC_BINDER_WORD),
  word("mission-speech-basic", 49, "一緒に", "いっしょに", "잇쇼니", "함께", SRC_BINDER_WORD),
  word("mission-speech-basic", 50, "天国", "てんごく", "텡고쿠", "천국", SRC_BINDER_WORD),
  word("mission-speech-basic", 51, "予想外", "よそうがい", "요소-가이", "예상 밖", SRC_BINDER_WORD),
  word("mission-speech-basic", 52, "命", "いのち", "이노치", "목숨, 생명", SRC_BINDER_WORD),
  word("mission-speech-basic", 53, "大切", "たいせつ", "타이세츠", "소중함", SRC_BINDER_WORD),
  sentence("mission-speech-basic", 1, "「災いが過ぎ越す場所をご存じですか？」という主題で発表します。", "「わざわいがすぎこすばしょをごぞんじですか？」というしゅだいではっぴょうします。", "와자와이가 스기코스 바쇼오 고존지데스카? 토유- 슈다이데 핫표-오 시마스.", "'재앙이 넘어가는 장소 아세요?'라는 주제로 발표하겠습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 2, "私たちは毎日、災いのニュースを聞いています。", "わたしたちはまいにち、わざわいのニュースをきいています。", "와타시타치와 마이니치, 와자와이노 뉴-스오 키-테 이마스.", "우리는 매일 재앙의 소식을 듣고 있습니다.", SRC_BINDER + " · 두 문장을 한 문장씩 나눔(관리자 2026-12-24)"),
  sentence("mission-speech-basic", 50, "災いを避けることができる所は、どこでしょうか？", "わざわいをさけることができるところは、どこでしょうか？", "와자와이오 사케루 코토가 데키루 토코로와, 도코데쇼-카?", "재앙을 피할 수 있는 곳은 어디일까요?", SRC_BINDER + " · 두 문장을 한 문장씩 나눔(관리자 2026-12-24)"),
  sentence("mission-speech-basic", 3, "災いのニュースには、いろいろあります。", "わざわいのニュースには、いろいろあります。", "와자와이노 뉴-스니와, 이로이로 아리마스.", "재앙의 뉴스에는 여러 가지가 있습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 4, "核戦争、テロ、地震", "かくせんそう、テロ、じしん", "카쿠센소-, 테로, 지신", "핵전쟁, 테러, 지진", SRC_BINDER),
  sentence("mission-speech-basic", 5, "コロナのような伝染病、そして隕石の衝突などがあります。", "コロナのようなでんせんびょう、そしていんせきのしょうとつなどがあります。", "코로나노 요-나 덴센뵤-, 소시테 인세키노 쇼-토츠 나도가 아리마스.", "코로나와 같은 전염병, 그리고 소행성 충돌 등이 있습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 6, "もし自分に、このような災いが襲ってくるとしたら、どこに行けば助かるのでしょうか？", "もしじぶんに、このようなわざわいがおそってくるとしたら、どこにいけばたすかるのでしょうか？", "모시 지분니, 코노 요-나 와자와이가 오솟테 쿠루토 시타라, 도코니 이케바 타스카루노데쇼-카?", "나에게 이러한 재앙이 닥친다면 어디로 가야 살 수 있을까요?", SRC_BINDER),
  sentence("mission-speech-basic", 7, "聖書でその答えを探してみましょう。", "せいしょでそのこたえをさがしてみましょう。", "세-쇼데 소노 코타에오 사가시테 미마쇼-.", "성경에서 그 해답을 찾아보겠습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 8, "ノアの箱舟を聞いたことがありますか？", "ノアのはこぶねをきいたことがありますか？", "노아노 하코부네오 키-타 코토가 아리마스카?", "노아의 방주를 들어 보셨나요?", SRC_BINDER),
  sentence("mission-speech-basic", 9, "全世界が水によって裁かれた歴史が、聖書に記録されています。", "ぜんせかいがみずによってさばかれたれきしが、せいしょにきろくされています。", "젠세카이가 미즈니 욧테 사바카레타 레키시가, 세-쇼니 키로쿠사레테 이마스.", "전 세계가 물로 심판받은 역사가 성경에 기록되어 있습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 10, "創世記6章5節、人の悪が増し、常に悪いことばかりを思い計っている…地上からぬぐい去ろう。", "そうせいきろくしょうごせつ、ひとのあくがまし、つねにわるいことばかりをおもいはかっている…ちじょうからぬぐいさろう。", "소-세-키 로쿠쇼- 고세츠, 히토노 아쿠가 마시, 츠네니 와루이 코토바카리오 오모이 하캇테 이루… 치죠-카라 누구이사로-.", "창세기 6장 5절, 사람의 죄악이 세상에 관영함과…그 마음의 생각의 모든 계획이 항상 악할 뿐임을…지면에서 쓸어버리되", SRC_BINDER_VERSE),
  sentence("mission-speech-basic", 11, "その当時、ノアという人は正しい人でした。", "そのとうじ、ノアというひとはただしいひとでした。", "소노 토-지, 노아 토유- 히토와 타다시- 히토데시타.", "그 당시 노아라는 인물은 의인이었습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 12, "ノアの時の救いの場所はどこでしょうか？", "ノアのときのすくいのばしょはどこでしょうか？", "노아노 토키노 스쿠이노 바쇼와 도코데쇼-카?", "노아의 때 구원의 장소는 어디일까요?", SRC_BINDER),
  sentence("mission-speech-basic", 13, "創世記6章14節、箱舟に入りなさい…生き延びるようにしなさい。", "そうせいきろくしょうじゅうよんせつ、はこぶねにはいりなさい…いきのびるようにしなさい。", "소-세-키 로쿠쇼- 쥬-욘세츠, 하코부네니 하이리나사이… 이키노비루 요-니 시나사이.", "창세기 6장 14절, 방주로 들어가고…생명을 보전케 하라", SRC_BINDER_VERSE),
  sentence("mission-speech-basic", 14, "ノアの時の救いの場所は、箱舟でした。", "ノアのときのすくいのばしょは、はこぶねでした。", "노아노 토키노 스쿠이노 바쇼와, 하코부네데시타.", "노아의 때 구원의 장소는 방주였습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 15, "それでは、今の時代の救いの場所はどこでしょうか？", "それでは、いまのじだいのすくいのばしょはどこでしょうか？", "소레데와, 이마노 지다이노 스쿠이노 바쇼와 도코데쇼-카?", "그렇다면 이 시대 구원의 장소는 어디일까요?", SRC_BINDER),
  sentence("mission-speech-basic", 16, "ペテロの第二の手紙3章6節、現在の天と地とは、火で滅ぼされるために…", "ペテロのだいにのてがみさんしょうろくせつ、げんざいのてんとちとは、ひでほろぼされるために…", "페테로노 다이니노 테가미 산쇼- 로쿠세츠, 겐자이노 텐토 치토와, 히데 호로보사레루 타메니…", "베드로후서 3장 6절, 이제 하늘과 땅은…불사르기 위하여", SRC_BINDER_VERSE),
  sentence("mission-speech-basic", 17, "最後の災いは火の災いです。", "さいごのわざわいはひのわざわいです。", "사이고노 와자와이와 히노 와자와이데스.", "마지막 재앙은 불 재앙입니다.", SRC_BINDER),
  sentence("mission-speech-basic", 18, "エレミヤ書4章5節、シオンに向かって…避難せよ、足を止めるな。", "エレミヤしょよんしょうごせつ、シオンにむかって…ひなんせよ、あしをとめるな。", "에레미야쇼 욘쇼- 고세츠, 시온니 무캇테… 히난세요, 아시오 토메루나.", "예레미야 4장 5절, 시온을 향하여…도피하라, 지체하지 말라", SRC_BINDER_VERSE),
  sentence("mission-speech-basic", 19, "神様は、シオンに避難しなさいと言われました。", "かみさまは、シオンにひなんしなさいといわれました。", "카미사마와, 시온니 히난시나사이토 이와레마시타.", "하나님께서는 시온으로 도피하라 하셨습니다.", SRC_BINDER + " · 두 문장을 한 문장씩 나눔(관리자 2026-12-24)"),
  sentence("mission-speech-basic", 51, "シオンはどこでしょうか？", "シオンはどこでしょうか？", "시온와 도코데쇼-카?", "시온은 어디일까요?", SRC_BINDER + " · 두 문장을 한 문장씩 나눔(관리자 2026-12-24)"),
  sentence("mission-speech-basic", 20, "イザヤ書33章20節、我らの祝祭の都（シオン）を…我らを救われる。", "イザヤしょさんじゅうさんしょうにじゅっせつ、われらのしゅくさいのみやこ（シオン）を…われらをすくわれる。", "이자야쇼 산쥬-산쇼- 니쥿세츠, 와레라노 슈쿠사이노 미야코 (시온)오… 와레라오 스쿠와레루.", "이사야 33장 20절, 우리의 절기 지키는 시온성을 보라…우리를 구원하실 것임이니라", SRC_BINDER_VERSE),
  sentence("mission-speech-basic", 21, "今の時代の救いの場所は、祭りを守るシオンです。", "いまのじだいのすくいのばしょは、まつりをまもるシオンです。", "이마노 지다이노 스쿠이노 바쇼와, 마츠리오 마모루 시온데스.", "이 시대 구원의 장소는 절기 지키는 시온입니다.", SRC_BINDER),
  sentence("mission-speech-basic", 22, "どうすれば、シオンで救いを受けられるのでしょうか？", "どうすれば、シオンですくいをうけられるのでしょうか？", "도-스레바, 시온데 스쿠이오 우케라레루노데쇼-카?", "시온에서 어떻게 구원을 받을 수 있을까요?", SRC_BINDER),
  sentence("mission-speech-basic", 23, "出エジプト記12章11節、これが主の過越である…災いは、あなたたちに及ばない。", "しゅつエジプトきじゅうにしょうじゅういっせつ、これがしゅのすぎこしである…わざわいは、あなたたちにおよばない。", "슈츠에지푸토키 쥬-니쇼- 쥬-잇세츠, 코레가 슈노 스기코시데아루… 와자와이와, 아나타타치니 오요바나이.", "출애굽기 12장 11절, 여호와의 유월절이니라…재앙이 너희에게 내려 멸하지 아니하리라", SRC_BINDER_VERSE),
  sentence("mission-speech-basic", 24, "過越祭を守れば災いが過ぎ越します。", "すぎこしさいをまもればわざわいがすぎこします。", "스기코시사이오 마모레바 와자와이가 스기코시마스.", "유월절을 지키면 재앙이 넘어갑니다.", SRC_BINDER),
  sentence("mission-speech-basic", 25, "過越祭は「災いが過ぎ越す」という意味を持つ神様の祭りです。", "すぎこしさいは「わざわいがすぎこす」といういみをもつかみさまのまつりです。", "스기코시사이와 \"와자와이가 스기코스\" 토유- 이미오 모츠 카미사마노 마츠리데스.", "유월절은 재앙이 넘어간다는 의미를 가진 절기입니다.", SRC_BINDER),
  sentence("mission-speech-basic", 26, "過越祭は、どのように守るのでしょうか？", "すぎこしさいは、どのようにまもるのでしょうか？", "스기코시사이와, 도노 요-니 마모루노데쇼-카?", "유월절은 어떻게 지킬까요?", SRC_BINDER),
  sentence("mission-speech-basic", 27, "もし、この絵の名前を知っていますか？", "もし、このえのなまえをしっていますか？", "모시, 코노 에노 나마에오 싯테 이마스카?", "혹시 이 그림의 이름을 아시나요?", SRC_BINDER),
  sentence("mission-speech-basic", 28, "この絵は、世界的に有名な「最後の晩餐」です。", "このえは、せかいてきにゆうめいな「さいごのばんさん」です。", "코노 에와, 세카이테키니 유-메-나 \"사이고노 반산\"데스.", "이 그림은 세계적으로 유명한 '최후의 만찬'입니다.", SRC_BINDER),
  sentence("mission-speech-basic", 29, "最後の晩餐は、イエス様と弟子たちが過越祭の祭りを守っている場面です。", "さいごのばんさんは、イエスさまとでしたちがすぎこしさいのまつりをまもっているばめんです。", "사이고노 반산와, 이에스사마토 데시타치가 스기코시사이노 마츠리오 마못테 이루 바멘데스.", "최후의 만찬은 예수님과 제자들이 유월절 절기를 지키는 장면입니다.", SRC_BINDER),
  sentence("mission-speech-basic", 30, "ルカによる福音書22章15節、この過越の食事を…イエスはパンを取り…わたしの体である…この杯（ぶどう酒）は…わたしの血による新しい契約である。", "ルカによるふくいんしょにじゅうにしょうじゅうごせつ、このすぎこしのしょくじを…イエスはパンをとり…わたしのからだである…このさかずき（ぶどうしゅ）は…わたしのちによるあたらしいけいやくである。", "루카니 요루 후쿠인쇼 니쥬-니쇼- 쥬-고세츠, 코노 스기코시노 쇼쿠지오… 이에스와 팡오 토리… 와타시노 카라다데아루… 코노 사카즈키 (부도-슈)와… 와타시노 치니 요루 아타라시- 케-야쿠데아루.", "누가복음 22장 15절, 유월절 먹기를…떡을 가져…내 몸이라…이 잔(포도주)은 내 피로 세우는 새 언약이니", SRC_BINDER_VERSE),
  sentence("mission-speech-basic", 31, "過越祭のパンは、イエス様の肉を、過越祭のぶどう酒はイエス様の血を意味しています。", "すぎこしさいのパンは、イエスさまのにくを、すぎこしさいのぶどうしゅはイエスさまのちをいみしています。", "스기코시사이노 팡와, 이에스사마노 니쿠오, 스기코시사이노 부도-슈와 이에스사마노 치오 이미시테 이마스.", "유월절의 떡은 예수님의 살을, 유월절의 포도주는 예수님의 피를 의미하고 있습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 32, "祭りを守るシオンで、新しい契約の過越祭を守って、はじめて災いから救われます。", "まつりをまもるシオンで、あたらしいけいやくのすぎこしさいをまもって、はじめてわざわいからすくわれます。", "마츠리오 마모루 시온데, 아타라시- 케-야쿠노 스기코시사이오 마못테, 하지메테 와자와이카라 스쿠와레마스.", "절기 지키는 시온에서 새 언약의 유월절을 지킴으로써 재앙으로부터 구원받습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 33, "みんなが一緒に救われて天国に行けたらと思って、このように発表をしています。", "みんながいっしょにすくわれててんごくにいけたらとおもって、このようにはっぴょうをしています。", "민나가 잇쇼니 스쿠와레테 텐고쿠니 이케타라토 오못테, 코노 요-니 핫표-오 시테 이마스.", "모두가 함께 구원받아 천국에 갔으면 하는 바람으로 이렇게 발표를 하고 있습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 34, "私たちの身の回りには、予想外の災いがたくさんあります。", "わたしたちのみのまわりには、よそうがいのわざわいがたくさんあります。", "와타시타치노 미노 마와리니와, 요소-가이노 와자와이가 타쿠상 아리마스.", "우리 주변에는 예상치 못한 재앙이 많이 있습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 35, "命より、大切なものはありません。", "いのちより、たいせつなものはありません。", "이노치요리, 타이세츠나 모노와 아리마셍.", "목숨보다 소중한 것은 없습니다.", SRC_BINDER),
  sentence("mission-speech-basic", 36, "10分くらいしか、かかりません。", "じゅっぷんくらいしか、かかりません。", "쥿풍 쿠라이시카, 카카리마셍.", "10분 정도밖에 걸리지 않습니다.", SRC_BINDER + " · 두 문장을 한 문장씩 나눔(관리자 2026-12-24)"),
  sentence("mission-speech-basic", 52, "過越祭を一緒に守ってみませんか？", "すぎこしさいをいっしょにまもってみませんか？", "스기코시사이오 잇쇼니 마못테 미마셍카?", "유월절 함께 지켜 보시겠어요?", SRC_BINDER + " · 두 문장을 한 문장씩 나눔(관리자 2026-12-24)"),
  // 바인더 그림에 한글 발음으로만 적힌 줄 (2026-12-05 관리자: 일본어로 옮겨 카드에 더함. 대본과 뜻이 같은 줄은 대본 문장만 씀)
  sentence("mission-speech-basic", 39, "コロナのような病気を意味します。", "コロナのようなびょうきをいみします。", "코로나노 요-나 뵤-키오 이미시마스.", "(전염병은) 코로나 같은 병을 말합니다.", SRC_BINDER_PAGE),
  sentence("mission-speech-basic", 40, "それらはすべて、人間にとって避けられない災いです。", "それらはすべて、にんげんにとってさけられないわざわいです。", "소레라와 스베테, 닌겐니 톳테 사케라레나이 와자와이데스.", "그것들은 모두 사람이 피할 수 없는 재앙입니다.", SRC_BINDER_PAGE),
  sentence("mission-speech-basic", 41, "ノアは神様を信じる者です。", "ノアはかみさまをしんじるものです。", "노아와 카미사마오 신지루 모노데스.", "노아는 하나님을 믿는 사람입니다.", SRC_BINDER_PAGE),
  sentence("mission-speech-basic", 42, "この時には、水の災いがありました。", "このときには、みずのわざわいがありました。", "코노 토키니와, 미즈노 와자와이가 아리마시타.", "이때에는 물의 재앙이 있었습니다.", SRC_BINDER_PAGE),
  sentence("mission-speech-basic", 43, "聖書を見れば、最後の災い、火の災いがあると言います。", "せいしょをみれば、さいごのわざわい、ひのわざわいがあるといいます。", "세-쇼오 미레바, 사이고노 와자와이, 히노 와자와이가 아루토 이-마스.", "성경을 보면 마지막 재앙, 불 재앙이 있다고 합니다.", SRC_BINDER_PAGE),
  sentence("mission-speech-basic", 44, "この災いで助かる場所、シオンに避難しなければなりません。", "このわざわいでたすかるばしょ、シオンにひなんしなければなりません。", "코노 와자와이데 타스카루 바쇼, 시온니 히난시나케레바 나리마셍.", "이 재앙에서 살 수 있는 곳, 시온으로 피해야 합니다.", SRC_BINDER_PAGE),
  sentence("mission-speech-basic", 45, "ここで言う祭りは、聖書の祭りです。", "ここでいうまつりは、せいしょのまつりです。", "코코데 유- 마츠리와, 세-쇼노 마츠리데스.", "여기서 말하는 절기는 성경의 절기입니다.", `${SRC_BINDER_PAGE} · 「言う」를 더함`),
  sentence("mission-speech-basic", 46, "先に見たように、神様の祭りを通して救いを受けられます。", "さきにみたように、かみさまのまつりをとおしてすくいをうけられます。", "사키니 미타 요-니, 카미사마노 마츠리오 토-시테 스쿠이오 우케라레마스.", "앞에서 본 것처럼 하나님의 절기를 통해 구원을 받을 수 있습니다.", SRC_BINDER_PAGE),
  sentence("mission-speech-basic", 47, "この祭りが過越祭です。", "このまつりがすぎこしさいです。", "코노 마츠리가 스기코시사이데스.", "이 절기가 유월절입니다.", SRC_BINDER_PAGE),
  sentence("mission-speech-basic", 48, "この絵を見たことがありますか？", "このえをみたことがありますか？", "코노 에오 미타 코토가 아리마스카?", "이 그림을 본 적 있으세요?", SRC_BINDER_PAGE),
  sentence("mission-speech-basic", 49, "この杯には、ぶどう酒が入っています。", "このさかずきには、ぶどうしゅがはいっています。", "코노 사카즈키니와, 부도-슈가 하잇테 이마스.", "이 잔에는 포도주가 들어 있습니다.", SRC_BINDER_PAGE),

  /* ---------------- 선교 · 5분 스피치 1편 · 재앙과 유월절 (잠금) ---------------- */
  word("mission-speech-1", 1, "災い", "わざわい", "와자와이", "재앙", SRC_VOCAB),
  word("mission-speech-1", 2, "箱舟", "はこぶね", "하코부네", "방주", SRC_VOCAB),
  word("mission-speech-1", 3, "シオン", "シオン", "시온", "시온", SRC_VOCAB),
  word("mission-speech-1", 4, "祭り", "まつり", "마츠리", "축제 · 절기", SRC_VOCAB),
  word("mission-speech-1", 5, "救い", "すくい", "스쿠이", "구원", SRC_VOCAB),
  sentence("mission-speech-1", 1, "この世には核戦争、テロ、地震、伝染病、隕石の衝突などの様々な災いがあります。", "このよにはかくせんそう、テロ、じしん、でんせんびょう、いんせきのしょうとつなどのさまざまなわざわいがあります。", "코노요니와 카쿠센소오, 테로, 지신, 덴센뵤오, 인세키노 쇼오토츠 나도노, 사마자마나 와자와이가 아리마스", "이 세상엔 핵 전쟁, 테러, 지진, 전염병, 운석의 충돌 등의 여러 재앙이 있습니다.", fixedPron(SRC_SPEECH_KANJI, "고노 → 코노")),
  sentence("mission-speech-1", 2, "災いは誰にでも来る可能性があり、いつ来るかは誰も分かりません。", "わざわいはだれにでもくるかのうせいがあり、いつくるかはだれもわかりません。", "와자와이와 다레니데모 쿠루 카노오세에가 아리, 이츠 쿠루카와 다레모 와카리마셍", "재앙은 누구에게나 닥칠 수 있고, 언제 올지 아무도 모릅니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 3, "災いが過ぎ越す場所をご存じですか?", "わざわいがすぎこすばしょをごぞんじですか?", "와자와이가 스기코스 바쇼오 고존지데스카?", "재앙이 넘어가는 장소를 알고 계신가요?", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 4, "人間の方法では難しいですが、神様は聖書を通して教えてくださいました。", "にんげんのほうほうではむずかしいですが、かみさまはせいしょをとおしておしえてくださいました。", "닌겐노 호오호오데와 무즈카시이데스가, 카미사마와 세에쇼오 토오시테 오시에테 쿠다사이마시타", "사람의 방법으로는 어렵지만 하나님께서는 성경을 통해 알려주셨습니다.", `${fixedPron(SRC_SPEECH_KANJI, "구다사이 → 쿠다사이")} · 읽기 むずしい → むずかしい`),
  sentence("mission-speech-1", 5, "ノアの箱舟について聞いたことがありますか?", "ノアのはこぶねについてきいたことがありますか?", "노아노 하코부네니 츠이테 키이타코토가 아리마스카?", "노아의 방주에 대해 들어보셨나요?", fixedPron(SRC_SPEECH_KANJI, "기이타 → 키이타")),
  sentence("mission-speech-1", 6, "神様はノアに洪水が来ること、すなわち災いが来ることを教えてくださいました。", "かみさまはノアにこうずいがくること、すなわちわざわいがくることをおしえてくださいました。", "카미사마와 노아니 코오즈이가 쿠루코토, 스나와치 와자와이가 쿠루코토오 오시에테 쿠다사이마시타", "하나님께서는 노아에게 홍수가 올 것을, 다시 말해 재앙이 올 것을 알려주셨습니다.", fixedPron(SRC_SPEECH_KANJI, "구다사이 → 쿠다사이")),
  sentence("mission-speech-1", 7, "その時、災いが来ることだけでなく、生き残る方法として箱舟を造らせました。", "そのとき、わざわいがくることだけでなく、いきのこるほうほうとしてはこぶねをつくらせました。", "소노토키 와자와이가 쿠루코토 다케데나쿠, 이키노코루 호오호오 토시테 하코부네오 츠크라세마시타", "그때 재앙이 오는 것만 알려주신 게 아니라 살 수 있는 방법으로 방주를 지으라고 하셨습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 8, "それで、ノアとその家族たちは箱舟を造って助かることができました。", "それで、ノアとそのかぞくたちははこぶねをつくってたすかることができました。", "소레데 노아토 소노 카조쿠타치와 하코부네오 츠쿳테 타스카루코토가 데키마시타", "그래서 노아와 그 가족들은 방주를 만들어서 살 수 있었습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 9, "また、神様はロトという人に災いが来ることを教えてくださいました。", "また、かみさまはロトというひとにわざわいがくることをおしえてくださいました。", "마타 카미사마와 로토 토유 히토니 와자와이가 쿠루코토오 오시에테 쿠다사이마시타", "또한 하나님께서는 롯이라는 사람에게 재앙이 올 것을 알려주셨습니다.", fixedPron(SRC_SPEECH_KANJI, "구다사이 → 쿠다사이")),
  sentence("mission-speech-1", 10, "ですが、災いが来ることだけでなく、災いから避ける場所であるツォアルの町に逃げなさいと言われました。", "ですが、わざわいがくることだけでなく、わざわいからさけるばしょであるツォアルのまちににげなさいといわれました。", "데스가 와자와이가 쿠루코토 다케데나쿠, 와자와이카라 사케루 바쇼데아루 춰아루노 마치니 니게나사이토 이와레마시타", "그러나 재앙이 오는 것만이 아니라 피할 수 있는 장소로 소알 성으로 피하라고 하셨습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 11, "それで、ロトとその家族たちは、ツォアルの町に逃げて助かることができました。", "それで、ロトとそのかぞくたちは、ツォアルのまちににげてたすかることができました。", "소레데 로토토 소노 카조쿠타치와 춰아루노마치니 니게테 타스카루코토가 데키마시타", "그래서 롯과 그의 가족들은 소알 성으로 도망가서 살 수 있었습니다.", fixedPron(SRC_SPEECH_KANJI, "카조쿠와 → 카조쿠타치와")),
  sentence("mission-speech-1", 12, "このように、神様はいつでも災いが来ることだけでなく、安全な場所や方法も教えてくださいます。", "このように、かみさまはいつでもわざわいがくることだけでなく、あんぜんなばしょやほうほうもおしえてくださいます。", "코노요오니 카미사마와 이츠데모 와자와이가 쿠루코토 다케데나쿠, 안젠나 바쇼야 호오호오모 오시에테 쿠다사이마스", "이처럼 하나님께서는 항상 재앙이 온다는 것만이 아니라 피할 수 있는 장소나 방법도 알려주십니다.", fixedPron(SRC_SPEECH_KANJI, "구다사이 → 쿠다사이, 고노 → 코노")),
  sentence("mission-speech-1", 13, "私たちが住んでいるこの時代は、全世界を火で滅ぼす災いが来ることを教えています。", "わたしたちがすんでいるこのじだいは、ぜんせかいをひでほろぼすわざわいがくることをおしえています。", "와타시타치가 순데이루 코노지다이와, 젠세카이오 히데 호로보스 와자와이가 쿠루코토오 오시에테 이마스", "우리가 살고 있는 시대에는 불로 온 세상을 뒤덮는 재앙이 올 것을 알려주고 있습니다.", fixedPron(SRC_SPEECH_KANJI, "고노 → 코노")),
  sentence("mission-speech-1", 14, "しかし、神様は災いが過ぎ越す場所と方法も教えてくださいました。", "しかし、かみさまはわざわいがすぎこすばしょとほうほうもおしえてくださいました。", "시카시 카미사마와 와자와이가 스기코스 바쇼토 호오호오모 오시에테 쿠다사이마시타", "하지만 하나님께서는 재앙을 피할 수 있는 장소와 방법도 함께 알려주셨습니다.", fixedPron(SRC_SPEECH_KANJI, "구다사이 → 쿠다사이")),
  sentence("mission-speech-1", 15, "その場所がシオンです。", "そのばしょがシオンです。", "소노 바쇼가 시온데스", "그 장소가 시온입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 16, "シオンがどこなのかご存じですか?シオンを知らなければ災いから免れることはできませんよね?", "シオンがどこなのかごぞんじですか?シオンをしらなければわざわいからまぬかれることはできませんよね?", "시온가 도코나노카 고존지데스카? 시옹오 시라나케레바 와자와이카라 마누카레루 코토와 데키마셍요네?", "시온이 어딘지 아세요? 시온을 모른다면 재앙을 피할 수가 없겠죠?", fixedPron(SRC_SPEECH_KANJI, "마누카레루 고토와 → 마누카레루 코토와")),
  sentence("mission-speech-1", 17, "聖書でシオンは神様の祝祭、つまり祭りを守る教会だと教えています。", "せいしょでシオンはかみさまのしゅくさい、つまりまつりをまもるきょうかいだとおしえています。", "세에쇼데 시옹와 카미사마노 슈쿠사이, 츠마리 마츠리오 마모루 쿄오카이다토 오시에테이마스", "성경에서 시온은 하나님의 절기(축제)를 지키는 교회라고 알려주고 있습니다.", fixedPron(SRC_SPEECH_KANJI, "오시에테이마쓰 → 오시에테이마스")),
  sentence("mission-speech-1", 18, "日本にも有名な祭りがあるように、神様の祭りがあります。それがまさに過越祭です。", "にほんにもゆうめいなまつりがあるように、かみさまのまつりがあります。それがまさにすぎこしさいです。", "니혼니모 유우메에나 마츠리가 아루요오니, 카미사마노 마츠리가 아리마스. 소레가 마사니 스기코시사이데스", "일본에도 유명한 축제가 있는 것처럼, 하나님의 축제가 있습니다. 그것이 바로 유월절입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 19, "過越祭を守ればどんな災いも過ぎて超すから、祭りの名前が過越祭なんです。", "すぎこしさいをまもればどんなわざわいもすぎてこすから、まつりのなまえがすぎこしさいなんです。", "스기코시사이오 마모레바 돈나 와자와이모 스기테 코스카라, 마츠리노 나마에가 스기코시사이 난데스", "유월절을 지키면 어떤 재앙도 넘고 건너가기 때문에 명칭이 유월절인 것입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 20, "この過越祭を守れば、どんな災いからも神様が救ってくださいます。", "このすぎこしさいをまもれば、どんなわざわいからもかみさまがすくってくださいます。", "코노 스기코시사이오 마모레바 돈나 와자와이카라모 카미사마가 스쿳테 쿠다사이마스", "이 유월절을 지키면 어떤 재앙에서도 하나님께서 구원해 주십니다.", fixedPron(SRC_SPEECH_KANJI, "구다사이 → 쿠다사이, 고노 → 코노, 수쿳테 → 스쿳테")),
  sentence("mission-speech-1", 21, "それでは、なにが過越祭なのかというと、この絵がまさに過越祭を守っている場面です。", "それでは、なにがすぎこしさいなのかというと、このえがまさにすぎこしさいをまもっているばめんです。", "소레데와 나니가 스기코시사이 나노카 토유토, 코노에가 마사니 스기코시사이오 마못테이루 바멘데스", "그렇다면 무엇이 유월절이냐면. 이 그림이 바로 유월절을 지키는 장면입니다.", fixedPron(SRC_SPEECH_KANJI, "고노 → 코노")),
  sentence("mission-speech-1", 22, "この絵、ご覧になったことありますか?", "このえ、ごらんになったことありますか?", "코노에 고란니 낫타코토 아리마스카?", "이 그림 보신 적 있으세요?", fixedPron(SRC_SPEECH_KANJI, "고노 → 코노")),
  sentence("mission-speech-1", 23, "レオナルド・ダ・ヴィンチが描いた最後の晩餐という絵です。", "レオナルド・ダ・ヴィンチがえがいたさいごのばんさんというえです。", "레오나르도 다 빈치가 에가이타 사이코노반산 토유 에데스", "레오나르도 다빈치가 그린 최후의 만찬이라는 그림입니다.", fixedPron(SRC_SPEECH_KANJI, "고노 → 코노")),
  sentence("mission-speech-1", 24, "この絵の聖書の名称が過越祭なんです。", "このえのせいしょのめいしょうがすぎこしさいなんです。", "코노에노 세에쇼노 메에쇼오가 스기코시사이 난데스", "이 그림의 성경 명칭이 유월절입니다.", fixedPron(SRC_SPEECH_KANJI, "고노 → 코노")),
  sentence("mission-speech-1", 25, "この絵のように過越祭は、パンとぶどう酒を食べて飲みます。", "このえのようにすぎこしさいは、パンとぶどうしゅをたべてのみます。", "코노에노 요오니 스기코시사이와 팡토 부도오슈오 타베테 노미마스", "이 그림과 같이 유월절은 떡과 포도주를 먹고 마십니다.", fixedPron(SRC_SPEECH_KANJI, "고노 → 코노")),
  sentence("mission-speech-1", 26, "過越祭のパンはイエス様の肉を意味し、過越祭の杯、ぶどう酒はイエス様の血を意味します。", "すぎこしさいのパンはイエスさまのにくをいみし、すぎこしさいのさかずき、ぶどうしゅはイエスさまのちをいみします。", "스기코시사이노 팡와 이에스사마노 니쿠오 이미시, 스기코시사이노 사카즈키, 부도오슈와 이에스사마노 치오 이미시마스", "유월절의 떡은 예수님의 살이고, 유월절의 잔, 포도주는 예수님의 피를 표상합니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 27, "これを食べて飲めば、過越祭を守ることができます。", "これをたべてのめば、すぎこしさいをまもることができます。", "코레오 타베테 노메바 스기코시사이오 마모루코토가 데키마스", "이것을 먹고 마시면 유월절을 지킬 수 있습니다.", fixedPron(SRC_SPEECH_KANJI, "고레 → 코레")),
  sentence("mission-speech-1", 28, "過越祭は、神様の肉と血を食べて飲むことによって、神様の子どもになれる方法です。", "すぎこしさいは、かみさまのにくとちをたべてのむことによって、かみさまのこどもになれるほうほうです。", "스기코시사이와 카미사마노 니쿠토 치오 타베테 노무코토니 욧테, 카미사마노 코도모니 나레루 호오호오데스", "유월절은 하나님의 살과 피를 먹고 마심으로, 하나님의 자녀가 되는 방법입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 29, "親が子どもを護るように、過越祭を守ればどんな災いからも神様が護ってくださいます。", "おやがこどもをまもるように、すぎこしさいをまもればどんなわざわいからもかみさまがまもってくださいます。", "오야가 코도모오 마모루요오니, 스기코시사이오 마모레바 돈나 와자와이카라모 카미사마가 마못테 쿠다사이마스", "부모가 자녀를 지키는 것처럼, 유월절을 지키면 어떤 재앙에서도 하나님께서 지켜주십니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 30, "過越祭はお金がかかったり、時間がかかったりしません。", "すぎこしさいはおかねがかかったり、じかんがかかったりしません。", "스기코시사이와 오카네가 카캇따리, 지캉가 카캇따리 시마셍", "유월절은 돈이나 시간이 들지 않습니다.", fixedPron(SRC_SPEECH_KANJI, "가캇따리 → 카캇따리")),
  sentence("mission-speech-1", 31, "守りたい気持ちさえあれば、いつでも守れます。", "まもりたいきもちさえあれば、いつでもまもれます。", "마모리타이 키모치사에 아레바 이츠데모 마모레마스", "지키고 싶은 마음만 있으면 언제든지 지킬 수 있습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-1", 32, "過越祭はとっても重要です。今日ぜひ守ってみてください。", "すぎこしさいはとってもじゅうようです。きょうぜひまもってみてください。", "스기코시사이와 톳떼모 주우요오데스. 쿄오 제히 마못테 미테쿠다사이", "유월절은 너무 중요한 거라 오늘 꼭 지켜보셨으면 좋겠습니다.", fixedPron(SRC_SPEECH_KANJI, "미테구다사이 → 미테쿠다사이")),
  // 1편 발표 순서에 맞춘 이음 문장 (2026-12-04 관리자: 주제 소개 → 매일 재앙 소식 → 어떻게 살 수 있을까 → … → 오늘날 구원의 장소 → 시온에서 어떻게 구원받나)
  sentence("mission-speech-1", 33, "『災いが過ぎ越す場所をご存じですか』という主題で発表します。", "わざわいがすぎこすばしょをごぞんじですかというしゅだいではっぴょうします。", "와자와이가 스기코스 바쇼오 고존지데스카 토유- 슈다이데 핫표-오 시마스", "'재앙이 넘어가는 장소를 알고 계신가요'라는 주제로 발표하겠습니다.", "관리자 요청 2026-12-04 (일본어는 Claude 초안)"),
  sentence("mission-speech-1", 34, "私たちは毎日、災いのニュースを聞いています。", "わたしたちはまいにち、わざわいのニュースをきいています。", "와타시타치와 마이니치, 와자와이노 뉴-스오 키-테 이마스", "우리는 매일 재앙의 소식(뉴스)을 듣고 있습니다.", "관리자 요청 2026-12-04 (일본어는 Claude 초안)"),
  sentence("mission-speech-1", 35, "もしこのような災いが私たちに来たら、どこへ行って、どうすれば助かるでしょうか？", "もしこのようなわざわいがわたしたちにきたら、どこへいって、どうすればたすかるでしょうか？", "모시 코노 요-나 와자와이가 와타시타치니 키타라, 도코에 잇테, 도-스레바 타스카루데쇼-카?", "만약 이런 재앙이 우리에게 닥친다면, 어디로 가서 어떻게 해야 살 수 있을까요?", "관리자 요청 2026-12-04 (일본어는 Claude 초안)"),
  sentence("mission-speech-1", 36, "では、今の時代に災いから救われる場所はどこでしょうか？", "では、いまのじだいにわざわいからすくわれるばしょはどこでしょうか？", "데와, 이마노 지다이니 와자와이카라 스쿠와레루 바쇼와 도코데쇼-카?", "그렇다면 오늘날 재앙에서 구원받는 장소는 어디일까요?", "관리자 요청 2026-12-04 (일본어는 Claude 초안)"),
  sentence("mission-speech-1", 37, "シオンで、どうすれば救われるのでしょうか？", "シオンで、どうすればすくわれるのでしょうか？", "시온데, 도-스레바 스쿠와레루노데쇼-카?", "시온에서 어떻게 하면 구원받을 수 있을까요?", "관리자 요청 2026-12-04 (일본어는 Claude 초안)"),

  /* ---------------- 선교 · 5분 스피치 2편 · 하나님의 존재 (잠금) ---------------- */
  word("mission-speech-2", 1, "存在", "そんざい", "손자이", "존재", SRC_VOCAB),
  word("mission-speech-2", 2, "証明", "しょうめい", "쇼-메이", "증명", SRC_VOCAB),
  word("mission-speech-2", 3, "天国", "てんごく", "텡고쿠", "천국", SRC_VOCAB),
  word("mission-speech-2", 4, "永遠", "えいえん", "에이엔", "영원", SRC_VOCAB),
  word("mission-speech-2", 5, "命", "いのち", "이노치", "생명", SRC_VOCAB),
  sentence("mission-speech-2", 1, "神様を信じますか?", "かみさまをしんじますか?", "카미사마오 신지마스카?", "하나님을 믿으세요?", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 2, "人々は、神様が目に見えないので、信じられないといいます。", "ひとびとは、かみさまがめにみえないので、しんじられないといいます。", "히토비토와 카미사마가 메니 미에나이노데 신지라레나이토 이이마스", "사람들은 하나님이 보이지 않기 때문에 믿을 수 없다고 합니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 3, "果たして、目に見えなければ存在しないのでしょうか?", "はたして、めにみえなければそんざいしないのでしょうか?", "하타시테 메니 미에나케레바 손자이 시나이노 데쇼오카?", "과연 보이지 않으면 존재하지 않는 것일까요?", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 4, "天体望遠鏡で宇宙を見ることができます。", "てんたいぼうえんきょうでうちゅうをみることができます。", "텐타이 보오엔쿄오데 우츄우오 미루코토가 데키마스", "천체 망원경으로 우주를 볼 수 있습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 5, "顕微鏡で微生物を見ることができます。", "けんびきょうでびせいぶつをみることができます。", "켄비쿄오데 비세에부츠오 미루코토가 데키마스", "현미경으로 미생물을 볼 수 있습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 6, "目に見えない神様は、どうすれば見ることができるでしょうか?", "めにみえないかみさまは、どうすればみることができるでしょうか?", "메니 미에나이 카미사마와 도오스레바 미루코토가 데키루데쇼오카?", "눈에 보이지 않는 하나님을 어떻게 볼 수 있을까요?", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 7, "聖書を通して、目に見えない神様の存在を知ることができます。", "せいしょをとおして、めにみえないかみさまのそんざいをしることができます。", "세에쇼오 토오시테 메니 미에나이 카미사마노 손자이오 시루코토가 데키마스", "성경을 통해서 눈에 보이지 않는 하나님의 존재를 알 수 있습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 8, "聖書が事実であることを科学が証明しています。", "せいしょがじじつであることをかがくがしょうめいしています。", "세에쇼가 지지츠데 아루코토오 카가쿠가 쇼오메에 시테이마스", "성경이 사실임을 과학이 증거하고 있습니다.", `${SRC_SPEECH_KANJI} · 뜻 '사실임' → '사실임을'`),
  sentence("mission-speech-2", 9, "大地を空虚の上につるされたというのは、地球が空間に浮いているということです。", "だいちをくうきょのうえにつるされたというのは、ちきゅうがくうかんにういているということです。", "다이치오 쿠우쿄노 우에니 츠루사레타 토유우노와, 치큐우가 쿠우칸니 우이테이루 토유 코토데스", "땅을 공간에 다셨다는 것은 지구가 허공에 떠 있다는 뜻입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 10, "今日、地球が宇宙空間に浮かんでいるということは、誰もが知っている常識です。", "こんにち、ちきゅうがうちゅうくうかんにうかんでいるということは、だれもがしっているじょうしきです。", "콘니치, 치큐우가 우츄우 쿠우칸니 우칸데이루 토유우코토와, 다레모가 싯테이루 죠오시키데스", "오늘날 지구가 우주 공간에 떠 있다는 것은 누구나 아는 상식입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 11, "人間の科学は、17世紀にニュートンの万有引力の法則をもとに証明されました。", "にんげんのかがくは、じゅうななせいきにニュートンのばんゆういんりょくのほうそくをもとにしょうめいされました。", "닌겐노 카가쿠와 쥬우나나 세에키니, 뉴톤노 방유우 인료쿠노 호오소쿠오 모토니 쇼오메에 사레마시타", "인간의 과학은 17세기에 뉴턴의 만유인력의 법칙을 토대로 증명되었습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 12, "ところが、聖書には約3,500年前にすでに記録されていました。", "ところが、せいしょにはやくさんぜんごひゃくねんまえにすでにきろくされていました。", "토코로가 세에쇼니와 야쿠 산젠 고햐쿠넨 마에니, 스데니 키로쿠사레테 이마시타", "그런데 성경에는 약 3,500년 전에 이미 기록되어 있었습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 13, "ですから、聖書は万物を創造された神様の記録であり事実です。", "ですから、せいしょはばんぶつをそうぞうされたかみさまのきろくでありじじつです。", "데스카라 세에쇼와 반부츠오 소오조오 사레타, 카미사마노 키로쿠데아리 지지츠데스", "그러므로 성경은 만물을 창조하신 하나님의 기록이며 사실입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 14, "今日、水の循環過程も誰もが知っている常識ですね。", "こんにち、みずのじゅんかんかていもだれもがしっているじょうしきですね。", "콘니치 미즈노 쥰칸카테에모 다레모가 싯테이루 죠오시키 데스네", "오늘날 물의 순환 과정도 누구나 아는 상식입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 15, "蒸発、凝結、降水。水はこのように循環します。", "じょうはつ、ぎょうけつ、こうすい。みずはこのようにじゅんかんします。", "죠오하츠, 교오케츠, 코오스이. 미즈와 코노요오니 쥰칸시마스", "증발, 응결, 강수. 물은 이와 같이 순환합니다.", fixedPron(SRC_SPEECH_KANJI, "고노 → 코노")),
  sentence("mission-speech-2", 16, "科学的証明は、17世紀にペローとマリオットが証明しました。", "かがくてきしょうめいは、じゅうななせいきにペローとマリオットがしょうめいしました。", "카가쿠테키 쇼오메에와, 쥬우나나 세에키니 페로오 토 마리옷토가 쇼오메이 시마시타", "과학적 증명은 17세기에 페로와 마리오트가 증명하였습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 17, "しかし、聖書には約3,500年前に記録されていました。", "しかし、せいしょにはやくさんぜんごひゃくねんまえにきろくされていました。", "시카시 세에쇼니와, 야쿠 산젠 고햐쿠넨 마에니 키로쿠사레테 이마시타", "그러나 성경에는 약 3,500년 전에 기록되어 있었습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 18, "聖書は神様の記録であり、神様が存在なさるという確実な証拠です。", "せいしょはかみさまのきろくであり、かみさまがそんざいなさるというかくじつなしょうこです。", "세에쇼와 카미사마노 키로쿠데아리, 카미사마가 손자이 나사루토이우 카쿠지츠나 쇼오코데스", "성경은 하나님의 기록이며, 하나님이 존재하신다는 확실한 증거입니다.", fixedPron(SRC_SPEECH_KANJI, "가쿠지츠 → 카쿠지츠")),
  sentence("mission-speech-2", 19, "では、なぜ私たちは神様を信じなければならないのでしょうか?", "では、なぜわたしたちはかみさまをしんじなければならないのでしょうか?", "데와 나제, 와타시타치와 카미사마오 신지나케레바 나라나이노 데쇼오카?", "그렇다면 왜 우리는 하나님을 믿어야 하는 것일까요?", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 20, "まさに天国が存在するからです。", "まさにてんごくがそんざいするからです。", "마사니 텐고쿠가 손자이 스루카라데스", "바로 천국이 존재하기 때문입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 21, "聖書には、新しい天と新しい地が存在すると教えています。", "せいしょには、あたらしいてんとあたらしいちがそんざいするとおしえています。", "세에쇼니와 아타라시이 텐토 아타라시이 치가, 손자이스루토 오시에테 이마스", "성경에는 새 하늘과 새 땅이 존재한다고 가르치고 있습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 22, "天国は死のない所なので、永遠の命を受けてはじめて行くことができます。", "てんごくはしのないところなので、えいえんのいのちをうけてはじめていくことができます。", "텐고쿠와 시노 나이 토코로 나노데, 에이엔노 이노치오 우케테 하지메테 이쿠코토가 데키마스", "천국은 사망이 없는 곳이므로 영생을 받아야만 갈 수 있습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 23, "それでは、どうすれば永遠の命を得ることができるでしょうか?", "それでは、どうすればえいえんのいのちをえることができるでしょうか?", "소레데와 도오스레바 에이엔노 이노치오 에루코토가 데키루 데쇼오카?", "그렇다면 어떻게 영생을 얻을 수 있을까요?", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 24, "イエス様の肉と血を食べて飲めば、永遠の命を得ることができます。", "イエスさまのにくとちをたべてのめば、えいえんのいのちをえることができます。", "이에스사마노 니쿠토 치오 타베테 노메바, 에이엔노 이노치오 에루코토가 데키마스", "예수님의 살과 예수님의 피를 먹고 마시면 영생을 얻을 수 있습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 25, "過越祭のパンはイエス様の肉であり、過越祭のぶどう酒はイエス様の血です。", "すぎこしさいのパンはイエスさまのにくであり、すぎこしさいのぶどうしゅはイエスさまのちです。", "스기코시사이노 팡와 이에스사마노 니쿠데아리, 스기코시사이노 부도오슈와 이에스사마노 치데스", "유월절의 떡은 예수님의 살이고 유월절의 포도주는 예수님의 피입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-2", 26, "ですから、過越祭を守れば永遠の命を得て天国に行けます。", "ですから、すぎこしさいをまもればえいえんのいのちをえててんごくにいけます。", "데스카라 스기코시사이오 마모레바, 에이엔노 이노치오 에테 텐고쿠니 이케마스", "그러므로 유월절을 지키면 영생을 얻어 천국에 갈 수 있습니다.", SRC_SPEECH_KANJI),

  /* ---------------- 선교 · 5분 스피치 3편 · 침례와 유월절 지키기 (잠금) ---------------- */
  word("mission-speech-3", 1, "体", "からだ", "카라다", "몸", SRC_VOCAB),
  word("mission-speech-3", 2, "肉", "にく", "니쿠", "살 · 고기", SRC_VOCAB),
  word("mission-speech-3", 3, "血", "ち", "치", "피", SRC_VOCAB),
  word("mission-speech-3", 4, "清める", "きよめる", "키요메루", "깨끗하게 하다", CLAUDE_DRAFT),
  word("mission-speech-3", 5, "食事", "しょくじ", "쇼쿠지", "식사", CLAUDE_DRAFT),
  sentence("mission-speech-3", 1, "過越祭を守るためにはバプテスマを受けなければなりません。", "すぎこしさいをまもるためにはバプテスマをうけなければなりません。", "스기코시사이오 마모루 타메니와 바프테스마오 우케나케레바 나리마셍", "유월절을 지키기 위해서는 침례를 받아야 합니다.", fixedPron(SRC_SPEECH_KANJI, "'(신레이)'를 뺌")),
  sentence("mission-speech-3", 2, "バプテスマは水で受けます。", "バプテスマはみずでうけます。", "바프테스마와 미즈데 우케마스", "침례는 물로 받습니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-3", 3, "食事をするときも、手をきれいに洗って食べるように、神様の肉と血を食べて飲むためには、私たちの体を清めなければなりません。", "しょくじをするときも、てをきれいにあらってたべるように、かみさまのにくとちをたべてのむためには、わたしたちのからだをきよめなければなりません。", "쇼쿠지오 스루토키모, 테오 키레이니 아랏떼 타베루요오니, 카미사마노 니쿠토 치오 타베테 노무타메니와, 와타시타치노 카라다오 키요메 나케레바 나리마셍", "식사를 할 때도 손을 깨끗하게 씻고 먹는 것처럼, 하나님의 살과 피를 먹고 마시기 위해서는 우리 몸을 정결하게 해야 합니다.", `${SRC_SPEECH_KANJI} · 두 줄을 한 문장으로 합침`),
  sentence("mission-speech-3", 4, "その方法がまさにバプテスマです。", "そのほうほうがまさにバプテスマです。", "소노 호오호오가 마사니 바프테스마데스", "그 방법이 바로 침례입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-3", 5, "バプテスマは救いを下さる神様の尊い約束です。", "バプテスマはすくいをくださるかみさまのとうといやくそくです。", "바프테스마와 스쿠이오 쿠다사루 카미사마노 토오토이 야크소쿠 데스", "침례는 구원주시는 하나님의 귀한 약속입니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-3", 6, "10分ぐらいしかかかりません。", "じゅっぷんぐらいしかかかりません。", "쥽푼그라이 시카 카카리마셍", "10분밖에 안 걸립니다.", SRC_SPEECH_KANJI),
  sentence("mission-speech-3", 7, "教会に行ってバプテスマを受けてみませんか?", "きょうかいにいってバプテスマをうけてみませんか?", "쿄오카이니 잇떼 바프테스마오 우케테 미마셍카?", "교회에 가서 침례를 받아보시겠어요?", SRC_SPEECH_KANJI),

  /* ---------------- 선교 · 5분 스피치 마무리 멘트 (잠금) ---------------- */
  word("mission-speech-closing", 1, "プレゼント", "プレゼント", "푸레젠토", "선물", SRC_VOCAB),
  word("mission-speech-closing", 2, "伝える", "つたえる", "츠타에루", "전하다", SRC_VOCAB),
  word("mission-speech-closing", 3, "特別", "とくべつ", "토쿠베츠", "특별", CLAUDE_DRAFT),
  word("mission-speech-closing", 4, "全世界", "ぜんせかい", "젠세카이", "전 세계", CLAUDE_DRAFT),
  word("mission-speech-closing", 5, "忘れる", "わすれる", "와스레루", "잊다", CLAUDE_DRAFT),
  sentence("mission-speech-closing", 1, "とっても大事な内容なので、この過越祭を伝えるために日本に来ました。", "とってもだいじなないようなので、このすぎこしさいをつたえるためににほんにきました。", "톳떼모 다이지나 나이요오 나노데, 코노 스기코시사이오 츠타에루 타메니 니혼니 키마시타", "너무 소중한 내용이라 이 유월절을 전하러 일본에 왔습니다.", fixedPron(SRC_SPEECH, "고노 → 코노, 츠타에르 → 츠타에루, 기마시타 → 키마시타")),
  sentence("mission-speech-closing", 2, "この内容を伝えたくて、一生懸命日本語の勉強をしています。", "このないようをつたえたくて、いっしょうけんめいにほんごのべんきょうをしています。", "코노 나이요오 오 츠타에타쿠테, 잇쇼오켄메이 니혼고노 벤쿄오 오 시테이마스", "이 내용을 전하고 싶어서 열심히 일본어 공부를 하고 있습니다.", fixedPron(SRC_SPEECH, "고노 → 코노")),
  sentence("mission-speech-closing", 3, "もしよかったら、ほかのテーマもあるので、また聞いていただけますか?", "もしよかったら、ほかのテーマもあるので、またきいていただけますか?", "모시 요캇타라, 호카노 테에마모 아루노데, 마타 키이테 이타다케마스카?", "혹시 괜찮으시면 다른 주제도 있는데, 또 들어주실 수 있나요?", fixedPron(SRC_SPEECH, "기이테 → 키이테")),
  sentence("mission-speech-closing", 4, "過越祭は神様の特別なプレゼントです。", "すぎこしさいはかみさまのとくべつなプレゼントです。", "스기코시사이와 카미사마노 토쿠베츠나 프레젠또 데스", "유월절은 하나님의 특별한 선물입니다.", SRC_SPEECH),
  sentence("mission-speech-closing", 5, "ですから、このような特別な神様のプレゼントを日本の人々にも伝えたくて、一週間の夏休みを利用して日本に来ました。", "ですから、このようなとくべつなかみさまのプレゼントをにほんのひとびとにもつたえたくて、いっしゅうかんのなつやすみをりようしてにほんにきました。", "데스까라, 코노요오나 토쿠베츠나 카미사마노 프레젠또 오 니혼노 히토비토니모 츠타에타쿠테, 잇슈우칸노 나츠야스미오 리요오시테 니혼니 키마시타", "그래서 이런 특별한 하나님의 선물을 일본 사람들에게도 전하고 싶어서 일주일의 여름 휴가를 이용해서 일본에 왔습니다.", `${SRC_SPEECH} · 두 줄을 한 문장으로 합침`),
  sentence("mission-speech-closing", 6, "一緒に教会に行って、神様の特別なプレゼントである過越祭をぜひ守ってほしいです。", "いっしょにきょうかいにいって、かみさまのとくべつなプレゼントであるすぎこしさいをぜひまもってほしいです。", "잇쇼니 쿄오카이니 잇떼, 카미사마노 토쿠베츠나 프레젠또 데아루 스기코시사이오 제히 마못테 호시이데스", "같이 교회에 가서 하나님의 특별한 선물, 유월절을 꼭 지키셨으면 좋겠습니다.", SRC_SPEECH),
  sentence("mission-speech-closing", 7, "神様の教会は、全世界175か国7,800か所に教会があります。", "かみさまのきょうかいは、ぜんせかいひゃくななじゅうごかこくななせんはっぴゃくかしょにきょうかいがあります。", "카미사마노 쿄오카이와 젠세카이 햐쿠나나주우 고카코쿠, 나나센핫퍄쿠 카쇼니 쿄오카이가 아리마스", "하나님의 교회는 전 세계 175개국 7,800개의 교회가 있습니다.", SRC_SPEECH),
  sentence("mission-speech-closing", 8, "神様の教会は、イギリスのエリザベス女王、アメリカの大統領などから、ボランティア賞を5,000回以上受賞した教会です。", "かみさまのきょうかいは、イギリスのエリザベスじょおう、アメリカのだいとうりょうなどから、ボランティアしょうをごせんかいいじょうじゅしょうしたきょうかいです。", "카미사마노 쿄오카이와 이기리스노 에리자베스 죠오오, 아메리카노 다이토오료오 나도카라, 보란티아 쇼오 오 고센카이 이죠오 쥬쇼오시타 쿄오카이 데스", "하나님의 교회는 영국 엘리자베스 여왕, 미국 대통령 등으로부터 자원봉사상을 5,000회 이상 수상한 교회입니다.", `${fixedPron(SRC_SPEECH, "죠오 오오 → 죠오오 (女王 じょおう)")} · 두 줄을 한 문장으로 합침`),
  sentence("mission-speech-closing", 9, "全世界的に認められている教会です。", "ぜんせかいてきにみとめられているきょうかいです。", "젠세카이테키니 미토메라레테이루 쿄오카이데스", "전 세계적으로 인정받는 교회입니다.", SRC_SPEECH),
  sentence("mission-speech-closing", 10, "過越祭と神様の教会を忘れないでください。", "すぎこしさいとかみさまのきょうかいをわすれないでください。", "스기코시사이토 카미사마노 쿄오카이오 와스레나이데 쿠다사이", "유월절과 하나님의 교회를 잊지 않고 기억해주세요.", SRC_SPEECH),
  sentence("mission-speech-closing", 11, "わたしは今週までしか日本にいません。", "わたしはこんしゅうまでしかにほんにいません。", "와타시와 콘슈우 마데시카 니혼니 이마셍", "저는 이번 주까지 일본에 있습니다.", SRC_SPEECH),
  sentence("mission-speech-closing", 12, "いつお時間ありますか?", "いつおじかんありますか?", "이츠 오지캉 아리마스카?", "언제 시간 되세요?", SRC_SPEECH),
  sentence("mission-speech-closing", 13, "今じゃなくても大丈夫です。", "いまじゃなくてもだいじょうぶです。", "이마쟈 나쿠테모 다이죠오부 데스", "지금이 아니어도 괜찮아요.", SRC_SPEECH),
  sentence("mission-speech-closing", 14, "どんなに忙しくても、あなたと会う時間を空けておきます。", "どんなにいそがしくても、あなたとあうじかんをあけておきます。", "돈나니 이소가시쿠테모, 아나타토 아우 지캉오 아케테 오키마스", "아무리 바빠도 당신을 만날 시간을 낼게요.", SRC_SPEECH),
  sentence("mission-speech-closing", 15, "ライン交換しませんか?", "ラインこうかんしませんか?", "라인 코오칸 시마셍카?", "라인 교환 하실래요?", SRC_SPEECH),
  sentence("mission-speech-closing", 16, "待ち合わせ場所はどこにしましょうか?", "まちあわせばしょはどこにしましょうか?", "마치아와세 바쇼와 도코니 시마쇼오카?", "약속 장소는 어디로 할까요?", SRC_SPEECH),
  sentence("mission-speech-closing", 17, "教会に日本語が上手な友達がいます。一緒に行ってみませんか?", "きょうかいににほんごがじょうずなともだちがいます。いっしょにいってみませんか?", "쿄오카이니 니혼고가 죠오즈나 토모다치가 이마스. 잇쇼니 잇테미마셍카?", "교회에 일본어를 잘 하는 친구가 있습니다. 같이 가보실래요?", SRC_SPEECH),
  sentence("mission-speech-closing", 18, "韓国はお好きですか?", "かんこくはおすきですか?", "캉코쿠와 오스키데스카?", "한국 좋아하신가요?", SRC_SPEECH),
  sentence("mission-speech-closing", 19, "韓国語や、韓国の文化に興味ありますか?", "かんこくごや、かんこくのぶんかにきょうみありますか?", "캉코쿠고야, 캉코쿠노 분카니 쿄오미 아리마스카?", "한국어나 한국 문화에 관심 있으세요?", SRC_SPEECH),
  sentence("mission-speech-closing", 20, "セミナーや、韓国の文化体験のようなイベントにご招待してもいいですか?", "セミナーや、かんこくのぶんかたいけんのようなイベントにごしょうたいしてもいいですか?", "세미나야, 칸코쿠노 분카타이켄노 요오나 이벤토니 고쇼오타이 시테모 이이데스카?", "세미나, 한국 문화 체험과 같은 행사에 초대해도 괜찮으세요?", SRC_SPEECH),
  sentence("mission-speech-closing", 21, "また今度お願いします。", "またこんどおねがいします。", "마타 콘도 오네가이 시마스", "다음에 부탁드립니다.", SRC_SPEECH),
  sentence("mission-speech-closing", 22, "また過越祭を伝えている方がいたら、聞いてください。", "またすぎこしさいをつたえているかたがいたら、きいてください。", "마타 스기코시사이오 츠타에테이루 카타가 이타라, 키이테 쿠다사이", "또 유월절을 전하고 있는 사람이 있으면 들어주세요.", fixedPron(SRC_SPEECH, "구다사이 → 쿠다사이")),
  sentence("mission-speech-closing", 23, "また会いましょう。ありがとうございました。", "またあいましょう。ありがとうございました。", "마타 아이마쇼오. 아리가토오 고자이마시타", "또 만납시다. 감사했습니다.", SRC_SPEECH),
  // 영생의 길 유월절 (발표 녹음, 2026-12-18): 낱말 8개 → 문장 35개 (녹음 순서)
  word("mission-speech-eternal", 1, "永遠の命", "えいえんのいのち", "에이엔노 이노치", "영생", SRC_ETERNAL_WORD),
  word("mission-speech-eternal", 2, "掟", "おきて", "오키테", "규례 · 계명", SRC_ETERNAL_WORD),
  word("mission-speech-eternal", 3, "契約", "けいやく", "케-야쿠", "언약", SRC_ETERNAL_WORD),
  word("mission-speech-eternal", 4, "命じる", "めいじる", "메-지루", "명하다", SRC_ETERNAL_WORD),
  word("mission-speech-eternal", 5, "解放", "かいほう", "카이호-", "해방", SRC_ETERNAL_WORD),
  word("mission-speech-eternal", 6, "復活", "ふっかつ", "훗카츠", "부활", SRC_ETERNAL_WORD),
  word("mission-speech-eternal", 7, "御心", "みこころ", "미코코로", "(하나님의) 뜻", SRC_ETERNAL_WORD),
  word("mission-speech-eternal", 8, "天国", "てんごく", "텡고쿠", "천국", SRC_ETERNAL_WORD),
  sentence("mission-speech-eternal", 1, "永遠の命の道、過越祭。", "えいえんのいのちのみち、すぎこしさい。", "에이엔노 이노치노 미치, 스기코시사이", "영생의 길, 유월절.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 2, "この時間は、永遠の命の道、過越祭という主題で、神様の御言葉を調べてみます。", "このじかんは、えいえんのいのちのみち、すぎこしさいというしゅだいで、かみさまのみことばをしらべてみます。", "코노 지캉와, 에이엔노 이노치노 미치, 스기코시사이토 유우 슈다이데, 카미사마노 미코토바오 시라베테 미마스", "이 시간에는 '영생의 길, 유월절'이라는 주제로 하나님의 말씀을 살펴보겠습니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 3, "天国を目的地とし、真の信仰生活をしようとする聖徒にとって、外すことのできない重要な掟が新しい契約の過越祭です。", "てんごくをもくてきちとし、しんのしんこうせいかつをしようとするせいとにとって、はずすことのできないじゅうようなおきてがあたらしいけいやくのすぎこしさいです。", "텡고쿠오 모쿠테키치토 시, 신노 싱코오 세이카츠오 시요오토 스루 세이토니 톳테, 하즈스 코토노 데키나이 주우요오나 오키테가 아타라시이 케이야쿠노 스기코시사이데스", "천국을 목적지로 삼고 참된 신앙생활을 하려는 성도에게 빼놓을 수 없는 중요한 규례가 새 언약 유월절입니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 4, "それでは、私たちが守っているこの過越祭を、誰が守りなさいと命じられたのか、聖書を通して確認してみましょう。", "それでは、わたしたちがまもっているこのすぎこしさいを、だれがまもりなさいとめいじられたのか、せいしょをとおしてかくにんしてみましょう。", "소레데와, 와타시타치가 마못테 이루 코노 스기코시사이오, 다레가 마모리나사이토 메이지라레타노카, 세이쇼오 토오시테 카쿠닌 시테 미마쇼오", "그러면 우리가 지키고 있는 이 유월절을 누가 지키라고 명하셨는지 성경을 통해 확인해 봅시다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 5, "出エジプト記12章10節、これが主の過越である。", "しゅつエジプトきじゅうにしょうじゅっせつ、これがしゅのすぎこしである。", "슈츠 에지푸토키 주우니쇼오 줏세츠, 코레가 슈노 스기코시 데 아루", "출애굽기 12장 10절, 이것이 여호와의 유월절이다.", SRC_ETERNAL + " · 녹음 그대로 둠(관리자 2026-12-18): 녹음은 12章10節, 말씀은 보통 12章11節·14節"),
  sentence("mission-speech-eternal", 6, "この日を主の祭りとして祝い、世々にわたって守るべき不変の定めとして、祝わねばならない。", "このひをしゅのまつりとしていわい、よよにわたってまもるべきふへんのさだめとして、いわわねばならない。", "코노 히오 슈노 마츠리토 시테 이와이, 요요니 와탓테 마모루베키 후헨노 사다메토 시테, 이와와네바 나라나이", "이날을 여호와의 절기로 기념하여, 대대로 지킬 영원한 규례로 지켜야 한다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 7, "ここで過越祭を世々にわたって守るべき不変の定めとせよと命じられた方がどなたですか。", "ここですぎこしさいをよよにわたってまもるべきふへんのさだめとせよとめいじられたかたがどなたですか。", "코코데 스기코시사이오 요요니 와탓테 마모루베키 후헨노 사다메토 세요토 메이지라레타 카타가 도나타데스카", "여기서 유월절을 대대로 지킬 영원한 규례로 삼으라고 명하신 분은 누구십니까?", SRC_ETERNAL),
  sentence("mission-speech-eternal", 8, "エホバ神様です。", "エホバかみさまです。", "에호바 카미사마데스", "여호와 하나님이십니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 9, "旧約時代、イスラエルの民は神様の命令に従順に従って過越祭を守った結果、エジプトでの奴隷生活から解放される祝福を受けました。", "きゅうやくじだい、イスラエルのたみはかみさまのめいれいにじゅうじゅんにしたがってすぎこしさいをまもったけっか、エジプトでのどれいせいかつからかいほうされるしゅくふくをうけました。", "큐우야쿠 지다이, 이스라에루노 타미와 카미사마노 메이레이니 주우준니 시타갓테 스기코시사이오 마못타 켁카, 에지푸토데노 도레이 세이카츠카라 카이호오 사레루 슈쿠후쿠오 우케마시타", "구약 시대에 이스라엘 백성은 하나님의 명령에 순종하여 유월절을 지킨 결과, 애굽에서 종살이하던 데서 해방되는 축복을 받았습니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 10, "それでは、新約時代の過越祭は誰が守りなさいと命じられたのか確認してみましょう。", "それでは、しんやくじだいのすぎこしさいはだれがまもりなさいとめいじられたのかかくにんしてみましょう。", "소레데와, 신야쿠 지다이노 스기코시사이와 다레가 마모리나사이토 메이지라레타노카 카쿠닌 시테 미마쇼오", "그러면 신약 시대의 유월절은 누가 지키라고 명하셨는지 확인해 봅시다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 11, "マタイによる福音書26章17節、イエスに命じられた通りにして、過越の食事を準備した。", "マタイによるふくいんしょにじゅうろくしょうじゅうななせつ、イエスにめいじられたとおりにして、すぎこしのしょくじをじゅんびした。", "마타이니 요루 후쿠인쇼 니주우로쿠쇼오 주우나나세츠, 이에스니 메이지라레타 토오리니 시테, 스기코시노 쇼쿠지오 준비 시타", "마태복음 26장 17절, 예수께서 명하신 대로 하여 유월절 음식을 준비하였다.", SRC_ETERNAL + " · 녹음 그대로 둠(관리자 2026-12-18): 이 말씀은 보통 26章19節"),
  sentence("mission-speech-eternal", 12, "新約時代にも、過越祭を神様が守りなさいと命じられました。", "しんやくじだいにも、すぎこしさいをかみさまがまもりなさいとめいじられました。", "신야쿠 지다이니모, 스기코시사이오 카미사마가 마모리나사이토 메이지라레마시타", "신약 시대에도 하나님께서 유월절을 지키라고 명하셨습니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 13, "それでは、新約時代にはなぜ過越祭を守りなさいと命じられたのでしょうか。", "それでは、しんやくじだいにはなぜすぎこしさいをまもりなさいとめいじられたのでしょうか。", "소레데와, 신야쿠 지다이니와 나제 스기코시사이오 마모리나사이토 메이지라레타노데쇼오카", "그러면 신약 시대에는 왜 유월절을 지키라고 명하셨을까요?", SRC_ETERNAL),
  sentence("mission-speech-eternal", 14, "それは、私たちを罪と死から解放させ、永遠の命をくださるためです。", "それは、わたしたちをつみとしからかいほうさせ、えいえんのいのちをくださるためです。", "소레와, 와타시타치오 츠미토 시카라 카이호오 사세, 에이엔노 이노치오 쿠다사루 타메데스", "그것은 우리를 죄와 사망에서 해방시키고 영생을 주시기 위해서입니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 15, "ヨハネによる福音書6章54節。私の肉を食べ、私の血を飲む者は永遠の命を得、私はその人を終わりの日に復活させる。", "ヨハネによるふくいんしょろくしょうごじゅうよんせつ。わたしのにくをたべ、わたしのちをのむものはえいえんのいのちをえ、わたしはそのひとをおわりのひにふっかつさせる。", "요하네니 요루 후쿠인쇼 로쿠쇼오 고주우욘세츠. 와타시노 니쿠오 타베, 와타시노 치오 노무 모노와 에이엔노 이노치오 에, 와타시와 소노 히토오 오와리노 히니 훅카츠 사세루", "요한복음 6장 54절. 내 살을 먹고 내 피를 마시는 자는 영생을 얻고, 마지막 날에 내가 그를 다시 살리리라.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 16, "永遠の命を得るためには、イエス様の肉と血を食べて飲まなければなりません。", "えいえんのいのちをえるためには、イエスさまのにくとちをたべてのまなければなりません。", "에이엔노 이노치오 에루 타메니와, 이에스사마노 니쿠토 치오 타베테 노마나케레바 나리마셍", "영생을 얻으려면 예수님의 살과 피를 먹고 마셔야 합니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 17, "それでは、イエス様の肉と血はどうすれば食べて飲むことができるでしょうか。", "それでは、イエスさまのにくとちはどうすればたべてのむことができるでしょうか。", "소레데와, 이에스사마노 니쿠토 치와 도오 스레바 타베테 노무 코토가 데키루데쇼오카", "그러면 예수님의 살과 피는 어떻게 하면 먹고 마실 수 있을까요?", SRC_ETERNAL),
  sentence("mission-speech-eternal", 18, "ルカによる福音書22章7節。行って、過越の食事ができるように準備しなさい。", "ルカによるふくいんしょにじゅうにしょうななせつ。いって、すぎこしのしょくじができるようにじゅんびしなさい。", "루카니 요루 후쿠인쇼 니주우니쇼오 나나세츠. 잇테, 스기코시노 쇼쿠지가 데키루 요오니 준비 시나사이", "누가복음 22장 7절. 가서 유월절 음식을 먹을 수 있도록 준비하라.", SRC_ETERNAL + " · 녹음 그대로 둠(관리자 2026-12-18): 이 말씀은 보통 22章8節"),
  sentence("mission-speech-eternal", 19, "続けて19節を見てみましょう。", "つづけてじゅうきゅうせつをみてみましょう。", "츠즈케테 주우큐우세츠오 미테 미마쇼오", "이어서 19절을 봅시다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 20, "イエスはパンを取り、私の体である。この杯は、あなた方のために流される私の血による新しい契約である。", "イエスはパンをとり、わたしのからだである。このさかずきは、あなたがたのためにながされるわたしのちによるあたらしいけいやくである。", "이에스와 팡오 토리, 와타시노 카라다데 아루. 코노 사카즈키와, 아나타가타노 타메니 나가사레루 와타시노 치니 요루 아타라시이 케이야쿠데 아루", "예수께서 떡을 가지사, 이것은 내 몸이다. 이 잔은 너희를 위하여 흘리는 내 피로 세우는 새 언약이다.", SRC_ETERNAL + " · 녹음 그대로 둠(관리자 2026-12-18): 19절(떡을 떼어 주심)과 20절(잔) 사이가 줄어 있음"),
  sentence("mission-speech-eternal", 21, "過越祭を守ることが、まさにイエス様の肉と血を食べて飲む方法です。", "すぎこしさいをまもることが、まさにイエスさまのにくとちをたべてのむほうほうです。", "스기코시사이오 마모루 코토가, 마사니 이에스사마노 니쿠토 치오 타베테 노무 호오호오데스", "유월절을 지키는 것이 바로 예수님의 살과 피를 먹고 마시는 방법입니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 22, "つまり、過越祭を守ることで永遠の命を得ることができます。", "つまり、すぎこしさいをまもることでえいえんのいのちをえることができます。", "츠마리, 스기코시사이오 마모루 코토데 에이엔노 이노치오 에루 코토가 데키마스", "다시 말해, 유월절을 지킴으로써 영생을 얻을 수 있습니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 23, "それで神様は過越祭を守りなさいと命じられたのです。", "それでかみさまはすぎこしさいをまもりなさいとめいじられたのです。", "소레데 카미사마와 스기코시사이오 마모리나사이토 메이지라레타노데스", "그래서 하나님께서 유월절을 지키라고 명하신 것입니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 24, "それでは神様はなぜそれほどまでに永遠の命をくださろうとなさったのでしょうか。", "それではかみさまはなぜそれほどまでにえいえんのいのちをくださろうとなさったのでしょうか。", "소레데와 카미사마와 나제 소레호도마데니 에이엔노 이노치오 쿠다사로오토 나삿타노데쇼오카", "그러면 하나님께서는 왜 그렇게까지 영생을 주시려고 하셨을까요?", SRC_ETERNAL),
  sentence("mission-speech-eternal", 25, "それは天国がどんなところなのかわかれば理解できます。", "それはてんごくがどんなところなのかわかればりかいできます。", "소레와 텡고쿠가 돈나 토코로나노카 와카레바 리카이 데키마스", "그것은 천국이 어떤 곳인지 알면 이해할 수 있습니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 26, "ヨハネの黙示録21章4節、もはや死はなく、天国は死がないところです。", "ヨハネのもくしろくにじゅういっしょうよんせつ、もはやしはなく、てんごくはしがないところです。", "요하네노 모쿠시로쿠 니주우잇쇼오 욘세츠, 모하야 시와 나쿠, 텡고쿠와 시가 나이 토코로데스", "요한계시록 21장 4절, 다시는 사망이 없고… 천국은 죽음이 없는 곳입니다.", SRC_ETERNAL + " · 녹음 그대로 둠(관리자 2026-12-18): 구절 인용과 설명이 한 문장"),
  sentence("mission-speech-eternal", 27, "いつかは死ぬ存在である私たちに永遠の命をくださって、天国へ連れていくために過越祭を守りなさいと命じられたのです。", "いつかはしぬそんざいであるわたしたちにえいえんのいのちをくださって、てんごくへつれていくためにすぎこしさいをまもりなさいとめいじられたのです。", "이츠카와 시누 손자이데 아루 와타시타치니 에이엔노 이노치오 쿠다삿테, 텡고쿠에 츠레테 이쿠 타메니 스기코시사이오 마모리나사이토 메이지라레타노데스", "언젠가는 죽을 존재인 우리에게 영생을 주셔서 천국으로 데려가시려고 유월절을 지키라고 명하신 것입니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 28, "それでは過越祭を守らない者たちはどうなるでしょうか。", "それではすぎこしさいをまもらないものたちはどうなるでしょうか。", "소레데와 스기코시사이오 마모라나이 모노타치와 도오 나루데쇼오카", "그러면 유월절을 지키지 않는 자들은 어떻게 될까요?", SRC_ETERNAL),
  sentence("mission-speech-eternal", 29, "マタイによる福音書7章21節、私に向かって主よ、主よと言う者がみな天の国に入るわけではない。", "マタイによるふくいんしょななしょうにじゅういっせつ、わたしにむかってしゅよ、しゅよというものがみなてんのくににはいるわけではない。", "마타이니 요루 후쿠인쇼 나나쇼오 니주우잇세츠, 와타시니 무캇테 슈요, 슈요토 유우 모노가 미나 텐노 쿠니니 하이루 와케데와 나이", "마태복음 7장 21절, 나더러 주여 주여 하는 자마다 다 천국에 들어갈 것이 아니요,", SRC_ETERNAL),
  sentence("mission-speech-eternal", 30, "私の天の父の御心を行う者だけが入るのである。", "わたしのてんのちちのみこころをおこなうものだけがはいるのである。", "와타시노 텐노 치치노 미코코로오 오코나우 모노다케가 하이루노데 아루", "다만 하늘에 계신 내 아버지의 뜻대로 행하는 자라야 들어가리라.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 31, "過越祭を守ることは誰の御心でしょうか。", "すぎこしさいをまもることはだれのみこころでしょうか。", "스기코시사이오 마모루 코토와 다레노 미코코로데쇼오카", "유월절을 지키는 것은 누구의 뜻일까요?", SRC_ETERNAL),
  sentence("mission-speech-eternal", 32, "神様の御心です。", "かみさまのみこころです。", "카미사마노 미코코로데스", "하나님의 뜻입니다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 33, "ですから過越祭を必ず守って永遠の命を得て、天国に向かっていく私たちになりましょう。", "ですからすぎこしさいをかならずまもってえいえんのいのちをえて、てんごくにむかっていくわたしたちになりましょう。", "데스카라 스기코시사이오 카나라즈 마못테 에이엔노 이노치오 에테, 텡고쿠니 무캇테 이쿠 와타시타치니 나리마쇼오", "그러므로 유월절을 꼭 지켜 영생을 얻고 천국을 향해 나아가는 우리가 됩시다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 34, "また過越祭を知らない世の人々に力強く過越祭を伝えましょう。", "またすぎこしさいをしらないよのひとびとにちからづよくすぎこしさいをつたえましょう。", "마타 스기코시사이오 시라나이 요노 히토비토니 치카라즈요쿠 스기코시사이오 츠타에마쇼오", "또 유월절을 모르는 세상 사람들에게 힘 있게 유월절을 전합시다.", SRC_ETERNAL),
  sentence("mission-speech-eternal", 35, "以上で発表を終わります。ありがとうございました。", "いじょうではっぴょうをおわります。ありがとうございました。", "이조오데 핫표오오 오와리마스. 아리가토오 고자이마시타", "이상으로 발표를 마치겠습니다. 감사합니다.", SRC_ETERNAL),
  // 천국 가족과 지상 가족 (2026-12-24): 낱말 8개, 문장 88개 (원문의 두세 문장 성경 구절은 한 문장씩 나눔)
  word("mission-heaven-family", 1, "写し", "うつし", "우츠시", "모형, 본뜬 것", SRC_FAMILY_WORD),
  word("mission-heaven-family", 2, "影", "かげ", "카게", "그림자", SRC_FAMILY_WORD),
  word("mission-heaven-family", 3, "聖所", "せいじょ", "세-조", "성소", SRC_FAMILY_WORD),
  word("mission-heaven-family", 4, "霊", "れい", "레-", "영", SRC_FAMILY_WORD),
  word("mission-heaven-family", 5, "血統", "けっとう", "켓토-", "혈통, 핏줄", SRC_FAMILY_WORD),
  word("mission-heaven-family", 6, "相続人", "そうぞくにん", "소-조쿠닌", "상속자 (후사)", SRC_FAMILY_WORD),
  word("mission-heaven-family", 7, "栄光", "えいこう", "에-코-", "영광", SRC_FAMILY_WORD),
  word("mission-heaven-family", 8, "苦難", "くなん", "쿠난", "고난", SRC_FAMILY_WORD),
  sentence("mission-heaven-family", 1, "この時間は「天の家族と地上の家族」というテーマで学びましょう。", "このじかんは「てんのかぞくとちじょうのかぞく」というテーマでまなびましょう。", "코노 지칸와 '텐노 카조쿠토 치조-노 카조쿠'토 유- 테-마데 마나비마쇼-.", "이 시간에는 '천국 가족과 지상 가족'이라는 주제를 공부하겠습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 2, "地上の制度は、天の制度の写しと影です。", "ちじょうのせいどは、てんのせいどのうつしとかげです。", "치조-노 세-도와, 텐노 세-도노 우츠시토 카게데스.", "지상 제도는 하늘 제도의 모형과 그림자입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 3, "その中でも、家族制度がよりそうだと言えます。", "そのなかでも、かぞくせいどがよりそうだといえます。", "소노 나카데모, 카조쿠 세-도가 요리 소-다토 이에마스.", "그중에서 가족 제도가 더욱 그러합니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 4, "ヘブライ人への手紙8章5節、この祭司たちは、天にあるものの写しであり影であるものに仕えており", "ヘブライじんへのてがみはっしょうごせつ、このさいしたちは、てんにあるもののうつしでありかげであるものにつかえており", "헤부라이진에노 테가미 핫쇼- 고세츠, 코노 사이시타치와, 텐니 아루 모노노 우츠시데 아리 카게데 아루 모노니 츠카에테 오리", "히브리서 8장 5절, 저희가 섬기는 것은 하늘에 있는 것의 모형과 그림자라", SRC_FAMILY),
  sentence("mission-heaven-family", 5, "地上の聖所は、天の聖所の写しと影です。", "ちじょうのせいじょは、てんのせいじょのうつしとかげです。", "치조-노 세-조와, 텐노 세-조노 우츠시토 카게데스.", "지상 성소는 하늘 성소의 모형과 그림자입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 6, "では、どうすれば天の聖所について理解できるでしょうか？", "では、どうすればてんのせいじょについてりかいできるでしょうか？", "데와, 도-스레바 텐노 세-조니 츠이테 리카이 데키루데쇼-카?", "우리는 하늘 성소를 어떻게 이해할 수 있을까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 7, "地の聖所を研究すれば、理解できます。", "ちのせいじょをけんきゅうすれば、りかいできます。", "치노 세-조오 켄큐-스레바, 리카이 데키마스.", "지상 성소를 통해서 이해할 수 있습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 8, "なぜなら、地上の聖所は天の聖所の写しと影だからです。", "なぜなら、ちじょうのせいじょはてんのせいじょのうつしとかげだからです。", "나제나라, 치조-노 세-조와 텐노 세-조노 우츠시토 카게다카라데스.", "왜냐하면 지상 성소는 하늘 성소의 모형과 그림자이기 때문입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 9, "家族制度も同じです。", "かぞくせいどもおなじです。", "카조쿠 세-도모 오나지데스.", "가족 제도도 이와 같습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 10, "私たちは、どうすれば天の家族について理解できるでしょうか？", "わたしたちは、どうすればてんのかぞくについてりかいできるでしょうか？", "와타시타치와, 도-스레바 텐노 카조쿠니 츠이테 리카이 데키루데쇼-카?", "우리가 천국 가족을 어떻게 이해할 수 있을까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 11, "地上の家族は、天の家族の写しと影です。", "ちじょうのかぞくは、てんのかぞくのうつしとかげです。", "치조-노 카조쿠와, 텐노 카조쿠노 우츠시토 카게데스.", "지상 가족은 천국 가족의 모형과 그림자입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 12, "地上の家族を見れば、理解できます。", "ちじょうのかぞくをみれば、りかいできます。", "치조-노 카조쿠오 미레바, 리카이 데키마스.", "지상 가족을 통해서 이해할 수 있습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 13, "地上の家族は、お父さん・お母さん、そして子供で構成されています。", "ちじょうのかぞくは、おとうさん・おかあさん、そしてこどもでこうせいされています。", "치조-노 카조쿠와, 오토-상 오카-상, 소시테 코도모데 코-세-사레테 이마스.", "지상 가족은 아버지, 어머니, 그리고 자녀로 이루어집니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 14, "天の家族は、どうでしょうか？", "てんのかぞくは、どうでしょうか？", "텐노 카조쿠와, 도-데쇼-카?", "천국 가족은 어떠할까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 15, "天の家族もお父さん・お母さん、そして子供で構成されています。", "てんのかぞくもおとうさん・おかあさん、そしてこどもでこうせいされています。", "텐노 카조쿠모 오토-상 오카-상, 소시테 코도모데 코-세-사레테 이마스.", "천국 가족도 아버지, 어머니, 그리고 자녀들로 이루어집니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 16, "これについて、聖書で調べてみましょう。", "これについて、せいしょでしらべてみましょう。", "코레니 츠이테, 세-쇼데 시라베테 미마쇼-.", "이런 사실을 성경을 통해 살펴봅시다.", SRC_FAMILY),
  sentence("mission-heaven-family", 17, "まずは家族のうち、お父さんからみていきましょう。", "まずはかぞくのうち、おとうさんからみていきましょう。", "마즈와 카조쿠노 우치, 오토-상카라 미테 이키마쇼-.", "먼저 가족의 구성원 중에 아버지에 대해 살펴봅시다.", SRC_FAMILY),
  sentence("mission-heaven-family", 18, "ヘブライ人への手紙12章9節、わたしたちには、鍛えてくれる肉の父があり、その父を尊敬していました。", "ヘブライじんへのてがみじゅうにしょうきゅうせつ、わたしたちには、きたえてくれるにくのちちがあり、そのちちをそんけいしていました。", "헤부라이진에노 테가미 쥬-니쇼- 큐-세츠, 와타시타치니와, 키타에테 쿠레루 니쿠노 치치가 아리, 소노 치치오 송케-시테 이마시타.", "히브리서 12장 9절, 우리 육체의 아버지가 우리를 징계하여도 공경하였거늘", SRC_FAMILY),
  sentence("mission-heaven-family", 19, "それなら、なおさら、霊の父に服従して生きるのが当然ではないでしょうか。", "それなら、なおさら、れいのちちにふくじゅうしていきるのがとうぜんではないでしょうか。", "소레나라, 나오사라, 레-노 치치니 후쿠쥬-시테 이키루노가 토-젠데와 나이데쇼-카.", "하물며 모든 영의 아버지께 더욱 복종하여 살려 하지 않겠느냐", SRC_FAMILY),
  sentence("mission-heaven-family", 20, "聖書は「肉の父を尊敬するように、霊の父にも服従しなさい」と教えています。", "せいしょは「にくのちちをそんけいするように、れいのちちにもふくじゅうしなさい」とおしえています。", "세-쇼와 '니쿠노 치치오 송케-스루 요-니, 레-노 치치니모 후쿠쥬-시나사이'토 오시에테 이마스.", "성경은 육체의 아버지를 공경하듯 영의 아버지께 복종하라고 가르칩니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 21, "これは、地上の家族が天の家族の写しと影だからです。", "これは、ちじょうのかぞくがてんのかぞくのうつしとかげだからです。", "코레와, 치조-노 카조쿠가 텐노 카조쿠노 우츠시토 카게다카라데스.", "이는 지상 가족이 천국 가족의 모형과 그림자이기 때문입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 22, "地上の家族にお父さんがいるように、天の家族にもお父さんがいます。", "ちじょうのかぞくにおとうさんがいるように、てんのかぞくにもおとうさんがいます。", "치조-노 카조쿠니 오토-상가 이루 요-니, 텐노 카조쿠니모 오토-상가 이마스.", "지상 가족에 아버지가 있듯이 천국 가족에도 영의 아버지가 계십니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 23, "イエス様は「霊の父」の存在について教えてくださいました。", "イエスさまは「れいのちち」のそんざいについておしえてくださいました。", "이에스사마와 '레-노 치치'노 손자이니 츠이테 오시에테 쿠다사이마시타.", "예수님께서는 영의 아버지에 대하여 알려주셨습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 24, "マタイによる福音書6章9節、天におられるわたしたちの父よ", "マタイによるふくいんしょろくしょうきゅうせつ、てんにおられるわたしたちのちちよ", "마타이니 요루 후쿠인쇼 로쿠쇼- 큐-세츠, 텐니 오라레루 와타시타치노 치치요", "마태복음 6장 9절, 하늘에 계신 우리 아버지여", SRC_FAMILY),
  sentence("mission-heaven-family", 25, "イエス様は「神様が私たちの霊の父」だと言われました。", "イエスさまは「かみさまがわたしたちのれいのちち」だといわれました。", "이에스사마와 '카미사마가 와타시타치노 레-노 치치'다토 이와레마시타.", "예수님은 하나님이 우리 영의 아버지라고 하셨습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 26, "天の家族には、霊の父がいらっしゃいます。", "てんのかぞくには、れいのちちがいらっしゃいます。", "텐노 카조쿠니와, 레-노 치치가 이랏샤이마스.", "천국 가족에는 영의 아버지가 계십니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 27, "「父」という言葉は、その人に子供がいることが前提条件です。", "「ちち」ということばは、そのひとにこどもがいることがぜんていじょうけんです。", "'치치'토 유- 코토바와, 소노 히토니 코도모가 이루 코토가 젠테- 죠-켄데스.", "아버지라는 말에서 그 자녀가 있음을 알 수 있습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 28, "よって地上の家族には、父だけでなく子供もいます。", "よってちじょうのかぞくには、ちちだけでなくこどももいます。", "욧테 치조-노 카조쿠니와, 치치다케데 나쿠 코도모모 이마스.", "그래서 지상 가족에는 아버지뿐만 아니라 자녀들도 있습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 29, "その子供たちは、互いに「兄弟姉妹」と呼び合います。", "そのこどもたちは、たがいに「きょうだいしまい」とよびあいます。", "소노 코도모타치와, 타가이니 '쿄-다이 시마이'토 요비아이마스.", "그 자녀들은 서로를 형제자매라고 부릅니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 30, "天の家族は、どうでしょうか？", "てんのかぞくは、どうでしょうか？", "텐노 카조쿠와, 도-데쇼-카?", "천국 가족은 어떠할까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 31, "地上の家族は、天の家族の写しと影です。", "ちじょうのかぞくは、てんのかぞくのうつしとかげです。", "치조-노 카조쿠와, 텐노 카조쿠노 우츠시토 카게데스.", "지상 가족은 천국 가족의 모형과 그림자입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 32, "天の家族にも霊の子供たちがいるかどうか、調べてみましょう。", "てんのかぞくにもれいのこどもたちがいるかどうか、しらべてみましょう。", "텐노 카조쿠니모 레-노 코도모타치가 이루카 도-카, 시라베테 미마쇼-.", "천국 가족에도 영의 자녀들이 있는지 살펴봅시다.", SRC_FAMILY + " · 뜻은 일본어에 맞춤(자료: 천국 가족에도 영의 자녀들이 있습니다)"),
  sentence("mission-heaven-family", 33, "コリントの信徒への手紙二、6章17節から18節、そうすれば、わたしはあなたがたを受け入れ、父となり、あなたがたはわたしの息子、娘となる。", "コリントのしんとへのてがみに、ろくしょうじゅうななせつからじゅうはっせつ、そうすれば、わたしはあなたがたをうけいれ、ちちとなり、あなたがたはわたしのむすこ、むすめとなる。", "코린토노 신토에노 테가미 니, 로쿠쇼- 쥬-나나세츠카라 쥬-핫세츠, 소-스레바, 와타시와 아나타가타오 우케이레, 치치토 나리, 아나타가타와 와타시노 무스코, 무스메토 나루.", "고린도후서 6장 17~18절, 너희에게 아버지가 되고 너희는 내게 자녀가 되리라", SRC_FAMILY),
  sentence("mission-heaven-family", 34, "全能の主はこう仰せられる。", "ぜんのうのしゅはこうおおせられる。", "젠노-노 슈와 코- 오-세라레루.", "전능하신 주의 말씀이니라", SRC_FAMILY),
  sentence("mission-heaven-family", 35, "聖書は、私たちが「神様の子供たち」だと教えています。", "せいしょは、わたしたちが「かみさまのこどもたち」だとおしえています。", "세-쇼와, 와타시타치가 '카미사마노 코도모타치'다토 오시에테 이마스.", "성경은 우리가 하나님의 자녀들이라고 알려줍니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 36, "天の家族には、霊の父と霊の兄弟姉妹がいます。", "てんのかぞくには、れいのちちとれいのきょうだいしまいがいます。", "텐노 카조쿠니와, 레-노 치치토 레-노 쿄-다이 시마이가 이마스.", "천국 가족에는 영의 아버지와 영의 형제자매가 있습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 37, "でも、お父さんと子供だけで完全な家族だといえますか？", "でも、おとうさんとこどもだけでかんぜんなかぞくだといえますか？", "데모, 오토-상토 코도모다케데 칸젠나 카조쿠다토 이에마스카?", "그런데 아버지와 자녀만으로 가족이 이루어질 수 있겠습니까?", SRC_FAMILY),
  sentence("mission-heaven-family", 38, "その子を産んでくれたお母さんが、必ずいなければなりません。", "そのこをうんでくれたおかあさんが、かならずいなければなりません。", "소노 코오 운데 쿠레타 오카-상가, 카나라즈 이나케레바 나리마셍.", "자녀를 낳으시는 어머니가 반드시 계셔야 합니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 39, "地上の家族には、お母さんがいます。", "ちじょうのかぞくには、おかあさんがいます。", "치조-노 카조쿠니와, 오카-상가 이마스.", "지상 가족에는 어머니가 있습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 40, "地上の家族は、天の家族の写しと影です。", "ちじょうのかぞくは、てんのかぞくのうつしとかげです。", "치조-노 카조쿠와, 텐노 카조쿠노 우츠시토 카게데스.", "지상 가족은 천국 가족의 모형과 그림자입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 41, "天の家族は、どうでしょうか？", "てんのかぞくは、どうでしょうか？", "텐노 카조쿠와, 도-데쇼-카?", "천국 가족은 어떠할까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 42, "天の家族にも霊の母がいらっしゃるかどうか、確認してみましょう。", "てんのかぞくにもれいのははがいらっしゃるかどうか、かくにんしてみましょう。", "텐노 카조쿠니모 레-노 하하가 이랏샤루카 도-카, 카쿠닌시테 미마쇼-.", "천국 가족에도 영의 어머니가 계시는지 확인해 봅시다.", SRC_FAMILY + " · 뜻은 일본어에 맞춤(자료: 천국 가족에도 영의 어머니가 계십니다)"),
  sentence("mission-heaven-family", 43, "ガラテヤの信徒への手紙4章26節、天のエルサレムは、いわば自由な身の女であって、これは私たちの母です。", "ガラテヤのしんとへのてがみよんしょうにじゅうろくせつ、てんのエルサレムは、いわばじゆうなみのおんなであって、これはわたしたちのははです。", "가라테야노 신토에노 테가미 욘쇼- 니쥬-로쿠세츠, 텐노 에루사레무와, 이와바 지유-나 미노 온나데 앗테, 코레와 와타시타치노 하하데스.", "갈라디아서 4장 26절, 오직 위에 있는 예루살렘은 자유자니 곧 우리 어머니라", SRC_FAMILY),
  sentence("mission-heaven-family", 44, "「天のエルサレム」は、誰だといいましたか？", "「てんのエルサレム」は、だれだといいましたか？", "'텐노 에루사레무'와, 다레다토 이-마시타카?", "위에 있는 예루살렘은 누구십니까?", SRC_FAMILY),
  sentence("mission-heaven-family", 45, "わたしたちの母です。", "わたしたちのははです。", "와타시타치노 하하데스.", "우리 어머니입니다.", SRC_FAMILY + " · 자료의 대답 (わたしたちの母)을 카드로"),
  sentence("mission-heaven-family", 46, "ここで「わたしたち」というのは、救いを受ける神様の子供たちのことです。", "ここで「わたしたち」というのは、すくいをうけるかみさまのこどもたちのことです。", "코코데 '와타시타치'토 유- 노와, 스쿠이오 우케루 카미사마노 코도모타치노 코토데스.", "여기서 '우리'는 구원받을 '하나님의 자녀'입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 47, "救いを受ける神様の子供たちには、霊の母がいらっしゃいます。", "すくいをうけるかみさまのこどもたちには、れいのははがいらっしゃいます。", "스쿠이오 우케루 카미사마노 코도모타치니와, 레-노 하하가 이랏샤이마스.", "하나님의 자녀들에게는 영의 어머니가 계십니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 48, "もし私たちが霊の母を否認すれば、どうなるでしょうか？", "もしわたしたちがれいのははをひにんすれば、どうなるでしょうか？", "모시 와타시타치가 레-노 하하오 히닌스레바, 도- 나루데쇼-카?", "만일 우리가 영의 어머니를 부인한다면 어떻게 될까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 49, "救いを受ける「わたしたち」にはなれません。", "すくいをうける「わたしたち」にはなれません。", "스쿠이오 우케루 '와타시타치'니와 나레마셍.", "구원받을 '우리'가 될 수 없습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 50, "霊の母を否認する教会は、どうなりますか？", "れいのははをひにんするきょうかいは、どうなりますか？", "레-노 하하오 히닌스루 쿄-카이와, 도- 나리마스카?", "영의 어머니를 부인하는 교회는 어떻게 될까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 51, "聖書を否認する教会なので、救いを受けられません。", "せいしょをひにんするきょうかいなので、すくいをうけられません。", "세-쇼오 히닌스루 쿄-카이나노데, 스쿠이오 우케라레마셍.", "성경을 부인하는 교회이기에 구원받을 수 없습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 52, "肉の子供は、肉の母親から命をもらい受けます。", "にくのこどもは、にくのははおやからいのちをもらいうけます。", "니쿠노 코도모와, 니쿠노 하하오야카라 이노치오 모라이 우케마스.", "육의 자녀는 육의 어머니를 통해 생명을 얻습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 53, "これと同じで、霊の子供も霊の母から永遠の命を授かります。", "これとおなじで、れいのこどももれいのははからえいえんのいのちをさずかります。", "코레토 오나지데, 레-노 코도모모 레-노 하하카라 에-엔노 이노치오 사즈카리마스.", "이와 같이 영의 자녀도 영의 어머니를 통해 영생을 얻습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 54, "よって私たちは、霊の父と霊の母の両方を信じなければなりません。", "よってわたしたちは、れいのちちとれいのははのりょうほうをしんじなければなりません。", "욧테 와타시타치와, 레-노 치치토 레-노 하하노 료-호-오 신지나케레바 나리마셍.", "그러므로 우리는 영의 아버지와 영의 어머니를 다 믿어야 합니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 55, "では、どうすれば天の家族になれますか？", "では、どうすればてんのかぞくになれますか？", "데와, 도-스레바 텐노 카조쿠니 나레마스카?", "그렇다면 어떻게 천국 가족이 될 수 있을까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 56, "家族は、血縁で結ばれた関係です。", "かぞくは、けつえんでむすばれたかんけいです。", "카조쿠와, 케츠엔데 무스바레타 칸케-데스.", "가족은 피로 맺어진 사이입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 57, "この地では、子供たちは両親の血統を受け継ぎます。", "このちでは、こどもたちはりょうしんのけっとうをうけつぎます。", "코노 치데와, 코도모타치와 료-신노 켓토-오 우케츠기마스.", "이 땅에서 자녀는 부모의 피를 물려받습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 58, "地上の家族は、天の家族の写しと影です。", "ちじょうのかぞくは、てんのかぞくのうつしとかげです。", "치조-노 카조쿠와, 텐노 카조쿠노 우츠시토 카게데스.", "지상 가족은 천국 가족의 모형과 그림자입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 59, "天の家族は、どうでしょうか？", "てんのかぞくは、どうでしょうか？", "텐노 카조쿠와, 도-데쇼-카?", "천국 가족은 어떠할까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 60, "天の子供も、天の両親の血統を受け継ぎます。", "てんのこどもも、てんのりょうしんのけっとうをうけつぎます。", "텐노 코도모모, 텐노 료-신노 켓토-오 우케츠기마스.", "하늘 자녀도 하늘 부모의 피를 물려받습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 61, "どうすれば天の両親の血統を受け継ぐことができるのでしょうか？", "どうすればてんのりょうしんのけっとうをうけつぐことができるのでしょうか？", "도-스레바 텐노 료-신노 켓토-오 우케츠구 코토가 데키루노데쇼-카?", "어떻게 하늘 부모의 피를 물려받을 수 있을까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 62, "ルカによる福音書22章20節、この杯はあなたがたのために流される、わたしの血による新しい契約である。", "ルカによるふくいんしょにじゅうにしょうにじゅっせつ、このさかずきはあなたがたのためにながされる、わたしのちによるあたらしいけいやくである。", "루카니 요루 후쿠인쇼 니쥬-니쇼- 니쥿세츠, 코노 사카즈키와 아나타가타노 타메니 나가사레루, 와타시노 치니 요루 아타라시- 케-야쿠데 아루.", "누가복음 22장 20절, 이 잔은 내 피로 세우는 새 언약이니 곧 너희를 위하여 붓는 것이라", SRC_FAMILY),
  sentence("mission-heaven-family", 63, "何を指して「イエス様の血」だと言われましたか？", "なにをさして「イエスさまのち」だといわれましたか？", "나니오 사시테 '이에스사마노 치'다토 이와레마시타카?", "무엇을 예수님의 피라고 하셨습니까?", SRC_FAMILY),
  sentence("mission-heaven-family", 64, "過越祭のぶどう酒です。", "すぎこしさいのぶどうしゅです。", "스기코시사이노 부도-슈데스.", "유월절 포도주입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 65, "私たちは過越祭を守ることによって、天の両親の血統を受け継ぐことができます。", "わたしたちはすぎこしさいをまもることによって、てんのりょうしんのけっとうをうけつぐことができます。", "와타시타치와 스기코시사이오 마모루 코토니 욧테, 텐노 료-신노 켓토-오 우케츠구 코토가 데키마스.", "우리는 유월절로써 하늘 부모의 피를 물려받습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 66, "また過越祭を守って初めて、神様を「お父さん」「お母さん」と呼ぶことができます。", "またすぎこしさいをまもってはじめて、かみさまを「おとうさん」「おかあさん」とよぶことができます。", "마타 스기코시사이오 마못테 하지메테, 카미사마오 '오토-상' '오카-상'토 요부 코토가 데키마스.", "또한 유월절을 지켜야 하나님을 '아버지, 어머니'라고 부를 수 있습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 67, "過越祭は、私たちが天の両親の子であることを証しする真理です。", "すぎこしさいは、わたしたちがてんのりょうしんのこであることをあかしするしんりです。", "스기코시사이와, 와타시타치가 텐노 료-신노 코데 아루 코토오 아카시스루 신리데스.", "유월절은 우리가 하늘 부모의 자녀임을 증거하는 진리입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 68, "では、神様の子になるというのは、どういう意味でしょうか？", "では、かみさまのこになるというのは、どういういみでしょうか？", "데와, 카미사마노 코니 나루토 유- 노와, 도- 유- 이미데쇼-카?", "그렇다면 하나님의 자녀가 된다는 것은 무슨 뜻일까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 69, "「神様の相続人として永遠なる天国を受け継ぐ」という意味です。", "「かみさまのそうぞくにんとしてえいえんなるてんごくをうけつぐ」といういみです。", "'카미사마노 소-조쿠닌토 시테 에-엔나루 텐고쿠오 우케츠구'토 유- 이미데스.", "하나님의 후사로서 영원한 천국을 물려받는다는 것입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 70, "この地では、王の後継者として国を受け継ぐことは大いなる栄光です。", "このちでは、おうのこうけいしゃとしてくにをうけつぐことはおおいなるえいこうです。", "코노 치데와, 오-노 코-케-샤토 시테 쿠니오 우케츠구 코토와 오-이나루 에-코-데스.", "이 땅에서 왕의 후사로서 나라를 물려받는 것은 큰 영광입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 71, "私たちは、全宇宙の王であられる神様の相続人です。", "わたしたちは、ぜんうちゅうのおうであられるかみさまのそうぞくにんです。", "와타시타치와, 젠우츄-노 오-데 아라레루 카미사마노 소-조쿠닌데스.", "우리는 온 우주의 왕이신 하나님의 후사들입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 72, "私たちは将来、天国を受け継ぐことになっています。", "わたしたちはしょうらい、てんごくをうけつぐことになっています。", "와타시타치와 쇼-라이, 텐고쿠오 우케츠구 코토니 낫테 이마스.", "우리는 장차 천국을 물려받을 것입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 73, "どれほど胸がときめくような栄光でしょうか？", "どれほどむねがときめくようなえいこうでしょうか？", "도레호도 무네가 토키메쿠 요-나 에-코-데쇼-카?", "이 얼마나 가슴 벅찬 영광입니까?", SRC_FAMILY),
  sentence("mission-heaven-family", 74, "では、私たちは天国の相続人として何をすべきでしょうか？", "では、わたしたちはてんごくのそうぞくにんとしてなにをすべきでしょうか？", "데와, 와타시타치와 텐고쿠노 소-조쿠닌토 시테 나니오 스베키데쇼-카?", "그렇다면 천국의 후사로서 무엇을 해야 할까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 75, "ローマの信徒への手紙8章16節から18節、この霊こそは、わたしたちが神の子供であることを、わたしたちの霊と一緒になって証ししてくださいます。", "ローマのしんとへのてがみはっしょうじゅうろくせつからじゅうはっせつ、このれいこそは、わたしたちがかみのこどもであることを、わたしたちのれいといっしょになってあかししてくださいます。", "로-마노 신토에노 테가미 핫쇼- 쥬-로쿠세츠카라 쥬-핫세츠, 코노 레-코소와, 와타시타치가 카미노 코도모데 아루 코토오, 와타시타치노 레-토 잇쇼니 낫테 아카시시테 쿠다사이마스.", "로마서 8장 16~18절, 성령이 친히 우리 영으로 더불어 우리가 하나님의 자녀인 것을 증거하시나니", SRC_FAMILY + " · 자료의 （聖霊）는 소리 내어 읽는 말이 아니라서 뺌"),
  sentence("mission-heaven-family", 76, "もし子供であれば、相続人でもあります。", "もしこどもであれば、そうぞくにんでもあります。", "모시 코도모데 아레바, 소-조쿠닌데모 아리마스.", "자녀이면 또한 후사", SRC_FAMILY),
  sentence("mission-heaven-family", 77, "神の相続人、しかもキリストと共同の相続人です。", "かみのそうぞくにん、しかもキリストときょうどうのそうぞくにんです。", "카미노 소-조쿠닌, 시카모 키리스토토 쿄-도-노 소-조쿠닌데스.", "곧 하나님의 후사요 그리스도와 함께한 후사니", SRC_FAMILY),
  sentence("mission-heaven-family", 78, "キリストと共に苦しむなら、共にその栄光をも受けるからです。", "キリストとともにくるしむなら、ともにそのえいこうをもうけるからです。", "키리스토토 토모니 쿠루시무나라, 토모니 소노 에-코-오모 우케루카라데스.", "우리가 그와 함께 영광을 받기 위하여 고난도 함께 받아야 될 것이니라", SRC_FAMILY),
  sentence("mission-heaven-family", 79, "現在の苦しみは、将来わたしたちに現されるはずの栄光に比べると、取るに足りないとわたしは思います。", "げんざいのくるしみは、しょうらいわたしたちにあらわされるはずのえいこうにくらべると、とるにたりないとわたしはおもいます。", "겐자이노 쿠루시미와, 쇼-라이 와타시타치니 아라와사레루 하즈노 에-코-니 쿠라베루토, 토루니 타리나이토 와타시와 오모이마스.", "생각건대 현재의 고난은 장차 우리에게 나타날 영광과 족히 비교할 수 없도다", SRC_FAMILY),
  sentence("mission-heaven-family", 80, "私たちは神様の相続人として、福音を伝えながら苦難をも受けねばなりません。", "わたしたちはかみさまのそうぞくにんとして、ふくいんをつたえながらくなんをもうけねばなりません。", "와타시타치와 카미사마노 소-조쿠닌토 시테, 후쿠인오 츠타에나가라 쿠난오모 우케네바 나리마셍.", "우리는 하나님의 후사로서 복음을 위한 고난을 받아야 합니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 81, "なぜ、この地で福音による苦難をも受けねばならないのでしょうか？", "なぜ、このちでふくいんによるくなんをもうけねばならないのでしょうか？", "나제, 코노 치데 후쿠인니 요루 쿠난오모 우케네바 나라나이노데쇼-카?", "왜 복음의 고난을 받아야 할까요?", SRC_FAMILY),
  sentence("mission-heaven-family", 82, "将来、神様が下さる大いなる栄光を受けるためです。", "しょうらい、かみさまがくださるおおいなるえいこうをうけるためです。", "쇼-라이, 카미사마가 쿠다사루 오-이나루 에-코-오 우케루 타메데스.", "장차 하나님께서 주실 큰 영광을 받기 위해서입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 83, "天国の栄光は、この地での苦しみとは全く比べ物になりません。", "てんごくのえいこうは、このちでのくるしみとはまったくくらべものになりません。", "텐고쿠노 에-코-와, 코노 치데노 쿠루시미토와 맛타쿠 쿠라베모노니 나리마셍.", "천국의 영광은 이 땅의 고난과 족히 비교할 수 없습니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 84, "天国の栄光を思い描きながら、この地での迫害や苦難を乗り越えましょう。", "てんごくのえいこうをおもいえがきながら、このちでのはくがいやくなんをのりこえましょう。", "텐고쿠노 에-코-오 오모이에가키나가라, 코노 치데노 하쿠가이야 쿠난오 노리코에마쇼-.", "천국의 영광을 생각하며 고난을 이깁시다.", SRC_FAMILY),
  sentence("mission-heaven-family", 85, "私たちは、神様の血統を受け継ぐ天の子供です。", "わたしたちは、かみさまのけっとうをうけつぐてんのこどもです。", "와타시타치와, 카미사마노 켓토-오 우케츠구 텐노 코도모데스.", "우리는 하나님의 피를 이어받은 하늘 자녀입니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 86, "私たちは、この世の人々とは生き方にはっきりとした違いがなければなりません。", "わたしたちは、このよのひとびととはいきかたにはっきりとしたちがいがなければなりません。", "와타시타치와, 코노 요노 히토비토토와 이키카타니 핫키리토 시타 치가이가 나케레바 나리마셍.", "우리의 삶은 세상 사람들의 삶과는 분명히 달라야 합니다.", SRC_FAMILY),
  sentence("mission-heaven-family", 87, "少しばかり現実が苦しくても、神様の子としてのプライドを忘れずに勝利しましょう。", "すこしばかりげんじつがくるしくても、かみさまのことしてのプライドをわすれずにしょうりしましょう。", "스코시바카리 겐지츠가 쿠루시쿠테모, 카미사마노 코토 시테노 푸라이도오 와스레즈니 쇼-리시마쇼-.", "현실이 조금 힘들어도 자부심과 긍지를 가지고 이겨냅시다.", SRC_FAMILY),
  sentence("mission-heaven-family", 88, "堂々と自信を持って、福音の道を歩んでいきましょう。", "どうどうとじしんをもって、ふくいんのみちをあゆんでいきましょう。", "도-도-토 지신오 못테, 후쿠인노 미치오 아윤데 이키마쇼-.", "당당하고 자신감 있게 복음의 길을 걸어갑시다.", SRC_FAMILY),
];

/**
 * 5분 스피치 1편 기본(바인더) 순서: 대본 36문장 사이에 그림 속 한글 발음 줄(s37~s49)을 그 그림의 자리에 끼운다.
 * s38(일본에서는 지진이 많지요?)은 무례하게 들릴 수 있어 뺐다 (2026-12-05 관리자). s37(하마스·이스라엘, 러시아·우크라이나 전쟁)도 뺐다 (2026-12-06 관리자).
 * 두 문장이던 카드(s2·s19·s36)는 한 문장씩 나눠 뒤 문장을 s50·s51·s52로 바로 뒤에 둔다 (2026-12-24 관리자: 초보에게 두 문장은 힘들다).
 * 1쪽은 「핵전쟁, 테러, 지진」(s4)으로 끝나 2쪽 「코로나 같은 전염병…」(s5)으로 이어지고, 「성경에서 그 해답을 찾아봅시다」(s7)는 2쪽 마지막 (2026-12-06 관리자).
 */
const SPEECH_BASIC_ORDER = ["s1","s2","s50","s3","s4","s5","s39","s40","s6","s7","s8","s41","s42","s9","s10","s11","s12","s13","s14","s15","s16","s43","s17","s18","s44","s19","s51","s20","s21","s45","s22","s46","s23","s47","s24","s25","s26","s48","s27","s28","s29","s30","s49","s31","s32","s33","s34","s35","s36","s52"];
/** 바인더 낱말 순서: 쪽 순서대로 (표지 → 1쪽 … → 마무리 인사). 낱말이 5개보다 많아서 문장은 낱말 다음 번호부터 매긴다. */
const SPEECH_BASIC_WORD_ORDER = ["w1","w6","w7","w8","w9","w10","w11","w12","w13","w14","w15","w16","w17","w18","w19","w20","w21","w22","w23","w24","w2","w5","w25","w26","w27","w28","w29","w30","w3","w4","w31","w32","w33","w34","w35","w36","w37","w38","w39","w40","w54","w41","w42","w43","w44","w45","w46","w47","w48","w49","w50","w51","w52","w53"];
SPEECH_BASIC_WORD_ORDER.forEach((w, k) => {
  const it = ITEMS.find((x) => x.id === `mission-speech-basic-${w}`);
  if (it) it.sort_order = 1 + k;
});
SPEECH_BASIC_ORDER.forEach((s, k) => {
  const it = ITEMS.find((x) => x.id === `mission-speech-basic-${s}`);
  if (it) it.sort_order = 1 + SPEECH_BASIC_WORD_ORDER.length + k;
});
/** 영생의 길 유월절·천국 가족과 지상 가족: 낱말이 8개라 문장은 9번부터 (원고 순서 그대로) */
ITEMS.forEach((it) => {
  if ((it.chapter_id === "mission-speech-eternal" || it.chapter_id === "mission-heaven-family") && it.kind === "sentence") it.sort_order += 3;
});
/** 유월절 함께 지키기와 침례 권면 순서 (2026-12-05): 유월절을 지키자 → 침례가 필요하다 → 왜·어떻게 → 권하기 → 망설일 때 */
const BAPTISM_ORDER = ["s6", "s7", "s8", "s1", "s2", "s9", "s10", "s3", "s4", "s5", "s11", "s12", "s13", "s14"];
BAPTISM_ORDER.forEach((s, k) => {
  const it = ITEMS.find((x) => x.id === `mission-baptism-${s}`);
  if (it) it.sort_order = 6 + k;
});
/**
 * 5분 스피치 1편 발표 순서 (2026-12-04 관리자): 주제 소개 → 매일 듣는 재앙 소식 → 재앙의 종류 → 닥치면 어떻게 살까 →
 * 사람의 힘으로는 어렵지만 성경이 알려 준다 → 노아 → 오늘날 구원의 장소(불 재앙 예언 → 시온) → 시온에서 어떻게(유월절) → 유월절 설명.
 * 롯 이야기(s9~s11)와 "재앙이 넘어가는 장소를 아세요?"(s3, 주제 소개 문장과 겹침)는 빼고, 나머지는 이 순서로 다시 번호를 매긴다.
 */
const SPEECH1_ORDER = ["s33","s34","s1","s2","s35","s4","s5","s6","s7","s8","s12","s36","s13","s14","s15","s16","s17","s37","s18","s19","s20","s21","s22","s23","s24","s25","s26","s27","s28","s29","s30","s31","s32"];
{
  const keep = new Set(SPEECH1_ORDER.map((s) => `mission-speech-1-${s}`));
  for (let k = ITEMS.length - 1; k >= 0; k--) {
    const it = ITEMS[k];
    if (it.chapter_id === "mission-speech-1" && it.kind === "sentence" && !keep.has(it.id)) ITEMS.splice(k, 1);
  }
  SPEECH1_ORDER.forEach((s, k) => {
    const it = ITEMS.find((x) => x.id === `mission-speech-1-${s}`);
    if (it) it.sort_order = 6 + k;
  });
}

// 두 문장이던 카드를 한 문장씩 나눈 것 (2026-12-24 관리자: "2문장이라 초보한테 힘들어 1문장씩 나눠줘").
// 앞 문장은 원래 카드(id 그대로)에 남기고, 뒤 문장은 새 번호 카드로 바로 뒤에 둔다.
// 바인더(mission-speech-basic)와 천국 가족 챕터는 카드 정의에서 직접 나눴다.
//
// 상황극 첫 문장(opening_item_id)인 카드는 대화를 시작할 때 뒤 카드와 이어서 말한다 (talk/page.tsx SPLIT_NEXT),
// 「もしもし、こんにちは。」만 말하고 누구인지 밝히지 않으면 대화가 어색해서.

export type SplitPart = { ja: string; reading: string; pron_ko: string; meaning_ko: string };
export type CardSplit = { from: string; to: string; first: SplitPart; second: SplitPart };

const part = (ja: string, reading: string, pron_ko: string, meaning_ko: string): SplitPart => ({
  ja,
  reading,
  pron_ko,
  meaning_ko,
});

/** 유월절은 아주 중요합니다 / 오늘 꼭 지켜 보세요 (세 챕터에 같은 문장) */
const PASSOVER_IMPORTANT = part(
  "過越祭はとっても重要です。",
  "すぎこしさいはとってもじゅうようです。",
  "스기코시사이와 톳떼모 주우요오데스.",
  "유월절은 아주 중요합니다.",
);
const PASSOVER_TODAY = part(
  "今日ぜひ守ってみてください。",
  "きょうぜひまもってみてください。",
  "쿄오 제히 마못테 미테쿠다사이.",
  "오늘 꼭 지켜 보세요.",
);

export const CARD_SPLITS: CardSplit[] = [
  {
    from: "mission-evangelism-s4",
    to: "mission-evangelism-s6",
    first: part("五分ぐらいかかります。", "ごふんぐらいかかります。", "고훈 구라이 카카리마스.", "5분 정도 걸립니다."),
    second: part("大丈夫ですか?", "だいじょうぶですか?", "다이죠오부 데스카?", "괜찮으세요?"),
  },
  { from: "mission-passover-s4", to: "mission-passover-s16", first: PASSOVER_IMPORTANT, second: PASSOVER_TODAY },
  { from: "mission-baptism-s8", to: "mission-baptism-s15", first: PASSOVER_IMPORTANT, second: PASSOVER_TODAY },
  {
    from: "mission-followup-s1",
    to: "mission-followup-s12",
    first: part("もしもし、こんにちは。", "もしもし、こんにちは。", "모시모시, 곤니치와.", "여보세요, 안녕하세요."),
    second: part(
      "わたしは何日か前にお会いしたキムと申します。",
      "わたしはなんにちかまえにおあいしたキムともうします。",
      "와타시와 난니치카 마에니 오아이시타 키무토 모오시마스.",
      "저는 며칠 전에 만났던 김이라고 합니다.",
    ),
  },
  {
    from: "mission-followup-s10",
    to: "mission-followup-s13",
    first: part("分かりました。", "わかりました。", "와카리마시타.", "알겠어요."),
    second: part("ではその時に会いましょう。", "ではそのときにあいましょう。", "데와 소노 토키니 아이마쇼오.", "그럼 그때 만나요."),
  },
  {
    from: "mission-meetup-s9",
    to: "mission-meetup-s13",
    first: part(
      "教会を紹介するビデオがあります。",
      "きょうかいをしょうかいするビデオがあります。",
      "쿄카이오 쇼오카이스루 비데오가 아리마스.",
      "교회를 소개하는 영상이 있어요.",
    ),
    second: part("一緒に見てみませんか?", "いっしょにみてみませんか?", "잇쇼니 미테 미마셍카?", "함께 보실래요?"),
  },
  {
    from: "mission-meetup-s12",
    to: "mission-meetup-s14",
    first: part("大丈夫です。", "だいじょうぶです。", "다이죠오부데스.", "괜찮아요."),
    second: part("また連絡しますね。", "またれんらくしますね。", "마타 렌라쿠시마스네.", "또 연락할게요."),
  },
  {
    from: "mission-speech-1-s16",
    to: "mission-speech-1-s38",
    first: part("シオンがどこなのかご存じですか?", "シオンがどこなのかごぞんじですか?", "시온가 도코나노카 고존지데스카?", "시온이 어딘지 아세요?"),
    second: part(
      "シオンを知らなければ災いから免れることはできませんよね?",
      "シオンをしらなければわざわいからまぬかれることはできませんよね?",
      "시옹오 시라나케레바 와자와이카라 마누카레루 코토와 데키마셍요네?",
      "시온을 모른다면 재앙을 피할 수가 없겠죠?",
    ),
  },
  {
    from: "mission-speech-1-s18",
    to: "mission-speech-1-s39",
    first: part(
      "日本にも有名な祭りがあるように、神様の祭りがあります。",
      "にほんにもゆうめいなまつりがあるように、かみさまのまつりがあります。",
      "니혼니모 유우메에나 마츠리가 아루요오니, 카미사마노 마츠리가 아리마스.",
      "일본에도 유명한 축제가 있는 것처럼, 하나님의 축제가 있습니다.",
    ),
    second: part("それがまさに過越祭です。", "それがまさにすぎこしさいです。", "소레가 마사니 스기코시사이데스.", "그것이 바로 유월절입니다."),
  },
  { from: "mission-speech-1-s32", to: "mission-speech-1-s40", first: PASSOVER_IMPORTANT, second: PASSOVER_TODAY },
  {
    from: "mission-speech-2-s15",
    to: "mission-speech-2-s27",
    first: part("蒸発、凝結、降水。", "じょうはつ、ぎょうけつ、こうすい。", "죠오하츠, 교오케츠, 코오스이.", "증발, 응결, 강수."),
    second: part("水はこのように循環します。", "みずはこのようにじゅんかんします。", "미즈와 코노요오니 쥰칸시마스.", "물은 이와 같이 순환합니다."),
  },
  {
    from: "mission-speech-closing-s17",
    to: "mission-speech-closing-s24",
    first: part(
      "教会に日本語が上手な友達がいます。",
      "きょうかいににほんごがじょうずなともだちがいます。",
      "쿄오카이니 니혼고가 죠오즈나 토모다치가 이마스.",
      "교회에 일본어를 잘 하는 친구가 있습니다.",
    ),
    second: part("一緒に行ってみませんか?", "いっしょにいってみませんか?", "잇쇼니 잇테미마셍카?", "같이 가보실래요?"),
  },
  {
    from: "mission-speech-closing-s23",
    to: "mission-speech-closing-s25",
    first: part("また会いましょう。", "またあいましょう。", "마타 아이마쇼오.", "또 만납시다."),
    second: part("ありがとうございました。", "ありがとうございました。", "아리가토오 고자이마시타.", "감사했습니다."),
  },
  {
    from: "mission-speech-eternal-s15",
    to: "mission-speech-eternal-s36",
    first: part(
      "ヨハネによる福音書6章54節。",
      "ヨハネによるふくいんしょろくしょうごじゅうよんせつ。",
      "요하네니 요루 후쿠인쇼 로쿠쇼오 고주우욘세츠.",
      "요한복음 6장 54절.",
    ),
    second: part(
      "私の肉を食べ、私の血を飲む者は永遠の命を得、私はその人を終わりの日に復活させる。",
      "わたしのにくをたべ、わたしのちをのむものはえいえんのいのちをえ、わたしはそのひとをおわりのひにふっかつさせる。",
      "와타시노 니쿠오 타베, 와타시노 치오 노무 모노와 에이엔노 이노치오 에, 와타시와 소노 히토오 오와리노 히니 훅카츠 사세루.",
      "내 살을 먹고 내 피를 마시는 자는 영생을 얻고, 마지막 날에 내가 그를 다시 살리리라.",
    ),
  },
  {
    from: "mission-speech-eternal-s18",
    to: "mission-speech-eternal-s37",
    first: part(
      "ルカによる福音書22章7節。",
      "ルカによるふくいんしょにじゅうにしょうななせつ。",
      "루카니 요루 후쿠인쇼 니주우니쇼오 나나세츠.",
      "누가복음 22장 7절.",
    ),
    second: part(
      "行って、過越の食事ができるように準備しなさい。",
      "いって、すぎこしのしょくじができるようにじゅんびしなさい。",
      "잇테, 스기코시노 쇼쿠지가 데키루 요오니 준비 시나사이.",
      "가서 유월절 음식을 먹을 수 있도록 준비하라.",
    ),
  },
  {
    from: "mission-speech-eternal-s20",
    to: "mission-speech-eternal-s38",
    first: part(
      "イエスはパンを取り、私の体である。",
      "イエスはパンをとり、わたしのからだである。",
      "이에스와 팡오 토리, 와타시노 카라다데 아루.",
      "예수께서 떡을 가지사, 이것은 내 몸이다.",
    ),
    second: part(
      "この杯は、あなた方のために流される私の血による新しい契約である。",
      "このさかずきは、あなたがたのためにながされるわたしのちによるあたらしいけいやくである。",
      "코노 사카즈키와, 아나타가타노 타메니 나가사레루 와타시노 치니 요루 아타라시이 케이야쿠데 아루.",
      "이 잔은 너희를 위하여 흘리는 내 피로 세우는 새 언약이다.",
    ),
  },
  {
    from: "mission-speech-eternal-s35",
    to: "mission-speech-eternal-s39",
    first: part("以上で発表を終わります。", "いじょうではっぴょうをおわります。", "이조오데 핫표오오 오와리마스.", "이상으로 발표를 마치겠습니다."),
    second: part("ありがとうございました。", "ありがとうございました。", "아리가토오 고자이마시타.", "감사합니다."),
  },
];

/** 나눈 카드 id → 뒤 문장 카드 id (상황극 첫 문장을 이어 말할 때 쓴다) */
export const SPLIT_NEXT: Record<string, string> = Object.fromEntries(CARD_SPLITS.map((s) => [s.from, s.to]));

/**
 * 두 문장 카드를 한 문장씩 (2026-12-24 관리자): 앞 문장은 원래 카드에 남기고,
 * 뒤 문장 카드는 원래 카드 바로 뒤 번호에 두고 그 뒤 카드들은 한 칸씩 민다.
 */
for (const split of CARD_SPLITS) {
  const at = ITEMS.findIndex((x) => x.id === split.from);
  if (at < 0) continue;
  const orig = ITEMS[at];
  for (const it of ITEMS) if (it.chapter_id === orig.chapter_id && it.sort_order > orig.sort_order) it.sort_order += 1;
  const source = `${orig.source ?? ""} · 두 문장을 한 문장씩 나눔(관리자 2026-12-24)`.replace(/^ · /, "");
  Object.assign(orig, split.first, { source });
  ITEMS.splice(at + 1, 0, {
    ...orig,
    ...split.second,
    id: split.to,
    sort_order: orig.sort_order + 1,
    source,
  });
}

/* ---------------- 상황극 (scenarios 표) ----------------
   setting은 AI에게 보내는 설명이라 짧게 쓴다 (튜터 입력은 300자까지).
   선교 상황극은 관리자가 정한 7가지다 (2026-11-22). 생활·비즈니스는 Claude 초안이다. */

function scenario(s: Omit<Scenario, "id">): Scenario {
  return { id: `${s.chapter_id}-talk`, ...s };
}

export const SCENARIOS: Scenario[] = [
  scenario({
    chapter_id: "life-survival",
    description_ko: "길에서 일본 사람이 말을 걸어요. 못 알아들으면 다시, 천천히 말해 달라고 부탁해 봐요.",
    learner_role: "일본어를 막 배우기 시작한 한국 사람",
    ai_role: "길을 묻는 친절한 일본인",
    setting: "길에서 일본인이 한국인 입문자에게 역이나 가게 가는 길을 묻는다. 처음에는 보통 빠르기로 조금 길게 말하고, 학습자가 다시·천천히 말해 달라고 하면 더 짧고 쉬운 말로 천천히 다시 말한다.",
    first_speaker: "ai",
    opening_item_id: null,
    reactions: null,
    goal: "학습자가 다시 말해 달라거나 천천히 말해 달라는 말을 한 번 이상 하고, 서로 인사하고 헤어지면 끝.",
    steps: [
      "상대가 말을 걸며 길을 조금 길게 묻는다.",
      "학습자가 다시·천천히 말해 달라고 하면, 상대는 같은 뜻을 더 짧고 쉬운 말로 천천히 다시 말한다.",
      "학습자가 모르겠다고 하거나 일본어를 조금만 한다고 하면, 상대는 괜찮다고 하고 고맙다고 한다.",
      "서로 짧게 인사하고 헤어진다.",
    ],
  }),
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
    description_ko: "유월절 발표가 끝났어요. 내용이 어땠는지 묻고 함께 교회에 가서 유월절을 지키자고 해요. 어렵다면 한국 문화 체험을, 오늘 시간이 없다면 라인 교환을 권해요.",
    learner_role: "유월절 발표를 마친 한국인 성도",
    ai_role: "발표를 들은 일본인",
    setting: "성도의 유월절 발표가 막 끝났다. 성도는 발표가 어땠는지 묻고 함께 교회에 가서 유월절을 지키자고 초대한다. 유월절이 부담스러우면 한국 문화 체험만이라도 오라고 하고, 오늘 시간이 없으면 라인 교환이나 다음 약속을 제안한다.",
    first_speaker: "user",
    opening_item_id: "mission-passover-s1",
    reactions: {
      accept: "상대는 유월절에 관심을 보이며 궁금한 것을 묻고, 학습자가 교회에 가자고 하면 함께 가겠다고 한다.",
      refuse: "상대는 오늘은 시간이 없다며 공손하게 거절한다. 학습자가 라인 교환이나 다음 약속을 제안하면 좋다고 한다.",
      // 전도 거리 (2026-11-30 관리자: 성격 + 설득)
      persuade:
        "상대는 처음에는 유월절이 부담스럽거나 시간이 없다며 망설인다. 학습자가 한국 문화 체험(한복 사진, 투호·딱지·팽이, 떡볶이·한국 과자)이나 잠깐이라도 괜찮다, 걸어서 가깝다 가운데 두 가지 이상을 말하며 다시 권하면 마음을 바꿔 함께 가겠다고 한다. 그러지 않으면 오늘은 시간이 없다고 하고, 학습자가 라인 교환이나 다음 약속을 제안하면 좋다고 한다.",
    },
    goal: "상대가 함께 교회에 가겠다고 하거나(유월절 또는 한국 문화 체험), 오늘은 어렵다고 한 뒤 학습자의 라인 교환·다음 약속 제안에 답하고 끝인사를 하면 끝. 결과는 함께 교회에 가겠다고 했을 때만 수락이고, 라인 교환·다음 약속에만 답했으면 거절이다.",
    steps: [
      "학습자가 발표 내용이 어땠는지 물으면, 상대는 감상을 짧게 말한다.",
      "학습자가 유월절에 대해 어떻게 생각하는지 묻거나 유월절을 전하러 일본에 왔다고 하면, 상대는 짧게 답하거나 놀란다.",
      "학습자가 함께 교회에 가서 유월절을 지키자고 하면, 상대는 정해진 반응대로 답한다. 망설이는 반응이면 이유(시간, 종교가 부담스러움 등)를 말하며 망설인다.",
      "학습자가 한국 문화 체험만이라도, 잠깐이라도 괜찮다고 다시 권하면, 상대는 관심을 보이고 정해진 반응대로 함께 가겠다고 하거나 오늘은 시간이 없다고 한다.",
      "오늘 시간이 없으면 학습자가 라인 교환이나 다음 약속을 제안하고, 상대는 좋다고 답하며 끝인사를 한다.",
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
    description_ko: "교회(시온)에 함께 온 일본인에게 오늘 유월절을 함께 지키자고 하고, 유월절을 지키려면 침례가 필요하다고 말하며 침례를 권해요.",
    learner_role: "한국인 성도",
    ai_role: "교회(시온)에 함께 온 일본인",
    setting: "교회(시온)에 함께 온 일본인에게 성도가 오늘 유월절을 꼭 지켜 보자고 한다. 유월절을 지키려면 침례를 받아야 한다고 말하고 침례를 권한다. 상대가 망설이면 성도는 걱정되는 것을 묻고 안심시킨다.",
    first_speaker: "user",
    opening_item_id: "mission-baptism-s8",
    reactions: {
      accept: "상대는 침례에 대해 궁금한 것을 한두 가지 묻고, 학습자가 권하면 받아 보겠다고 한다.",
      refuse: "상대는 조금 망설이다가, 아직 마음의 준비가 안 됐다며 공손하게 거절한다.",
    },
    goal: "상대가 침례를 받아 보겠다고 하거나, 아직 준비가 안 됐다고 공손히 거절하면 끝.",
    steps: [
      "학습자가 오늘 유월절을 꼭 지켜 보자고 하면, 상대는 관심을 보이며 어떻게 하면 되는지 묻는다.",
      "학습자가 유월절을 지키려면 침례가 필요하다고 하면, 상대는 침례가 무엇인지, 왜 필요한지 묻는다.",
      "학습자가 물로 받는다고 하면, 상대는 얼마나 걸리는지 묻거나 조금 망설인다.",
      "학습자가 짧게 끝난다고 하거나 걱정되는 것을 묻고 안심시키며 침례를 권하면, 상대는 정해진 반응대로 답한다.",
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
    chapter_id: "mission-followup",
    description_ko: "며칠 전 길에서 만나 라인을 교환한 일본인에게 전화를 걸어 안부를 묻고, 다시 만날 날과 장소를 정해요.",
    learner_role: "한국인 성도",
    ai_role: "며칠 전 길에서 만나 라인을 교환한 일본인",
    setting: "성도가 며칠 전 길에서 만나 라인을 교환한 일본인에게 라인 전화를 건다. 자기를 소개하고 안부를 물은 뒤, 유월절을 알려 드리고 싶어 전화했다고 하고 만날 날과 장소를 정한다. 상대는 성도를 어렴풋이 기억한다.",
    first_speaker: "user",
    opening_item_id: "mission-followup-s1",
    reactions: {
      accept: "상대는 성도를 기억하고 반가워하며, 쉬는 날을 알려 주고 만날 약속을 정한다.",
      refuse: "상대는 성도를 기억하지만 요즘 바빠서 당분간 만나기 어렵다며 공손하게 거절한다.",
    },
    goal: "수락이면 만날 날(요일이나 시간)과 장소가 정해지고 끝인사를 하면 끝. 거절이면 서로 공손히 인사하면 끝.",
    steps: [
      "학습자가 며칠 전에 만난 사람이라고 소개하면, 상대는 기억난다며 인사한다.",
      "학습자가 안부를 묻거나 지금 시간이 괜찮은지 물으면, 상대가 답한다.",
      "학습자가 유월절을 알려 드리고 싶어 전화했다고 하면, 상대는 조금 궁금해한다. 상대는 유월절을 설명하지 않는다.",
      "학습자가 언제 시간이 되는지, 쉬는 날이 언제인지 물으면 상대는 정해진 반응대로 답한다.",
      "수락이면 어디서 만날지 정하고 끝인사를 한다. 거절이면 학습자의 인사를 받고 끝인사를 한다.",
    ],
  }),
  scenario({
    chapter_id: "mission-meetup",
    description_ko: "약속한 날 역 앞에서 만난 일본인에게 고맙다고 인사하고, 교회 소개 영상을 함께 보자고 하며 교회로 안내해요.",
    learner_role: "한국인 성도",
    ai_role: "약속한 날 역 앞에서 성도를 만난 일본인",
    setting: "며칠 전 약속을 정한 일본인과 성도가 역 앞에서 만났다. 성도는 와 줘서 고맙다고 하고, 교회를 소개하고 싶다며 소개 영상을 함께 보자고 한다. 교리 이야기는 하지 않는다. 예배 이야기를 하게 되면 토요일이다.",
    first_speaker: "user",
    opening_item_id: "mission-meetup-s7",
    reactions: {
      accept: "상대는 얼마나 걸리는지 한 번 묻고, 짧다는 말을 들으면 함께 교회에 가겠다고 한다.",
      refuse: "상대는 오늘은 시간이 많지 않다며 영상은 다음에 보겠다고 공손하게 말한다.",
    },
    goal: "수락이면 상대가 함께 교회에 가겠다고 하고 학습자의 저녁 초대나 인사에 답하면 끝. 거절이면 서로 공손히 인사하면 끝.",
    steps: [
      "학습자가 와 줘서 고맙다고 하면, 상대도 반갑게 인사한다.",
      "학습자가 교회를 소개하고 싶다고 하고 소개 영상을 함께 보자고 하면, 상대는 얼마나 걸리는지 묻는다.",
      "학습자가 30분밖에 안 걸린다고 하면, 상대는 정해진 반응대로 답한다.",
      "수락이면 학습자가 저녁도 시온에서 함께 먹자고 하고 상대가 고맙다고 한다. 거절이면 학습자가 괜찮다며 다시 연락하겠다고 하고 서로 인사한다.",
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
