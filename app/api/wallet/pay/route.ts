import { IDEM_RE, json, sameOrigin, tooFast, walletActor, walletError } from "@/lib/wallet";

// Thanh toán dịch vụ bằng số dư ví. Giá lấy từ máy chủ; client chỉ gửi mã dịch vụ và khóa idempotency.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Yêu cầu không hợp lệ." }, 403);
  const r = await walletActor(req);
  if ("error" in r) return r.error;
  const { sql, actor } = r;
  const b = (await req.json().catch(() => ({}))) as { serviceId?: unknown; idempotencyKey?: unknown };
  const serviceId = Number(b.serviceId);
  const idem = typeof b.idempotencyKey === "string" ? b.idempotencyKey : req.headers.get("idempotency-key") ?? "";
  if (!Number.isInteger(serviceId) || serviceId <= 0 || !IDEM_RE.test(idem)) return json({ error: "Dữ liệu không hợp lệ." }, 400);
  if (await tooFast(sql, actor.userId)) return json({ error: "Thao tác quá nhanh, vui lòng thử lại sau ít phút." }, 429);
  try {
    const rows = await sql`SELECT * FROM gw_pay(${actor.userId}, ${serviceId}, ${idem}, ${actor.username}, ${actor.ip}, ${actor.ua})`;
    const x = rows[0];
    return json({ ok: true, ref: x.txn_ref, orderId: Number(x.order_id), balanceMinor: Number(x.balance_minor), replay: !!x.replay });
  } catch (e) {
    const { status, message } = walletError(e);
    return json({ error: message }, status);
  }
}
