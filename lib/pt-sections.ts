// PT 묶음 (2026-12-25 관리자: "일본 초단기 선교에 필요한 것과 본격적인 성경 공부 발표를 나누고,
// 비즈니스 일본어나 이전에 있던 부분은 일단 없애 줘").
// PT 첫 화면은 이 두 묶음만 보여 주고, 묶음 안 챕터는 이 목록 순서대로 위에서 아래로 보여 준다.
// 여기 없는 챕터(생활·비즈니스, 카페, 예배와 기도, 5분 스피치 1·2·3편·마무리 멘트, 성경진리)는 화면에서만 숨긴다.
// 저장된 문장(Supabase)은 지우지 않았다. 다시 꺼내려면 이 목록에 챕터 id를 넣는다.

import { hasBinder } from "./binder";

export type PtSection = {
  id: string;
  title: string;
  description: string;
  /** 동그라미에 넣는 글자 (그림 대신 글자, 아바타 없음 원칙) */
  letter: string;
  badgeClass: string;
  chapters: { id: string; step: string }[];
};

export const PT_SECTIONS: PtSection[] = [
  {
    id: "mission",
    title: "선교 일본어",
    description: "초단기 선교 · 만남부터 발표, 교회 초대, 라인 교환까지 순서대로",
    letter: "光",
    badgeClass: "bg-gold-100 text-gold-800",
    chapters: [
      { id: "life-survival", step: "0 못 알아들었을 때" },
      { id: "mission-evangelism", step: "1 첫 만남·발표 부탁" },
      { id: "mission-speech-basic", step: "2 바인더 발표" },
      { id: "mission-passover", step: "3 교회로 초대" },
      { id: "mission-walk", step: "4 바로 교회로" },
      { id: "mission-contact", step: "5 라인 교환·약속" },
      { id: "mission-followup", step: "6 다시 연락" },
      { id: "mission-meetup", step: "7 약속 날 만남" },
      { id: "mission-baptism", step: "8 유월절과 침례" },
    ],
  },
  {
    id: "speech",
    title: "발표",
    description: "본격적인 성경 공부를 위한 발표",
    letter: "話",
    badgeClass: "bg-brand-100 text-brand-800",
    chapters: [
      { id: "mission-heaven-family", step: "발표" },
      { id: "mission-speech-eternal", step: "발표 녹음" },
    ],
  },
];

export function getPtSection(id: string): PtSection | null {
  return PT_SECTIONS.find((section) => section.id === id) ?? null;
}

/** 챕터가 들어 있는 묶음 (숨긴 챕터면 null) */
export function ptSectionOf(chapterId: string): PtSection | null {
  return PT_SECTIONS.find((section) => section.chapters.some((c) => c.id === chapterId)) ?? null;
}

/** 레슨 화면의 [← 뒤로]: 그 챕터의 묶음 목록, 숨긴 챕터면 PT 첫 화면 */
export function ptBackHref(chapterId: string): string {
  const section = ptSectionOf(chapterId);
  return section ? `/themes/${section.id}` : "/pt";
}

/** PT에 보이는 챕터 id를 묶음 순서대로 (HOME "오늘은 이것만" 추천 순서) */
export const PT_CHAPTER_IDS: string[] = PT_SECTIONS.flatMap((section) => section.chapters.map((c) => c.id));

/** [← 뒤로]에 쓰는 이름: 그 챕터의 묶음 이름, 숨긴 챕터면 PT */
export function ptBackLabel(chapterId: string): string {
  return ptSectionOf(chapterId)?.title ?? "PT 정규 학습";
}

/**
 * 챕터 첫 화면 (2026-12-26 관리자: "챕터를 누르면 공부·시험 화면이 먼저 뜨게"). 여기서 단어/문장, 공부/시험을 고르고,
 * 순서대로 배우기·AI 대화·녹음 따라 하기 같은 다른 공부도 연다. 레슨 화면 맨 위 [←]도 이리로 온다.
 * 바인더 챕터는 이 화면 없이 바로 쪽 목록(배우기 주소)으로 간다 (2026-12-26 관리자: "첫 화면 없애고, 쪽에 들어가면 그 위에서
 * 단어·문장, 공부·시험을 고르게"). 고르는 칸은 쪽 화면(speak/BinderPages.tsx) 맨 위에 있다.
 */
export function chapterHomeHref(chapterId: string): string {
  if (hasBinder(chapterId)) return `/chapters/${chapterId}/learn`;
  return `/chapters/${chapterId}/drill`;
}
