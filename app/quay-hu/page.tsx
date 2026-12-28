import type { Metadata, Viewport } from "next";
import { SlotGame } from "@/components/slots/slot-game";
import "@/components/slots/slots.css";

export const metadata: Metadata = {
  title: "Nổ Hũ Thần Tài · GLOBAL FOOTBALL",
  description: "Quay hũ Thần Tài 5 cuộn 20 dòng, hũ tích lũy, quay tự động. Chơi thử bằng điểm ảo.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#12061c",
};

export default function QuayHuPage() {
  return <SlotGame />;
}
