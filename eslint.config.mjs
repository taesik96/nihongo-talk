import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // 아바타 그림 손질 도구 (내 컴퓨터에서만 돌리는 스크립트, 앱 코드가 아니다)
    "scripts/avatar/**",
  ]),
]);

export default eslintConfig;
