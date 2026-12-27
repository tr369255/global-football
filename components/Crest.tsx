import { crestUrl } from "@/lib/crests";

/** Logo đội bóng theo slug hoặc mã viết tắt; nếu không có logo thì hiện ký hiệu dự phòng. */
export default function Crest({ team, size = 28, fallback, color }: { team: string; size?: number; fallback?: string; color?: string }) {
  const src = crestUrl(team);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={size} height={size} loading="lazy" className="inline-block shrink-0 object-contain align-middle" style={{ width: size, height: size }} />;
  }
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white ring-1 ring-white/20" style={{ width: size, height: size, background: color ?? "#334155" }}>
      {fallback ?? team.slice(0, 3).toUpperCase()}
    </span>
  );
}
