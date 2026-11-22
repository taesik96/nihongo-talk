// 브라우저 음성 인식(Web Speech API)으로 일본어 한 문장을 듣는다. 화면(클라이언트)에서만 쓴다.
//
// MDN 호환 정보(2026-11 확인):
//  - 크롬·엣지·삼성 인터넷은 SpeechRecognition, 사파리(아이폰 포함)는 webkitSpeechRecognition 이름을 쓴다.
//  - 기본적으로 브라우저가 음성을 자기 서버(구글·애플 등)로 보내 인식한다.
//    이 앱은 녹음을 저장하지 않고, 인식된 글자만 판정 API로 보낸다.
//  - 카카오톡 같은 앱 안 브라우저는 기능이 있어도 마이크 권한 때문에 실패하는 일이 많아 따로 안내한다.

type RecognitionAlternative = { transcript: string };
type RecognitionEvent = { results: ArrayLike<ArrayLike<RecognitionAlternative>> };
type RecognitionErrorEvent = { error: string };

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type RecognitionConstructor = new () => RecognitionLike;

/** 인식이 실패한 이유 */
export type ListenFailure =
  | "not-supported"
  | "not-allowed"
  | "no-speech"
  | "no-mic"
  | "network"
  | "aborted"
  | "other";

export type ListenResult = { ok: true; candidates: string[] } | { ok: false; reason: ListenFailure };

function getRecognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** 음성 인식이 잘 안 되는 앱 안 브라우저 (카카오톡, 네이버 앱, 인스타그램, 페이스북, 라인) */
export function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent);
}

/** 이 브라우저에서 말하기(음성 인식)를 쓸 수 있는지 */
export function canRecognize(): boolean {
  return getRecognitionConstructor() !== null && !isInAppBrowser();
}

function toFailure(error: string): ListenFailure {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "not-allowed";
    case "no-speech":
      return "no-speech";
    case "audio-capture":
      return "no-mic";
    case "network":
      return "network";
    case "aborted":
      return "aborted";
    case "language-not-supported":
      return "not-supported";
    default:
      return "other";
  }
}

/**
 * 일본어 한 문장을 듣는다. 말이 끝나면 저절로 멈춘다.
 * stop()을 부르면 지금까지 들은 것으로 끝낸다.
 * 반드시 버튼을 누른 순간(사용자 동작) 안에서 불러야 마이크가 켜진다.
 */
export function listenOnce(): { result: Promise<ListenResult>; stop: () => void } {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) {
    return { result: Promise.resolve({ ok: false, reason: "not-supported" }), stop: () => {} };
  }

  const recognition = new Recognition();
  recognition.lang = "ja-JP";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 3; // 후보 여러 개 중 가장 비슷한 것으로 판정한다

  const result = new Promise<ListenResult>((resolve) => {
    let done = false;
    const finish = (value: ListenResult) => {
      if (done) return;
      done = true;
      resolve(value);
    };

    recognition.onresult = (event) => {
      const first = event.results[0];
      const candidates: string[] = [];
      for (let i = 0; i < (first?.length ?? 0); i++) {
        const text = first[i]?.transcript?.trim();
        if (text) candidates.push(text);
      }
      finish(candidates.length > 0 ? { ok: true, candidates } : { ok: false, reason: "no-speech" });
    };
    recognition.onerror = (event) => finish({ ok: false, reason: toFailure(event.error) });
    // 결과 없이 끝나면 소리를 못 들은 것으로 본다.
    recognition.onend = () => finish({ ok: false, reason: "no-speech" });

    try {
      recognition.start();
    } catch {
      finish({ ok: false, reason: "other" });
    }
  });

  return {
    result,
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // 이미 끝났으면 무시한다.
      }
    },
  };
}
