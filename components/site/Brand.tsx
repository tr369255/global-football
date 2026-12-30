"use client";

import { useSite } from "./SiteConfigProvider";

/** Logo (emoji hoặc ảnh) do Admin cấu hình. */
export function BrandLogo({ className = "flex h-9 w-9 items-center justify-center rounded-full bg-white text-xl", size = 36, imageOnly = false }: { className?: string; size?: number; imageOnly?: boolean }) {
  const { brand } = useSite().settings;
  if (brand.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={brand.logoUrl} alt={`${brand.name1} ${brand.name2}`.trim()} width={size} height={size} className="shrink-0 rounded-full object-contain" style={{ width: size, height: size }} />;
  }
  if (!brand.logoEmoji || imageOnly) return null;
  return <span className={className}>{brand.logoEmoji}</span>;
}

/** Tên web hai màu (phần 1 màu chủ đạo). */
export function BrandName({ stacked = false }: { stacked?: boolean }) {
  const { brand } = useSite().settings;
  if (stacked)
    return (
      <span className="leading-none"><span className="block text-sm font-black tracking-tight">{brand.name1}</span><span className="block text-xs font-black text-[#10B981]">{brand.name2}</span></span>
    );
  return (<><span className="text-[#00C853]">{brand.name1}</span>{brand.name2 ? ` ${brand.name2}` : ""}</>);
}
