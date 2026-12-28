"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, AlertTriangle, CalendarDays, Lock, LockOpen, Radio, Shield, Shirt, Target, Trophy, Users, Wifi } from "lucide-react";
import ActivityChart from "@/components/ActivityChart";
import type { Overview } from "@/app/api/admin/overview/route";
import type { PMatch } from "@/lib/predict-data";
import { adminAction, SettleDialog, Stepper, SyncBadge, useLiveMatches, useToast } from "./live";

const n = (x: number) => x.toLocaleString("vi-VN");

function Kpi({ label, value, sub, icon: Icon, accent }: { label: string; value: string; sub: string; icon: typeof Users; accent: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0f1a2e] p-5">
      <div className={`absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-20 blur-2xl ${accent}`} />
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-300">{label}</span>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent} text-black`}><Icon size={20} /></span>
      </div>
      <div className="mt-3 text-[40px] font-black leading-none tabular-nums text-white">{value}</div>
      <div className="mt-2 text-sm text-slate-400">{sub}</div>
    </div>
  );
}

function Mini({ label, value, icon: Icon, tone }: { label: string; value: string; icon: typeof Users; tone: string }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#0c1628] px-4 py-3.5">
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 ${tone}`}><Icon size={18} /></span>
      <div><div className="text-xs font-semibold text-slate-400">{label}</div><div className="text-2xl font-black tabular-nums text-white">{value}</div></div>
    </div>
  );
}

function LiveAlert({ m, canSettle, onSettle, toast, local }: { m: PMatch; canSettle: boolean; onSettle: () => void; toast: (t: string, bad?: boolean) => void; local: (id: string, p: Partial<PMatch>) => void }) {
  const [edit, setEdit] = useState(false);
  const setScore = async (score: [number, number]) => {
    local(m.id, { score });
    const r = await adminAction({ action: "patch", id: m.id, data: { score } });
    if (!r.ok) toast(r.error ?? "Lỗi", true);
  };
  const lock = async () => {
    local(m.id, { locked: m.locked ? undefined : "Admin khóa" });
    const r = await adminAction({ action: "lock_set", id: m.id, locked: !m.locked });
    toast(r.ok ? `${m.locked ? "Đã mở" : "Đã khóa"} kèo ${m.home} vs ${m.away}` : r.error ?? "Lỗi", !r.ok);
  };
  return (
    <div className={`rounded-xl border-l-4 p-3 ${m.locked ? "border-red-500 bg-red-500/10" : "border-amber-400 bg-amber-400/5"}`}>
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
        <span className="truncate tracking-wider text-slate-400">{m.league}</span>
        <span className="flex items-center gap-1 text-red-400"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />LIVE {m.minute}&apos;</span>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="min-w-0 truncate font-bold text-white">{m.home}</span>
        {edit ? (
          <span className="flex items-center gap-1"><Stepper size="sm" value={m.score[0]} onChange={(v) => setScore([v, m.score[1]])} /><span className="text-slate-500">-</span><Stepper size="sm" value={m.score[1]} onChange={(v) => setScore([m.score[0], v])} /></span>
        ) : <b className="text-xl tabular-nums text-white">{m.score[0]} - {m.score[1]}</b>}
        <span className="min-w-0 truncate text-right font-bold text-white">{m.away}</span>
      </div>
      {m.locked && <p className="mt-1 flex items-center gap-1 text-xs font-bold text-red-300"><Lock size={12} />Đang khóa kèo: {m.locked}</p>}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        <button onClick={() => setEdit((e) => !e)} className={`rounded-md px-2 py-1.5 text-xs font-bold ${edit ? "bg-sky-500 text-black" : "bg-sky-500/15 text-sky-300 hover:bg-sky-500/25"}`}>{edit ? "Xong" : "Cập nhật tỷ số"}</button>
        <button onClick={lock} className={`flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-bold ${m.locked ? "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25" : "bg-red-500/15 text-red-300 hover:bg-red-500/25"}`}>{m.locked ? <><LockOpen size={12} />Mở kèo</> : <><Lock size={12} />Khóa kèo</>}</button>
        <button disabled={!canSettle} onClick={onSettle} title={canSettle ? "" : "Chỉ Super Admin / Admin"} className="rounded-md bg-amber-400 px-2 py-1.5 text-xs font-black text-black hover:bg-amber-300 disabled:opacity-40">Chốt kết quả</button>
      </div>
    </div>
  );
}

export default function OverviewClient({ dbOk, canSettle }: { dbOk: boolean; canSettle: boolean }) {
  const { matches, local, refresh, syncedAt, error } = useLiveMatches();
  const [o, setO] = useState<Overview | null>(null);
  const [settle, setSettle] = useState<PMatch | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    try { const r = await fetch("/api/admin/overview", { cache: "no-store" }); const d = await r.json(); if (d.ok) setO(d); } catch {}
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const id = setInterval(() => { if (!document.hidden) load(); }, 3000);
    return () => clearInterval(id);
  }, [load]);

  const live = matches.filter((m) => m.status === "live");
  const sys: { text: string; bad: boolean }[] = [];
  if (!dbOk) sys.push({ text: "Không kết nối được cơ sở dữ liệu (DATABASE_URL).", bad: true });
  if (error) sys.push({ text: "Mất đồng bộ dữ liệu trận – đang thử lại.", bad: true });
  if (o && o.running) sys.push({ text: `${n(o.running)} vé cược đang chờ kết quả.`, bad: false });
  const v = (x: number | undefined) => (o ? n(x ?? 0) : "…");

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-bold tracking-widest text-slate-400">CHỈ SỐ CHÍNH</p>
        <SyncBadge syncedAt={syncedAt} error={error} />
      </div>
      <div className="grid grid-cols-4 gap-5">
        <Kpi label="Tổng thành viên" value={v(o?.members)} sub={`+${v(o?.membersToday)} đăng ký hôm nay`} icon={Users} accent="bg-sky-400" />
        <Kpi label="Đang trực tuyến" value={v(o?.online)} sub={`${v(o?.onlineMembers)} thành viên • 5 phút qua`} icon={Wifi} accent="bg-emerald-400" />
        <Kpi label="Tổng số trận đấu" value={v(o?.matches)} sub={`${v(o?.upcoming)} sắp đá • ${v(o?.finished)} đã kết thúc`} icon={CalendarDays} accent="bg-violet-400" />
        <Kpi label="Lượt dự đoán" value={v(o?.predictions)} sub={`+${v(o?.predictionsToday)} hôm nay • ${v(o?.running)} đang chạy`} icon={Target} accent="bg-amber-400" />
      </div>
      <div className="mt-4 grid grid-cols-4 gap-5">
        <Mini label="Số giải đấu" value={v(o?.leagues)} icon={Trophy} tone="text-amber-300" />
        <Mini label="Số đội bóng" value={v(o?.teams)} icon={Shield} tone="text-sky-300" />
        <Mini label="Số cầu thủ" value={v(o?.players)} icon={Shirt} tone="text-violet-300" />
        <Mini label="Trận đang diễn ra" value={o ? n(live.length) : "…"} icon={Radio} tone="text-red-400" />
      </div>

      <div className="mt-6 grid grid-cols-[1fr_440px] gap-5">
        <section className="rounded-2xl border border-white/10 bg-[#0f1a2e] p-5">
          <div className="mb-4 flex items-center gap-2"><Activity size={18} className="text-emerald-400" /><h2 className="font-bold">Biểu đồ hoạt động</h2><span className="text-sm text-slate-400">• Lượt truy cập & lượt đặt dự đoán</span></div>
          <ActivityChart data={o?.chart ?? []} />
        </section>
        <section className="flex max-h-[420px] flex-col rounded-2xl border border-amber-400/30 bg-[#0f1a2e] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold"><AlertTriangle size={18} className="text-amber-400" />Cảnh báo hệ thống</h2>
            <span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-bold text-red-300">{live.length} trận LIVE</span>
          </div>
          {sys.map((s, i) => <p key={i} className={`mb-2 rounded-lg px-3 py-2 text-xs font-semibold ${s.bad ? "bg-red-500/15 text-red-200" : "bg-sky-500/10 text-sky-200"}`}>{s.text}</p>)}
          <div className="-mr-2 flex-1 space-y-2.5 overflow-y-auto pr-2">
            {live.map((m) => <LiveAlert key={m.id} m={m} canSettle={canSettle} onSettle={() => setSettle(m)} toast={toast.show} local={local} />)}
            {!live.length && <p className="rounded-lg border border-dashed border-white/10 p-6 text-center text-sm text-slate-400">Không có trận nào đang LIVE.</p>}
          </div>
          <Link href="/admin/matches" className="mt-3 text-center text-sm font-bold text-emerald-400">Mở bảng Quản lý Kèo & Trận đấu →</Link>
        </section>
      </div>
      {settle && <SettleDialog m={settle} onClose={() => setSettle(null)} onDone={(msg) => { setSettle(null); toast.show(msg); refresh(); load(); }} />}
      {toast.el}
    </>
  );
}
