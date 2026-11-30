// 전도 여행 게임 데모 (Step 11 데모, 2026-11-30). 모두 가상의 인물이다 (실제 사람·가게 이름을 쓰지 않는다).
// 지금은 거리 한 장면(역 앞)과 첫 대화("첫 만남과 발표 부탁")까지. 발표 → 유월절 → 교회 → 침례로 잇는 것은 다음에.

export type TripPerson = {
  id: string;
  /** 화면에 보이는 이름 (가상) */
  name: string;
  nameJa: string;
  /** 짧은 소개 */
  about: string;
  /** 발표를 들어 줄 가능성 (0~1). 말을 걸 때 이 확률로 수락/거절이 정해진다 */
  acceptRate: number;
  /** 거리 장면에서 서 있는 곳 (왼쪽에서 %) */
  x: number;
  /** 그림 색 (옷, 머리) */
  coat: string;
  hair: string;
  /** 모습 */
  look: "suit" | "grandma" | "student";
};

export const TRIP_CHAPTER = "mission-evangelism";

export const TRIP_PEOPLE: TripPerson[] = [
  {
    id: "yamada",
    name: "야마다 씨",
    nameJa: "山田さん",
    about: "역으로 바쁘게 걸어가는 회사원이에요. 시간이 없을 때가 많아요.",
    acceptRate: 0.3,
    x: 17,
    coat: "#475569",
    hair: "#1e293b",
    look: "suit",
  },
  {
    id: "suzuki",
    name: "스즈키 할머니",
    nameJa: "鈴木さん",
    about: "벤치에서 쉬고 있는 친절한 할머니예요. 이야기 듣는 걸 좋아해요.",
    acceptRate: 0.85,
    x: 52,
    coat: "#be185d",
    hair: "#cbd5e1",
    look: "grandma",
  },
  {
    id: "haruka",
    name: "하루카 씨",
    nameJa: "はるかさん",
    about: "한국 드라마를 좋아하는 대학생이에요. 궁금한 게 많아요.",
    acceptRate: 0.6,
    x: 83,
    coat: "#0ea5e9",
    hair: "#78350f",
    look: "student",
  },
];

export function findTripPerson(id: string | null): TripPerson | null {
  return TRIP_PEOPLE.find((p) => p.id === id) ?? null;
}
