import type { Metadata } from "next";
import { BaccaratGame } from "@/components/baccarat/baccarat-game";
import "@/components/baccarat/baccarat.css";
import "@/components/baccarat/baccarat-extra.css";

export const metadata: Metadata = {
  title: "Baccarat 4 bàn · GLOBAL FOOTBALL",
  description:
    "Sòng baccarat trực tiếp với 4 bàn chạy song song: mỗi bàn có số dư, bộ bài, phiếu cược nhanh và lịch sử cầu riêng.",
};

export default function BaccaratPage() {
  return <BaccaratGame />;
}
