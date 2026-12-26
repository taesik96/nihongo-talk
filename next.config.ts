import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 일본어 읽기 변환 라이브러리는 사전 파일을 직접 읽어서, 묶지 않고 Node.js 방식으로 불러온다.
  serverExternalPackages: ["kuroshiro", "kuroshiro-analyzer-kuromoji", "kuromoji"],
  // API가 실행 중에 읽는 파일을 배포 결과에 함께 넣는다.
  outputFileTracingIncludes: {
    "/api/tutor": ["./docs/prompts/**/*"],
    "/api/check": ["./docs/prompts/**/*"],
    // AI 대화: 프롬프트, 상황극 대본, 후리가나용 사전
    "/api/talk": ["./docs/prompts/**/*", "./docs/scripts/**/*", "./node_modules/kuromoji/dict/**/*"],
    "/api/talk/check": ["./docs/prompts/**/*", "./node_modules/kuromoji/dict/**/*"],
    "/api/describe": ["./node_modules/kuromoji/dict/**/*"],
    // MATE 대화 기억 요약 (Step 5): memory.md
    "/api/mate/memory": ["./docs/prompts/**/*"],
    // 단어장 직접 적어 넣기: 확인 프롬프트와 후리가나 사전
    "/api/words/describe": ["./docs/prompts/**/*", "./node_modules/kuromoji/dict/**/*"],
    "/api/speak/check": ["./node_modules/kuromoji/dict/**/*"],
    // 발표 검수 (2026-11-30): speech-review.md와 후리가나 사전
    "/api/speech/review": ["./docs/prompts/**/*", "./node_modules/kuromoji/dict/**/*"],
    // 관리자 화면 (Step 6): 초안·뜻 채우기 프롬프트(draft.md, check.md), 읽기 검사·채우기 사전
    "/api/admin/draft": ["./docs/prompts/**/*", "./node_modules/kuromoji/dict/**/*"],
    "/api/admin/fill": ["./docs/prompts/**/*", "./node_modules/kuromoji/dict/**/*"],
    "/api/admin/save": ["./node_modules/kuromoji/dict/**/*"],
    // 챕터 화면(배우기·말하기·대화)도 카드 후리가나를 서버에서 만들어 사전이 필요하다.
    // 빠뜨렸더니 Vercel에서 챕터를 누르면 "This page couldn't load"가 났다 (2026-11-29).
    "/chapters/**": ["./node_modules/kuromoji/dict/**/*"],
    // 전도 현장 카드도 카드 후리가나를 서버에서 만든다 (2026-12-01)
    "/trip/cards": ["./node_modules/kuromoji/dict/**/*"],
    "/trip/quiz": ["./node_modules/kuromoji/dict/**/*"],
    "/trip/answers": ["./node_modules/kuromoji/dict/**/*"],
    // HOME 오늘의 한 문장 (2026-12-25): 문장 후리가나를 서버에서 만든다. 연습 화면(/today)도.
    "/": ["./node_modules/kuromoji/dict/**/*"],
    "/today": ["./node_modules/kuromoji/dict/**/*"],
    // 선교 일본어 단어·문장 공부와 시험 (2026-12-26)
    "/pt/drill": ["./node_modules/kuromoji/dict/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
