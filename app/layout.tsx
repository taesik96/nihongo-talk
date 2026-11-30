import type { Metadata, Viewport } from "next";
import { Noto_Sans_JP } from "next/font/google";
import { FONT_SIZE_BOOT_SCRIPT } from "@/lib/font-size";
import "./globals.css";
import BottomNav from "@/components/BottomNav";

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
    // suppressHydrationWarning: 아래 스크립트가 html에 글자 크기(data-font-size)를 먼저 붙여서, 서버 HTML과 달라도 경고하지 않게 한다.
    <html lang="ko" className={`h-full antialiased ${notoJp.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: FONT_SIZE_BOOT_SCRIPT }} />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="stylesheet" href={PRETENDARD_CSS} crossOrigin="anonymous" />
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        {/* 아래 탭은 모든 화면에 (2026-12-01 관리자). 로그인·관리자 화면에서는 스스로 숨는다 */}
        <BottomNav />
      </body>
    </html>
  );
}
