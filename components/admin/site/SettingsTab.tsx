"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2, Undo2 } from "lucide-react";
import { Panel } from "@/components/AdminShell";
import { NavIcon } from "@/components/home/BottomNav";
import { AnnouncementView } from "@/components/site/SiteChrome";
import { BOTTOM_ICONS, DEFAULT_SETTINGS, FONT_PRESETS, newId, normalizeSettings, PARTICLE_OPTIONS, type BottomNavItem, type FieldDef, type SiteSettings } from "@/lib/site-config";
import type { Api, CmsState } from "./SiteCms";
import { btnCls, ColorInput, dangerBtn, FieldInput, inputCls, Label, primaryBtn, Toggle } from "./ui";

const PALETTES: { name: string; primary: string; accent: string; darkBg: string; darkSurface: string }[] = [
  { name: "Xanh lá (mặc định)", primary: "#10b981", accent: "#ef4444", darkBg: "#0b1116", darkSurface: "#131a2a" },
  { name: "Xanh dương", primary: "#3b82f6", accent: "#f43f5e", darkBg: "#0a1020", darkSurface: "#121c33" },
  { name: "Tím hoàng gia", primary: "#a855f7", accent: "#f59e0b", darkBg: "#0f0a1a", darkSurface: "#1a1230" },
  { name: "Vàng kim", primary: "#f59e0b", accent: "#ef4444", darkBg: "#100d07", darkSurface: "#1f1a10" },
  { name: "Đỏ lửa", primary: "#ef4444", accent: "#facc15", darkBg: "#120909", darkSurface: "#221313" },
  { name: "Xanh ngọc", primary: "#06b6d4", accent: "#f97316", darkBg: "#071317", darkSurface: "#0f2228" },
];

const FOOTER_LINKS: FieldDef = { key: "links", label: "Liên kết chân trang", kind: "list", maxItems: 20, fields: [
  { key: "label", label: "Tên", kind: "text", max: 60 }, { key: "href", label: "Liên kết", kind: "link" }, { key: "newTab", label: "Mở tab mới", kind: "bool" },
] };

export default function SettingsTab({ st, api }: { st: CmsState; api: Api }) {
  const [s, setS] = useState<SiteSettings>(st.config.settings);
  const can = st.perms.settings;
  const dirty = useMemo(() => JSON.stringify(s) !== JSON.stringify(st.config.settings), [s, st.config.settings]);
  const up = <K extends keyof SiteSettings>(k: K, patch: Partial<SiteSettings[K]>) => setS((cur) => ({ ...cur, [k]: { ...cur[k], ...patch } }));

  const save = async () => { await api.save("settings", normalizeSettings(s)); };

  const bn = s.bottomNav.items;
  const setBn = (items: BottomNavItem[]) => up("bottomNav", { items });
  const moveBn = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= bn.length) return; const a = [...bn]; a.splice(j, 0, a.splice(i, 1)[0]); setBn(a); };

  return (
    <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="space-y-5">
        <div className="sticky top-[76px] z-20 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#0b1324]/95 px-4 py-3 backdrop-blur">
          <span className={`text-sm ${dirty ? "font-bold text-amber-300" : "text-slate-400"}`}>{dirty ? "● Có thay đổi chưa lưu" : "Không có thay đổi"}</span>
          <button type="button" disabled={!dirty} onClick={() => setS(st.config.settings)} className={`${btnCls} ml-auto`}><Undo2 size={14} />Bỏ thay đổi</button>
          <button type="button" disabled={!can || !dirty || api.busy} onClick={save} className={primaryBtn}><Save size={16} />Lưu cài đặt</button>
        </div>

        <Panel title="Thương hiệu" subtitle="Tên web, logo, favicon và tiêu đề hiển thị trên Google / tab trình duyệt">
          <div className="grid gap-4 md:grid-cols-2">
            <Label label="Tên – phần 1 (tô màu chủ đạo)"><input disabled={!can} value={s.brand.name1} maxLength={30} onChange={(e) => up("brand", { name1: e.target.value })} className={inputCls} /></Label>
            <Label label="Tên – phần 2"><input disabled={!can} value={s.brand.name2} maxLength={30} onChange={(e) => up("brand", { name2: e.target.value })} className={inputCls} /></Label>
            <Label label="Logo – emoji" help="Để trống nếu dùng ảnh"><input disabled={!can} value={s.brand.logoEmoji} maxLength={8} onChange={(e) => up("brand", { logoEmoji: e.target.value })} className={inputCls} /></Label>
            <FieldInput f={{ key: "logoUrl", label: "Logo – ảnh (URL, ưu tiên hơn emoji)", kind: "image" }} value={s.brand.logoUrl} onChange={(v) => up("brand", { logoUrl: String(v) })} disabled={!can} />
            <Label label="Favicon (emoji trên tab trình duyệt)" help="Để trống = dùng favicon mặc định"><input disabled={!can} value={s.brand.faviconEmoji} maxLength={4} onChange={(e) => up("brand", { faviconEmoji: e.target.value })} className={inputCls} /></Label>
            <Label label="Khẩu hiệu"><input disabled={!can} value={s.brand.tagline} maxLength={160} onChange={(e) => up("brand", { tagline: e.target.value })} className={inputCls} /></Label>
            <Label label="Tiêu đề trang (SEO)"><input disabled={!can} value={s.brand.metaTitle} maxLength={80} onChange={(e) => up("brand", { metaTitle: e.target.value })} className={inputCls} /></Label>
            <Label label="Mô tả trang (SEO)"><input disabled={!can} value={s.brand.metaDescription} maxLength={300} onChange={(e) => up("brand", { metaDescription: e.target.value })} className={inputCls} /></Label>
          </div>
        </Panel>

        <Panel title="Màu sắc" subtitle="Áp dụng toàn trang (trừ khu Admin). Chọn nhanh một bảng màu hoặc tự chỉnh từng màu.">
          <div className="mb-4 flex flex-wrap gap-2">
            {PALETTES.map((p) => (
              <button key={p.name} type="button" disabled={!can} onClick={() => up("colors", { primary: p.primary, accent: p.accent, darkBg: p.darkBg, darkSurface: p.darkSurface })} className={`${btnCls} gap-2`}>
                <span className="flex"><span className="h-4 w-4 rounded-full" style={{ background: p.primary }} /><span className="-ml-1 h-4 w-4 rounded-full" style={{ background: p.darkSurface }} /></span>{p.name}
              </button>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {([
              ["primary", "Màu chủ đạo (nút, điểm nhấn)"], ["accent", "Màu nhấn phụ (LIVE, cảnh báo)"],
              ["darkBg", "Nền – giao diện tối"], ["darkSurface", "Thẻ/khung – giao diện tối"], ["darkText", "Chữ – giao diện tối"],
              ["lightBg", "Nền – giao diện sáng"], ["lightSurface", "Thẻ/khung – giao diện sáng"], ["lightText", "Chữ – giao diện sáng"],
            ] as [keyof SiteSettings["colors"], string][]).map(([k, label]) => (
              <Label key={k} label={label}><ColorInput disabled={!can} value={s.colors[k]} onChange={(v) => up("colors", { [k]: v } as Partial<SiteSettings["colors"]>)} /></Label>
            ))}
          </div>
        </Panel>

        <Panel title="Chữ & đầu trang">
          <div className="grid gap-4 md:grid-cols-2">
            <Label label={`Cỡ chữ toàn trang: ${s.typography.scale}%`} help="100% = mặc định"><input type="range" disabled={!can} min={80} max={130} step={5} value={s.typography.scale} onChange={(e) => up("typography", { scale: Number(e.target.value) })} className="h-10 accent-emerald-500" /></Label>
            <Label label="Phông chữ" help="Phông Google được tải miễn phí từ fonts.googleapis.com">
              <select disabled={!can} value={s.typography.font} onChange={(e) => up("typography", { font: e.target.value })} className={inputCls}>{FONT_PRESETS.map((f) => <option key={f.v} value={f.v}>{f.label}</option>)}</select>
            </Label>
            <Toggle disabled={!can} checked={s.header.showViewToggles} onChange={(v) => up("header", { showViewToggles: v })} label="Hiện nút Sáng/Tối & Máy tính/Điện thoại trên đầu trang chủ" />
          </div>
        </Panel>

        <Panel title="Thanh thông báo / chạy chữ" subtitle="Hiện trên cùng mọi trang (trừ Admin và màn hình trò chơi)">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2"><Toggle disabled={!can} checked={s.announcement.enabled} onChange={(v) => up("announcement", { enabled: v })} label="Bật thanh thông báo" /></div>
            <Label label="Nội dung"><input disabled={!can} value={s.announcement.text} maxLength={300} onChange={(e) => up("announcement", { text: e.target.value })} placeholder="🎉 Chào mừng mùa giải mới…" className={inputCls} /></Label>
            <FieldInput f={{ key: "href", label: "Liên kết khi bấm (tùy chọn)", kind: "link" }} value={s.announcement.href} onChange={(v) => up("announcement", { href: String(v) })} disabled={!can} />
            <Label label="Màu nền"><ColorInput disabled={!can} value={s.announcement.bg} onChange={(v) => up("announcement", { bg: v })} /></Label>
            <Label label="Màu chữ"><ColorInput disabled={!can} value={s.announcement.color} onChange={(v) => up("announcement", { color: v })} /></Label>
            <Label label={`Tốc độ chạy: ${s.announcement.speed} giây/vòng`}><input type="range" disabled={!can || !s.announcement.marquee} min={5} max={120} value={s.announcement.speed} onChange={(e) => up("announcement", { speed: Number(e.target.value) })} className="h-10 accent-emerald-500" /></Label>
            <Label label="Hiện ở"><select disabled={!can} value={s.announcement.scope} onChange={(e) => up("announcement", { scope: e.target.value as "all" | "home" })} className={inputCls}><option value="all">Mọi trang</option><option value="home">Chỉ trang chủ</option></select></Label>
            <Toggle disabled={!can} checked={s.announcement.marquee} onChange={(v) => up("announcement", { marquee: v })} label="Chữ chạy (marquee)" />
            <Toggle disabled={!can} checked={s.announcement.dismissible} onChange={(v) => up("announcement", { dismissible: v })} label="Cho phép khách đóng" />
          </div>
        </Panel>

        <Panel title="Hiệu ứng">
          <div className="grid gap-4 md:grid-cols-2">
            <Toggle disabled={!can} checked={s.effects.blockAnimations} onChange={(v) => up("effects", { blockAnimations: v })} label="Bật hiệu ứng xuất hiện của các khối" />
            <Toggle disabled={!can} checked={s.effects.buttonGlow} onChange={(v) => up("effects", { buttonGlow: v })} label="Nút chính phát sáng nhấp nháy" />
            <Label label="Hiệu ứng nền (hạt rơi)"><select disabled={!can} value={s.effects.particles} onChange={(e) => up("effects", { particles: e.target.value as SiteSettings["effects"]["particles"] })} className={inputCls}>{PARTICLE_OPTIONS.map((p) => <option key={p.v} value={p.v}>{p.label}</option>)}</select></Label>
            <Label label={`Mật độ: ${s.effects.particleCount} hạt`}><input type="range" disabled={!can || s.effects.particles === "none"} min={5} max={150} value={s.effects.particleCount} onChange={(e) => up("effects", { particleCount: Number(e.target.value) })} className="h-10 accent-emerald-500" /></Label>
            <Toggle disabled={!can || s.effects.particles === "none"} checked={s.effects.homeOnly} onChange={(v) => up("effects", { homeOnly: v })} label="Chỉ hiện hạt rơi ở trang chủ" />
          </div>
          <p className="mt-3 text-xs text-slate-500">Hiệu ứng tự tắt trên máy khách đã bật “giảm chuyển động” và không hiện trong màn hình trò chơi.</p>
        </Panel>

        <Panel title="Chân trang">
          <div className="grid gap-4 md:grid-cols-2">
            <Toggle disabled={!can} checked={s.footer.brandVisible} onChange={(v) => up("footer", { brandVisible: v })} label="Hiện tên web ở chân trang chủ" />
            <span />
            <Label label="Dòng chữ chân trang chủ"><textarea disabled={!can} rows={2} maxLength={500} value={s.footer.text} onChange={(e) => up("footer", { text: e.target.value })} className={`${inputCls} h-auto py-2`} /></Label>
            <Label label="Dòng chữ chân các trang con"><textarea disabled={!can} rows={2} maxLength={300} value={s.footer.shellText} onChange={(e) => up("footer", { shellText: e.target.value })} className={`${inputCls} h-auto py-2`} /></Label>
            <div className="md:col-span-2"><FieldInput f={FOOTER_LINKS} value={s.footer.links} disabled={!can} onChange={(v) => up("footer", { links: v as SiteSettings["footer"]["links"] })} /></div>
          </div>
        </Panel>

        <Panel title="Thanh điều hướng dưới (điện thoại)" subtitle="Biểu tượng: chọn trong danh sách hoặc gõ emoji. “Vé cược” mở phiếu cược; “Tài khoản” tự chuyển Đăng nhập/Hồ sơ.">
          <div className="mb-3"><Toggle disabled={!can} checked={s.bottomNav.enabled} onChange={(v) => up("bottomNav", { enabled: v })} label="Hiện thanh điều hướng dưới" /></div>
          <datalist id="gf-bn-icons">{BOTTOM_ICONS.map((i) => <option key={i} value={i} />)}</datalist>
          <div className="space-y-2">
            {bn.map((it, i) => (
              <div key={it.id} className={`flex flex-wrap items-end gap-2 rounded-lg border border-white/10 p-2 ${it.hidden ? "opacity-60" : ""}`}>
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/5 text-slate-200"><NavIcon name={it.icon} size={20} /></span>
                <Label label="Biểu tượng"><input disabled={!can} list="gf-bn-icons" value={it.icon} onChange={(e) => setBn(bn.map((x, j) => (j === i ? { ...x, icon: e.target.value } : x)))} className={`${inputCls} w-36`} /></Label>
                <Label label="Tên"><input disabled={!can} maxLength={24} value={it.label} onChange={(e) => setBn(bn.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className={`${inputCls} w-36`} /></Label>
                {it.kind === "link" ? (
                  <Label label="Liên kết"><input disabled={!can} value={it.href} onChange={(e) => setBn(bn.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)))} className={`${inputCls} w-48`} /></Label>
                ) : <span className="h-10 self-end px-2 text-xs leading-10 text-slate-500">{it.kind === "slip" ? "Mở phiếu cược" : "Tài khoản / Đăng nhập"}</span>}
                <div className="ml-auto flex gap-1">
                  <button type="button" disabled={!can} onClick={() => moveBn(i, -1)} className={btnCls}><ArrowUp size={14} /></button>
                  <button type="button" disabled={!can} onClick={() => moveBn(i, 1)} className={btnCls}><ArrowDown size={14} /></button>
                  <button type="button" disabled={!can} onClick={() => setBn(bn.map((x, j) => (j === i ? { ...x, hidden: !x.hidden } : x)))} className={btnCls}>{it.hidden ? <Eye size={14} /> : <EyeOff size={14} />}</button>
                  <button type="button" disabled={!can || bn.length <= 1} onClick={() => setBn(bn.filter((_, j) => j !== i))} className={dangerBtn}><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={!can || bn.length >= 8} onClick={() => setBn([...bn, { id: newId("bn"), kind: "link", label: "Mục mới", href: "/", icon: "Star", hidden: false }])} className={btnCls}><Plus size={14} />Thêm mục</button>
            {!bn.some((x) => x.kind === "slip") && <button type="button" disabled={!can} onClick={() => setBn([...bn, { ...DEFAULT_SETTINGS.bottomNav.items[2], id: newId("bn") }])} className={btnCls}><Plus size={14} />Thêm “Vé cược”</button>}
            {!bn.some((x) => x.kind === "account") && <button type="button" disabled={!can} onClick={() => setBn([...bn, { ...DEFAULT_SETTINGS.bottomNav.items[4], id: newId("bn") }])} className={btnCls}><Plus size={14} />Thêm “Tài khoản”</button>}
          </div>
        </Panel>
      </div>

      <div className="2xl:sticky 2xl:top-[150px] 2xl:self-start">
        <Panel title="Xem trước" subtitle="Bản xem nhanh với thay đổi chưa lưu">
          <Preview s={s} />
        </Panel>
      </div>
    </div>
  );
}

function Preview({ s }: { s: SiteSettings }) {
  const c = s.colors;
  const font = FONT_PRESETS.find((f) => f.v === s.typography.font);
  const a = s.announcement;
  return (
    <div className="space-y-4" style={{ fontFamily: font?.stack, fontSize: `${s.typography.scale}%` }}>
      {(["dark", "light"] as const).map((mode) => {
        const bg = mode === "dark" ? c.darkBg : c.lightBg, surf = mode === "dark" ? c.darkSurface : c.lightSurface, text = mode === "dark" ? c.darkText : c.lightText;
        return (
          <div key={mode} className="overflow-hidden rounded-xl border border-white/10" style={{ background: bg, color: text }}>
            <p className="px-3 pt-2 text-[10px] font-bold uppercase opacity-60">{mode === "dark" ? "Giao diện tối" : "Giao diện sáng"}</p>
            {a.enabled && a.text && <AnnouncementView a={a} inner={a.marquee ? <div className="gf-marquee-wrap"><span className="gf-marquee" style={{ animationDuration: `${a.speed}s` }}>{a.text}</span></div> : <span className="block truncate px-2 text-center">{a.text}</span>} onClose={() => {}} />}
            <div className="flex items-center gap-2 px-3 py-3">
              {s.brand.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.brand.logoUrl} alt="" className="h-8 w-8 rounded-full object-contain" />
              ) : s.brand.logoEmoji ? <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg">{s.brand.logoEmoji}</span> : null}
              <span className="leading-none"><span className="block text-sm font-black">{s.brand.name1}</span><span className="block text-xs font-black" style={{ color: c.primary }}>{s.brand.name2}</span></span>
              <span className="ml-auto rounded-full px-3 py-1.5 text-xs font-black text-black" style={{ background: c.primary, animation: s.effects.buttonGlow ? "gf-glow 2.4s ease-in-out infinite" : undefined }}>Đăng nhập</span>
            </div>
            <div className="mx-3 mb-3 rounded-xl p-3" style={{ background: surf }}>
              <p className="flex items-center gap-1 text-[11px] font-bold" style={{ color: c.accent }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: c.accent }} />LIVE 67&apos;</p>
              <p className="mt-1 text-sm font-bold">Đội A 2 - 1 Đội B</p>
              <p className="text-[11px] opacity-60">{s.brand.tagline}</p>
            </div>
            <div className="border-t border-white/10 px-3 py-3 text-center">
              {s.footer.brandVisible && <p className="text-sm font-black"><span style={{ color: c.primary }}>{s.brand.name1}</span> {s.brand.name2}</p>}
              {s.footer.links.length > 0 && <p className="mt-1 text-[11px] opacity-70">{s.footer.links.map((l) => l.label).join(" • ")}</p>}
              <p className="mt-1 text-[11px] opacity-50">{s.footer.text}</p>
            </div>
            {s.bottomNav.enabled && (
              <div className="flex h-12 border-t border-white/10">
                {s.bottomNav.items.filter((i) => !i.hidden).map((i, k) => (
                  <span key={i.id} className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[9px] font-semibold" style={{ color: k === 0 ? c.primary : undefined, opacity: k === 0 ? 1 : 0.6 }}><NavIcon name={i.icon} size={16} />{i.label}</span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
