"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Lock, LockOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { Panel } from "@/components/AdminShell";
import type { NavItem } from "@/lib/nav";

/** Các trang có sẵn trên web để chọn nhanh khi thêm mục. */
const PAGES = [
  ["/", "Trang chủ"], ["/live", "Tỷ số"], ["/fixtures", "Lịch đấu"], ["/results", "Kết quả"], ["/standings", "BXH"],
  ["/leagues", "Giải đấu"], ["/teams", "Đội bóng"], ["/players", "Cầu thủ"], ["/statistics", "Thống kê"],
  ["/predictions", "Dự đoán"], ["/baccarat", "Baccarat"], ["/quay-hu", "Nổ Hũ"], ["/ban-ca", "Bắn Cá"], ["/news", "Tin tức"],
  ["/bongda", "Livescore"], ["/wallet", "Ví của tôi"], ["/favorites", "Yêu thích"], ["/search", "Tìm kiếm"], ["/profile", "Tài khoản"],
];

/** Gợi ý thêm trang (registry + trang tự tạo) truyền từ Quản lý giao diện. */
export type PageOption = [string, string];

export default function MenuManager({ canEdit, pages: extraPages = [], onChange }: { canEdit: boolean; pages?: PageOption[]; onChange?: () => void }) {
  const [items, setItems] = useState<NavItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [label, setLabel] = useState("");
  const [href, setHref] = useState("");
  const [icon, setIcon] = useState("");
  const [newTab, setNewTab] = useState(false);
  const [edit, setEdit] = useState<{ id: number; label: string; href: string; icon: string; newTab: boolean } | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const changed = useRef(onChange);
  useEffect(() => { changed.current = onChange; }, [onChange]);
  const allPages: PageOption[] = [...PAGES.map(([h, l]) => [h, l] as PageOption), ...extraPages.filter(([h]) => !PAGES.some(([x]) => x === h))];
  const [busy, setBusy] = useState(false);

  const call = useCallback(async (method: string, body?: unknown, query = "") => {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/nav${query}`, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setMsg({ ok: false, text: d.message || "Có lỗi xảy ra." }); return false; }
      if (Array.isArray(d.items)) setItems(d.items);
      if (method !== "GET") changed.current?.();
      return true;
    } finally {
      setBusy(false);
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { call("GET"); }, [call]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await call("POST", { label, href, icon, newTab })) { setMsg({ ok: true, text: `Đã thêm mục “${label}”.` }); setLabel(""); setHref(""); setIcon(""); setNewTab(false); }
  };
  const patch = async (body: Record<string, unknown>, done: string) => { if (await call("PATCH", body)) setMsg({ ok: true, text: done }); };
  const remove = async (it: NavItem) => {
    if (!confirm(`Gỡ mục “${it.label}” khỏi menu?`)) return;
    if (await call("DELETE", undefined, `?id=${it.id}`)) setMsg({ ok: true, text: `Đã gỡ mục “${it.label}”.` });
  };
  const saveEdit = async () => {
    if (!edit) return;
    if (await call("PATCH", { id: edit.id, label: edit.label, href: edit.href, icon: edit.icon, newTab: edit.newTab })) { setMsg({ ok: true, text: "Đã lưu thay đổi." }); setEdit(null); }
  };
  const dropAt = async (to: number) => {
    if (drag === null || drag === to) { setDrag(null); return; }
    const a = [...items];
    a.splice(to, 0, a.splice(drag, 1)[0]);
    setItems(a);
    setDrag(null);
    if (await call("PATCH", { order: a.map((x) => x.id) })) setMsg({ ok: true, text: "Đã sắp xếp lại menu." });
  };

  const btn = "flex h-8 items-center gap-1 rounded-md border border-white/10 px-2 text-xs font-bold hover:bg-white/5 disabled:opacity-40";
  const input = "h-10 rounded-lg border border-white/10 bg-[#0b1324] px-3 text-sm outline-none focus:border-emerald-500";

  return (
    <div className="space-y-5">
      {!canEdit && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">Chỉ Super Admin / Admin được thay đổi menu.</div>}
      {msg && <div className={`rounded-xl border px-4 py-3 text-sm ${msg.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200" : "border-red-500/30 bg-red-500/10 text-red-200"}`}>{msg.text}</div>}

      <Panel title="Thêm mục mới" subtitle="Đường dẫn trong web bắt đầu bằng “/” (ví dụ /news), hoặc liên kết ngoài bắt đầu bằng https://">
        <form onSubmit={add} className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-slate-400">Biểu tượng<input value={icon} onChange={(e) => setIcon(e.target.value)} maxLength={8} placeholder="⚽" className={`${input} w-20 text-center`} /></label>
          <label className="flex flex-col gap-1 text-xs text-slate-400">Tên mục<input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} placeholder="Ví dụ: Khuyến mãi" className={`${input} w-56`} /></label>
          <label className="flex flex-col gap-1 text-xs text-slate-400">Đường dẫn<input value={href} onChange={(e) => setHref(e.target.value)} placeholder="/news hoặc https://..." className={`${input} w-72`} list="gf-pages" /></label>
          <datalist id="gf-pages">{allPages.map(([h, l]) => <option key={h} value={h}>{l}</option>)}</datalist>
          <label className="flex h-10 items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={newTab} onChange={(e) => setNewTab(e.target.checked)} />Mở tab mới</label>
          <button disabled={!canEdit || busy || !label.trim() || !href.trim()} className="flex h-10 items-center gap-2 rounded-lg bg-emerald-500 px-4 text-sm font-black text-black disabled:opacity-40"><Plus size={16} />Thêm mục</button>
        </form>
      </Panel>

      <Panel title="Danh sách mục menu" subtitle="Kéo ⠿ để sắp xếp. Mục bị khóa hiện 🔒 và khách không vào được trang đó; mục ẩn không hiện trên menu. Áp dụng trong vòng 30 giây.">
        {loading ? <p className="text-sm text-slate-400">Đang tải…</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead><tr className="border-b border-white/10 text-left text-xs text-slate-400"><th className="py-2 pr-2">#</th><th>Biểu tượng</th><th>Tên mục</th><th>Đường dẫn</th><th>Trạng thái</th><th className="text-right">Thao tác</th></tr></thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={it.id} draggable={canEdit && !busy && !edit} onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => dropAt(i)}
                    className={`border-b border-white/5 ${it.hidden ? "opacity-60" : ""} ${drag === i ? "bg-emerald-500/10" : ""}`}>
                    <td className="py-2 pr-2 tabular-nums text-slate-500"><span className="flex items-center gap-1">{canEdit && <GripVertical size={14} className="cursor-grab" />}{i + 1}</span></td>
                    <td className="py-2">{edit?.id === it.id ? <input value={edit.icon} onChange={(e) => setEdit({ ...edit, icon: e.target.value })} maxLength={8} className={`${input} h-8 w-16 text-center`} /> : <span className="text-lg">{it.icon || "—"}</span>}</td>
                    <td className="py-2">
                      {edit?.id === it.id ? <input value={edit.label} onChange={(e) => setEdit({ ...edit, label: e.target.value })} maxLength={40} className={`${input} h-8 w-44`} /> : <span className="font-semibold">{it.label}</span>}
                      {it.builtin && <span className="ml-2 rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-400">mặc định</span>}
                    </td>
                    <td className="py-2 font-mono text-xs text-slate-300">
                      {edit?.id === it.id ? (
                        <span className="flex items-center gap-2"><input value={edit.href} onChange={(e) => setEdit({ ...edit, href: e.target.value })} className={`${input} h-8 w-64 font-mono`} list="gf-pages" /><label className="flex items-center gap-1 font-sans text-slate-300"><input type="checkbox" checked={edit.newTab} onChange={(e) => setEdit({ ...edit, newTab: e.target.checked })} />Tab mới</label></span>
                      ) : <><a href={it.href} target="_blank" rel="noopener noreferrer" className="hover:text-emerald-400">{it.href}</a>{(it.newTab || it.href.startsWith("http")) && <span className="ml-1 text-slate-500">↗</span>}</>}
                    </td>
                    <td className="py-2">
                      <div className="flex gap-1.5">
                        {it.locked ? <span className="rounded-md border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-xs font-bold text-red-300">🔒 Đang khóa</span> : <span className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-emerald-300">Đang mở</span>}
                        {it.hidden && <span className="rounded-md border border-slate-500/40 bg-slate-500/10 px-2 py-0.5 text-xs font-bold text-slate-300">Ẩn</span>}
                      </div>
                    </td>
                    <td className="py-2">
                      <div className="flex justify-end gap-1.5">
                        {edit?.id === it.id ? (
                          <>
                            <button disabled={busy} onClick={saveEdit} className={`${btn} border-emerald-500/40 text-emerald-300`}>Lưu</button>
                            <button onClick={() => setEdit(null)} className={btn}>Hủy</button>
                          </>
                        ) : (
                          <button disabled={!canEdit || busy} onClick={() => setEdit({ id: it.id, label: it.label, href: it.href, icon: it.icon ?? "", newTab: !!it.newTab })} className={btn}><Pencil size={13} />Sửa</button>
                        )}
                        <button disabled={!canEdit || busy || i === 0} onClick={() => patch({ id: it.id, move: "up" }, "Đã đổi thứ tự.")} className={btn} title="Lên"><ArrowUp size={13} /></button>
                        <button disabled={!canEdit || busy || i === items.length - 1} onClick={() => patch({ id: it.id, move: "down" }, "Đã đổi thứ tự.")} className={btn} title="Xuống"><ArrowDown size={13} /></button>
                        <button disabled={!canEdit || busy || it.href === "/"} onClick={() => patch({ id: it.id, locked: !it.locked }, it.locked ? `Đã mở khóa “${it.label}”.` : `Đã khóa “${it.label}”.`)} className={`${btn} ${it.locked ? "text-emerald-300" : "text-amber-300"}`}>{it.locked ? <><LockOpen size={13} />Mở</> : <><Lock size={13} />Khóa</>}</button>
                        <button disabled={!canEdit || busy} onClick={() => patch({ id: it.id, hidden: !it.hidden }, it.hidden ? `Đã hiện “${it.label}”.` : `Đã ẩn “${it.label}”.`)} className={btn}>{it.hidden ? <><Eye size={13} />Hiện</> : <><EyeOff size={13} />Ẩn</>}</button>
                        <button disabled={!canEdit || busy} onClick={() => remove(it)} className={`${btn} text-red-300`}><Trash2 size={13} />Gỡ</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!items.length && <tr><td colSpan={6} className="py-6 text-center text-slate-400">Chưa có mục nào.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
