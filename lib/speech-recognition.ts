// 브라우저 음성 인식(Web Speech API)으로 일본어 한 문장을 듣는다. 화면(클라이언트)에서만 쓴다.
//
// MDN 호환 정보(2026-11 확인):
//  - 크롬·엣지·삼성 인터넷은 SpeechRecognition, 사파리(아이폰 포함)는 webkitSpeechRecognition 이름을 쓴다.
//  - 기본적으로 브라우저가 음성을 자기 서버(구글·애플 등)로 보내 인식한다.
//    이 앱은 녹음을 저장하지 않고, 인식된 글자만 판정 API로 보낸다.
//  - 카카오톡 같은 앱 안 브라우저는 기능이 있어도 마이크 권한 때문에 실패하는 일이 많아 따로 안내한다.

type RecognitionAlternative = { transcript: string };
type RecognitionResultLike = ArrayLike<RecognitionAlternative> & { isFinal?: boolean };
type RecognitionEvent = { results: ArrayLike<RecognitionResultLike>; resultIndex?: number };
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
  abort?(): void;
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

/** 듣는 말: 일본어(기본) 또는 한국어. 한국어는 AI 대화에서 "한국어로 말하기"를 켰을 때만 쓴다 (2026-11-29). */
export type ListenLang = "ja-JP" | "ko-KR";

/**
 * 한 문장을 듣는다 (기본 일본어). 말이 끝나면 저절로 멈춘다.
 * stop()을 부르면 지금까지 들은 것으로 끝낸다.
 * 반드시 버튼을 누른 순간(사용자 동작) 안에서 불러야 마이크가 켜진다.
 */
export function listenOnce(lang: ListenLang = "ja-JP"): { result: Promise<ListenResult>; stop: () => void } {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) {
    return { result: Promise.resolve({ ok: false, reason: "not-supported" }), stop: () => {} };
  }

  const recognition = new Recognition();
  recognition.lang = lang;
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

/**
 * 누르면 듣기 시작하고, stop()을 부를 때까지 계속 듣는다 (2026-11-29 관리자 요청).
 * 말하다가 잠깐 쉬어도 끊기지 않게, 브라우저가 스스로 멈추면 다시 켠다.
 * cancel()은 들은 것을 버린다. 들은 조각들을 이어 붙여 한 문장으로 돌려준다.
 * 반드시 버튼을 누른 순간(사용자 동작) 안에서 불러야 마이크가 켜진다.
 * maxMs: 이 시간이 지나면 저절로 끝낸다 (기본 60초). null이면 시간 제한 없이 stop()까지 듣는다
 *   (PT 말하기, 2026-12-06 관리자: "시간 제한 없이 누르고 말하고 한 번 더 눌러 끄게").
 */
export function listenUntilStopped(
  lang: ListenLang = "ja-JP",
  options: { maxMs?: number | null } = {},
): {
  result: Promise<ListenResult>;
  stop: () => void;
  cancel: () => void;
} {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) {
    return { result: Promise.resolve({ ok: false, reason: "not-supported" }), stop: () => {}, cancel: () => {} };
  }

  const maxMs = options.maxMs === undefined ? 60_000 : options.maxMs;
  // 시간 제한이 없으면 다시 켜는 횟수도 막지 않는다 (화면을 떠나면 화면이 stop을 부른다).
  const MAX_RESTARTS = maxMs === null ? Infinity : 30;
  /** 인식기마다 확정된 조각(후보 목록)을 순서대로 모은다 */
  const sessions: string[][][] = [];
  let current: RecognitionLike | null = null;
  let userStopped = false;
  let cancelled = false;
  let fatal: ListenFailure | null = null;
  let restarts = 0;
  let done = false;
  let resolveResult: (value: ListenResult) => void = () => {};
  const result = new Promise<ListenResult>((resolve) => {
    resolveResult = resolve;
  });

  const joiner = lang === "ko-KR" ? " " : "";
  const finish = (value: ListenResult) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    resolveResult(value);
  };
  const collected = (): ListenResult => {
    const segments = sessions.flat().filter((alts) => alts.length > 0);
    if (segments.length === 0) return { ok: false, reason: "no-speech" };
    const best = segments.map((alts) => alts[0]).join(joiner).trim();
    // 조각이 하나뿐이면 다른 후보도 함께 돌려준다 (따라 말하기 판정에서 가장 비슷한 것을 고른다).
    const candidates = segments.length === 1 ? segments[0] : [best];
    return { ok: true, candidates };
  };

  function startOne() {
    const recognition = new Recognition!();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
    const mine: string[][] = [];
    sessions.push(mine);

    recognition.onresult = (event) => {
      // 같은 결과가 여러 번 올 수 있어서(안드로이드 크롬) 순서 번호 자리에 덮어쓴다.
      for (let i = event.resultIndex ?? 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal === false) continue;
        const alts: string[] = [];
        for (let j = 0; j < res.length; j++) {
          const text = res[j]?.transcript?.trim();
          if (text) alts.push(text);
        }
        mine[i] = alts;
      }
    };
    recognition.onerror = (event) => {
      // 소리가 없어서 멈춘 것은 다시 켜면 된다.
      if (event.error === "no-speech" || event.error === "aborted") return;
      fatal = toFailure(event.error);
    };
    recognition.onend = () => {
      if (cancelled) return finish({ ok: false, reason: "aborted" });
      if (fatal) return finish(collected().ok ? collected() : { ok: false, reason: fatal });
      if (userStopped || restarts >= MAX_RESTARTS) return finish(collected());
      // 잠깐 쉬어서 브라우저가 멈췄다: 다시 켜서 계속 듣는다.
      restarts++;
      try {
        startOne();
      } catch {
        finish(collected());
      }
    };
    current = recognition;
    recognition.start();
  }

  const timer =
    maxMs === null
      ? undefined
      : setTimeout(() => {
          userStopped = true;
          try {
            current?.stop();
          } catch {
            finish(collected());
          }
        }, maxMs);

  try {
    startOne();
  } catch {
    finish({ ok: false, reason: "other" });
  }

  return {
    result,
    stop: () => {
      userStopped = true;
      try {
        current?.stop();
      } catch {
        finish(collected());
      }
    },
    cancel: () => {
      cancelled = true;
      try {
        if (current?.abort) current.abort();
        else current?.stop();
      } catch {
        // 이미 끝났으면 무시한다.
      }
      finish({ ok: false, reason: "aborted" });
    },
  };
}
