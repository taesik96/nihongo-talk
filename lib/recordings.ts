// 사람이 한 발표 녹음 (2026-12-18 관리자: "영생의 길 유월절" 발표 녹음을 앱에 넣고 싶다).
// 카드 문장마다 녹음 속 시작·끝(초)을 적어 두고, 듣기 버튼과 따라 하기 화면이 그 구간만 틀어 준다.
// 브라우저 음성(기계 목소리) 대신 사람 목소리로 듣고 따라 하게 하려는 것이다.
//
// 녹음 파일은 public/audio/ (로그인해야 열린다: proxy.ts matcher가 /audio/도 막는다).
// 구간 만드는 법: whisper-1 받아쓰기(낱말별 시간)로 문장 경계를 잡고, 녹음을 구간대로 잘라
// gpt-transcribe로 다시 받아써 그 문장만 들어 있는지 확인했다 (35개 모두 맞음, 2026-12-18).
// 구간을 고치면 카드 id(챕터 id-s번호)와 맞는지 본다.

export type Recording = {
  chapterId: string;
  src: string;
  title: string;
  /** 녹음 길이(초) */
  duration: number;
  /** 카드 번호(s1…) → [시작, 끝] 초 */
  clips: Record<string, [number, number]>;
};

export const RECORDINGS: Recording[] = [
  {
    chapterId: "mission-speech-eternal",
    src: "/audio/eternal-life-passover.mp3",
    title: "영생의 길 유월절",
    duration: 328,
    clips: {
    "s1": [0.0, 3.0],
    "s2": [3.0, 13.1],
    "s3": [13.1, 27.7],
    "s4": [27.8, 41.0],
    "s5": [41.4, 48.9],
    "s6": [48.9, 59.0],
    "s7": [59.1, 69.5],
    "s8": [69.5, 71.8],
    "s9": [72.6, 88.4],
    "s10": [88.6, 98.8],
    "s11": [98.8, 111.1],
    "s12": [111.2, 118.2],
    "s13": [118.4, 127.5],
    "s14": [127.5, 136.7],
    "s15": [136.7, 141.8],
    "s36": [141.8, 154.2],
    "s16": [154.6, 163.9],
    "s17": [163.9, 173.1],
    "s18": [173.3, 178.6],
    "s37": [178.6, 184.3],
    "s19": [184.7, 188.5],
    "s20": [188.5, 192.5],
    "s38": [192.5, 201.1],
    "s21": [201.1, 210.5],
    "s22": [210.8, 217.5],
    "s23": [217.6, 225.0],
    "s24": [225.0, 234.8],
    "s25": [234.8, 241.0],
    "s26": [241.2, 251.2],
    "s27": [251.2, 264.8],
    "s28": [265.1, 271.0],
    "s29": [271.2, 285.9],
    "s30": [286.2, 292.8],
    "s31": [293.8, 298.8],
    "s32": [298.8, 301.3],
    "s33": [301.5, 311.9],
    "s34": [312.3, 321.3],
    "s35": [321.4, 325.2],
    "s39": [325.2, 328.0],
    },
  },
];

export type Clip = { src: string; start: number; end: number };

export function recordingFor(chapterId: string): Recording | null {
  return RECORDINGS.find((rec) => rec.chapterId === chapterId) ?? null;
}

/** 카드(id: 챕터 id-s번호)의 녹음 구간. 없으면 null (브라우저 음성으로 읽는다) */
export function clipOf(itemId: string): Clip | null {
  for (const rec of RECORDINGS) {
    const prefix = `${rec.chapterId}-`;
    if (!itemId.startsWith(prefix)) continue;
    const range = rec.clips[itemId.slice(prefix.length)];
    if (range) return { src: rec.src, start: range[0], end: range[1] };
  }
  return null;
}
