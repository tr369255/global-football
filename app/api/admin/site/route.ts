import { NextResponse, connection } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb, logAdmin, type Sql } from "@/lib/db";
import { DEFAULT_NAV, ensureNavTable, listNav, normalizeNavList } from "@/lib/nav";
import {
  cleanPagePath, defaultConfig, HOME_DEFAULT_BLOCKS, normalizeBlocks, normalizeConfig, normalizeCustomPages, normalizePages, normalizeSettings, type SiteConfig,
} from "@/lib/site-config";
import { allSitePages } from "@/lib/site-registry";
import { readHistory, readSiteConfig, replaceNav, snapshot, writeSiteConfig } from "@/lib/site-server";
import { can, type StaffRole } from "@/lib/roles";

const EXPORT_KIND = "global-football-site";

// Quyền theo vai trò (lib/roles.ts): "appearance" = Super Admin/Admin; "blocks" = thêm Editor.
const isAdmin = (r: StaffRole | null | undefined) => can(r, "appearance");
const canBlocks = (r: StaffRole | null | undefined) => can(r, "blocks");
const err = (message: string, status = 400) => NextResponse.json({ message }, { status });

async function guard() {
  await connection();
  const session = await getCurrentSession();
  if (!session || !session.staffRole) return { error: err("Bạn cần đăng nhập tài khoản quản trị.", 401) };
  const sql = await getDb();
  if (!sql) return { error: err("Chưa cấu hình cơ sở dữ liệu (DATABASE_URL).", 500) };
  await ensureNavTable(sql);
  return { session: session as typeof session & { staffRole: StaffRole }, sql };
}

async function state(sql: Sql, role: StaffRole) {
  const [config, nav, history] = await Promise.all([readSiteConfig(sql), listNav(sql), readHistory(sql)]);
  return {
    config, nav,
    history: history.map((h) => ({ id: h.id, at: h.at, actor: h.actor, note: h.note })),
    registry: allSitePages(),
    perms: { settings: isAdmin(role), blocks: canBlocks(role) },
  };
}

/** Đường dẫn trang nhận khối: trang chủ, trang có hỗ trợ khối trong registry, hoặc trang tự tạo /p/<slug>. */
function blockPathAllowed(path: string, cfg: SiteConfig): boolean {
  if (path === "/") return true;
  if (allSitePages().some((p) => p.path === path && p.blocks)) return true;
  const m = /^\/p\/([a-z0-9-]+)$/.exec(path);
  return !!m && cfg.customPages.some((c) => c.slug === m[1]);
}

export async function GET(request: Request) {
  const g = await guard();
  if ("error" in g) return g.error;
  const url = new URL(request.url);
  if (url.searchParams.get("export") === "1") {
    if (!isAdmin(g.session.staffRole)) return err("Chỉ Super Admin / Admin được xuất cấu hình.", 403);
    const [config, nav] = await Promise.all([readSiteConfig(g.sql), listNav(g.sql)]);
    const payload = { kind: EXPORT_KIND, version: 1, exportedAt: new Date().toISOString(), config, nav: nav.map(({ id: _id, ...n }) => { void _id; return n; }) };
    await logAdmin(g.sql, g.session.username, "Xuất file cấu hình giao diện");
    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="giao-dien-${new Date().toISOString().slice(0, 10)}.json"`, "Cache-Control": "no-store" },
    });
  }
  return NextResponse.json(await state(g.sql, g.session.staffRole), { headers: { "Cache-Control": "no-store" } });
}

const SECTION_NOTE: Record<string, string> = { settings: "Cài đặt chung", pages: "Trang & module", blocks: "Khối nội dung" };

// Lưu một phần: settings | pages | blocks
export async function PUT(request: Request) {
  const g = await guard();
  if ("error" in g) return g.error;
  const body = (await request.json().catch(() => ({}))) as { section?: unknown; data?: unknown; path?: unknown };
  const role = g.session.staffRole;
  const section = String(body.section);
  const cfg = await readSiteConfig(g.sql);

  if (section === "settings") {
    if (!isAdmin(role)) return err("Chỉ Super Admin / Admin được sửa cài đặt chung.", 403);
    cfg.settings = normalizeSettings(body.data);
  } else if (section === "pages") {
    if (!isAdmin(role)) return err("Chỉ Super Admin / Admin được bật/tắt trang.", 403);
    const d = (body.data && typeof body.data === "object" ? body.data : {}) as { pages?: unknown; customPages?: unknown };
    const before = new Set(cfg.customPages.map((c) => c.slug));
    cfg.pages = normalizePages(d.pages);
    cfg.customPages = normalizeCustomPages(d.customPages);
    const now = new Set(cfg.customPages.map((c) => c.slug));
    for (const s of before) if (!now.has(s)) delete cfg.blocks[`/p/${s}`];
    for (const s of now) if (!cfg.blocks[`/p/${s}`]) cfg.blocks[`/p/${s}`] = [];
  } else if (section === "blocks") {
    if (!canBlocks(role)) return err("Bạn không có quyền sửa khối nội dung.", 403);
    const path = cleanPagePath(body.path);
    if (!path || !blockPathAllowed(path, cfg)) return err("Trang này không hỗ trợ khối nội dung.");
    if (!Array.isArray(body.data)) return err("Dữ liệu khối không hợp lệ.");
    cfg.blocks[path] = normalizeBlocks(body.data);
  } else {
    return err("Mục lưu không hợp lệ.");
  }

  await snapshot(g.sql, g.session.username, SECTION_NOTE[section]);
  await writeSiteConfig(g.sql, cfg, g.session.username);
  await logAdmin(g.sql, g.session.username, `Giao diện: lưu ${SECTION_NOTE[section]}${section === "blocks" ? ` (${String(body.path)})` : ""}`);
  return NextResponse.json({ ...(await state(g.sql, role)), message: "Đã lưu." });
}

// Thao tác: import | reset | restore
export async function POST(request: Request) {
  const g = await guard();
  if ("error" in g) return g.error;
  const role = g.session.staffRole;
  if (!isAdmin(role)) return err("Chỉ Super Admin / Admin được nhập file, khôi phục hoặc đặt lại.", 403);
  const body = (await request.json().catch(() => ({}))) as { action?: unknown; data?: unknown; scope?: unknown; id?: unknown };
  const actor = g.session.username;

  if (body.action === "import") {
    const d = (body.data && typeof body.data === "object" ? body.data : {}) as { kind?: unknown; config?: unknown; nav?: unknown };
    if (d.kind !== EXPORT_KIND || !d.config || typeof d.config !== "object") return err("File không đúng định dạng cấu hình GLOBAL FOOTBALL.");
    const cfg = normalizeConfig(d.config);
    const nav = normalizeNavList(d.nav);
    await snapshot(g.sql, actor, "Trước khi nhập file");
    await writeSiteConfig(g.sql, cfg, actor);
    if (nav.length) await replaceNav(g.sql, nav);
    await logAdmin(g.sql, actor, `Giao diện: nhập file cấu hình${nav.length ? ` (kèm ${nav.length} mục menu)` : ""}`);
    return NextResponse.json({ ...(await state(g.sql, role)), message: "Đã nhập cấu hình." });
  }

  if (body.action === "reset") {
    const scope = String(body.scope || "all");
    if (!["all", "settings", "blocks", "pages", "menu"].includes(scope)) return err("Phạm vi không hợp lệ.");
    const cfg = await readSiteConfig(g.sql);
    const def = defaultConfig();
    await snapshot(g.sql, actor, "Trước khi khôi phục mặc định");
    if (scope === "all") { await writeSiteConfig(g.sql, def, actor); }
    else if (scope === "settings") { cfg.settings = def.settings; await writeSiteConfig(g.sql, cfg, actor); }
    else if (scope === "blocks") { const keep: SiteConfig["blocks"] = {}; for (const c of cfg.customPages) keep[`/p/${c.slug}`] = []; cfg.blocks = { ...keep, "/": JSON.parse(JSON.stringify(HOME_DEFAULT_BLOCKS)) }; await writeSiteConfig(g.sql, cfg, actor); }
    else if (scope === "pages") { cfg.pages = {}; await writeSiteConfig(g.sql, cfg, actor); }
    if (scope === "all" || scope === "menu") await replaceNav(g.sql, DEFAULT_NAV.map((n, i) => ({ ...n, position: i, locked: false, hidden: false, builtin: true, icon: "", newTab: false })));
    await logAdmin(g.sql, actor, `Giao diện: khôi phục mặc định (${scope})`);
    return NextResponse.json({ ...(await state(g.sql, role)), message: "Đã khôi phục mặc định." });
  }

  if (body.action === "restore") {
    const hist = await readHistory(g.sql);
    const entry = hist.find((h) => h.id === body.id);
    if (!entry) return err("Không tìm thấy phiên bản.", 404);
    await snapshot(g.sql, actor, "Trước khi hoàn tác");
    await writeSiteConfig(g.sql, normalizeConfig(entry.config), actor);
    const nav = normalizeNavList(entry.nav);
    if (nav.length) await replaceNav(g.sql, nav);
    await logAdmin(g.sql, actor, `Giao diện: khôi phục phiên bản ${new Date(entry.at).toLocaleString("vi-VN")}`);
    return NextResponse.json({ ...(await state(g.sql, role)), message: "Đã khôi phục phiên bản đã chọn." });
  }

  return err("Thao tác không hợp lệ.");
}
