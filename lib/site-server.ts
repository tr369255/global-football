import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import type { Sql } from "@/lib/db";
import { getDb } from "@/lib/db";
import { defaultConfig, normalizeConfig, type SiteConfig } from "@/lib/site-config";
import { ensureNavTable, listNav, type NavItem } from "@/lib/nav";

/**
 * Lưu cấu hình giao diện trong bảng gf_predict_state (key/value JSONB) – tự tạo, không cần migration tay.
 *   key "site_cms"          : cấu hình hiện tại
 *   key "site_cms_history"  : tối đa HISTORY_MAX phiên bản trước (kèm ảnh chụp menu) để hoàn tác
 */
const KEY = "site_cms";
const HISTORY_KEY = "site_cms_history";
export const HISTORY_MAX = 10;
export const SITE_TAG = "gf-site-config";

export interface NavSnapshotItem { label: string; href: string; position: number; locked: boolean; hidden: boolean; builtin: boolean; icon: string; newTab: boolean }
export interface HistoryEntry { id: string; at: string; actor: string; note: string; config: SiteConfig; nav: NavSnapshotItem[] }

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, rej) => { t = setTimeout(() => rej(new Error("timeout")), ms); });
  try { return await Promise.race([p, timeout]); } finally { if (t) clearTimeout(t); }
}

export async function readSiteConfig(sql: Sql): Promise<SiteConfig> {
  const rows = await sql`SELECT data FROM gf_predict_state WHERE key = ${KEY}`;
  return rows.length ? normalizeConfig(rows[0].data) : defaultConfig();
}

/** Cấu hình công khai, có bộ nhớ đệm (cập nhật ngay khi Admin lưu; tối đa ~1 phút giữa các máy chủ). Lỗi CSDL → mặc định an toàn. */
export async function getSiteConfig(): Promise<SiteConfig> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("minutes");
  try {
    if (!process.env.DATABASE_URL) return defaultConfig();
    return await withTimeout((async () => { const sql = await getDb(); return sql ? readSiteConfig(sql) : defaultConfig(); })(), 5000);
  } catch {
    return defaultConfig();
  }
}

export function bustSiteCache() {
  try { revalidateTag(SITE_TAG, { expire: 0 }); } catch { /* ngoài ngữ cảnh request */ }
}

export async function readHistory(sql: Sql): Promise<HistoryEntry[]> {
  const rows = await sql`SELECT data FROM gf_predict_state WHERE key = ${HISTORY_KEY}`;
  const list = rows.length && Array.isArray(rows[0].data) ? (rows[0].data as HistoryEntry[]) : [];
  return list.filter((h) => h && typeof h.id === "string");
}

const toSnap = (n: NavItem): NavSnapshotItem => ({ label: n.label, href: n.href, position: n.position, locked: n.locked, hidden: n.hidden, builtin: n.builtin, icon: n.icon, newTab: n.newTab });

/**
 * Chụp lại trạng thái hiện tại (cấu hình + menu) vào lịch sử TRƯỚC khi thay đổi.
 * Gộp các lần lưu liên tiếp của cùng một người cho cùng một mục trong 2 phút (tránh tràn lịch sử).
 */
export async function snapshot(sql: Sql, actor: string, note: string): Promise<void> {
  const [cur, nav, hist] = await Promise.all([readSiteConfig(sql), listNav(sql), readHistory(sql)]);
  const last = hist[0];
  if (last && last.actor === actor && last.note === note && Date.now() - Date.parse(last.at) < 120_000) return;
  const entry: HistoryEntry = { id: `v${Date.now().toString(36)}`, at: new Date().toISOString(), actor, note, config: cur, nav: nav.map(toSnap) };
  const next = [entry, ...hist].slice(0, HISTORY_MAX);
  await sql`INSERT INTO gf_predict_state (key, data) VALUES (${HISTORY_KEY}, ${JSON.stringify(next)}::jsonb)
            ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data`;
}

export async function writeSiteConfig(sql: Sql, cfg: SiteConfig, actor: string): Promise<SiteConfig> {
  const clean = normalizeConfig({ ...cfg, updatedAt: new Date().toISOString(), updatedBy: actor });
  await sql`INSERT INTO gf_predict_state (key, data) VALUES (${KEY}, ${JSON.stringify(clean)}::jsonb)
            ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data`;
  bustSiteCache();
  return clean;
}

/** Thay toàn bộ menu bằng danh sách đã kiểm tra (dùng khi nhập file / khôi phục). */
export async function replaceNav(sql: Sql, items: NavSnapshotItem[]): Promise<void> {
  await ensureNavTable(sql);
  await sql`DELETE FROM gf_nav_items`;
  let i = 0;
  for (const n of items) {
    await sql`INSERT INTO gf_nav_items (label, href, position, locked, hidden, builtin, icon, new_tab)
              VALUES (${n.label}, ${n.href}, ${i++}, ${n.locked}, ${n.hidden}, ${n.builtin}, ${n.icon}, ${n.newTab})`;
  }
}
