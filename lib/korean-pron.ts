// 가나 → 한글 발음.
// jlpt-n2-game의 src/engine/romaji.js(kanaToKorean, 커밋 dcc27db) 규칙을 TypeScript로 옮겼다.
// 카드 단어 발음도 이 규칙으로 만들었다. 문장 카드는 사람이 적은 발음을 쓰고,
// 이 규칙은 AI 대화처럼 미리 적어 둘 수 없는 문장에 쓴다.
// 목표는 정확한 표기가 아니라 "입 밖으로 내게 하는 것"이다. (つ → 츠, ざ → 자)

const BASE: Record<string, string> = {
  あ: "아", い: "이", う: "우", え: "에", お: "오",
  か: "카", き: "키", く: "쿠", け: "케", こ: "코",
  さ: "사", し: "시", す: "스", せ: "세", そ: "소",
  た: "타", ち: "치", つ: "츠", て: "테", と: "토",
  な: "나", に: "니", ぬ: "누", ね: "네", の: "노",
  は: "하", ひ: "히", ふ: "후", へ: "헤", ほ: "호",
  ま: "마", み: "미", む: "무", め: "메", も: "모",
  や: "야", ゆ: "유", よ: "요",
  ら: "라", り: "리", る: "루", れ: "레", ろ: "로",
  わ: "와", を: "오",
  が: "가", ぎ: "기", ぐ: "구", げ: "게", ご: "고",
  ざ: "자", じ: "지", ず: "즈", ぜ: "제", ぞ: "조",
  だ: "다", ぢ: "지", づ: "즈", で: "데", ど: "도",
  ば: "바", び: "비", ぶ: "부", べ: "베", ぼ: "보",
  ぱ: "파", ぴ: "피", ぷ: "푸", ぺ: "페", ぽ: "포",
  ぁ: "아", ぃ: "이", ぅ: "우", ぇ: "에", ぉ: "오",
  ゔ: "부",
};

/** 요음: きゃ처럼 작은 글자가 붙으면 한 소리로 합친다 */
const YOON: Record<string, string> = {
  きゃ: "캬", きゅ: "큐", きょ: "쿄", ぎゃ: "갸", ぎゅ: "규", ぎょ: "교",
  しゃ: "샤", しゅ: "슈", しょ: "쇼", じゃ: "자", じゅ: "주", じょ: "조",
  ちゃ: "차", ちゅ: "추", ちょ: "초", ぢゃ: "자", ぢゅ: "주", ぢょ: "조",
  にゃ: "냐", にゅ: "뉴", にょ: "뇨",
  ひゃ: "햐", ひゅ: "휴", ひょ: "효", びゃ: "뱌", びゅ: "뷰", びょ: "뵤",
  ぴゃ: "퍄", ぴゅ: "퓨", ぴょ: "표",
  みゃ: "먀", みゅ: "뮤", みょ: "묘",
  りゃ: "랴", りゅ: "류", りょ: "료",
  てぃ: "티", でぃ: "디", ふぁ: "파", ふぃ: "피", ふぇ: "페", ふぉ: "포",
  うぃ: "위", うぇ: "웨", つぁ: "차", つぉ: "초", しぇ: "셰", じぇ: "제",
};

const SMALL = "ゃゅょぁぃぅぇぉ";

const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const JONG = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ",
  "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

function addJong(syl: string, jong: string): string {
  const code = syl.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return syl;
  const idx = JONG.indexOf(jong);
  if (idx < 0) return syl;
  return String.fromCharCode(0xac00 + Math.floor(code / 588) * 588 + (Math.floor(code / 28) % 21) * 28 + idx);
}

function choseong(syl: string): string {
  const code = syl.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return "";
  return CHO[Math.floor(code / 588)];
}

/** ん은 뒤 소리에 따라 받침이 달라진다: ㄱ·ㅋ 앞에서는 ㅇ (캉코쿠), 그 밖에는 ㄴ (산비, 시온) */
function nJong(nextKana: string | undefined): string {
  if (!nextKana) return "ㄴ";
  const c = choseong(YOON[nextKana] ?? BASE[nextKana] ?? "");
  return "ㄱㄲㅋ".includes(c) ? "ㅇ" : "ㄴ";
}

const O_ROW = "おこそとのほもよろごぞどぼぽょ"; // う가 뒤에 오면 장음이 되는 단
const U_ROW = "うくすつぬふむゆるぐずづぶぷゅ";

/** 가타카나를 히라가나로. ー(장음)는 그대로 둔다. */
function toHira(text: string): string {
  return [...text]
    .map((c) => {
      const code = c.codePointAt(0)!;
      return code >= 0x30a1 && code <= 0x30f6 ? String.fromCodePoint(code - 0x60) : c;
    })
    .join("");
}

/** 가나 문자열을 한글 발음으로. 가나가 아닌 글자는 그대로 둔다. */
export function kanaToKorean(text: string): string {
  const out: string[] = [];
  const chars = [...toHira(text)];

  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const next = chars[i + 1];

    if (next && SMALL.includes(next) && YOON[c + next]) {
      out.push(YOON[c + next]);
      i++;
      continue;
    }
    // 촉음: 앞 소리에 ㅅ 받침 (いっしょ → 잇쇼)
    if (c === "っ") {
      if (out.length) out[out.length - 1] = addJong(out[out.length - 1], "ㅅ");
      continue;
    }
    // 발음(ん): 앞 소리의 받침
    if (c === "ん") {
      if (out.length) out[out.length - 1] = addJong(out[out.length - 1], nJong(next));
      else out.push("응");
      continue;
    }
    if (c === "ー") {
      out.push("-");
      continue;
    }
    // う 앞이 お단·う단이면 장음 (きょうかい → 쿄-카이)
    if (c === "う" && out.length) {
      const prev = chars[i - 1];
      if (O_ROW.includes(prev) || U_ROW.includes(prev)) {
        out.push("-");
        continue;
      }
    }
    out.push(BASE[c] ?? c);
  }
  return out.join("");
}
