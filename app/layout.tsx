import { cache } from "react";
import type { Metadata, Viewport } from "next";
import PredictProvider from "@/components/predict/PredictProvider";
import UiPrefsProvider, { UI_PREFS_SCRIPT } from "@/components/UiPrefs";
import BetSlip from "@/components/predict/BetSlip";
import BottomNav from "@/components/home/BottomNav";
import NavProvider, { NavGate } from "@/components/NavProvider";
import SiteConfigProvider from "@/components/site/SiteConfigProvider";
import SiteStyle from "@/components/site/SiteStyle";
import { AnnouncementBar, ParticleLayer } from "@/components/site/SiteChrome";
import { getSiteConfig } from "@/lib/site-server";
import "./globals.css";

// Gộp 2 lần đọc cấu hình (generateMetadata + RootLayout) trong cùng một request.
const getRequestSiteConfig = cache(getSiteConfig);

// Luôn hiển thị giao diện máy tính (rộng 1280px); điện thoại tự thu nhỏ cho vừa màn hình và vẫn phóng to được.
export const viewport: Viewport = {
  width: 1280,
  initialScale: undefined,
  userScalable: true,
};

// Tiêu đề, mô tả, favicon do Admin chỉnh ở Quản lý giao diện › Cài đặt chung.
export async function generateMetadata(): Promise<Metadata> {
  const { brand } = (await getRequestSiteConfig()).settings;
  const fav = brand.faviconEmoji
    ? `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${brand.faviconEmoji}</text></svg>`)}`
    : null;
  return {
    title: brand.metaTitle,
    description: brand.metaDescription,
    ...(fav ? { icons: { icon: fav } } : {}),
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Cấu hình giao diện từ CSDL (có bộ nhớ đệm; lỗi/không có CSDL → mặc định an toàn).
  const site = await getRequestSiteConfig();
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
        <SiteStyle settings={site.settings} />
      </head>
      <body className="min-h-full flex flex-col pb-28">
        <SiteConfigProvider value={site}>
          <UiPrefsProvider>
            <PredictProvider>
              <NavProvider>
                <div className="gf-frame flex min-h-full flex-1 flex-col">
                  <AnnouncementBar />
                  <NavGate>{children}</NavGate>
                  <BetSlip />
                  <BottomNav />
                  <ParticleLayer />
                </div>
              </NavProvider>
            </PredictProvider>
          </UiPrefsProvider>
        </SiteConfigProvider>
      </body>
    </html>
  );
}
