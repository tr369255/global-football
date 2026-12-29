import { neon } from "@neondatabase/serverless";
import type { NeonQueryFunction } from "@neondatabase/serverless";

export type Sql = NeonQueryFunction<false, false>;
let ready: Promise<void> | null = null;

/** Tạo/cập nhật bảng cần thiết (an toàn khi chạy nhiều lần). */
export function ensureUsersTable(sql: Sql): Promise<void> {
  if (!ready) {
    ready = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS gf_users (
          id SERIAL PRIMARY KEY,
          full_name TEXT NOT NULL,
          username TEXT NOT NULL,
          phone TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT gf_users_username_unique UNIQUE (username),
          CONSTRAINT gf_users_phone_unique UNIQUE (phone)
        )
      `;
      await sql`ALTER TABLE gf_users ADD COLUMN IF NOT EXISTS staff_role TEXT`;
      await sql`ALTER TABLE gf_users ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ`;
      await sql`ALTER TABLE gf_users ADD COLUMN IF NOT EXISTS password_version INTEGER NOT NULL DEFAULT 0`;
      await sql`
        CREATE TABLE IF NOT EXISTS gf_admin_logs (
          id SERIAL PRIMARY KEY,
          actor TEXT NOT NULL,
          action TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS gf_visits (
          day DATE PRIMARY KEY,
          visits INTEGER NOT NULL DEFAULT 0
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS gf_presence (
          visitor_id TEXT PRIMARY KEY,
          username TEXT,
          last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`CREATE TABLE IF NOT EXISTS gf_predict_state (key TEXT PRIMARY KEY, data JSONB NOT NULL)`;
      await sql`CREATE TABLE IF NOT EXISTS gf_predict_points (username TEXT PRIMARY KEY, points BIGINT NOT NULL)`;
      await sql`
        CREATE TABLE IF NOT EXISTS gf_predict_tickets (
          code TEXT PRIMARY KEY,
          username TEXT NOT NULL,
          data JSONB NOT NULL,
          stake BIGINT NOT NULL,
          payout BIGINT NOT NULL,
          status TEXT NOT NULL DEFAULT 'running',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS gf_points_tx (
          id SERIAL PRIMARY KEY,
          username TEXT NOT NULL,
          amount BIGINT NOT NULL,
          balance BIGINT,
          kind TEXT NOT NULL,
          note TEXT,
          actor TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS gf_points_tx_user ON gf_points_tx (username, created_at DESC)`;
    })().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

/** Kết nối DB đã sẵn bảng, hoặc null nếu chưa cấu hình DATABASE_URL. */
export async function getDb(): Promise<Sql | null> {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const sql = neon(url);
  await ensureUsersTable(sql);
  return sql;
}

export async function logAdmin(sql: Sql, actor: string, action: string) {
  try {
    await sql`INSERT INTO gf_admin_logs (actor, action) VALUES (${actor}, ${action})`;
  } catch {
    /* không chặn thao tác chính */
  }
}

/** Ghi lịch sử giao dịch điểm ảo (không chặn thao tác chính). kind: admin_add | admin_sub | reset | bet | payout | refund */
export async function logTx(sql: Sql, t: { username: string; amount: number; balance?: number | null; kind: string; note?: string; actor?: string }) {
  try {
    await sql`INSERT INTO gf_points_tx (username, amount, balance, kind, note, actor) VALUES (${t.username}, ${t.amount}, ${t.balance ?? null}, ${t.kind}, ${t.note ?? null}, ${t.actor ?? null})`;
  } catch {
    /* bỏ qua */
  }
}
