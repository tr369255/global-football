import type { NeonQueryFunction } from "@neondatabase/serverless";

type Sql = NeonQueryFunction<false, false>;
let ready: Promise<void> | null = null;

/** Tạo bảng gf_users nếu chưa có (dùng cho cơ sở dữ liệu mới trên Vercel). */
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
    })().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}
