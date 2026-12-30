"use client";

import { useCallback, useEffect, useState } from "react";
import { Blocks, Download, History, LayoutTemplate, ListOrdered, Palette, RotateCcw, Upload } from "lucide-react";
import { Panel } from "@/components/AdminShell";
import MenuManager from "@/components/admin/MenuManager";
import type { NavItem } from "@/lib/nav";
import type { SiteConfig } from "@/lib/site-config";
import type { SitePage } from "@/lib/site-registry";
import SettingsTab from "./SettingsTab";
import BlocksTab from "./BlocksTab";
import PagesTab from "./PagesTab";
import { btnCls, dangerBtn, inputCls, primaryBtn } from "./ui";

export interface CmsState {
  config: SiteConfig;
  nav: NavItem[];
  history: { id: string; at: string; actor: string; note: string }[];
  registry: SitePage[];
  perms: { settings: boolean; blocks: boolean };
}
export type Msg = { ok: boolean; text: string } | null;
export type Api = {
  save: (section: "settings" | "pages" | "blocks", data: unknown, path?: string) => Promise<boolean>;
  action: (body: Record<string, unknown>) => Promise<boolean>;
  reload: () => Promise<void>;
  busy: boolean;
  notify: (m: Msg) => void;
};

const TABS = [
  { id: "settings", label: "Cài đặt chung", icon: Palette },
  { id: "menu", label: "Menu", icon: ListOrdered },
  { id: "blocks", label: "Khối nội dung", icon: Blocks },
  { id: "pages", label: "Trang & module", icon: LayoutTemplate },
  { id: "backup", label: "Sao lưu & phiên bản", icon: History },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function SiteCms() {
  const [st, setSt] = useState<CmsState | null>(null);
  const [tab, setTab] = useState<TabId>("settings");
  const [blockPath, setBlockPath] = useState("/");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [loadErr, setLoadErr] = useState("");

  const request = useCallback(async (method: string, body?: unknown) => {
    setBusy(true);
    try {
      const r = await fetch("/api/admin/site", { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { if (method === "GET") setLoadErr(d.message || "Không tải được cấu hình."); else setMsg({ ok: false, text: d.message || "Có lỗi xảy ra." }); return false; }
      if (d.config) setSt({ config: d.config, nav: d.nav, history: d.history, registry: d.registry, perms: d.perms });
      if (d.message) setMsg({ ok: true, text: `${d.message} Trang web cập nhật sau vài giây (tải lại trang để thấy).` });
      return true;
    } catch {
      setMsg({ ok: false, text: "Mất kết nối, vui lòng thử lại." });
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const reload = useCallback(async () => { await request("GET"); }, [request]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 6000); return () => clearTimeout(t); }, [msg]);

  const api: Api = {
    save: (section, data, path) => request("PUT", { section, data, path }),
    action: (body) => request("POST", body),
    reload, busy, notify: setMsg,
  };

  if (loadErr) return <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{loadErr}</div>;
  if (!st) return <p className="text-sm text-slate-400">Đang tải cấu hình giao diện…</p>;

  return (
    <div className="space-y-5">
      {!st.perms.settings && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {st.perms.blocks ? "Vai trò của bạn chỉ được sửa Khối nội dung. Các mục khác chỉ xem." : "Vai trò của bạn chỉ được xem. Liên hệ Super Admin / Admin để thay đổi."}
        </div>
      )}
      {msg && <div className={`sticky top-[76px] z-30 rounded-xl border px-4 py-3 text-sm shadow-lg ${msg.ok ? "border-emerald-500/30 bg-[#0d2a20] text-emerald-200" : "border-red-500/30 bg-[#2a0d12] text-red-200"}`}>{msg.text}</div>}

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-bold transition ${tab === t.id ? "bg-emerald-500 text-black" : "border border-white/10 text-slate-300 hover:bg-white/5"}`}>
              <Icon size={16} />{t.label}
            </button>
          );
        })}
        {st.config.updatedAt && <span className="ml-auto self-center text-xs text-slate-500">Lưu lần cuối: {new Date(st.config.updatedAt).toLocaleString("vi-VN")}{st.config.updatedBy ? ` • ${st.config.updatedBy}` : ""}</span>}
      </div>

      {tab === "settings" && <SettingsTab key={st.config.updatedAt} st={st} api={api} />}
      {tab === "menu" && (
        <MenuManager canEdit={st.perms.settings} onChange={reload}
          pages={[...st.registry.map((p) => [p.path, p.label] as [string, string]), ...st.config.customPages.map((c) => [`/p/${c.slug}`, c.title] as [string, string])]} />
      )}
      {tab === "blocks" && <BlocksTab key={`${blockPath}-${st.config.updatedAt}`} st={st} api={api} path={blockPath} setPath={setBlockPath} />}
      {tab === "pages" && <PagesTab key={st.config.updatedAt} st={st} api={api} openBlocks={(p) => { setBlockPath(p); setTab("blocks"); }} />}
      {tab === "backup" && <BackupTab st={st} api={api} />}
    </div>
  );
}

function BackupTab({ st, api }: { st: CmsState; api: Api }) {
  const [scope, setScope] = useState("all");
  const can = st.perms.settings;
  const SCOPES: Record<string, string> = { all: "Toàn bộ (cài đặt, menu, khối, trang)", settings: "Chỉ cài đặt chung", menu: "Chỉ menu", blocks: "Chỉ khối nội dung", pages: "Chỉ bật/tắt trang" };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2_000_000) { api.notify({ ok: false, text: "File quá lớn (tối đa 2MB)." }); return; }
    let data: unknown;
    try { data = JSON.parse(await file.text()); } catch { api.notify({ ok: false, text: "File không phải JSON hợp lệ." }); return; }
    if (!confirm("Nhập file sẽ THAY THẾ toàn bộ cấu hình giao diện hiện tại (có lưu bản cũ để hoàn tác). Tiếp tục?")) return;
    await api.action({ action: "import", data });
  };

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel title="Xuất / Nhập cấu hình" subtitle="Tải về toàn bộ cấu hình (cài đặt, menu, khối, trang) dưới dạng JSON, hoặc nhập lại từ file.">
        <div className="flex flex-wrap gap-3">
          <a href={can ? "/api/admin/site?export=1" : undefined} aria-disabled={!can} className={`${primaryBtn} ${can ? "" : "pointer-events-none opacity-40"}`}><Download size={16} />Xuất file JSON</a>
          <label className={`${btnCls} h-10 cursor-pointer ${can && !api.busy ? "" : "pointer-events-none opacity-40"}`}>
            <Upload size={16} />Nhập từ file…
            <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => { onImport(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
        <p className="mt-3 text-xs text-slate-500">Dữ liệu nhập được kiểm tra lại ở máy chủ: liên kết/ảnh/HTML không an toàn sẽ bị loại bỏ.</p>
      </Panel>

      <Panel title="Khôi phục mặc định" subtitle="Đưa giao diện về như lúc ban đầu. Trạng thái hiện tại được lưu vào lịch sử trước khi đặt lại.">
        <div className="flex flex-wrap items-end gap-3">
          <select value={scope} onChange={(e) => setScope(e.target.value)} disabled={!can} className={`${inputCls} w-72`}>
            {Object.entries(SCOPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button type="button" disabled={!can || api.busy} onClick={() => { if (confirm(`Khôi phục mặc định: ${SCOPES[scope]}?`)) api.action({ action: "reset", scope }); }} className={`${dangerBtn} h-10`}><RotateCcw size={16} />Khôi phục mặc định</button>
        </div>
      </Panel>

      <Panel title="Lịch sử phiên bản" subtitle={`Tự lưu trước mỗi thay đổi (giữ ${10} bản gần nhất). Bấm “Khôi phục” để quay lại – bản hiện tại cũng được lưu nên có thể làm lại.`} className="xl:col-span-2">
        {st.history.length ? (
          <div className="divide-y divide-white/5">
            {st.history.map((h, i) => (
              <div key={h.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                <span className="w-44 tabular-nums text-slate-300">{new Date(h.at).toLocaleString("vi-VN")}</span>
                <span className="font-semibold">{h.note}</span>
                <span className="text-xs text-slate-500">trước thay đổi của {h.actor}</span>
                {i === 0 && <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">MỚI NHẤT</span>}
                <button type="button" disabled={!can || api.busy} onClick={() => { if (confirm("Khôi phục cấu hình & menu về phiên bản này?")) api.action({ action: "restore", id: h.id }); }} className={`${btnCls} ml-auto`}><RotateCcw size={14} />{i === 0 ? "Hoàn tác" : "Khôi phục"}</button>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-slate-400">Chưa có phiên bản nào. Lịch sử bắt đầu từ lần lưu đầu tiên.</p>}
      </Panel>
    </div>
  );
}
