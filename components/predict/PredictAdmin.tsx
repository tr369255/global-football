"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePredict, type Ticket } from "./PredictProvider";
import { fmt, odd, type PMatch } from "@/lib/predict-data";

const TABS = ["Tổng quan", "Kèo & Trận", "Phiếu dự đoán", "Người dùng"] as const;
type Tab = (typeof TABS)[number];
const BIG = 5_000_000;

const SAMPLE: Ticket[] = [
  { code: "#9324", user: "user_hoang99", selection: { matchId: "m0", match: "Man City vs Arsenal", market: "Kèo 1X2", pick: "Man City Thắng", odd: 1.45, key: "s1" }, stake: 2_000_000, payout: 2_900_000, at: "2026-12-27T11:05:00Z", status: "running" },
  { code: "#9311", user: "minh_fc", selection: { matchId: "m2", match: "Inter vs AC Milan", market: "Tài/Xỉu", pick: "Tài 2.5", odd: 1.88, key: "s2" }, stake: 6_500_000, payout: 12_220_000, at: "2026-12-27T10:40:00Z", status: "running" },
  { code: "#9287", user: "thu_trang", selection: { matchId: "m5", match: "PSG vs Marseille", market: "Kèo chấp", pick: "PSG -0.5", odd: 1.92, key: "s3" }, stake: 300_000, payout: 576_000, at: "2026-12-27T09:12:00Z", status: "paid" },
];

function Kpi({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-xl border border-[#1E293B] bg-[#131C2E] p-4">
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`mt-2 text-2xl font-black tabular-nums ${tone}`}>{value}</p>
    </div>
  );
}

function OddsRow({ m }: { m: PMatch }) {
  const { saveOdds, toggleLock } = usePredict();
  const [v, setV] = useState({ h: m.odds.home, d: m.odds.draw, a: m.odds.away, hl: m.hdp.line, hh: m.hdp.home, ha: m.hdp.away, ol: m.ou.line, oo: m.ou.over, ou: m.ou.under });
  const [saved, setSaved] = useState(false);
  const F = (k: keyof typeof v, label: string) => (
    <label key={k} className="flex flex-col gap-1 text-[10px] font-bold text-slate-500">
      {label}
      <input
        type="number"
        step="0.01"
        value={v[k]}
        onChange={(e) => { setV({ ...v, [k]: Number(e.target.value) }); setSaved(false); }}
        className="w-16 rounded border border-[#1E293B] bg-[#0B111E] px-1.5 py-1 text-xs tabular-nums text-white outline-none focus:border-[#00C853]"
      />
    </label>
  );
  return (
    <div className={`rounded-xl border p-4 ${m.locked ? "border-[#EF4444]/50 bg-[#EF4444]/5" : "border-[#1E293B] bg-[#131C2E]"}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-bold">
          <span className="mr-2 rounded bg-[#00C853] px-1.5 py-0.5 text-xs text-black">{m.minute}&apos;</span>
          {m.home} <span className="tabular-nums">{m.score[0]} - {m.score[1]}</span> {m.away}
        </span>
        {m.locked && <span className="text-xs font-bold text-[#F59E0B]">🔒 {m.locked}</span>}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        {F("h", "1")}{F("d", "X")}{F("a", "2")}
        <span className="mx-1 h-8 w-px bg-[#1E293B]" />
        {F("hl", "CHẤP")}{F("hh", "ĐỘI NHÀ")}{F("ha", "ĐỘI KHÁCH")}
        <span className="mx-1 h-8 w-px bg-[#1E293B]" />
        {F("ol", "T/X")}{F("oo", "TÀI")}{F("ou", "XỈU")}
        <div className="ml-auto flex gap-2">
          <button onClick={() => toggleLock(m.id)} className={`rounded-lg px-3 py-2 text-xs font-black ${m.locked ? "border border-[#1E293B] text-slate-300" : "bg-[#EF4444] text-white"}`}>
            {m.locked ? "🔓 MỞ KÈO" : "🔒 KHÓA KÈO KHẨN CẤP"}
          </button>
          <button
            onClick={() => { saveOdds(m.id, { odds: { home: v.h, draw: v.d, away: v.a }, hdp: { line: v.hl, home: v.hh, away: v.ha }, ou: { line: v.ol, over: v.oo, under: v.ou } }); setSaved(true); }}
            className="rounded-lg bg-[#00C853] px-3 py-2 text-xs font-black text-black"
          >
            {saved ? "✓ Đã lưu" : "✓ Lưu tỷ lệ"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PredictAdmin() {
  const { matches, tickets, config, setConfig, setTicketStatus, loadAll } = usePredict();
  useEffect(() => loadAll(), [loadAll]);
  const [tab, setTab] = useState<Tab>("Tổng quan");
  const [filter, setFilter] = useState<"all" | "running" | "big">("all");
  const [draft, setCfgDraft] = useState<typeof config | null>(null);
  const cfg = draft ?? config;

  const live = matches.filter((m) => m.status === "live");
  const all = [...tickets, ...SAMPLE];
  const today = all.filter((t) => t.at.slice(0, 10) === new Date().toISOString().slice(0, 10)).reduce((s, t) => s + t.stake, 0);
  const running = all.filter((t) => (t.status ?? "running") === "running").length;
  const open = matches.filter((m) => m.status !== "finished" && !m.locked).length;
  const shown = all.filter((t) => (filter === "running" ? (t.status ?? "running") === "running" : filter === "big" ? t.stake > BIG : true));
  const mine = new Set(tickets.map((t) => t.code));

  return (
    <div className="min-h-screen bg-[#0B111E] text-slate-100">
      <header className="sticky top-0 z-30 border-b border-[#1E293B] bg-[#0B111E]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2 font-black">
            <span><span className="text-[#00C853]">GLOBAL</span> FOOTBALL • ADMIN SYSTEM</span>
            <span className="rounded bg-[#00C853] px-1.5 py-0.5 text-[10px] text-black">ADMIN</span>
          </div>
          <Link href="/" className="rounded-lg border border-[#1E293B] px-3 py-1.5 text-sm text-slate-300 hover:text-white">← Về trang chủ</Link>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-bold ${tab === t ? "bg-[#00C853] text-black" : "text-slate-300 hover:bg-white/5"}`}>{t}</button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <Kpi label="Tổng điểm dự đoán hôm nay" value={fmt(today)} tone="text-[#00C853]" />
          <Kpi label="Phiếu đang chạy" value={`${running} phiếu`} tone="text-[#F59E0B]" />
          <Kpi label="Trận đang mở kèo" value={`${open} trận`} tone="text-white" />
        </div>

        {(tab === "Tổng quan" || tab === "Kèo & Trận") && (
          <section>
            <h2 className="mb-3 text-sm font-bold tracking-widest text-slate-400">QUẢN LÝ KÈO & TRẬN ĐẤU</h2>
            <div className="space-y-3">{(tab === "Tổng quan" ? live.slice(0, 3) : live).map((m) => <OddsRow key={m.id} m={m} />)}</div>
          </section>
        )}

        {(tab === "Tổng quan" || tab === "Phiếu dự đoán") && (
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold tracking-widest text-slate-400">DANH SÁCH PHIẾU DỰ ĐOÁN</h2>
              <div className="flex gap-1">
                {([["all", "Tất cả"], ["running", "Đang chạy"], ["big", "⚠️ Phiếu lớn"]] as const).map(([k, l]) => (
                  <button key={k} onClick={() => setFilter(k)} className={`rounded-md border px-3 py-1 text-xs font-bold ${filter === k ? "border-[#00C853] bg-[#00C853] text-black" : "border-[#1E293B] text-slate-300"}`}>{l}</button>
                ))}
              </div>
            </div>
            <div className="divide-y divide-[#1E293B] rounded-xl border border-[#1E293B] bg-[#131C2E]">
              {shown.length === 0 && <p className="p-5 text-center text-sm text-slate-400">Chưa có phiếu.</p>}
              {shown.map((t) => {
                const st = t.status ?? "running";
                return (
                  <div key={t.code} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500">{t.code} • {t.user ?? "Bạn"} • {new Date(t.at).toLocaleString("vi-VN")}{!mine.has(t.code) && " • mẫu"}</p>
                      <p className="font-bold">{t.selection.pick} <span className="font-normal text-slate-400">• {t.selection.market} @ {odd(t.selection.odd)}</span></p>
                      <p className="text-xs text-slate-400">{t.selection.match}</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-bold">{fmt(t.stake)} điểm</p>
                      <p className="text-xs text-[#00C853]">thắng {fmt(t.payout)}</p>
                    </div>
                    {t.stake > BIG && <span className="rounded bg-[#F59E0B]/15 px-2 py-0.5 text-xs font-bold text-[#F59E0B]">⚠️ Phiếu lớn</span>}
                    <span className={`rounded px-2 py-0.5 text-xs font-bold ${st === "running" ? "bg-[#00C853]/15 text-[#00C853]" : st === "paid" ? "bg-sky-500/15 text-sky-300" : "bg-slate-500/15 text-slate-400"}`}>
                      {st === "running" ? "Đang chạy" : st === "paid" ? "Đã trả thưởng" : "Đã hủy"}
                    </span>
                    {st === "running" && mine.has(t.code) && (
                      <div className="flex gap-1">
                        <button onClick={() => setTicketStatus(t.code, "cancelled")} className="rounded border border-[#EF4444]/50 px-2 py-1 text-xs font-bold text-[#EF4444]">✕ Hủy phiếu</button>
                        <button onClick={() => setTicketStatus(t.code, "paid")} className="rounded bg-[#00C853] px-2 py-1 text-xs font-bold text-black">✓ Trả thưởng</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {(tab === "Tổng quan" || tab === "Phiếu dự đoán") && (
          <section className="rounded-xl border border-[#1E293B] bg-[#131C2E] p-4">
            <h2 className="mb-3 text-sm font-bold tracking-widest text-slate-400">CẤU HÌNH DỰ ĐOÁN</h2>
            <div className="flex flex-wrap items-end gap-4">
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                Điểm tối đa mỗi phiếu
                <input type="number" value={cfg.maxStake} onChange={(e) => setCfgDraft({ ...cfg, maxStake: Number(e.target.value) })} className="w-44 rounded border border-[#1E293B] bg-[#0B111E] px-2 py-1.5 text-sm tabular-nums text-white outline-none focus:border-[#00C853]" />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <span className="text-slate-400">Nhận dự đoán</span>
                <button onClick={() => setCfgDraft({ ...cfg, open: !cfg.open })} className={`relative h-6 w-11 rounded-full transition ${cfg.open ? "bg-[#00C853]" : "bg-[#334155]"}`}>
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${cfg.open ? "left-5" : "left-0.5"}`} />
                </button>
                <b className={cfg.open ? "text-[#00C853]" : "text-slate-400"}>{cfg.open ? "BẬT" : "TẮT"}</b>
              </label>
              <button onClick={() => setConfig(cfg)} className="rounded-lg bg-[#00C853] px-4 py-2 text-xs font-black text-black">✓ Lưu cấu hình</button>
            </div>
          </section>
        )}

        {tab === "Người dùng" && (
          <section className="rounded-xl border border-[#1E293B] bg-[#131C2E] p-6 text-sm">
            <p className="mb-4 text-slate-300">Danh sách thành viên, phân quyền và nhật ký nằm trong khu quản trị thành viên.</p>
            <div className="flex flex-wrap gap-2">
              <Link href="/admin/members" className="rounded-lg bg-[#00C853] px-4 py-2 font-bold text-black">👥 Quản lý thành viên</Link>
              <Link href="/admin/roles" className="rounded-lg border border-[#1E293B] px-4 py-2 font-bold text-slate-300">🛡 Vai trò & quyền</Link>
              <Link href="/admin" className="rounded-lg border border-[#1E293B] px-4 py-2 font-bold text-slate-300">📊 Thống kê truy cập</Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
