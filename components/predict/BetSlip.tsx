"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, CheckCircle2, Layers, Ticket, Trash2, X } from "lucide-react";
import { usePredict, type BetKind, type Selection } from "./PredictProvider";
import { fmt, odd } from "@/lib/predict-data";
import { PARLAY_GUIDE, product, systemBets, systemTypes } from "@/lib/parlay";

const QUICK = [50_000, 100_000, 500_000];
const num = (s: string) => Number(s.replace(/[^\d]/g, "")) || 0;

function StakeInput({ value, onChange, placeholder = "Số điểm" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input
      inputMode="numeric"
      value={value ? fmt(num(value)) : ""}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="h-11 w-full rounded-lg border border-[#1E293B] bg-[#0B0F19] px-3 text-base font-bold tabular-nums outline-none focus:border-[#10B981]"
    />
  );
}

function QuickRow({ onAdd, onAll }: { onAdd: (v: number) => void; onAll: () => void }) {
  return (
    <div className="mt-2 grid grid-cols-4 gap-2">
      {QUICK.map((v) => (
        <button key={v} onClick={() => onAdd(v)} className="h-10 rounded-lg border border-[#1E293B] bg-[#131A2A] text-sm font-bold text-slate-200 active:scale-95">+{v / 1000}K</button>
      ))}
      <button onClick={onAll} className="h-10 rounded-lg border border-amber-500/40 bg-amber-500/10 text-sm font-bold text-amber-300 active:scale-95">Tất tay</button>
    </div>
  );
}

function LegRow({ s, onRemove, children }: { s: Selection; onRemove: () => void; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[#1E293B] bg-[#0B0F19] p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{s.pick}</p>
          <p className="truncate text-xs text-slate-400">{s.market} • {s.match}</p>
        </div>
        <span className="rounded-md bg-[#10B981]/15 px-2 py-1 text-sm font-black tabular-nums text-[#10B981]">{odd(s.odd)}</span>
        <button onClick={onRemove} aria-label="Xóa kèo" className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-white/5 hover:text-red-400"><X size={16} /></button>
      </div>
      {children}
    </div>
  );
}

export default function BetSlip() {
  const { selections, remove, clear, points, user, placeBets, slipOpen, setSlipOpen } = usePredict();
  const n = selections.length;
  const [tab, setTab] = useState<BetKind>("single");
  const [singles, setSingles] = useState<Record<string, string>>({});
  const [acca, setAcca] = useState("");
  const [unit, setUnit] = useState("");
  const [sys, setSys] = useState<string[]>([]);
  const [guide, setGuide] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");

  const types = useMemo(() => systemTypes(n), [n]);
  const totalOdd = product(selections);

  // Chọn tab mặc định theo số kèo
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTab((t) => (n < 2 ? "single" : t === "single" && n === 2 ? "acca" : t === "system" && n < 3 ? "acca" : t));
    setSys((cur) => cur.filter((id) => types.some((t) => t.id === id)));
  }, [n, types]);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(""), 4000); return () => clearTimeout(id); }, [toast]);

  // Danh sách vé theo tab đang chọn
  const plan = useMemo(() => {
    if (tab === "single") {
      const bets = selections.map((s) => ({ legs: [s], stake: num(singles[s.key] ?? "") })).filter((b) => b.stake > 0);
      return { bets, stake: bets.reduce((a, b) => a + b.stake, 0), win: bets.reduce((a, b) => a + Math.round(b.stake * b.legs[0].odd), 0), label: "Cược đơn" };
    }
    if (tab === "acca") {
      const st = num(acca);
      return { bets: n >= 2 && st > 0 ? [{ legs: selections, stake: st }] : [], stake: n >= 2 ? st : 0, win: n >= 2 ? Math.round(st * totalOdd) : 0, label: "Xiên thẳng" };
    }
    const u = num(unit);
    const chosen = types.filter((t) => sys.includes(t.id));
    const combos = chosen.flatMap((t) => systemBets(selections, t.sizes));
    const bets = u > 0 ? combos.map((legs) => ({ legs, stake: u })) : [];
    return { bets, stake: u * combos.length, win: Math.round(combos.reduce((a, c) => a + product(c) * u, 0)), label: chosen.map((t) => t.label).join(" + ") || "Xiên hệ thống", count: combos.length };
  }, [tab, selections, singles, acca, unit, sys, types, n, totalOdd]);

  async function submit() {
    setErr("");
    if (!plan.bets.length) { setErr(tab === "system" && !sys.length ? "Chọn ít nhất 1 loại xiên." : "Nhập số điểm cược."); return; }
    if (plan.stake > points) { setErr("Không đủ điểm."); return; }
    setBusy(true);
    const r = await placeBets(tab, plan.bets, plan.label);
    setBusy(false);
    if (!r.ok) { setErr(r.error); return; }
    setSingles({}); setAcca(""); setUnit(""); setSys([]);
    setSlipOpen(false);
    setToast(`Đặt thành công ${r.codes.length} vé • Còn ${fmt(r.points)} điểm`);
  }

  const toastEl = toast ? (
    <div className="fixed left-1/2 top-20 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-xl border border-[#10B981] bg-[#131A2A] px-4 py-3 text-sm font-bold text-[#10B981] shadow-2xl">
      <CheckCircle2 size={18} /> {toast}
    </div>
  ) : null;

  if (!n && !slipOpen) return toastEl;

  return (
    <>
      {toastEl}
      {/* Thanh nổi phía trên Bottom Bar */}
      {n > 0 && !slipOpen && (
        <button
          onClick={() => setSlipOpen(true)}
          className="fixed inset-x-3 bottom-[76px] z-50 mx-auto flex h-14 max-w-md items-center justify-between gap-2 rounded-2xl bg-[#10B981] px-4 text-left font-black text-black shadow-[0_10px_30px_rgba(16,185,129,.35)] active:scale-[.99] lg:bottom-5"
        >
          <span className="flex min-w-0 items-center gap-2 truncate text-sm"><Ticket size={20} />{n >= 2 ? `Phiếu Cược Xiên (${n} trận)` : "Phiếu cược (1 kèo)"}</span>
          <span className="shrink-0 rounded-lg bg-black/15 px-2 py-1 text-sm tabular-nums">{n >= 2 ? "Tổng tỷ lệ: " : "Tỷ lệ: "}{odd(totalOdd)}</span>
        </button>
      )}

      {slipOpen && (
        <div className="fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSlipOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl border-t border-[#1E293B] bg-[#131A2A] text-white shadow-2xl lg:inset-x-auto lg:bottom-5 lg:right-5 lg:w-[440px] lg:rounded-3xl lg:border">
            <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-slate-600 lg:hidden" />
            <div className="flex items-center justify-between px-4 pb-2 pt-3">
              <div>
                <h3 className="text-lg font-black">Phiếu dự đoán ({n} {n === 1 ? "kèo" : "trận"})</h3>
                {user && <p className="text-xs text-slate-400">Số dư: <b className="text-amber-300">{fmt(points)}</b> điểm ảo</p>}
              </div>
              <div className="flex items-center gap-1">
                {n > 0 && <button onClick={clear} className="flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-bold text-slate-400 hover:text-red-400"><Trash2 size={15} />Xóa hết</button>}
                <button onClick={() => setSlipOpen(false)} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5"><X size={18} /></button>
              </div>
            </div>

            <div className="mx-4 grid grid-cols-3 gap-1 rounded-xl bg-[#0B0F19] p-1 text-sm font-bold">
              {([["single", "Cược Đơn"], ["acca", "Xiên Thẳng"], ["system", `Xiên Hệ Thống`]] as const).map(([k, l]) => (
                <button key={k} onClick={() => setTab(k)} className={`h-10 rounded-lg ${tab === k ? "bg-[#10B981] text-black" : "text-slate-400"}`}>{l}</button>
              ))}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
              {n === 0 && <p className="py-10 text-center text-sm text-slate-400">Chưa chọn kèo nào. Bấm vào tỷ lệ trên thẻ trận đấu để thêm.</p>}

              {tab === "single" && selections.map((s) => (
                <LegRow key={s.key} s={s} onRemove={() => remove(s.key)}>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1"><StakeInput value={singles[s.key] ?? ""} onChange={(v) => setSingles({ ...singles, [s.key]: v })} /></div>
                    <div className="w-28 text-right text-xs text-slate-400">Thắng<div className="text-sm font-black tabular-nums text-[#10B981]">{fmt(Math.round(num(singles[s.key] ?? "") * s.odd))}</div></div>
                  </div>
                </LegRow>
              ))}
              {tab === "single" && n > 0 && (
                <div>
                  <p className="text-xs text-slate-400">Chọn nhanh cho tất cả kèo</p>
                  <QuickRow
                    onAdd={(v) => setSingles(Object.fromEntries(selections.map((s) => [s.key, String(num(singles[s.key] ?? "") + v)])))}
                    onAll={() => setSingles(Object.fromEntries(selections.map((s) => [s.key, String(Math.floor(points / n))])))}
                  />
                </div>
              )}

              {tab === "acca" && (n < 2 ? (
                <p className="rounded-xl border border-dashed border-[#1E293B] p-4 text-center text-sm text-slate-400">Chọn kèo từ ít nhất 2 trận khác nhau để cược xiên.</p>
              ) : (
                <>
                  {selections.map((s) => <LegRow key={s.key} s={s} onRemove={() => remove(s.key)} />)}
                  <div className="flex items-center justify-between rounded-xl bg-[#0B0F19] px-3 py-2 text-sm"><span className="text-slate-400">Xiên {n} • Tổng tỷ lệ</span><b className="tabular-nums text-[#10B981]">{odd(totalOdd)}</b></div>
                  <StakeInput value={acca} onChange={setAcca} />
                  <QuickRow onAdd={(v) => setAcca(String(num(acca) + v))} onAll={() => setAcca(String(points))} />
                </>
              ))}

              {tab === "system" && (n < 3 ? (
                <p className="rounded-xl border border-dashed border-[#1E293B] p-4 text-center text-sm text-slate-400">Chọn kèo từ ít nhất 3 trận để dùng xiên hệ thống (Xiên 2, Trixie, Yankee, Lucky 15…).</p>
              ) : (
                <>
                  <div className="rounded-xl border border-[#1E293B] bg-[#0B0F19] p-3 text-xs leading-5 text-slate-300">{selections.map((s) => `${s.pick} (${odd(s.odd)})`).join(" • ")}</div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Chọn loại xiên hệ thống</p>
                  {types.map((t) => {
                    const on = sys.includes(t.id);
                    return (
                      <button key={t.id} onClick={() => setSys(on ? sys.filter((x) => x !== t.id) : [...sys, t.id])} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${on ? "border-[#10B981] bg-[#10B981]/10" : "border-[#1E293B] bg-[#0B0F19]"}`}>
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${on ? "border-[#10B981] bg-[#10B981] text-black" : "border-slate-500"}`}>{on && "✓"}</span>
                        <span className="flex-1"><b className="text-sm">{t.label} ({t.count} vé)</b><span className="block text-xs text-slate-400">{t.desc}{num(unit) ? ` • ${fmt(num(unit) * t.count)} điểm` : ""}</span></span>
                        <Layers size={16} className="text-slate-500" />
                      </button>
                    );
                  })}
                  <p className="text-xs text-slate-400">Điểm mỗi vé</p>
                  <StakeInput value={unit} onChange={setUnit} placeholder="Điểm / vé" />
                  <QuickRow onAdd={(v) => setUnit(String(num(unit) + v))} onAll={() => setUnit(String(Math.floor(points / Math.max(1, plan.count ?? 1))))} />
                </>
              ))}

              <button onClick={() => setGuide(true)} className="flex items-center gap-1.5 text-xs font-bold text-[#10B981]"><BookOpen size={14} />Hướng dẫn các loại xiên</button>
            </div>

            <div className="border-t border-[#1E293B] px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
              <div className="mb-3 space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-slate-400">Loại cược</span><b>{plan.label}{tab === "system" && plan.count ? ` (${plan.count} vé)` : ""}</b></div>
                <div className="flex justify-between"><span className="text-slate-400">Tổng điểm cược</span><b className="tabular-nums">{fmt(plan.stake)}</b></div>
                <div className="flex justify-between"><span className="text-slate-400">{tab === "system" ? "Thắng tối đa dự kiến" : "Điểm thắng dự kiến"}</span><b className="tabular-nums text-[#10B981]">{fmt(plan.win)} điểm</b></div>
              </div>
              {err && <p className="mb-2 text-sm font-bold text-[#EF4444]">{err}</p>}
              {user ? (
                <button disabled={busy || !n} onClick={submit} className="h-14 w-full rounded-2xl bg-[#10B981] text-base font-black text-black active:scale-[.99] disabled:opacity-50">
                  {busy ? "Đang đặt..." : `ĐẶT CƯỢC NGAY${plan.stake ? ` (${fmt(plan.stake)} điểm)` : ""}`}
                </button>
              ) : (
                <a href="/login" className="flex h-14 w-full items-center justify-center rounded-2xl bg-[#10B981] text-base font-black text-black">Đăng nhập để tham gia dự đoán</a>
              )}
              <p className="mt-2 text-center text-[11px] text-slate-500">Điểm ảo miễn phí – không nạp, không rút, không quy đổi ra tiền.</p>
            </div>
          </div>

          {guide && (
            <div className="absolute inset-0 z-10 flex items-end justify-center bg-black/60 p-3 lg:items-center" onClick={() => setGuide(false)}>
              <div className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#1E293B] bg-[#131A2A] p-5" onClick={(e) => e.stopPropagation()}>
                <div className="mb-3 flex items-center justify-between"><h4 className="text-lg font-black">Hướng dẫn các loại xiên</h4><button onClick={() => setGuide(false)} className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5"><X size={18} /></button></div>
                <div className="space-y-3">{PARLAY_GUIDE.map((g) => <div key={g.t}><p className="font-bold text-[#10B981]">{g.t}</p><p className="text-sm text-slate-300">{g.d}</p></div>)}</div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
