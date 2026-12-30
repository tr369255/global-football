"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useSite } from "./SiteConfigProvider";

const NO_CHROME = ["/admin", "/ban-ca", "/baccarat", "/quay-hu"];
const hideOn = (p: string) => NO_CHROME.some((x) => p === x || p.startsWith(x + "/"));

/** Thanh thông báo chạy chữ do Admin bật ở Quản lý giao diện › Cài đặt chung. */
export function AnnouncementBar() {
  const a = useSite().settings.announcement;
  const path = usePathname() || "/";
  const key = `gf_ann_${a.text.length}_${a.text.slice(0, 24)}`;
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { setClosed(sessionStorage.getItem(key) === "1"); } catch {}
  }, [key]);
  if (!a.enabled || !a.text.trim() || closed || hideOn(path) || (a.scope === "home" && path !== "/")) return null;
  const inner = a.marquee ? (
    <div className="gf-marquee-wrap"><span className="gf-marquee" style={{ animationDuration: `${a.speed}s` }}>{a.text}</span></div>
  ) : (<span className="block truncate px-2 text-center">{a.text}</span>);
  return <AnnouncementView a={a} inner={inner} onClose={() => { setClosed(true); try { sessionStorage.setItem(key, "1"); } catch {} }} />;
}

export function AnnouncementView({ a, inner, onClose }: { a: { href: string; bg: string; color: string; dismissible: boolean }; inner: React.ReactNode; onClose?: () => void }) {
  const ext = a.href.startsWith("http");
  return (
    <div className="relative z-30 flex h-9 items-center text-sm font-bold" style={{ background: a.bg, color: a.color }}>
      <div className="min-w-0 flex-1 overflow-hidden">
        {a.href ? (ext ? <a href={a.href} target="_blank" rel="noopener noreferrer" className="block">{inner}</a> : <Link href={a.href} className="block">{inner}</Link>) : inner}
      </div>
      {a.dismissible && onClose && <button type="button" onClick={onClose} aria-label="Đóng thông báo" className="flex h-9 w-9 shrink-0 items-center justify-center opacity-80 hover:opacity-100"><X size={16} /></button>}
    </div>
  );
}

const GLYPH: Record<string, string[]> = { snow: ["❄", "❅", "❆"], coins: ["🪙"], stars: ["✨", "⭐"], confetti: ["🎉", "🎊", "▪"], hearts: ["💖", "💗"] };

/** Hiệu ứng hạt rơi (tuyết, xu, sao…) – nhẹ, không chặn bấm, tự tắt khi máy bật “giảm chuyển động”. */
export function ParticleLayer() {
  const e = useSite().settings.effects;
  const path = usePathname() || "/";
  const ref = useRef<HTMLCanvasElement>(null);
  const active = e.particles !== "none" && !hideOn(path) && (!e.homeOnly || path === "/");
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const glyphs = GLYPH[e.particles] ?? GLYPH.snow;
    let w = 0, h = 0, raf = 0;
    const resize = () => { w = cv.width = window.innerWidth; h = cv.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);
    const ps = Array.from({ length: e.particleCount }, () => ({ x: Math.random() * w, y: Math.random() * h, s: 10 + Math.random() * 14, v: 0.4 + Math.random() * 1.2, d: Math.random() * 2 - 1, g: glyphs[Math.floor(Math.random() * glyphs.length)], r: Math.random() * 6 }));
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.y += p.v; p.r += 0.01; p.x += Math.sin(p.r) * 0.5 + p.d * 0.2;
        if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
        ctx.globalAlpha = 0.85;
        ctx.font = `${p.s}px system-ui, "Apple Color Emoji", "Segoe UI Emoji"`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(p.g, p.x, p.y);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [active, e.particles, e.particleCount]);
  if (!active) return null;
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[45]" />;
}
