// 상황별 대응 문장 (2026-12-04 관리자: "틀린 말을 하는 것이 더 안 좋다. 예비 대응 문장을 여러 개 만들어 두면 좋겠다").
// 전도 현장에서 일본 사람이 자주 하는 말과, 그때 쓸 짧은 대답을 미리 모아 둔다.
// - 화면: /trip/answers (현장 카드에서 연다). 누르면 들려준다.
// - AI 대화: 그 챕터에 맞는 상황의 대답을 튜터에게 "확인된 대답"(verified_answers)으로 보내,
//   힌트를 만들 때 맞는 것이 있으면 이 문장을 그대로 쓰게 한다 (AI가 새로 지어낸 틀린 일본어를 줄이려고).
// Claude 초안이다. 관리자가 확인하고 고친다. 교리 내용은 넣지 않는다 (교리는 잠금 챕터 카드에만).
// 이 교회 예배는 토요일이다. 한글 발음은 사람이 적은 것 (조사 は→와 등). 모든 문장은 말하기 판정 100% 일치를 확인했다.

export type BankLine = { ja: string; reading: string; pron: string; ko: string };

export type BankSituation = {
  id: string;
  /** 상황 (한국어) */
  title: string;
  /** 상대가 이렇게 말할 때 (없으면 내가 먼저 쓰는 말) */
  they?: { ja: string; ko: string };
  answers: BankLine[];
  /** 이 대답을 AI 힌트에 쓸 대화 챕터 */
  chapters: string[];
};

const EVANGELISM = "mission-evangelism";
const PASSOVER = "mission-passover";
const CONTACT = "mission-contact";

export const RESPONSE_BANK: BankSituation[] = [
  {
    id: "what",
    title: "무슨 일이냐고 물으면",
    they: { ja: "何ですか？", ko: "무슨 일이세요?" },
    answers: [
      { ja: "日本語の練習をしています。", reading: "にほんごのれんしゅうをしています。", pron: "니홍고노 렌슈-오 시테이마스.", ko: "일본어 연습을 하고 있어요." },
      { ja: "少しだけお話ししてもいいですか？", reading: "すこしだけおはなししてもいいですか？", pron: "스코시다케 오하나시 시테모 이-데스카?", ko: "잠깐만 이야기해도 될까요?" },
    ],
    chapters: [EVANGELISM],
  },
  {
    id: "religion",
    title: "종교 권유냐고 경계하면",
    they: { ja: "宗教の勧誘ですか？", ko: "종교 권유인가요?" },
    answers: [
      { ja: "日本語の発表を聞いてほしいだけです。", reading: "にほんごのはっぴょうをきいてほしいだけです。", pron: "니홍고노 핫표-오 키-테 호시-다케데스.", ko: "일본어 발표를 들어 주셨으면 하는 것뿐이에요." },
      { ja: "五分だけで大丈夫です。", reading: "ごふんだけでだいじょうぶです。", pron: "고훈다케데 다이죠-부데스.", ko: "5분만이면 돼요." },
      { ja: "無理にとは言いません。", reading: "むりにとはいいません。", pron: "무리니토와 이-마셍.", ko: "억지로 하시라는 건 아니에요." },
    ],
    chapters: [EVANGELISM, PASSOVER],
  },
  {
    id: "howlong",
    title: "얼마나 걸리냐고 물으면",
    they: { ja: "どのくらいかかりますか？", ko: "얼마나 걸려요?" },
    answers: [
      { ja: "五分ぐらいです。", reading: "ごふんぐらいです。", pron: "고훈 구라이데스.", ko: "5분 정도예요." },
      { ja: "すぐ終わります。", reading: "すぐおわります。", pron: "스구 오와리마스.", ko: "금방 끝나요." },
    ],
    chapters: [EVANGELISM],
  },
  {
    id: "praise",
    title: "일본어를 칭찬하면",
    they: { ja: "日本語、上手ですね。", ko: "일본어 잘하시네요." },
    answers: [
      { ja: "いいえ、まだまだです。", reading: "いいえ、まだまだです。", pron: "이-에, 마다마다데스.", ko: "아니에요, 아직 멀었어요." },
      { ja: "ありがとうございます。がんばります。", reading: "ありがとうございます。がんばります。", pron: "아리가토- 고자이마스. 감바리마스.", ko: "고마워요. 열심히 할게요." },
    ],
    chapters: [EVANGELISM, PASSOVER],
  },
  {
    id: "thanks",
    title: "발표를 끝까지 들어 주었을 때",
    answers: [
      { ja: "最後まで聞いてくださってありがとうございました。", reading: "さいごまできいてくださってありがとうございました。", pron: "사이고마데 키-테 쿠다삿테 아리가토- 고자이마시타.", ko: "끝까지 들어 주셔서 고마워요." },
    ],
    chapters: [PASSOVER],
  },
  {
    id: "where",
    title: "교회가 어디냐고 물으면",
    they: { ja: "教会はどこですか？", ko: "교회는 어디예요?" },
    answers: [
      { ja: "駅の近くにあります。", reading: "えきのちかくにあります。", pron: "에키노 치카쿠니 아리마스.", ko: "역 근처에 있어요." },
      { ja: "一緒に行きましょう。案内します。", reading: "いっしょにいきましょう。あんないします。", pron: "잇쇼니 이키마쇼-. 안나이시마스.", ko: "같이 가요. 안내할게요." },
    ],
    chapters: [PASSOVER, CONTACT],
  },
  {
    id: "when",
    title: "언제 하냐고 물으면",
    they: { ja: "いつですか？", ko: "언제예요?" },
    answers: [
      { ja: "土曜日に礼拝があります。", reading: "どようびにれいはいがあります。", pron: "도요-비니 레-하이가 아리마스.", ko: "토요일에 예배가 있어요." },
      { ja: "今日でも大丈夫です。", reading: "きょうでもだいじょうぶです。", pron: "쿄-데모 다이죠-부데스.", ko: "오늘도 괜찮아요." },
    ],
    chapters: [PASSOVER, CONTACT],
  },
  {
    id: "which",
    title: "무슨 교회냐고 물으면",
    they: { ja: "何の教会ですか？", ko: "무슨 교회예요?" },
    answers: [
      { ja: "土曜日に礼拝する教会です。", reading: "どようびにれいはいするきょうかいです。", pron: "도요-비니 레-하이스루 쿄-카이데스.", ko: "토요일에 예배하는 교회예요." },
      { ja: "詳しくは教会で説明します。", reading: "くわしくはきょうかいでせつめいします。", pron: "쿠와시쿠와 쿄-카이데 세츠메-시마스.", ko: "자세한 건 교회에서 설명할게요." },
    ],
    chapters: [PASSOVER],
  },
  {
    id: "money",
    title: "돈이 드냐고 물으면",
    they: { ja: "お金はかかりますか？", ko: "돈이 드나요?" },
    answers: [
      { ja: "お金はかかりません。", reading: "おかねはかかりません。", pron: "오카네와 카카리마셍.", ko: "돈은 들지 않아요." },
      { ja: "無料です。", reading: "むりょうです。", pron: "무료-데스.", ko: "무료예요." },
    ],
    chapters: [PASSOVER],
  },
  {
    id: "bye",
    title: "거절당했을 때 인사",
    they: { ja: "すみません、ちょっと…。", ko: "죄송해요, 좀…." },
    answers: [
      { ja: "お時間いただいてありがとうございました。", reading: "おじかんいただいてありがとうございました。", pron: "오지캉 이타다이테 아리가토- 고자이마시타.", ko: "시간 내 주셔서 고마웠어요." },
      { ja: "お仕事がんばってください。", reading: "おしごとがんばってください。", pron: "오시고토 감밧테 쿠다사이.", ko: "일 힘내세요." },
      { ja: "気をつけて行ってください。", reading: "きをつけていってください。", pron: "키오츠케테 잇테 쿠다사이.", ko: "조심히 가세요." },
    ],
    chapters: [EVANGELISM, PASSOVER, CONTACT],
  },
  {
    id: "line",
    title: "라인을 교환할 때",
    they: { ja: "ラインならいいですよ。", ko: "라인이라면 좋아요." },
    answers: [
      { ja: "これが私のラインです。", reading: "これがわたしのラインです。", pron: "코레가 와타시노 라인데스.", ko: "이게 제 라인이에요." },
      { ja: "後でメッセージを送ります。", reading: "あとでメッセージをおくります。", pron: "아토데 멧세-지오 오쿠리마스.", ko: "나중에 메시지 보낼게요." },
      { ja: "次はいつ会えますか？", reading: "つぎはいつあえますか？", pron: "츠기와 이츠 아에마스카?", ko: "다음엔 언제 만날 수 있어요?" },
    ],
    chapters: [PASSOVER, CONTACT],
  },
];

/** 그 대화 챕터에서 AI 힌트에 쓸 확인된 대답 ("일본어 [읽기] (뜻) — 상황") */
export function verifiedAnswersFor(chapterId: string): string[] {
  return RESPONSE_BANK.filter((s) => s.chapters.includes(chapterId)).flatMap((s) =>
    s.answers.map((a) => `${a.ja} [${a.reading}] (${a.ko}) — ${s.title}`.slice(0, 200)),
  );
}
