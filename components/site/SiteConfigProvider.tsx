"use client";

import { createContext, useContext } from "react";
import { defaultConfig, type SiteConfig } from "@/lib/site-config";

const FALLBACK = defaultConfig();
const C = createContext<SiteConfig>(FALLBACK);

/** Cấu hình giao diện (đọc từ CSDL ở server, layout gốc truyền xuống). */
export const useSite = () => useContext(C);

export default function SiteConfigProvider({ value, children }: { value: SiteConfig; children: React.ReactNode }) {
  return <C.Provider value={value}>{children}</C.Provider>;
}
