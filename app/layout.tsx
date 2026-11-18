import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "니혼고 토크",
  description: "한국인 입문자를 위한 일본어 회화 연습 앱",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
