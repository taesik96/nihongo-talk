import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 튜터 API가 실행 중에 읽는 프롬프트 파일을 배포 결과에 함께 넣는다.
  outputFileTracingIncludes: {
    "/api/tutor": ["./docs/prompts/**/*"],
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
