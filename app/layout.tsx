import type { Metadata, Viewport } from "next";
import { Noto_Sans_JP } from "next/font/google";
import "./globals.css";

// 일본어 글꼴: 구글 Noto Sans JP. next/font가 빌드 때 받아서 우리 사이트에서 내려준다 (공식 문서 01-app/01-getting-started/13-fonts.md).
// 일본어 글자는 구글이 나눠 둔 조각(unicode-range)으로 필요한 것만 받는다. 미리 받기(preload)는 끈다.
const notoJp = Noto_Sans_JP({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-noto-jp",
});

export const metadata: Metadata = {
  title: "니혼고 토크",
  description: "한국인 입문자를 위한 일본어 회화 연습 앱",
};

export const viewport: Viewport = {
  themeColor: "#f0f9ff",
};

// 한국어 글꼴: Pretendard (SIL OFL 1.1). 공식 README의 "가변 다이나믹 서브셋"을 jsDelivr에서 받는다.
// 화면에 나온 글자만 조각으로 받아서 휴대폰에서 가볍다 (2026-11-29 관리자 결정).
const PRETENDARD_CSS =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`h-full antialiased ${notoJp.variable}`}>
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="stylesheet" href={PRETENDARD_CSS} crossOrigin="anonymous" />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
