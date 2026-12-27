import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { effectiveRole } from "@/lib/roles";
import { getWalletDb, walletError } from "@/lib/wallet-db";

// Lớp bảo vệ dùng chung cho API ví. Không thay đổi hệ thống đăng nhập: chỉ đọc phiên hiện có,
// rồi xác minh lại tài khoản và vai trò từ cơ sở dữ liệu ở MỖI yêu cầu (không tin vai trò trong cookie).

export type WalletActor = { userId: number; username: string; isSuper: boolean; ip: string | null; ua: string | null };
type Sql = NonNullable<Awaited<ReturnType<typeof getWalletDb>>>;

export const json = (body: unknown, status = 200) => {
  const r = NextResponse.json(body, { status });
  r.headers.set("Cache-Control", "no-store");
  return r;
};

/** Chống CSRF: yêu cầu POST phải đến từ chính tên miền của trang. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try { return new URL(origin).host === host; } catch { return false; }
}

const clientIp = (req: Request) => (req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || null)?.slice(0, 64) ?? null;

/** Lấy người dùng đang đăng nhập, xác minh lại từ DB. Trả về lỗi JSON nếu không hợp lệ. */
export async function walletActor(req: Request): Promise<{ sql: Sql; actor: WalletActor } | { error: NextResponse }> {
  const session = await getCurrentSession();
  if (!session) return { error: json({ error: "Vui lòng đăng nhập." }, 401) };
  const sql = await getWalletDb().catch(() => null);
  if (!sql) return { error: json({ error: "Hệ thống ví chưa sẵn sàng." }, 503) };
  const id = Number(session.id);
  const rows = await sql`SELECT id, username, staff_role FROM gf_users WHERE id = ${id} LIMIT 1`;
  if (!rows.length || rows[0].username !== session.username) return { error: json({ error: "Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại." }, 401) };
  const role = effectiveRole(rows[0].username as string, rows[0].staff_role as string | null);
  return { sql, actor: { userId: id, username: rows[0].username as string, isSuper: role === "super_admin", ip: clientIp(req), ua: req.headers.get("user-agent")?.slice(0, 200) ?? null } };
}

/** Giới hạn tần suất đơn giản dựa trên số giao dịch gần đây của người dùng. */
export async function tooFast(sql: Sql, userId: number, perMinute = 10): Promise<boolean> {
  const r = await sql`SELECT count(*)::int AS n FROM gw_transactions WHERE user_id = ${userId} AND created_at > NOW() - interval '1 minute'`;
  return Number(r[0].n) >= perMinute;
}

export const IDEM_RE = /^[a-zA-Z0-9_-]{8,80}$/;

/** Cổng thanh toán: chỉ bật khi đã cấu hình khóa bí mật ký webhook. */
export const gatewayEnabled = () => (process.env.GW_WEBHOOK_SECRET ?? "").length >= 32;

export function verifyGatewaySignature(raw: string, signature: string | null): boolean {
  const secret = process.env.GW_WEBHOOK_SECRET ?? "";
  if (secret.length < 32 || !signature) return false;
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(signature.replace(/^sha256=/, ""));
  return a.length === b.length && timingSafeEqual(a, b);
}

export { walletError };
