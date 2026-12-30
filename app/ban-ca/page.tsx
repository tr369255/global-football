import type { Metadata, Viewport } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Bắn Cá Siêu Thị 3D · GLOBAL FOOTBALL",
  description:
    "Game bắn cá 3D 4 nòng súng với 12 loài cá, kỹ năng đóng băng, súng laser và bom nổ toàn màn hình. Chơi giải trí miễn phí bằng xu ảo.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#03131d",
};

export default function BanCaPage() {
  return (
    <div className="ban-ca-page">
      <Link href="/" className="ban-ca-home">
        ‹ Trang chủ
      </Link>
      <iframe src="/games/ocean-arena/ocean-arena.html" title="Ocean Arena - Bắn Cá" allow="autoplay; fullscreen" allowFullScreen />
    </div>
  );
}
