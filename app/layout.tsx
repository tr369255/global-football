import type { Metadata, Viewport } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import PredictProvider from "@/components/predict/PredictProvider";
import UiPrefsProvider, { UI_PREFS_SCRIPT } from "@/components/UiPrefs";
import BetSlip from "@/components/predict/BetSlip";
import BottomNav from "@/components/home/BottomNav";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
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
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
      data-theme="dark"
      data-view="desktop"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: UI_PREFS_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col pb-28">
        <UiPrefsProvider>
          <PredictProvider>
            <div className="gf-frame flex min-h-full flex-1 flex-col">
              {children}
              <BetSlip />
              <BottomNav />
            </div>
          </PredictProvider>
        </UiPrefsProvider>
      </body>
    </html>
  );
}
