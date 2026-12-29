import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb, logAdmin } from "@/lib/db";
import { cleanHref, ensureNavTable, listNav } from "@/lib/nav";


async function guard() {
  await connection();
  const session = await getCurrentSession();
  if (!session || (session.staffRole !== "super_admin" && session.staffRole !== "admin")) return { error: NextResponse.json({ message: "Chỉ Super Admin / Admin được quản lý menu." }, { status: 403 }) };
  const sql = await getDb();
  if (!sql) return { error: NextResponse.json({ message: "Chưa cấu hình cơ sở dữ liệu." }, { status: 500 }) };
  await ensureNavTable(sql);
  return { session, sql };
}

export async function GET() {
  const g = await guard();
  if ("error" in g) return g.error;
  return NextResponse.json({ items: await listNav(g.sql) });
}

// Thêm mục mới
export async function POST(request: Request) {
  const g = await guard();
  if ("error" in g) return g.error;
  const body = (await request.json().catch(() => ({}))) as { label?: unknown; href?: unknown };
  const label = typeof body.label === "string" ? body.label.trim().slice(0, 40) : "";
  const href = cleanHref(body.href);
  if (!label || !href) return NextResponse.json({ message: "Cần tên mục và đường dẫn hợp lệ (bắt đầu bằng / hoặc https://)." }, { status: 400 });
  const pos = await g.sql`SELECT COALESCE(MAX(position), -1) + 1 AS p FROM gf_nav_items`;
  await g.sql`INSERT INTO gf_nav_items (label, href, position) VALUES (${label}, ${href}, ${Number(pos[0].p)})`;
  await logAdmin(g.sql, g.session.username, `Thêm mục menu "${label}" (${href})`);
  return NextResponse.json({ items: await listNav(g.sql) });
}

// Sửa / khóa / ẩn / đổi thứ tự
export async function PATCH(request: Request) {
  const g = await guard();
  if ("error" in g) return g.error;
  const body = (await request.json().catch(() => ({}))) as { id?: unknown; label?: unknown; href?: unknown; locked?: unknown; hidden?: unknown; move?: unknown };
  const id = Number(body.id);
  const rows = await g.sql`SELECT * FROM gf_nav_items WHERE id = ${id}`;
  if (!rows.length) return NextResponse.json({ message: "Không tìm thấy mục." }, { status: 404 });
  const cur = rows[0];
  if (typeof body.label === "string" && body.label.trim()) await g.sql`UPDATE gf_nav_items SET label = ${body.label.trim().slice(0, 40)} WHERE id = ${id}`;
  if (body.href !== undefined) {
    const href = cleanHref(body.href);
    if (!href) return NextResponse.json({ message: "Đường dẫn không hợp lệ." }, { status: 400 });
    await g.sql`UPDATE gf_nav_items SET href = ${href} WHERE id = ${id}`;
  }
  if (typeof body.locked === "boolean") {
    await g.sql`UPDATE gf_nav_items SET locked = ${body.locked} WHERE id = ${id}`;
    await logAdmin(g.sql, g.session.username, `${body.locked ? "Khóa" : "Mở khóa"} mục menu "${cur.label}"`);
  }
  if (typeof body.hidden === "boolean") await g.sql`UPDATE gf_nav_items SET hidden = ${body.hidden} WHERE id = ${id}`;
  if (body.move === "up" || body.move === "down") {
    const all = await listNav(g.sql);
    const i = all.findIndex((x) => x.id === id);
    const j = body.move === "up" ? i - 1 : i + 1;
    if (i >= 0 && j >= 0 && j < all.length) {
      all.splice(j, 0, all.splice(i, 1)[0]);
      for (let k = 0; k < all.length; k++) await g.sql`UPDATE gf_nav_items SET position = ${k} WHERE id = ${all[k].id}`;
    }
  }
  return NextResponse.json({ items: await listNav(g.sql) });
}

// Gỡ mục
export async function DELETE(request: Request) {
  const g = await guard();
  if ("error" in g) return g.error;
  const id = Number(new URL(request.url).searchParams.get("id"));
  const rows = await g.sql`SELECT label FROM gf_nav_items WHERE id = ${id}`;
  if (!rows.length) return NextResponse.json({ message: "Không tìm thấy mục." }, { status: 404 });
  await g.sql`DELETE FROM gf_nav_items WHERE id = ${id}`;
  await logAdmin(g.sql, g.session.username, `Gỡ mục menu "${rows[0].label}"`);
  return NextResponse.json({ items: await listNav(g.sql) });
}
