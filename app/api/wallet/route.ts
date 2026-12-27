import { connection } from "next/server";
import { gatewayEnabled, json, walletActor } from "@/lib/wallet";

// Ví của chính người dùng đang đăng nhập: số dư, giao dịch, đơn dịch vụ, danh mục dịch vụ.
export async function GET(req: Request) {
  await connection();
  const r = await walletActor(req);
  if ("error" in r) return r.error;
  const { sql, actor } = r;
  const [wallets, txns, orders, services, currencies] = await Promise.all([
    sql`SELECT id, currency, balance_minor, status FROM gw_wallets WHERE user_id = ${actor.userId} ORDER BY currency`,
    sql`SELECT ref, type, amount_minor, currency, status, note, created_at, completed_at FROM gw_transactions WHERE user_id = ${actor.userId} ORDER BY id DESC LIMIT 100`,
    sql`SELECT o.id, o.service_name, o.amount_minor, o.refunded_minor, o.currency, o.status, o.created_at, t.ref FROM gw_orders o JOIN gw_transactions t ON t.id = o.txn_id WHERE o.user_id = ${actor.userId} ORDER BY o.id DESC LIMIT 50`,
    sql`SELECT id, name, description, price_minor, currency FROM gw_services WHERE active ORDER BY currency, price_minor`,
    sql`SELECT code, name, minor_unit FROM gw_currencies WHERE active ORDER BY code`,
  ]);
  return json({ username: actor.username, wallets, txns, orders, services, currencies, gateway: gatewayEnabled() });
}
