import { connection } from "next/server";
import { json, sameOrigin, walletActor, walletError } from "@/lib/wallet";

// Quản trị ví: chỉ GLOBAL Super Admin (vai trò xác minh lại từ DB mỗi yêu cầu).
// Không có thao tác cộng/trừ số dư thủ công: tiền chỉ vào qua cổng thanh toán và chỉ ra qua thanh toán dịch vụ; hoàn tiền về ví.
const BLOCKED_WORDS = /(điểm|diem|point|cược|cuoc|\bbet\b|kèo|keo|dự đoán|du doan|casino|xổ số|lottery|game bài)/i;

export async function GET(req: Request) {
  await connection();
  const r = await walletActor(req);
  if ("error" in r) return r.error;
  const { sql, actor } = r;
  if (!actor.isSuper) return json({ error: "Chỉ Super Admin được quản trị ví." }, 403);
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 60) ?? "";
  const like = `%${q}%`;
  const [totals, wallets, txns, orders, refunds, services, recon, audit, currencies] = await Promise.all([
    sql`SELECT currency, count(*)::int AS wallets, coalesce(sum(balance_minor),0)::bigint AS total FROM gw_wallets GROUP BY currency ORDER BY currency`,
    sql`SELECT w.id, u.username, w.currency, w.balance_minor, w.status, w.updated_at FROM gw_wallets w JOIN gf_users u ON u.id = w.user_id WHERE ${q} = '' OR u.username ILIKE ${like} ORDER BY w.updated_at DESC LIMIT 100`,
    sql`SELECT t.ref, u.username, t.type, t.amount_minor, t.currency, t.status, t.note, t.gateway_ref, t.created_by, t.created_at FROM gw_transactions t JOIN gf_users u ON u.id = t.user_id WHERE ${q} = '' OR u.username ILIKE ${like} OR t.ref ILIKE ${like} ORDER BY t.id DESC LIMIT 200`,
    sql`SELECT o.id, u.username, o.service_name, o.amount_minor, o.refunded_minor, o.currency, o.status, o.created_at FROM gw_orders o JOIN gf_users u ON u.id = o.user_id WHERE ${q} = '' OR u.username ILIKE ${like} ORDER BY o.id DESC LIMIT 100`,
    sql`SELECT r.id, r.order_id, u.username, o.service_name, r.amount_minor, o.currency, r.reason, r.status, r.requested_by, r.decided_by, r.created_at FROM gw_refunds r JOIN gw_orders o ON o.id = r.order_id JOIN gf_users u ON u.id = o.user_id ORDER BY (r.status = 'pending') DESC, r.id DESC LIMIT 100`,
    sql`SELECT id, code, name, description, price_minor, currency, active FROM gw_services ORDER BY active DESC, currency, price_minor`,
    sql`SELECT id, run_at, currency, wallets_total, ledger_total, unbalanced_txns, diff, status, run_by FROM gw_reconciliation ORDER BY id DESC LIMIT 30`,
    sql`SELECT id, actor, action, target, detail, ip, prev_hash, hash, created_at FROM gw_audit_log ORDER BY id DESC LIMIT 100`,
    sql`SELECT code, name, minor_unit FROM gw_currencies ORDER BY code`,
  ]);
  return json({ totals, wallets, txns, orders, refunds, services, recon, audit, currencies });
}

type Body = { action?: string; service?: Record<string, unknown>; orderId?: unknown; amountMinor?: unknown; reason?: unknown; refundId?: unknown; approve?: unknown; walletId?: unknown; status?: unknown };

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Yêu cầu không hợp lệ." }, 403);
  const r = await walletActor(req);
  if ("error" in r) return r.error;
  const { sql, actor } = r;
  if (!actor.isSuper) return json({ error: "Chỉ Super Admin được quản trị ví." }, 403);
  const b = (await req.json().catch(() => ({}))) as Body;
  const A = [actor.username, actor.ip, actor.ua] as const;
  try {
    if (b.action === "service_save" && b.service) {
      const s = b.service;
      const id = Number(s.id) || 0;
      const code = String(s.code ?? "").trim().toLowerCase();
      const name = String(s.name ?? "").trim().slice(0, 100);
      const description = String(s.description ?? "").trim().slice(0, 300) || null;
      const price = Number(s.priceMinor);
      const currency = String(s.currency ?? "");
      const active = s.active !== false;
      if (!/^[a-z0-9-]{2,40}$/.test(code) || name.length < 2 || !Number.isSafeInteger(price) || price <= 0 || !/^[A-Z]{3}$/.test(currency)) return json({ error: "Thông tin dịch vụ không hợp lệ." }, 400);
      if (BLOCKED_WORDS.test(`${code} ${name} ${description ?? ""}`)) return json({ error: "Ví chỉ dùng cho dịch vụ hợp pháp, không bán điểm, vé dự đoán hay cá cược." }, 400);
      const rows = id
        ? await sql`UPDATE gw_services SET code = ${code}, name = ${name}, description = ${description}, price_minor = ${price}, currency = ${currency}, active = ${active}, updated_at = NOW() WHERE id = ${id} RETURNING id`
        : await sql`INSERT INTO gw_services (code, name, description, price_minor, currency, active) VALUES (${code}, ${name}, ${description}, ${price}, ${currency}, ${active}) RETURNING id`;
      if (!rows.length) return json({ error: "Không tìm thấy dịch vụ." }, 404);
      await sql`SELECT gw_audit(${A[0]}, ${id ? "service_update" : "service_create"}, ${`service:${rows[0].id}`}, ${JSON.stringify({ code, name, price_minor: price, currency, active })}::jsonb, ${A[1]}, ${A[2]})`;
      return json({ ok: true, id: rows[0].id });
    }
    if (b.action === "refund_request") {
      const reason = String(b.reason ?? "").trim().slice(0, 200);
      if (reason.length < 3) return json({ error: "Nhập lý do hoàn tiền." }, 400);
      const rows = await sql`SELECT gw_refund_request(${Number(b.orderId)}, ${Number(b.amountMinor)}, ${reason}, ${A[0]}, ${A[1]}, ${A[2]}) AS id`;
      return json({ ok: true, id: rows[0].id });
    }
    if (b.action === "refund_decide") {
      const rows = await sql`SELECT gw_refund_decide(${Number(b.refundId)}, ${b.approve === true}, ${A[0]}, ${A[1]}, ${A[2]}) AS result`;
      return json({ ok: true, result: rows[0].result });
    }
    if (b.action === "wallet_status" && (b.status === "active" || b.status === "frozen")) {
      await sql`SELECT gw_set_wallet_status(${Number(b.walletId)}, ${b.status}, ${A[0]}, ${A[1]}, ${A[2]})`;
      return json({ ok: true });
    }
    if (b.action === "reconcile") {
      const rows = await sql`SELECT * FROM gw_reconcile(${A[0]}, ${A[1]}, ${A[2]})`;
      return json({ ok: true, rows });
    }
    if (b.action === "verify_audit") {
      // Kiểm tra chuỗi băm: mỗi bản ghi phải trỏ đúng hash của bản ghi trước.
      const rows = await sql`SELECT id, prev_hash, hash FROM gw_audit_log ORDER BY id`;
      let prev = "GENESIS";
      for (const x of rows) {
        if (x.prev_hash !== prev) return json({ ok: false, brokenAt: x.id, total: rows.length });
        prev = x.hash as string;
      }
      return json({ ok: true, total: rows.length });
    }
    return json({ error: "Yêu cầu không hợp lệ." }, 400);
  } catch (e) {
    const { status, message } = walletError(e);
    return json({ error: message }, status);
  }
}
