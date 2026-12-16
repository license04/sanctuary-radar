
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "성당 레이더 | SANCTUARY RADAR",
  description: "서버별 성당 정보를 탐색하는 도구",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
