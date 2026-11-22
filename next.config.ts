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
    "/api/speak/check": ["./node_modules/kuromoji/dict/**/*"],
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
