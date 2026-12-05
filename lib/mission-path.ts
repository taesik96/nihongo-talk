// 선교 테마의 전도 순서 (2026-12-05 관리자: "앱의 1차 목표는 ① 발표를 들어 달라고 부탁하고 ② 바인더 발표를 하고
// ③ 바로 교회로 안내하거나, 연락처를 교환하거나, 교환한 뒤 약속을 잡고 ④ 시온에서 유월절을 함께 지키자며 침례를 권하는 것").
// 선교 테마 챕터 목록은 이 순서의 챕터를 "전도 순서대로" 아래에 단계 표시와 함께 먼저 보여 주고, 나머지는 "더 배우기"에 둔다.
// 챕터 순서 자체는 chapters.sort_order가 정한다 (관리자 화면에서 바꿀 수 있다).

export const MISSION_PATH: Record<string, string> = {
  "mission-evangelism": "① 발표 부탁",
  "mission-speech-basic": "② 발표",
  "mission-passover": "③ 교회로 초대",
  "mission-walk": "③ 바로 교회로",
  "mission-contact": "③ 연락처 교환",
  "mission-followup": "③ 다시 연락",
  "mission-meetup": "③ 약속 날 만남",
  "mission-baptism": "④ 유월절과 침례",
};
