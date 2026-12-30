"use client";

import { useMemo, useState } from "react";
import { Blocks, ExternalLink, ListPlus, Plus, Save, Trash2, Undo2 } from "lucide-react";
import { Panel } from "@/components/AdminShell";
import { cleanSlug, type CustomPage, type PageState } from "@/lib/site-config";
import { GROUP_LABELS, type PageGroup } from "@/lib/site-registry";
import type { Api, CmsState } from "./SiteCms";
import { btnCls, dangerBtn, inputCls, Label, primaryBtn, Toggle } from "./ui";

/** Chuyển tiêu đề tiếng Việt thành đường dẫn: "Khuyến mãi Tết" → "khuyen-mai-tet". */
export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export default function PagesTab({ st, api, openBlocks }: { st: CmsState; api: Api; openBlocks: (path: string) => void }) {
  const [pages, setPages] = useState<Record<string, PageState>>(st.config.pages);
  const [custom, setCustom] = useState<CustomPage[]>(st.config.customPages);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const can = st.perms.settings;
  const dirty = JSON.stringify(pages) !== JSON.stringify(st.config.pages) || JSON.stringify(custom) !== JSON.stringify(st.config.customPages);
  const groups = useMemo(() => {
    const g = new Map<PageGroup, typeof st.registry>();
    for (const p of st.registry) g.set(p.group, [...(g.get(p.group) ?? []), p]);
    return [...g.entries()];
  }, [st]);

  const setPage = (path: string, patch: Partial<PageState>) => setPages((cur) => {
    const next = { ...(cur[path] ?? { enabled: true, message: "" }), ...patch };
    const out = { ...cur, [path]: next };
    if (next.enabled && !next.message) delete out[path];
    return out;
  });

  const addCustom = () => {
    const s = cleanSlug(slug || slugify(title));
    if (!title.trim() || !s) { api.notify({ ok: false, text: "Cần tiêu đề và đường dẫn hợp lệ (chữ thường, số, dấu gạch ngang)." }); return; }
    if (custom.some((c) => c.slug === s)) { api.notify({ ok: false, text: "Đường dẫn này đã tồn tại." }); return; }
    setCustom([...custom, { slug: s, title: title.trim(), description: "", enabled: true }]);
    setTitle(""); setSlug("");
  };

  const addToMenu = async (href: string, label: string) => {
    const r = await fetch("/api/admin/nav", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: label.slice(0, 40), href }) });
    const d = await r.json().catch(() => ({}));
    api.notify(r.ok ? { ok: true, text: `Đã thêm “${label}” vào menu.` } : { ok: false, text: d.message || "Không thêm được vào menu." });
    if (r.ok) await api.reload();
  };

  const inMenu = (href: string) => st.nav.find((n) => n.href === href);

  return (
    <div className="space-y-5">
      <div className="sticky top-[76px] z-20 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#0b1324]/95 px-4 py-3 backdrop-blur">
        <span className={`text-sm ${dirty ? "font-bold text-amber-300" : "text-slate-400"}`}>{dirty ? "● Có thay đổi chưa lưu" : "Không có thay đổi"}</span>
        <button type="button" disabled={!dirty} onClick={() => { setPages(st.config.pages); setCustom(st.config.customPages); }} className={`${btnCls} ml-auto`}><Undo2 size={14} />Bỏ thay đổi</button>
        <button type="button" disabled={!can || !dirty || api.busy} onClick={() => api.save("pages", { pages, customPages: custom })} className={primaryBtn}><Save size={16} />Lưu trang & module</button>
      </div>

      <Panel title="Trang tự tạo" subtitle="Tạo trang mới tại /p/<đường-dẫn> không cần code, rồi thêm khối nội dung và đưa vào menu.">
        <div className="flex flex-wrap items-end gap-3">
          <Label label="Tiêu đề trang"><input disabled={!can} value={title} maxLength={120} onChange={(e) => { setTitle(e.target.value); setSlug(slugify(e.target.value)); }} placeholder="Ví dụ: Khuyến mãi Tết" className={`${inputCls} w-72`} /></Label>
          <Label label="Đường dẫn (/p/…)"><input disabled={!can} value={slug} maxLength={60} onChange={(e) => setSlug(e.target.value.toLowerCase())} placeholder="khuyen-mai-tet" className={`${inputCls} w-64 font-mono`} /></Label>
          <button type="button" disabled={!can || !title.trim()} onClick={addCustom} className={primaryBtn}><Plus size={16} />Tạo trang</button>
        </div>
        <div className="mt-4 space-y-2">
          {custom.map((c, i) => {
            const saved = st.config.customPages.some((x) => x.slug === c.slug);
            const href = `/p/${c.slug}`;
            return (
              <div key={c.slug} className={`flex flex-wrap items-end gap-3 rounded-lg border border-white/10 p-3 ${c.enabled ? "" : "opacity-60"}`}>
                <Label label="Tiêu đề"><input disabled={!can} value={c.title} maxLength={120} onChange={(e) => setCustom(custom.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} className={`${inputCls} w-60`} /></Label>
                <Label label="Mô tả ngắn"><input disabled={!can} value={c.description} maxLength={300} onChange={(e) => setCustom(custom.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} className={`${inputCls} w-72`} /></Label>
                <span className="pb-2 font-mono text-xs text-slate-400">{href}</span>
                <div className="pb-1.5"><Toggle disabled={!can} checked={c.enabled} onChange={(v) => setCustom(custom.map((x, j) => (j === i ? { ...x, enabled: v } : x)))} label={c.enabled ? "Đang mở" : "Tạm đóng"} /></div>
                <div className="ml-auto flex flex-wrap gap-1.5">
                  {saved ? (
                    <>
                      <button type="button" onClick={() => openBlocks(href)} className={btnCls}><Blocks size={14} />Sửa khối</button>
                      {inMenu(href) ? <span className="self-center text-xs text-emerald-300">✓ Có trong menu</span> : <button type="button" disabled={!can} onClick={() => addToMenu(href, c.title)} className={btnCls}><ListPlus size={14} />Thêm vào menu</button>}
                      <a href={href} target="_blank" rel="noopener noreferrer" className={btnCls}><ExternalLink size={14} />Xem</a>
                    </>
                  ) : <span className="self-center text-xs text-amber-300">Bấm “Lưu” để tạo trang</span>}
                  <button type="button" disabled={!can} onClick={() => { if (confirm(`Xóa trang “${c.title}” và toàn bộ khối của nó?`)) setCustom(custom.filter((_, j) => j !== i)); }} className={dangerBtn}><Trash2 size={14} /></button>
                </div>
              </div>
            );
          })}
          {!custom.length && <p className="text-sm text-slate-400">Chưa có trang tự tạo.</p>}
        </div>
      </Panel>

      <Panel title="Bật / tắt trang & module" subtitle="Trang bị tắt hiện thông báo “Tạm đóng” cho khách (áp dụng cả trang con). Khu Admin, trang chủ và trang đăng nhập không thể khóa.">
        <div className="space-y-5">
          {groups.map(([g, list]) => (
            <div key={g}>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{GROUP_LABELS[g]}</p>
              <div className="divide-y divide-white/5 rounded-lg border border-white/10">
                {list.map((p) => {
                  const ps = pages[p.path] ?? { enabled: true, message: "" };
                  const nav = inMenu(p.path);
                  return (
                    <div key={p.path} className={`flex flex-wrap items-center gap-3 px-3 py-2.5 ${ps.enabled ? "" : "bg-red-500/5"}`}>
                      <span className="w-8 text-center text-lg">{p.icon}</span>
                      <span className="w-44 min-w-0"><span className="block truncate text-sm font-bold">{p.label}</span><span className="block font-mono text-[11px] text-slate-500">{p.path}</span></span>
                      {p.canDisable ? (
                        <Toggle disabled={!can} checked={ps.enabled} onChange={(v) => setPage(p.path, { enabled: v })} label={ps.enabled ? "Đang mở" : "Tạm đóng"} />
                      ) : <span className="text-xs text-slate-500">Luôn mở (không thể khóa)</span>}
                      {!ps.enabled && <input disabled={!can} value={ps.message} maxLength={300} onChange={(e) => setPage(p.path, { message: e.target.value })} placeholder="Lời nhắn cho khách (tùy chọn)" className={`${inputCls} h-9 w-80`} />}
                      <div className="ml-auto flex items-center gap-1.5">
                        {nav?.locked && <span className="rounded border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">🔒 Khóa ở Menu</span>}
                        {nav ? (nav.hidden ? <span className="text-[11px] text-slate-500">Ẩn khỏi menu</span> : <span className="text-[11px] text-emerald-300">✓ Trong menu</span>) : <button type="button" disabled={!can} onClick={() => addToMenu(p.path, p.label)} className={btnCls}><ListPlus size={14} />Thêm vào menu</button>}
                        {p.blocks && <button type="button" onClick={() => openBlocks(p.path)} className={btnCls}><Blocks size={14} />Khối</button>}
                        <a href={p.path} target="_blank" rel="noopener noreferrer" className={btnCls}><ExternalLink size={14} /></a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-500">Trang mới do lập trình viên thêm sau này sẽ tự xuất hiện ở đây (nhóm “Khác”) sau lần triển khai kế tiếp.</p>
      </Panel>
    </div>
  );
}
