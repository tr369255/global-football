import type { Sql } from "@/lib/db";

export interface NavItem {
  id: number;
  label: string;
  href: string;
  position: number;
  locked: boolean;
  hidden: boolean;
  builtin: boolean;
}

/** Menu mặc định của trang công khai (dùng khi chưa có CSDL hoặc lần đầu khởi tạo). */
export const DEFAULT_NAV: { href: string; label: string }[] = [
  { href: "/", label: "Trang chủ" },
  { href: "/live", label: "Tỷ số" },
  { href: "/fixtures", label: "Lịch đấu" },
  { href: "/results", label: "Kết quả" },
  { href: "/standings", label: "BXH" },
  { href: "/leagues", label: "Giải đấu" },
  { href: "/teams", label: "Đội bóng" },
  { href: "/players", label: "Cầu thủ" },
  { href: "/statistics", label: "Thống kê" },
  { href: "/predictions", label: "Dự đoán" },
  { href: "/baccarat", label: "Baccarat" },
  { href: "/quay-hu", label: "Nổ Hũ" },
  { href: "/ban-ca", label: "Bắn Cá" },
  { href: "/news", label: "Tin tức" },
  { href: "/bongda", label: "Livescore" },
  { href: "/wallet", label: "Ví của tôi" },
  { href: "/favorites", label: "Yêu thích" },
  { href: "/search", label: "Tìm kiếm" },
];

export const FALLBACK_NAV: NavItem[] = DEFAULT_NAV.map((n, i) => ({ id: -(i + 1), ...n, position: i, locked: false, hidden: false, builtin: true }));

let navReady = false;

export async function ensureNavTable(sql: Sql): Promise<void> {
  if (navReady) return;
  await sql`CREATE TABLE IF NOT EXISTS gf_nav_items (
    id SERIAL PRIMARY KEY,
    label TEXT NOT NULL,
    href TEXT NOT NULL,
    position INT NOT NULL DEFAULT 0,
    locked BOOLEAN NOT NULL DEFAULT FALSE,
    hidden BOOLEAN NOT NULL DEFAULT FALSE,
    builtin BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  const rows = await sql`SELECT COUNT(*)::int AS n FROM gf_nav_items`;
  if ((rows[0]?.n as number) === 0) {
    let i = 0;
    for (const n of DEFAULT_NAV) {
      await sql`INSERT INTO gf_nav_items (label, href, position, builtin) VALUES (${n.label}, ${n.href}, ${i++}, TRUE)`;
    }
  }
  await runNavMigrations(sql);
  navReady = true;
}

/** Bổ sung mục mới vào menu đã có sẵn – mỗi bước chỉ chạy 1 lần (Admin gỡ đi thì không tự thêm lại). */
async function runNavMigrations(sql: Sql): Promise<void> {
  await sql`CREATE TABLE IF NOT EXISTS gf_nav_migrations (key TEXT PRIMARY KEY, ran_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`;
  const done = await sql`SELECT 1 FROM gf_nav_migrations WHERE key = 'add-ban-ca'`;
  if (done.length) return;
  const has = await sql`SELECT 1 FROM gf_nav_items WHERE href = '/ban-ca'`;
  if (!has.length) {
    const hu = await sql`SELECT position FROM gf_nav_items WHERE href = '/quay-hu' ORDER BY id LIMIT 1`;
    let pos: number;
    if (hu.length) {
      pos = Number(hu[0].position) + 1;
      await sql`UPDATE gf_nav_items SET position = position + 1 WHERE position >= ${pos}`;
    } else {
      const mx = await sql`SELECT COALESCE(MAX(position), -1)::int AS m FROM gf_nav_items`;
      pos = Number(mx[0]?.m ?? -1) + 1;
    }
    await sql`INSERT INTO gf_nav_items (label, href, position, builtin) VALUES ('Bắn Cá', '/ban-ca', ${pos}, TRUE)`;
  }
  await sql`INSERT INTO gf_nav_migrations (key) VALUES ('add-ban-ca') ON CONFLICT DO NOTHING`;
}

export function mapNav(r: Record<string, unknown>): NavItem {
  return {
    id: Number(r.id),
    label: String(r.label),
    href: String(r.href),
    position: Number(r.position),
    locked: Boolean(r.locked),
    hidden: Boolean(r.hidden),
    builtin: Boolean(r.builtin),
  };
}

export async function listNav(sql: Sql): Promise<NavItem[]> {
  await ensureNavTable(sql);
  const rows = await sql`SELECT * FROM gf_nav_items ORDER BY position ASC, id ASC`;
  return rows.map((r) => mapNav(r as Record<string, unknown>));
}

/** href hợp lệ: đường dẫn nội bộ "/..." hoặc liên kết https://... */
export function cleanHref(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (/^\/[A-Za-z0-9\-._~\/?#=&%]*$/.test(s) && s.length <= 200) return s;
  if (/^https:\/\/[^\s]{3,300}$/.test(s)) return s;
  return null;
}

/** Trang hiện tại có bị khóa không (khớp đúng hoặc là trang con của mục bị khóa). */
export function lockedFor(path: string, items: NavItem[]): NavItem | null {
  for (const it of items) {
    if (!it.locked || !it.href.startsWith("/") || it.href === "/") continue;
    if (path === it.href || path.startsWith(it.href + "/")) return it;
  }
  return null;
}
