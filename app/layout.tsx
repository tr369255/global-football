import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Luôn hiển thị giao diện máy tính (rộng 1280px); điện thoại tự thu nhỏ cho vừa màn hình và vẫn phóng to được.
export const viewport: Viewport = {
  width: 1280,
  initialScale: undefined,
  userScalable: true,
};

export const metadata: Metadata = {
  title: "GLOBAL FOOTBALL",
  description: "Tỷ số, lịch thi đấu và tin tức bóng đá quốc tế",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
