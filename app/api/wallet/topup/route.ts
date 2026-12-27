import { gatewayEnabled, IDEM_RE, json, sameOrigin, tooFast, walletActor, walletError } from "@/lib/wallet";

// Tạo yêu cầu nạp tiền ở trạng thái "chờ". Tiền chỉ vào ví khi cổng thanh toán gọi webhook có chữ ký hợp lệ.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Yêu cầu không hợp lệ." }, 403);
  if (!gatewayEnabled()) return json({ error: "Nạp tiền sẽ mở khi kết nối cổng thanh toán." }, 503);
  const r = await walletActor(req);
  if ("error" in r) return r.error;
  const { sql, actor } = r;
  const b = (await req.json().catch(() => ({}))) as { currency?: unknown; amountMinor?: unknown; idempotencyKey?: unknown };
  const currency = typeof b.currency === "string" ? b.currency : "";
  const amount = Number(b.amountMinor);
  const idem = typeof b.idempotencyKey === "string" ? b.idempotencyKey : "";
  if (!/^[A-Z]{3}$/.test(currency) || !Number.isSafeInteger(amount) || amount <= 0 || !IDEM_RE.test(idem)) return json({ error: "Dữ liệu không hợp lệ." }, 400);
  if (await tooFast(sql, actor.userId)) return json({ error: "Thao tác quá nhanh, vui lòng thử lại sau ít phút." }, 429);
  try {
    const rows = await sql`SELECT * FROM gw_topup_create(${actor.userId}, ${currency}, ${amount}, ${idem}, ${actor.username}, ${actor.ip}, ${actor.ua})`;
    // Đường dẫn thanh toán của cổng (cấu hình GW_CHECKOUT_URL, ví dụ trang thanh toán của nhà cung cấp, nhận ?ref=).
    const base = process.env.GW_CHECKOUT_URL;
    return json({ ok: true, ref: rows[0].txn_ref, replay: !!rows[0].replay, checkoutUrl: base ? `${base}${base.includes("?") ? "&" : "?"}ref=${encodeURIComponent(rows[0].txn_ref)}` : null });
  } catch (e) {
    const { status, message } = walletError(e);
    return json({ error: message }, status);
  }
}
