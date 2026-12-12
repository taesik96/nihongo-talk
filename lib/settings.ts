// 앱에서 바꿀 수 있는 설정값을 한곳에 모은다. (서버와 화면 양쪽에서 쓴다)

/** 말하기: 목표 읽기와 이만큼 비슷하면 통과 (0.8 = 80%) */
export const SPEAK_PASS_RATIO = 0.8;

/** 말하기: 한 문장에서 이만큼 실패하면 [넘어가기]를 보여 준다 */
export const SPEAK_FAILS_BEFORE_SKIP = 3;

/** AI 대화: 내 말이 이만큼 지나면 [마무리] 버튼을 보여 준다 */
export const TALK_TURNS_BEFORE_FINISH = 8;

/**
 * AI 대화: 튜터에게 보내는 최근 대화 수 (내 말과 AI 말을 합쳐서).
 * 2026-12-13 관리자: 앞 대화를 잊은 듯한 답이 있어 10 → 40 (한 대화는 보통 이 안에 끝나서 사실상 전부 보낸다).
 */
export const TALK_RECENT_MESSAGES = 40;
