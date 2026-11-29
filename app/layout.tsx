import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "2C2 · 자투리 시간 언어 학습",
  description: "공부는 제대로, 시작은 가볍게.",
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = {
  themeColor: "#fafafa",
  viewportFit: "cover",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
