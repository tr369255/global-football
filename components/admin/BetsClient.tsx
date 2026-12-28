"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { adminAction, POLL_MS, SyncBadge, useToast } from "./live";

type Leg = { matchId: string; match: string; market: string; pick: string; odd: number };
type T = { code: string; user: string; data: { match?: string; market?: string; pick?: string; odd?: number; kind?: string; label?: string; legs?: Leg[]; matchId?: string; results?: Record<string, string> }; stake: number; payout: number; status: string; at: string };
type Stats = { running: number; runningStake: number; today: number; paid: number };

const STATUS: Record<string, { label: string; cls: string }> = {
  running: { label: "Đang chạy", cls: "bg-amber-500/15 text-amber-300" },
  paid: { label: "Thắng • đã trả", cls: "bg-emerald-500/15 text-emerald-300" },
  lost: { label: "Thua", cls: "bg-red-500/15 text-red-300" },
  void: { label: "Hoàn điểm", cls: "bg-sky-500/15 text-sky-300" },
  cancelled: { label: "Đã hủy", cls: "bg-slate-500/20 text-slate-300" },
};
const KIND: Record<string, string> = { single: "Đơn", acca: "Xiên thẳng", system: "Xiên hệ thống" };
const RES: Record<string, { t: string; c: string }> = {
  win: { t: "Thắng", c: "text-emerald-300" }, half_win: { t: "Thắng ½", c: "text-emerald-300" }, void: { t: "Hoàn", c: "text-sky-300" },
  half_lose: { t: "Thua ½", c: "text-red-300" }, lose: { t: "Thua", c: "text-red-300" },
};
const n = (x: number) => x.toLocaleString("vi-VN");

export default function BetsClient() {
  const [rows, setRows] = useState<T[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [canPay, setCanPay] = useState(false);
  const [status, setStatus] = useState("running");
  const [kind, setKind] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [syncedAt, setSyncedAt] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/admin/tickets?status=${status}&kind=${kind}&q=${encodeURIComponent(q)}`, { cache: "no-store" });
      const d = await r.json();
      const list = (d.tickets ?? []) as T[];
      // Đánh dấu vé mới vào (real-time)
      if (seen.current) {
        const nw = list.filter((t) => !seen.current!.has(t.code)).map((t) => t.code);
        if (nw.length) { setFresh(new Set(nw)); setTimeout(() => setFresh(new Set()), 6000); }
      }
      seen.current = new Set([...(seen.current ?? []), ...list.map((t) => t.code)]);
      setRows(list); setStats(d.stats); setCanPay(!!d.canPay); setSyncedAt(Date.now()); setError(false);
    } catch { setError(true); }
  }, [status, kind, q]);

  useEffect(() => {
    seen.current = null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const id = setInterval(() => { if (!document.hidden) load(); }, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  const act = async (code: string, st: "paid" | "cancelled") => {
    if (st === "cancelled" && !confirm(`Hủy vé ${code} và hoàn điểm cho người chơi?`)) return;
    if (st === "paid" && !confirm(`Trả thưởng thủ công cho vé ${code}?`)) return;
    const r = await adminAction({ action: "ticket", code, status: st });
    toast.show(r.ok ? `${st === "paid" ? "Đã trả thưởng" : "Đã hủy & hoàn điểm"} vé ${code}` : r.error ?? "Lỗi", !r.ok);
    load();
  };

  const sel = "h-10 rounded-lg border border-white/10 bg-[#0f1a2e] px-3 text-sm font-semibold text-slate-200 outline-none focus:border-sky-400";
  return (
    <>
      <div className="mb-5 grid grid-cols-4 gap-4">
        {[
          ["Vé đang chờ duyệt / kết quả", stats ? n(stats.running) : "…", "text-amber-300"],
          ["Điểm đang treo trên vé chạy", stats ? n(stats.runningStake) : "…", "text-white"],
          ["Vé đặt hôm nay", stats ? n(stats.today) : "…", "text-sky-300"],
          ["Tổng điểm đã trả thưởng", stats ? n(stats.paid) : "…", "text-emerald-300"],
        ].map(([l, v, c]) => (
          <div key={l} className="rounded-2xl border border-white/10 bg-[#0f1a2e] p-5"><p className="text-sm text-slate-400">{l}</p><p className={`mt-2 text-3xl font-black tabular-nums ${c}`}>{v}</p></div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#0c1628] p-3">
        <div className="flex rounded-lg border border-white/10 bg-[#0f1a2e] p-1 text-sm font-bold">
          {([["", "Tất cả"], ["single", "Cược Đơn"], ["acca", "Xiên thẳng"], ["system", "Xiên hệ thống"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setKind(k)} className={`rounded-md px-3 py-1 ${kind === k ? "bg-emerald-500 text-black" : "text-slate-400 hover:text-white"}`}>{l}</button>
          ))}
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={sel}>
          <option value="">Mọi trạng thái</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <label className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tài khoản, mã vé, trận..." className={`${sel} w-64 pl-9`} /></label>
        <span className="ml-auto"><SyncBadge syncedAt={syncedAt} error={error} /></span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0f1a2e]">
        <table className="w-full text-sm">
          <thead className="bg-[#111d33]">
            <tr className="text-left text-[11px] font-black uppercase tracking-wider text-slate-400">
              <th className="py-2.5 pl-4">Thời gian</th><th>Mã vé</th><th>Thành viên</th><th>Loại</th><th>Trận / Lựa chọn</th>
              <th className="text-right">Tỷ lệ</th><th className="text-right">Điểm đặt</th><th className="text-right">Thưởng</th><th className="pl-4">Trạng thái</th><th className="pr-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const legs: Leg[] = t.data.legs ?? [{ matchId: t.data.matchId ?? "", match: t.data.match ?? "", market: t.data.market ?? "", pick: t.data.pick ?? "", odd: Number(t.data.odd ?? 1) }];
              const multi = legs.length > 1;
              const s = STATUS[t.status] ?? { label: t.status, cls: "bg-white/10 text-slate-300" };
              const res = t.data.results ?? {};
              const done = legs.filter((l) => res[l.matchId]).length;
              return (
                <Fragment key={t.code}>
                  <tr className={`border-t border-white/5 transition-colors ${fresh.has(t.code) ? "bg-emerald-500/15" : ""}`}>
                    <td className="py-2.5 pl-4 text-xs text-slate-400">{new Date(t.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", second: "2-digit", day: "2-digit", month: "2-digit" })}</td>
                    <td className="font-mono text-xs">{t.code}{fresh.has(t.code) && <span className="ml-1.5 rounded bg-emerald-500 px-1 text-[10px] font-black text-black">MỚI</span>}</td>
                    <td className="font-semibold">@{t.user}</td>
                    <td><span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${multi ? "bg-violet-500/15 text-violet-300" : "bg-white/10 text-slate-300"}`}>{multi ? `${KIND[t.data.kind ?? ""] ?? "Xiên"} • ${legs.length} chân` : "Đơn"}</span></td>
                    <td className="max-w-[420px]">
                      {multi ? (
                        <button onClick={() => setOpen(open === t.code ? null : t.code)} className="flex items-center gap-1 text-left">
                          <span className="truncate">{t.data.label ?? "Xiên"} • {done}/{legs.length} chân có kết quả</span><ChevronDown size={14} className={open === t.code ? "rotate-180" : ""} />
                        </button>
                      ) : (
                        <><div className="truncate">{legs[0].match}</div><div className="truncate text-xs text-slate-400">{legs[0].market} • <b className="text-slate-200">{legs[0].pick}</b>{res[legs[0].matchId] && <span className={`ml-1 font-bold ${RES[res[legs[0].matchId]]?.c}`}>({RES[res[legs[0].matchId]]?.t})</span>}</div></>
                      )}
                    </td>
                    <td className="text-right tabular-nums">{Number(t.data.odd ?? 0).toFixed(2)}</td>
                    <td className="text-right font-bold tabular-nums text-amber-300">{n(t.stake)}</td>
                    <td className="text-right tabular-nums text-emerald-300">{t.status === "lost" ? "0" : n(t.payout)}</td>
                    <td className="pl-4"><span className={`rounded-md px-2 py-0.5 text-xs font-bold ${s.cls}`}>{s.label}</span></td>
                    <td className="pr-4 text-right">
                      {t.status === "running" && canPay && (
                        <span className="inline-flex gap-1">
                          <button onClick={() => act(t.code, "cancelled")} className="rounded border border-red-500/40 px-2 py-1 text-xs font-bold text-red-300 hover:bg-red-500/10">Hủy & hoàn</button>
                          <button onClick={() => act(t.code, "paid")} className="rounded bg-emerald-500 px-2 py-1 text-xs font-bold text-black">Trả thưởng</button>
                        </span>
                      )}
                    </td>
                  </tr>
                  {multi && open === t.code && (
                    <tr className="bg-black/20"><td colSpan={10} className="px-4 py-2">
                      <div className="grid grid-cols-2 gap-1.5">
                        {legs.map((l, i) => (
                          <div key={i} className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-[#0c1628] px-3 py-1.5 text-xs">
                            <span className="min-w-0 truncate"><span className="text-slate-500">Chân {i + 1}:</span> {l.match} • {l.market} • <b className="text-white">{l.pick}</b> @ {l.odd.toFixed(2)}</span>
                            <span className={`shrink-0 font-bold ${res[l.matchId] ? RES[res[l.matchId]]?.c : "text-slate-500"}`}>{res[l.matchId] ? RES[res[l.matchId]]?.t : "Chờ"}</span>
                          </div>
                        ))}
                      </div>
                    </td></tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p className="p-8 text-center text-sm text-slate-400">Không có vé phù hợp.</p>}
      </div>
      <p className="mt-3 text-xs text-slate-500">Vé được trừ điểm ngay khi người chơi đặt (kèo đang khóa sẽ bị chặn). Khi Admin “Chốt kết quả” một trận, hệ thống tự đối chiếu vé Đơn và từng chân của vé Xiên rồi cộng thưởng; “Trả thưởng” / “Hủy & hoàn” ở đây là thao tác thủ công.</p>
      {toast.el}
    </>
  );
}
