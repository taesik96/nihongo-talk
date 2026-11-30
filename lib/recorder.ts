// 말한 소리를 잠깐 녹음한다 (서버 음성 인식용). 화면(클라이언트)에서만 쓴다.
// 녹음은 메모리에만 있고, /api/transcribe로 보내 글자로 바꾼 뒤 버린다. 저장하지 않는다.
// 누르면 시작하고 다시 누르면 끝난다 (2026-11-29 관리자 요청: 잠깐 쉬어도 끊기지 않게).

import { isInAppBrowser } from "./speech-recognition";

/** 녹음이 너무 길어지지 않게 이 시간이 지나면 저절로 끝낸다 */
const MAX_RECORDING_MS = 60_000;

/** 브라우저가 고를 수 있는 녹음 형식 (OpenAI가 받는 webm, mp4, ogg 중에서) */
const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

export type RecordFailure = "not-supported" | "not-allowed" | "no-mic" | "other";

export class RecordError extends Error {
  constructor(readonly reason: RecordFailure) {
    super(reason);
    this.name = "RecordError";
  }
}

/** 이 브라우저에서 녹음할 수 있는지 */
export function canRecord(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  return Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== "undefined" && !isInAppBrowser();
}

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return undefined;
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type));
}

export type RecordingSession = {
  /** 녹음이 끝나면 소리 파일, 취소했으면 null */
  result: Promise<Blob | null>;
  /** 다 말했어요: 지금까지 녹음한 것으로 끝낸다 */
  stop: () => void;
  /** 취소: 녹음한 것을 버린다 */
  cancel: () => void;
};

/**
 * 녹음을 시작한다. 반드시 버튼을 누른 순간 안에서 불러야 마이크가 켜진다.
 * 마이크를 못 쓰면 RecordError를 던진다.
 */
export async function startRecording(options: {
  /** 이 시간이 지나면 저절로 끝낸다 (기본 1분. 발표는 6분) */
  maxMs?: number;
  /** 소리 품질(초당 비트). 긴 발표는 낮춰서 파일을 작게 한다 (배포 서버가 받는 크기에 한도가 있다) */
  bitsPerSecond?: number;
} = {}): Promise<RecordingSession> {
  if (!canRecord()) throw new RecordError("not-supported");

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (error) {
    const name = error instanceof DOMException ? error.name : "";
    if (name === "NotAllowedError" || name === "SecurityError") throw new RecordError("not-allowed");
    if (name === "NotFoundError" || name === "OverconstrainedError") throw new RecordError("no-mic");
    throw new RecordError("other");
  }

  const mimeType = pickMimeType();
  const recorder = new MediaRecorder(stream, {
    ...(mimeType ? { mimeType } : {}),
    ...(options.bitsPerSecond ? { audioBitsPerSecond: options.bitsPerSecond } : {}),
  });
  const chunks: Blob[] = [];
  let cancelled = false;

  const result = new Promise<Blob | null>((resolve) => {
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop()); // 마이크 표시등을 끈다
      clearTimeout(timer);
      if (cancelled || chunks.length === 0) {
        resolve(null);
        return;
      }
      resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" }));
    };
  });

  const stopRecorder = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  const timer = setTimeout(stopRecorder, options.maxMs ?? MAX_RECORDING_MS);
  recorder.start();

  return {
    result,
    stop: stopRecorder,
    cancel: () => {
      cancelled = true;
      stopRecorder();
    },
  };
}

/** 서버로 보낼 파일 이름 (OpenAI는 확장자로 형식을 알아본다) */
export function fileNameFor(blob: Blob): string {
  const type = blob.type.split(";")[0];
  if (type.endsWith("/mp4") || type.endsWith("/m4a") || type.endsWith("/x-m4a")) return "speech.mp4";
  if (type.endsWith("/ogg")) return "speech.ogg";
  return "speech.webm";
}
