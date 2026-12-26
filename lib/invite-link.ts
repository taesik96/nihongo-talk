// 초대 링크 (2026-12-25 관리자: "같이 가는 6명이 특수한 코드 없이 바로 가입하게").
// 링크 끝 #code=… 에 가입 코드를 담는다. # 뒤는 브라우저만 읽고 서버로 가지 않아서 서버 기록에 남지 않는다.
// 가입 코드 확인은 그대로 DB(004_members.sql)가 한다. 링크가 없는 사람은 지금처럼 코드를 넣어야 가입된다.

const HASH_KEY = "code";

/**
 * 누구나 열 수 있는 공개 주소 (2026-12-26 관리자: 친구가 링크를 누르니 Vercel 로그인이 떴다).
 * 다른 vercel.app 주소(…-dash-board2, …-git-main-…, 배포마다 생기는 주소)는 Vercel 배포 보호가 걸려
 * Vercel 회원만 열 수 있다. 관리자가 그런 주소로 앱을 열어도 초대 링크는 늘 이 주소로 만든다.
 */
export const PUBLIC_ORIGIN = "https://nihongo-talk-three.vercel.app";

/** 초대 링크에 쓸 주소: 내 컴퓨터(개발 서버)는 그 주소, 나머지는 공개 주소 */
export function shareOrigin(origin: string): string {
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin) ? origin : PUBLIC_ORIGIN;
}

/** 관리자 화면에서 만드는 초대 링크 */
export function inviteLink(origin: string, code: string): string {
  return `${shareOrigin(origin)}/signup#${HASH_KEY}=${encodeURIComponent(code.trim())}`;
}

/** 지금 주소의 초대 코드 (#code=… 또는 ?code=…. 안드로이드 앱 안 브라우저에서 크롬으로 넘길 때는 ?code=로 바뀐다). 없으면 빈 글자 */
export function readInviteCode(): string {
  if (typeof window === "undefined") return "";
  const fromHash = new URLSearchParams(window.location.hash.replace(/^#/, "")).get(HASH_KEY);
  const fromQuery = new URLSearchParams(window.location.search).get(HASH_KEY);
  return (fromHash ?? fromQuery ?? "").trim().slice(0, 40);
}

/** 주소의 # 뒤가 바뀔 때 다시 읽게 한다 (useSyncExternalStore용) */
export function subscribeInviteCode(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
