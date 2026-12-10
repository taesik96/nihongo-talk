// 처음 안내 (2026-12-11 관리자: "처음 로그인때만 튜토리얼").
// 마쳤거나 건너뛰면 그 계정의 user_metadata에 welcome_done: true를 적는다 (다른 휴대폰에서 로그인해도 다시 나오지 않는다).
// proxy.ts가 아직 안 본 회원을 /welcome으로 보낸다. 서버·화면 양쪽에서 쓰는 이름만 여기에 둔다.

export const WELCOME_PATH = "/welcome";
export const WELCOME_DONE_KEY = "welcome_done";

/** 마친 것을 이 휴대폰에도 적어 두는 쿠키 (로그인 토큰이 새로 고쳐지기 전에도 다시 안내로 보내지 않게, 1년) */
export const WELCOME_COOKIE = "nt_welcome_done";
