"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, RefreshCw, ShieldCheck, Wallet } from "lucide-react";
import { ViewToggles } from "@/components/UiPrefs";
import { formatMoney, newIdem, STATUS_LABEL, STATUS_TONE, toMinor, TYPE_LABEL, unitsOf, type Currency } from "./money";

type W = { id: number; currency: string; balance_minor: string; status: string };
type T = { ref: string; type: string; amount_minor: string; currency: string; status: string; note: string | null; created_at: string };
type O = { id: number; service_name: string; amount_minor: string; refunded_minor: string; currency: string; status: string; created_at: string; ref: string };
type S = { id: number; name: string; description: string | null; price_minor: string; currency: string };
type Data = { username: string; wallets: W[]; txns: T[]; orders: O[]; services: S[]; currencies: Currency[]; gateway: boolean };

const Badge = ({ s }: { s: string }) => <span className={`whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-bold ${STATUS_TONE[s] ?? "bg-white/5 text-slate-300"}`}>{STATUS_LABEL[s] ?? s}</span>;

export default function WalletClient() {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [tab, setTab] = useState<"txns" | "orders" | "services">("txns");
  const [buy, setBuy] = useState<{ s: S; key: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [top, setTop] = useState<{ currency: string; amount: string; key: string } | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/wallet", { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Không tải được ví."); return; }
    setErr(null); setD(j);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const units = useMemo(() => unitsOf(d?.currencies ?? []), [d]);
  const fm = (v: string | number, c: string) => formatMoney(v, c, units);

  const pay = async () => {
    if (!buy) return;
    setBusy(true);
    // Cùng một khóa cho mọi lần bấm lại của lần mua này → máy chủ không trừ tiền hai lần.
    const r = await fetch("/api/wallet/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ serviceId: buy.s.id, idempotencyKey: buy.key }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setNote(`⚠ ${j.error ?? "Thanh toán không thành công."}`); return; }
    setNote(`✓ Đã thanh toán ${buy.s.name} • Mã giao dịch ${j.ref}`);
    setBuy(null); load();
  };
  const topup = async () => {
    if (!top) return;
    const amt = toMinor(top.amount, units[top.currency] ?? 0);
    if (!amt) { setNote("⚠ Số tiền không hợp lệ."); return; }
    setBusy(true);
    const r = await fetch("/api/wallet/topup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currency: top.currency, amountMinor: amt, idempotencyKey: top.key }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setNote(`⚠ ${j.error ?? "Không tạo được yêu cầu nạp."}`); return; }
    setTop(null); load();
    if (j.checkoutUrl) window.location.assign(j.checkoutUrl);
    else setNote(`✓ Đã tạo yêu cầu nạp ${j.ref}. Tiền vào ví khi cổng thanh toán xác nhận.`);
  };

  return (
    <main className="min-h-screen bg-[#0B0F19] pb-32 text-white">
      <header className="sticky top-0 z-30 border-b border-[#1E293B] bg-[#0B0F19]/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-3">
          <Link href="/" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/5" aria-label="Về trang chủ"><ArrowLeft size={18} /></Link>
          <Wallet size={20} className="text-[#10B981]" /><b className="text-sm">GLOBAL WALLET</b>
          <div className="ml-auto flex items-center gap-1.5"><ViewToggles /><button onClick={load} aria-label="Tải lại" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/5"><RefreshCw size={16} /></button></div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-4 px-3 pt-4">
        {err && (
          <div className="rounded-2xl border border-[#1E293B] bg-[#131A2A] p-6 text-center">
            <p className="text-slate-300">{err}</p>
            <Link href="/login?next=/wallet" className="mt-3 inline-flex h-10 items-center rounded-lg bg-[#10B981] px-4 text-sm font-black text-black">Đăng nhập</Link>
          </div>
        )}
        {!d && !err && <p className="p-8 text-center text-sm text-slate-400">Đang tải ví...</p>}
        {d && (
          <>
            <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/25 bg-[#10B981]/5 px-3 py-2 text-xs text-slate-300">
              <ShieldCheck size={16} className="shrink-0 text-[#10B981]" />Ví dùng để thanh toán dịch vụ và nhận hoàn tiền. Ví tách biệt với điểm dự đoán; không thể đổi tiền sang điểm hay ngược lại.
            </div>
            {note && <p className="rounded-lg border border-[#1E293B] bg-[#131A2A] px-3 py-2 text-sm">{note} <button onClick={() => setNote(null)} className="ml-2 text-slate-400">✕</button></p>}

            <section className="gf-grid grid gap-3 sm:grid-cols-3">
              {(d.wallets.length ? d.wallets : d.currencies.map((c) => ({ id: 0, currency: c.code, balance_minor: "0", status: "active" }))).map((w) => (
                <div key={w.currency} className="rounded-2xl border border-[#1E293B] bg-[#131A2A] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400"><span>Số dư {w.currency}</span><Badge s={w.status} /></div>
                  <p className="mt-2 text-2xl font-black tabular-nums">{fm(w.balance_minor, w.currency)}</p>
                  <button disabled={!d.gateway || w.status !== "active"} onClick={() => setTop({ currency: w.currency, amount: "", key: newIdem() })} className="mt-3 flex h-9 items-center gap-1 rounded-lg border border-[#1E293B] px-3 text-xs font-bold text-slate-200 disabled:opacity-40"><Plus size={14} />Nạp tiền</button>
                  {!d.gateway && <p className="mt-1 text-[11px] text-slate-500">Nạp tiền mở khi kết nối cổng thanh toán.</p>}
                </div>
              ))}
            </section>

            <div className="flex gap-1 rounded-xl bg-[#131A2A] p-1 text-sm font-bold">
              {([["txns", "Lịch sử giao dịch"], ["orders", "Đơn dịch vụ"], ["services", "Dịch vụ"]] as const).map(([k, l]) => (
                <button key={k} onClick={() => setTab(k)} className={`flex-1 rounded-lg py-2 ${tab === k ? "bg-[#10B981] text-black" : "text-slate-300"}`}>{l}</button>
              ))}
            </div>

            {tab === "txns" && (
              <div className="divide-y divide-[#1E293B] rounded-2xl border border-[#1E293B] bg-[#131A2A]">
                {!d.txns.length && <p className="p-6 text-center text-sm text-slate-400">Chưa có giao dịch.</p>}
                {d.txns.map((t) => (
                  <div key={t.ref} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{TYPE_LABEL[t.type] ?? t.type}{t.note ? <span className="font-normal text-slate-400"> • {t.note}</span> : null}</p>
                      <p className="text-xs text-slate-500">{t.ref} • {new Date(t.created_at).toLocaleString("vi-VN")}</p>
                    </div>
                    <b className={`tabular-nums ${Number(t.amount_minor) < 0 ? "text-[#EF4444]" : "text-[#10B981]"}`}>{Number(t.amount_minor) > 0 ? "+" : ""}{fm(t.amount_minor, t.currency)}</b>
                    <Badge s={t.status} />
                  </div>
                ))}
              </div>
            )}
            {tab === "orders" && (
              <div className="divide-y divide-[#1E293B] rounded-2xl border border-[#1E293B] bg-[#131A2A]">
                {!d.orders.length && <p className="p-6 text-center text-sm text-slate-400">Chưa có đơn dịch vụ.</p>}
                {d.orders.map((o) => (
                  <div key={o.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                    <div className="min-w-0 flex-1"><p className="font-bold">{o.service_name}</p><p className="text-xs text-slate-500">Đơn #{o.id} • {o.ref} • {new Date(o.created_at).toLocaleString("vi-VN")}</p></div>
                    <div className="text-right tabular-nums"><b>{fm(o.amount_minor, o.currency)}</b>{Number(o.refunded_minor) > 0 && <p className="text-xs text-sky-300">đã hoàn {fm(o.refunded_minor, o.currency)}</p>}</div>
                    <Badge s={o.status} />
                  </div>
                ))}
              </div>
            )}
            {tab === "services" && (
              <div className="gf-grid grid gap-3 sm:grid-cols-2">
                {!d.services.length && <p className="rounded-2xl border border-dashed border-[#1E293B] p-6 text-center text-sm text-slate-400 sm:col-span-2">Chưa có dịch vụ nào.</p>}
                {d.services.map((s) => (
                  <div key={s.id} className="flex flex-col rounded-2xl border border-[#1E293B] bg-[#131A2A] p-4">
                    <p className="font-bold">{s.name}</p>
                    {s.description && <p className="mt-1 text-sm text-slate-400">{s.description}</p>}
                    <div className="mt-auto flex items-center justify-between pt-3"><b className="tabular-nums text-[#10B981]">{fm(s.price_minor, s.currency)}</b>
                      <button onClick={() => setBuy({ s, key: newIdem() })} className="h-9 rounded-lg bg-[#10B981] px-4 text-xs font-black text-black">Thanh toán</button></div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {buy && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4" onClick={() => !busy && setBuy(null)}>
          <div className="w-full max-w-sm rounded-2xl border border-[#1E293B] bg-[#131A2A] p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black">Xác nhận thanh toán</h3>
            <p className="mt-2 text-sm text-slate-300">{buy.s.name}</p>
            <p className="mt-1 text-2xl font-black tabular-nums text-[#10B981]">{fm(buy.s.price_minor, buy.s.currency)}</p>
            <p className="mt-1 text-xs text-slate-500">Trừ vào ví {buy.s.currency}.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button disabled={busy} onClick={() => setBuy(null)} className="rounded-lg border border-[#1E293B] px-4 py-2 text-sm font-bold text-slate-300">Hủy</button>
              <button disabled={busy} onClick={pay} className="rounded-lg bg-[#10B981] px-4 py-2 text-sm font-black text-black disabled:opacity-50">{busy ? "Đang xử lý..." : "Xác nhận"}</button>
            </div>
          </div>
        </div>
      )}
      {top && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4" onClick={() => !busy && setTop(null)}>
          <div className="w-full max-w-sm rounded-2xl border border-[#1E293B] bg-[#131A2A] p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black">Nạp tiền vào ví {top.currency}</h3>
            <input autoFocus inputMode="decimal" value={top.amount} onChange={(e) => setTop({ ...top, amount: e.target.value })} placeholder={`Số tiền ${top.currency}`} className="mt-3 h-11 w-full rounded-lg border border-[#1E293B] bg-[#0B0F19] px-3 text-lg tabular-nums outline-none focus:border-[#10B981]" />
            <p className="mt-2 text-xs text-slate-500">Bạn sẽ được chuyển sang cổng thanh toán. Tiền chỉ vào ví khi cổng xác nhận.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button disabled={busy} onClick={() => setTop(null)} className="rounded-lg border border-[#1E293B] px-4 py-2 text-sm font-bold text-slate-300">Hủy</button>
              <button disabled={busy} onClick={topup} className="rounded-lg bg-[#10B981] px-4 py-2 text-sm font-black text-black disabled:opacity-50">{busy ? "Đang tạo..." : "Tiếp tục"}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
