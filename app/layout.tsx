import type { Metadata, Viewport } from "next";
import PredictProvider from "@/components/predict/PredictProvider";
import UiPrefsProvider, { UI_PREFS_SCRIPT } from "@/components/UiPrefs";
import BetSlip from "@/components/predict/BetSlip";
import BottomNav from "@/components/home/BottomNav";
import NavProvider, { NavGate } from "@/components/NavProvider";
import "./globals.css";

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
      className="h-full antialiased"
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
            <NavProvider>
              <div className="gf-frame flex min-h-full flex-1 flex-col">
                <NavGate>{children}</NavGate>
                <BetSlip />
                <BottomNav />
              </div>
            </NavProvider>
          </PredictProvider>
        </UiPrefsProvider>
      </body>
    </html>
  );
}
