"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePredict } from "@/components/predict/PredictProvider";
import { HomeFilterProvider, HomeHeaderBlock, LiveStripBlock, MatchListBlock } from "@/components/home/HomeClient";
import SiteHeader from "@/components/predict/SiteHeader";
import LiveTicker from "@/components/predict/LiveTicker";
import StandingsTable from "@/components/StandingsTable";
import { isGame, useNav } from "@/components/NavProvider";
import { leagueBySlug } from "@/lib/football";
import { cleanIframe, cleanImage, cleanLink, sanitizeHtml } from "@/lib/sanitize";
import { EMPTY_STYLE, type Block, type BlockStyle } from "@/lib/site-config";
import { useSite } from "./SiteConfigProvider";

type D = Record<string, unknown>;
const s = (v: unknown) => (typeof v === "string" ? v : "");
const n = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);

/** Liên kết: nội bộ dùng <Link>, ngoài (http) mở tab mới. */
function SmartLink({ href, newTab, className, children, style }: { href: string; newTab?: boolean; className?: string; children: React.ReactNode; style?: React.CSSProperties }) {
  const h = cleanLink(href);
  if (!h) return <span className={className} style={style}>{children}</span>;
  const ext = /^(https?:|mailto:|tel:)/i.test(h);
  if (ext || newTab) return <a href={h} target={newTab || /^https?:/i.test(h) ? "_blank" : undefined} rel="noopener noreferrer" className={className} style={style}>{children}</a>;
  return <Link href={h} className={className} style={style}>{children}</Link>;
}

const isEmptyStyle = (st: BlockStyle) => (Object.keys(EMPTY_STYLE) as (keyof BlockStyle)[]).every((k) => st[k] === EMPTY_STYLE[k]);

/** Khung bao mỗi khối: màu nền, ảnh nền, khoảng đệm, căn lề, hiệu ứng xuất hiện, ẩn theo thiết bị. */
function BlockShell({ block, children, animate }: { block: Block; children: React.ReactNode; animate: boolean }) {
  const st = block.style;
  const ref = useRef<HTMLDivElement>(null);
  const anim = animate && st.animation !== "none" ? st.animation : "none";
  useEffect(() => {
    const el = ref.current;
    if (!el || anim === "none") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.add("gf-pre");
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { el.classList.remove("gf-pre"); el.classList.add("gf-in"); io.disconnect(); }
    }, { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, [anim]);
  const hide = st.hideOn === "mobile" ? "gf-hide-mobile" : st.hideOn === "desktop" ? "gf-hide-desktop" : "";
  // Không có định dạng gì: không tạo khung (giữ nguyên bố cục, ví dụ header dính trên cùng).
  if (isEmptyStyle(st)) return <div className={`contents ${hide}`} data-block={block.id}>{children}</div>;
  const style: React.CSSProperties = {
    backgroundColor: st.bg || undefined,
    backgroundImage: st.bgImage && cleanImage(st.bgImage) ? `url("${cleanImage(st.bgImage).replace(/["\\]/g, "")}")` : undefined,
    backgroundSize: st.bgImage ? "cover" : undefined,
    backgroundPosition: st.bgImage ? "center" : undefined,
    color: st.text || undefined,
    paddingTop: st.padTop || undefined,
    paddingBottom: st.padBottom || undefined,
    paddingLeft: st.padX || undefined,
    paddingRight: st.padX || undefined,
    marginTop: st.marginTop || undefined,
    borderRadius: st.radius || undefined,
    textAlign: st.align || undefined,
  };
  return (
    <div ref={ref} data-block={block.id} className={`${st.container ? "mx-auto max-w-7xl" : ""} ${anim !== "none" ? `gf-anim gf-anim-${anim}` : ""} ${hide}`} style={style}>
      {children}
    </div>
  );
}

/* ---------------------------- Các loại khối ---------------------------- */

function Hero({ d }: { d: D }) {
  const { user } = usePredict();
  const sub = !user && s(d.subtitleGuest) ? s(d.subtitleGuest) : s(d.subtitle);
  const cta = !user && s(d.ctaTextGuest) ? s(d.ctaTextGuest) : s(d.ctaText);
  const href = !user && s(d.ctaHrefGuest) ? s(d.ctaHrefGuest) : s(d.ctaHref);
  const img = cleanImage(d.image);
  if (d.layout === "compact")
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-[#10B981]/25 bg-gradient-to-r from-[#0f2a22] to-[#101a30] p-3.5">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
        ) : s(d.emoji) ? <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#10B981]/15 text-2xl">{s(d.emoji)}</span> : null}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black leading-tight">{s(d.title)} {s(d.highlight) && <span className="text-[#10B981]">{s(d.highlight)}</span>}</p>
          {sub && <p className="truncate text-xs text-slate-400">{sub}</p>}
        </div>
        {cta && href && <SmartLink href={href} className="flex h-10 shrink-0 items-center gap-0.5 rounded-lg bg-[#10B981] px-3 text-xs font-black text-black">{cta}<ChevronRight size={14} /></SmartLink>}
      </div>
    );
  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#10B981]/25 bg-gradient-to-br from-[#0f2a22] to-[#101a30] px-6 py-12 text-center sm:px-10 sm:py-16"
      style={img ? { backgroundImage: `linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.55)),url("${img.replace(/["\\]/g, "")}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
      {!img && s(d.emoji) && <div className="mb-3 text-5xl">{s(d.emoji)}</div>}
      <h2 className="text-2xl font-black leading-tight sm:text-4xl">{s(d.title)} {s(d.highlight) && <span className="text-[#10B981]">{s(d.highlight)}</span>}</h2>
      {sub && <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">{sub}</p>}
      {cta && href && <SmartLink href={href} className="mt-6 inline-flex h-12 items-center gap-1 rounded-xl bg-[#10B981] px-6 text-sm font-black text-black">{cta}<ChevronRight size={16} /></SmartLink>}
    </div>
  );
}

const TEXT_SIZE: Record<string, string> = { plain: "", sm: "text-base font-bold", md: "text-xl font-black", lg: "text-3xl font-black", xl: "text-4xl font-black sm:text-5xl" };
function TextBlock({ d }: { d: D }) {
  const Tag = (["h1", "h2", "h3", "p"].includes(s(d.level)) ? s(d.level) : "h2") as "h1" | "h2" | "h3" | "p";
  const plain = d.size === "plain";
  const paras = s(d.body).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <>
      {s(d.heading) && <Tag className={TEXT_SIZE[s(d.size)] || undefined}>{s(d.heading)}</Tag>}
      {paras.map((p, i) => <p key={i} className={plain ? undefined : "mt-2 whitespace-pre-line leading-relaxed text-slate-300"}>{p}</p>)}
    </>
  );
}

function ImageBlock({ d }: { d: D }) {
  const src = cleanImage(d.src);
  if (!src) return null;
  const mw = n(d.maxWidth, 0);
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img src={src} alt={s(d.alt)} loading="lazy" className="h-auto w-full rounded-2xl object-cover" />;
  return (
    <figure className="mx-auto" style={mw ? { maxWidth: mw } : undefined}>
      {s(d.href) ? <SmartLink href={s(d.href)} className="block">{img}</SmartLink> : img}
      {s(d.caption) && <figcaption className="mt-2 text-center text-xs text-slate-400">{s(d.caption)}</figcaption>}
    </figure>
  );
}

function Slider({ d }: { d: D }) {
  const items = (Array.isArray(d.items) ? (d.items as D[]) : []).filter((it) => cleanImage(it.src));
  const [i, setI] = useState(0);
  const interval = Math.max(2, n(d.interval, 5)) * 1000;
  useEffect(() => {
    if (items.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), interval);
    return () => clearInterval(t);
  }, [items.length, interval]);
  if (!items.length) return null;
  const cur = items[i % items.length];
  const h = n(d.height, 280);
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img src={cleanImage(cur.src)} alt={s(cur.alt)} className="h-full w-full object-cover" />;
  return (
    <div className="relative overflow-hidden rounded-2xl bg-black/30" style={{ height: h }}>
      {s(cur.href) ? <SmartLink href={s(cur.href)} className="block h-full">{img}</SmartLink> : img}
      {s(cur.caption) && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pb-8 pt-10 text-sm font-bold text-white">{s(cur.caption)}</div>}
      {items.length > 1 && (
        <>
          <button type="button" aria-label="Ảnh trước" onClick={() => setI((x) => (x - 1 + items.length) % items.length)} className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white"><ChevronLeft size={18} /></button>
          <button type="button" aria-label="Ảnh sau" onClick={() => setI((x) => (x + 1) % items.length)} className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white"><ChevronRight size={18} /></button>
          <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
            {items.map((_, k) => <button key={k} type="button" aria-label={`Ảnh ${k + 1}`} onClick={() => setI(k)} className={`h-2 rounded-full transition-all ${k === i % items.length ? "w-5 bg-white" : "w-2 bg-white/50"}`} />)}
          </div>
        </>
      )}
    </div>
  );
}

const BTN_V: Record<string, string> = { primary: "bg-[#10B981] text-black", outline: "border-2 border-[#10B981] text-[#10B981]", ghost: "bg-white/10 text-white" };
const BTN_S: Record<string, string> = { sm: "h-9 px-4 text-xs", md: "h-11 px-5 text-sm", lg: "h-14 px-8 text-base" };
function ButtonBlock({ d }: { d: D }) {
  if (!s(d.text) || !s(d.href)) return null;
  return <SmartLink href={s(d.href)} newTab={d.newTab === true} className={`inline-flex items-center justify-center rounded-xl font-black ${BTN_V[s(d.variant)] ?? BTN_V.primary} ${BTN_S[s(d.size)] ?? BTN_S.md}`}>{s(d.text)}</SmartLink>;
}

const COLS: Record<number, string> = { 1: "md:grid-cols-1", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4" };
function LinkGrid({ d }: { d: D }) {
  const items = Array.isArray(d.items) ? (d.items as D[]) : [];
  return (
    <>
      {(s(d.title) || s(d.moreText)) && (
        <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-black uppercase tracking-wide">{s(d.title)}</h2>{s(d.moreText) && s(d.moreHref) && <SmartLink href={s(d.moreHref)} className="text-xs font-bold text-[#10B981]">{s(d.moreText)}</SmartLink>}</div>
      )}
      <div className={`grid gap-3 ${COLS[n(d.columns, 3)] ?? COLS[3]}`}>
        {items.map((it, k) => (
          <SmartLink key={k} href={s(it.href)} className="block overflow-hidden rounded-2xl border border-[#1E293B] bg-[#131A2A]">
            {cleanImage(it.image) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cleanImage(it.image)} alt="" loading="lazy" className="h-36 w-full object-cover" />
            )}
            <div className="p-4">
              {s(it.category) && <p className="text-[11px] font-bold tracking-widest text-[#10B981]">{s(it.category)}</p>}
              <p className="mt-1.5 font-bold leading-6">{s(it.title)}</p>
            </div>
          </SmartLink>
        ))}
      </div>
    </>
  );
}

function Embed({ d }: { d: D }) {
  const src = cleanIframe(d.src);
  if (!src) return null;
  return (
    <iframe src={src} title={s(d.title) || "Nội dung nhúng"} height={n(d.height, 360)} loading="lazy" className="w-full rounded-2xl border-0"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation allow-forms"
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
  );
}

function SiteFooter() {
  const { brand, footer } = useSite().settings;
  return (
    <footer className="mx-auto mt-8 max-w-7xl border-t border-[#1E293B] px-3 py-6 text-center">
      {footer.brandVisible && <p className="font-black"><span className="text-[#10B981]">{brand.name1}</span>{brand.name2 ? ` ${brand.name2}` : ""}</p>}
      {footer.links.length > 0 && (
        <nav className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-400">
          {footer.links.map((l, i) => <SmartLink key={i} href={l.href} newTab={l.newTab} className="hover:text-[#10B981]">{l.label}</SmartLink>)}
        </nav>
      )}
      {footer.text && <p className="mt-1 text-xs text-slate-500">{footer.text}</p>}
    </footer>
  );
}

function GameCards({ title }: { title?: string }) {
  const games = useNav().filter((m) => isGame(m.href));
  if (!games.length) return null;
  return (
    <>
      {title && <h2 className="mb-3 text-sm font-black uppercase tracking-wide">{title}</h2>}
      <div className="grid grid-cols-3 gap-3">
        {games.map((g) => (
          g.locked ? (
            <span key={g.id} className="flex h-24 flex-col items-center justify-center gap-1 rounded-2xl border border-[#1E293B] bg-[#131A2A] text-sm font-bold text-slate-500">🔒<span>{g.label}</span></span>
          ) : (
            <Link key={g.id} href={g.href} className="flex h-24 flex-col items-center justify-center gap-1 rounded-2xl border border-[#10B981]/25 bg-gradient-to-br from-[#0f2a22] to-[#101a30] text-sm font-black">
              <span className="text-2xl">{g.icon || (g.href === "/baccarat" ? "🃏" : g.href === "/ban-ca" ? "🐟" : "🎰")}</span>{g.label}
            </Link>
          )
        ))}
      </div>
    </>
  );
}

function Widget({ d }: { d: D }) {
  const title = s(d.title);
  switch (d.widget) {
    case "home_header": return <HomeHeaderBlock />;
    case "site_header": return <SiteHeader />;
    case "live_strip": return <LiveStripBlock />;
    case "live_ticker": return <LiveTicker />;
    case "match_list": return <MatchListBlock title={title || undefined} />;
    case "standings": {
      const lg = leagueBySlug(s(d.league));
      return <>{<h2 className="mb-3 text-lg font-black">{title || (lg ? `${lg.flag} ${lg.name}` : "Bảng xếp hạng")}</h2>}<StandingsTable league={s(d.league)} /></>;
    }
    case "game_cards": return <GameCards title={title} />;
    default: return null;
  }
}

export function BlockView({ block }: { block: Block }) {
  const d = block.data;
  switch (block.type) {
    case "hero": return <Hero d={d} />;
    case "text": return <TextBlock d={d} />;
    case "image": return <ImageBlock d={d} />;
    case "slider": return <Slider d={d} />;
    case "button": return <ButtonBlock d={d} />;
    case "link_grid": return <LinkGrid d={d} />;
    case "embed": return <Embed d={d} />;
    case "html": return <div className="gf-rich" dangerouslySetInnerHTML={{ __html: sanitizeHtml(s(d.content)) }} />;
    case "spacer": return <div style={{ height: n(d.height, 24) }} className={d.line ? "flex items-center" : undefined}>{d.line ? <hr className="w-full border-[#1E293B]" /> : null}</div>;
    case "widget": return <Widget d={d} />;
    case "site_footer": return <SiteFooter />;
    default: return null;
  }
}

/** Hiển thị danh sách khối (bỏ khối ẩn). preview=true: hiện cả khối ẩn (mờ) để Admin xem trước. */
export default function BlockRenderer({ blocks, preview = false }: { blocks: Block[]; preview?: boolean }) {
  const animate = useSite().settings.effects.blockAnimations;
  return (
    <HomeFilterProvider>
      {blocks.filter((b) => preview || !b.hidden).map((b) => (
        <BlockShell key={b.id} block={b} animate={animate && !preview}>
          {preview && b.hidden ? <div className="opacity-40"><BlockView block={b} /></div> : <BlockView block={b} />}
        </BlockShell>
      ))}
    </HomeFilterProvider>
  );
}
