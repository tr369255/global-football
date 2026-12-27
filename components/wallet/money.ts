// Hiển thị số tiền từ đơn vị nhỏ nhất (không dùng số thực để tính toán).
export type Currency = { code: string; name: string; minor_unit: number };
export function formatMoney(minor: number | string, currency: string, units: Record<string, number>) {
  const u = units[currency] ?? 0;
  const n = BigInt(String(minor));
  const neg = n < BigInt(0);
  const abs = neg ? -n : n;
  const base = BigInt(10) ** BigInt(u);
  const whole = (abs / base).toLocaleString("vi-VN");
  const frac = u ? "," + (abs % base).toString().padStart(u, "0") : "";
  return `${neg ? "-" : ""}${whole}${frac} ${currency}`;
}
/** Đổi số người dùng gõ ("12.50" hoặc "12,50", không dùng dấu phân cách hàng nghìn) sang đơn vị nhỏ nhất; trả null nếu sai định dạng. */
export function toMinor(input: string, unit: number): number | null {
  const t = input.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const [w, f = ""] = t.split(".");
  if (f.length > unit) return null;
  const v = Number(w) * 10 ** unit + Number((f + "0".repeat(unit)).slice(0, unit) || 0);
  return Number.isSafeInteger(v) && v > 0 ? v : null;
}
export const unitsOf = (cs: Currency[]) => Object.fromEntries(cs.map((c) => [c.code, c.minor_unit]));
export const newIdem = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
export const TYPE_LABEL: Record<string, string> = { topup: "Nạp tiền", payment: "Thanh toán", refund: "Hoàn tiền" };
export const STATUS_LABEL: Record<string, string> = { pending: "Đang chờ", completed: "Thành công", failed: "Thất bại", reversed: "Đã đảo", paid: "Đã thanh toán", partially_refunded: "Hoàn một phần", refunded: "Đã hoàn", approved: "Đã duyệt", rejected: "Từ chối", active: "Hoạt động", frozen: "Tạm khóa", ok: "Khớp", mismatch: "Lệch" };
export const STATUS_TONE: Record<string, string> = { pending: "bg-amber-500/15 text-amber-400", completed: "bg-[#10B981]/15 text-[#10B981]", failed: "bg-[#EF4444]/15 text-[#EF4444]", reversed: "bg-slate-500/15 text-slate-300", paid: "bg-[#10B981]/15 text-[#10B981]", partially_refunded: "bg-sky-500/15 text-sky-300", refunded: "bg-sky-500/15 text-sky-300", approved: "bg-[#10B981]/15 text-[#10B981]", rejected: "bg-[#EF4444]/15 text-[#EF4444]", active: "bg-[#10B981]/15 text-[#10B981]", frozen: "bg-[#EF4444]/15 text-[#EF4444]", ok: "bg-[#10B981]/15 text-[#10B981]", mismatch: "bg-[#EF4444]/15 text-[#EF4444]" };
