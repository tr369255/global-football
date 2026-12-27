import { getWalletDb } from "@/lib/wallet-db";
import { gatewayEnabled, json, verifyGatewaySignature, walletError } from "@/lib/wallet";

// Webhook cổng thanh toán xác nhận nạp tiền. Chữ ký: header X-GW-Signature = HMAC-SHA256(body, GW_WEBHOOK_SECRET) dạng hex.
// Body: { ref, gatewayRef, amountMinor, currency, status: "paid" | "failed" }. Gọi lại nhiều lần an toàn (idempotent).
export async function POST(req: Request) {
  if (!gatewayEnabled()) return json({ error: "Cổng thanh toán chưa được cấu hình." }, 503);
  const raw = await req.text();
  if (raw.length > 10_000 || !verifyGatewaySignature(raw, req.headers.get("x-gw-signature"))) return json({ error: "Chữ ký không hợp lệ." }, 401);
  let b: { ref?: unknown; gatewayRef?: unknown; amountMinor?: unknown; currency?: unknown; status?: unknown };
  try { b = JSON.parse(raw); } catch { return json({ error: "Dữ liệu không hợp lệ." }, 400); }
  const ref = typeof b.ref === "string" ? b.ref : "";
  const gref = typeof b.gatewayRef === "string" ? b.gatewayRef.slice(0, 120) : "";
  const amount = Number(b.amountMinor);
  const currency = typeof b.currency === "string" ? b.currency : "";
  if (!/^GW-\d{6}-[0-9A-F]{10}$/.test(ref) || !gref || !Number.isSafeInteger(amount) || !/^[A-Z]{3}$/.test(currency)) return json({ error: "Dữ liệu không hợp lệ." }, 400);
  const sql = await getWalletDb();
  if (!sql) return json({ error: "Hệ thống ví chưa sẵn sàng." }, 503);
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const r = await sql`SELECT gw_topup_confirm(${ref}, ${gref}, ${amount}, ${currency}, ${b.status === "paid"}, ${ip}) AS result`;
    return json({ ok: true, result: r[0].result });
  } catch (e) {
    const { status, message } = walletError(e);
    return json({ error: message }, status);
  }
}
