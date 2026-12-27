"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Lock, LockOpen, Plus, RefreshCw, Save, Scale, ShieldCheck, Undo2, XCircle } from "lucide-react";
import { formatMoney, STATUS_LABEL, STATUS_TONE, toMinor, TYPE_LABEL, unitsOf, type Currency } from "./money";

type Row = Record<string, string | number | boolean | null>;
type Data = { totals: Row[]; wallets: Row[]; txns: Row[]; orders: Row[]; refunds: Row[]; services: Row[]; recon: Row[]; audit: Row[]; currencies: Currency[] };
const TABS = ["Tổng quan", "Giao dịch", "Ví", "Đơn & Hoàn tiền", "Dịch vụ", "Đối soát", "Nhật ký"] as const;
const inputCls = "rounded-md border border-[#1E293B] bg-[#0B111E] px-2 py-1.5 text-sm text-white outline-none focus:border-[#00C853]";
const Badge = ({ s }: { s: string }) => <span className={`whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-bold ${STATUS_TONE[s] ?? "bg-white/5 text-slate-300"}`}>{STATUS_LABEL[s] ?? s}</span>;
const dt = (v: unknown) => (v ? new Date(String(v)).toLocaleString("vi-VN") : "");

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#111a2e]">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="text-[10px] uppercase tracking-wider text-slate-500"><tr>{head.map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-white/10">{r.map((c, j) => <td key={j} className="px-3 py-2 align-middle">{c}</td>)}</tr>)}</tbody>
      </table>
      {!rows.length && <p className="p-6 text-center text-sm text-slate-400">Chưa có dữ liệu.</p>}
    </div>
  );
}

export default function WalletAdmin() {
  const [d, setD] = useState<Data | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Tổng quan");
  const [q, setQ] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [svc, setSvc] = useState<{ id?: number; code: string; name: string; description: string; price: string; currency: string; active: boolean } | null>(null);
  const [refund, setRefund] = useState<{ orderId: number; currency: string; max: number; amount: string; reason: string } | null>(null);

  const load = useCallback(async (query = "") => {
    const r = await fetch(`/api/admin/wallet${query ? `?q=${encodeURIComponent(query)}` : ""}`, { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setNote(`⚠ ${j.error ?? "Không tải được dữ liệu ví."}`); return; }
    setD(j);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);
  const units = useMemo(() => unitsOf(d?.currencies ?? []), [d]);
  const fm = (v: unknown, c: unknown) => formatMoney(String(v ?? 0), String(c), units);

  const act = async (body: Record<string, unknown>, ok: string) => {
    const r = await fetch("/api/admin/wallet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.ok === false) { setNote(`⚠ ${j.error ?? (j.brokenAt ? `Chuỗi nhật ký bị đứt tại bản ghi #${j.brokenAt}` : "Không thực hiện được.")}`); return null; }
    setNote(`✓ ${ok}`); await load(q); return j;
  };

  if (!d) return <p className="p-8 text-center text-sm text-slate-400">{note ?? "Đang tải dữ liệu ví..."}</p>;
  const pending = d.refunds.filter((r) => r.status === "pending").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/25 bg-[#10B981]/5 px-3 py-2 text-xs text-slate-300">
        <ShieldCheck size={16} className="shrink-0 text-[#10B981]" />Không có chức năng cộng/trừ số dư thủ công. Tiền vào ví chỉ qua cổng thanh toán; ra khỏi ví chỉ qua thanh toán dịch vụ. Ví tách biệt với điểm dự đoán.
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-md px-3 py-1.5 text-sm font-bold ${tab === t ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-white/5"}`}>{t}{t === "Đơn & Hoàn tiền" && pending ? ` (${pending})` : ""}</button>)}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); load(q); }} className="ml-auto flex gap-1">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tài khoản hoặc mã GW-..." className={`${inputCls} w-60`} />
          <button className="flex items-center gap-1 rounded-md border border-white/10 px-3 text-xs font-bold"><RefreshCw size={14} />Tìm</button>
        </form>
      </div>
      {note && <p className="rounded-lg border border-white/10 bg-[#111a2e] px-3 py-2 text-sm">{note} <button onClick={() => setNote(null)} className="ml-2 text-slate-400">✕</button></p>}

      {tab === "Tổng quan" && (
        <div className="grid gap-3 sm:grid-cols-3">
          {d.currencies.map((c) => {
            const t = d.totals.find((x) => x.currency === c.code);
            const last = d.recon.find((x) => x.currency === c.code);
            return (
              <div key={c.code} className="rounded-2xl border border-white/10 bg-[#111a2e] p-5">
                <p className="text-sm text-slate-400">{c.name} ({c.code})</p>
                <p className="mt-2 text-2xl font-black tabular-nums">{fm(t?.total ?? 0, c.code)}</p>
                <p className="mt-1 text-xs text-slate-400">{Number(t?.wallets ?? 0)} ví • đối soát gần nhất: {last ? <Badge s={String(last.status)} /> : "chưa chạy"}</p>
              </div>
            );
          })}
        </div>
      )}

      {tab === "Giao dịch" && (
        <Table head={["Mã", "Tài khoản", "Loại", "Số tiền", "Trạng thái", "Ghi chú", "Cổng", "Thời gian"]}
          rows={d.txns.map((t) => [<code key="r" className="text-xs">{String(t.ref)}</code>, String(t.username), TYPE_LABEL[String(t.type)] ?? String(t.type),
            <b key="a" className={`tabular-nums ${Number(t.amount_minor) < 0 ? "text-[#EF4444]" : "text-[#10B981]"}`}>{fm(t.amount_minor, t.currency)}</b>, <Badge key="s" s={String(t.status)} />,
            <span key="n" className="text-xs text-slate-400">{String(t.note ?? "")}</span>, <span key="g" className="text-xs text-slate-500">{String(t.gateway_ref ?? "")}</span>, <span key="d" className="text-xs">{dt(t.created_at)}</span>])} />
      )}

      {tab === "Ví" && (
        <Table head={["Tài khoản", "Loại tiền", "Số dư", "Trạng thái", "Cập nhật", ""]}
          rows={d.wallets.map((w) => [String(w.username), String(w.currency), <b key="b" className="tabular-nums">{fm(w.balance_minor, w.currency)}</b>, <Badge key="s" s={String(w.status)} />, <span key="d" className="text-xs">{dt(w.updated_at)}</span>,
            <button key="x" onClick={() => { const next = w.status === "active" ? "frozen" : "active"; if (window.confirm(`${next === "frozen" ? "Tạm khóa" : "Mở khóa"} ví ${w.currency} của ${w.username}?`)) act({ action: "wallet_status", walletId: w.id, status: next }, next === "frozen" ? "Đã tạm khóa ví." : "Đã mở khóa ví."); }}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold ${w.status === "active" ? "border border-[#EF4444]/50 text-[#EF4444]" : "bg-[#10B981] text-black"}`}>{w.status === "active" ? <><Lock size={12} />Tạm khóa</> : <><LockOpen size={12} />Mở khóa</>}</button>])} />
      )}

      {tab === "Đơn & Hoàn tiền" && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-400">YÊU CẦU HOÀN TIỀN</h3>
          <Table head={["#", "Đơn", "Tài khoản", "Dịch vụ", "Số tiền", "Lý do", "Trạng thái", "Người yêu cầu / duyệt", ""]}
            rows={d.refunds.map((r) => [String(r.id), `#${r.order_id}`, String(r.username), String(r.service_name), <b key="a" className="tabular-nums">{fm(r.amount_minor, r.currency)}</b>, <span key="re" className="text-xs">{String(r.reason)}</span>, <Badge key="s" s={String(r.status)} />,
              <span key="by" className="text-xs text-slate-400">{String(r.requested_by)}{r.decided_by ? ` / ${r.decided_by}` : ""}</span>,
              r.status === "pending" ? (
                <span key="x" className="flex gap-1">
                  <button onClick={() => { if (window.confirm(`Duyệt hoàn ${fm(r.amount_minor, r.currency)} về ví của ${r.username}?`)) act({ action: "refund_decide", refundId: r.id, approve: true }, "Đã duyệt hoàn tiền."); }} className="flex items-center gap-1 rounded-md bg-[#10B981] px-2 py-1 text-xs font-bold text-black"><CheckCircle2 size={12} />Duyệt</button>
                  <button onClick={() => { if (window.confirm("Từ chối yêu cầu hoàn tiền này?")) act({ action: "refund_decide", refundId: r.id, approve: false }, "Đã từ chối."); }} className="flex items-center gap-1 rounded-md border border-[#EF4444]/50 px-2 py-1 text-xs font-bold text-[#EF4444]"><XCircle size={12} />Từ chối</button>
                </span>
              ) : null])} />
          <h3 className="text-sm font-bold text-slate-400">ĐƠN DỊCH VỤ</h3>
          <Table head={["#", "Tài khoản", "Dịch vụ", "Số tiền", "Đã hoàn", "Trạng thái", "Thời gian", ""]}
            rows={d.orders.map((o) => {
              const max = Number(o.amount_minor) - Number(o.refunded_minor);
              return [String(o.id), String(o.username), String(o.service_name), <b key="a" className="tabular-nums">{fm(o.amount_minor, o.currency)}</b>, <span key="r" className="tabular-nums">{fm(o.refunded_minor, o.currency)}</span>, <Badge key="s" s={String(o.status)} />, <span key="d" className="text-xs">{dt(o.created_at)}</span>,
                max > 0 ? <button key="x" onClick={() => setRefund({ orderId: Number(o.id), currency: String(o.currency), max, amount: "", reason: "" })} className="flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-xs font-bold"><Undo2 size={12} />Yêu cầu hoàn</button> : null];
            })} />
        </div>
      )}

      {tab === "Dịch vụ" && (
        <div className="space-y-3">
          <button onClick={() => setSvc({ code: "", name: "", description: "", price: "", currency: "USD", active: true })} className="flex items-center gap-1 rounded-lg bg-[#00C853] px-3 py-2 text-xs font-black text-black"><Plus size={14} />Thêm dịch vụ</button>
          <Table head={["Mã", "Tên", "Giá", "Trạng thái", ""]}
            rows={d.services.map((s) => [<code key="c" className="text-xs">{String(s.code)}</code>, <span key="n"><b>{String(s.name)}</b>{s.description ? <span className="block text-xs text-slate-400">{String(s.description)}</span> : null}</span>, <b key="p" className="tabular-nums">{fm(s.price_minor, s.currency)}</b>, <Badge key="s" s={s.active ? "active" : "frozen"} />,
              <button key="e" onClick={() => setSvc({ id: Number(s.id), code: String(s.code), name: String(s.name), description: String(s.description ?? ""), price: formatMoney(String(s.price_minor), String(s.currency), units).split(" ")[0].replace(/\./g, ""), currency: String(s.currency), active: !!s.active })} className="rounded-md border border-white/10 px-2 py-1 text-xs font-bold">Sửa</button>])} />
          <p className="text-xs text-slate-500">Dịch vụ không xóa được để giữ lịch sử đơn; tắt &quot;Đang bán&quot; để ngừng cung cấp. Không được bán điểm, vé dự đoán hay bất kỳ hình thức cá cược nào.</p>
        </div>
      )}

      {tab === "Đối soát" && (
        <div className="space-y-3">
          <button onClick={() => act({ action: "reconcile" }, "Đã chạy đối soát.")} className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-black"><Scale size={14} />Chạy đối soát ngay</button>
          <Table head={["Thời gian", "Tiền", "Tổng số dư ví", "Tổng sổ cái", "Giao dịch lệch Nợ/Có", "Chênh lệch", "Kết quả", "Người chạy"]}
            rows={d.recon.map((r) => [<span key="d" className="text-xs">{dt(r.run_at)}</span>, String(r.currency), fm(r.wallets_total, r.currency), fm(r.ledger_total, r.currency), String(r.unbalanced_txns), fm(r.diff, r.currency), <Badge key="s" s={String(r.status)} />, String(r.run_by)])} />
        </div>
      )}

      {tab === "Nhật ký" && (
        <div className="space-y-3">
          <button onClick={() => act({ action: "verify_audit" }, "Chuỗi nhật ký toàn vẹn.")} className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-black"><ShieldCheck size={14} />Kiểm tra toàn vẹn nhật ký</button>
          <Table head={["#", "Thời gian", "Người", "Hành động", "Đối tượng", "IP", "Hash"]}
            rows={d.audit.map((a) => [String(a.id), <span key="d" className="text-xs">{dt(a.created_at)}</span>, String(a.actor), String(a.action), <code key="t" className="text-xs">{String(a.target ?? "")}</code>, <span key="i" className="text-xs text-slate-500">{String(a.ip ?? "")}</span>, <code key="h" className="text-[10px] text-slate-500">{String(a.hash).slice(0, 12)}…</code>])} />
        </div>
      )}

      {svc && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4" onClick={() => setSvc(null)}>
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-white/10 bg-[#111a2e] p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black">{svc.id ? "Sửa dịch vụ" : "Thêm dịch vụ"}</h3>
            <input value={svc.code} onChange={(e) => setSvc({ ...svc, code: e.target.value.toLowerCase() })} placeholder="Mã (vd: premium-thang)" className={`${inputCls} w-full`} />
            <input value={svc.name} onChange={(e) => setSvc({ ...svc, name: e.target.value })} placeholder="Tên dịch vụ (vd: Gói xem thống kê Premium 1 tháng)" className={`${inputCls} w-full`} />
            <textarea value={svc.description} onChange={(e) => setSvc({ ...svc, description: e.target.value })} placeholder="Mô tả" className={`${inputCls} w-full`} rows={2} />
            <div className="flex gap-2">
              <input value={svc.price} onChange={(e) => setSvc({ ...svc, price: e.target.value })} inputMode="decimal" placeholder="Giá (vd 4.99)" className={`${inputCls} flex-1`} />
              <select value={svc.currency} onChange={(e) => setSvc({ ...svc, currency: e.target.value })} className={inputCls}>{d.currencies.map((c) => <option key={c.code}>{c.code}</option>)}</select>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={svc.active} onChange={(e) => setSvc({ ...svc, active: e.target.checked })} className="h-4 w-4 accent-[#00C853]" />Đang bán</label>
            <div className="flex justify-end gap-2">
              <button onClick={() => setSvc(null)} className="rounded-lg border border-white/10 px-4 py-2 text-sm font-bold">Hủy</button>
              <button onClick={async () => { const p = toMinor(svc.price, units[svc.currency] ?? 0); if (!p) { setNote("⚠ Giá không hợp lệ."); return; } if (await act({ action: "service_save", service: { id: svc.id, code: svc.code, name: svc.name, description: svc.description, priceMinor: p, currency: svc.currency, active: svc.active } }, "Đã lưu dịch vụ.")) setSvc(null); }} className="flex items-center gap-1 rounded-lg bg-[#00C853] px-4 py-2 text-sm font-black text-black"><Save size={14} />Lưu</button>
            </div>
          </div>
        </div>
      )}
      {refund && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4" onClick={() => setRefund(null)}>
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-white/10 bg-[#111a2e] p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black">Yêu cầu hoàn tiền đơn #{refund.orderId}</h3>
            <p className="text-sm text-slate-400">Tối đa {fm(refund.max, refund.currency)}. Yêu cầu cần được duyệt trước khi tiền về ví.</p>
            <input value={refund.amount} onChange={(e) => setRefund({ ...refund, amount: e.target.value })} inputMode="decimal" placeholder={`Số tiền ${refund.currency}`} className={`${inputCls} w-full`} />
            <input value={refund.reason} onChange={(e) => setRefund({ ...refund, reason: e.target.value })} placeholder="Lý do hoàn tiền" className={`${inputCls} w-full`} />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRefund(null)} className="rounded-lg border border-white/10 px-4 py-2 text-sm font-bold">Hủy</button>
              <button onClick={async () => { const a = toMinor(refund.amount, units[refund.currency] ?? 0); if (!a || a > refund.max) { setNote("⚠ Số tiền hoàn không hợp lệ."); return; } if (await act({ action: "refund_request", orderId: refund.orderId, amountMinor: a, reason: refund.reason }, "Đã tạo yêu cầu hoàn tiền.")) setRefund(null); }} className="rounded-lg bg-[#00C853] px-4 py-2 text-sm font-black text-black">Tạo yêu cầu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
