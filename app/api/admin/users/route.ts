import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb, logAdmin, logTx } from "@/lib/db";
import { isStaffRole, roleInfo } from "@/lib/roles";
import { getPoints } from "@/lib/predict-server";
import bcrypt from "bcryptjs";

// Cộng / trừ điểm ảo cho thành viên. Điểm ảo miễn phí – không nạp, không rút, không quy đổi ra tiền.
const MAX_ADJUST = 1_000_000_000;

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.staffRole !== "super_admin") {
    return NextResponse.json({ message: "Chỉ Super Admin được phân quyền." }, { status: 403 });
  }
  const body = (await request.json().catch(() => ({}))) as { id?: unknown; role?: unknown };
  const id = Number(body.id);
  const role = body.role === "" || body.role === null ? null : body.role;
  if (!Number.isInteger(id) || (role !== null && !isStaffRole(role))) {
    return NextResponse.json({ message: "Dữ liệu không hợp lệ." }, { status: 400 });
  }
  const sql = await getDb();
  if (!sql) return NextResponse.json({ message: "Chưa cấu hình cơ sở dữ liệu." }, { status: 500 });
  const rows = await sql`SELECT username FROM gf_users WHERE id = ${id} LIMIT 1`;
  if (rows.length === 0) return NextResponse.json({ message: "Không tìm thấy thành viên." }, { status: 404 });
  const username = rows[0].username as string;
  if (username === "GLOBAL") {
    return NextResponse.json({ message: "Tài khoản GLOBAL luôn là Super Admin." }, { status: 400 });
  }
  await sql`UPDATE gf_users SET staff_role = ${role} WHERE id = ${id}`;
  await logAdmin(sql, session.username, `Đổi vai trò của ${username} thành ${role && isStaffRole(role) ? roleInfo(role).name : "Thành viên"}`);
  return NextResponse.json({ message: "Đã cập nhật vai trò. Thành viên cần đăng nhập lại để áp dụng." });
}

export async function PUT(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.staffRole !== "super_admin") {
    return NextResponse.json({ message: "Chỉ Super Admin được đặt lại mật khẩu." }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { id?: unknown; password?: unknown };
  const id = Number(body.id);
  const password = typeof body.password === "string" ? body.password : "";
  if (!Number.isInteger(id)) {
    return NextResponse.json({ message: "Dữ liệu không hợp lệ." }, { status: 400 });
  }
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return NextResponse.json({ message: "Mật khẩu phải có ít nhất 8 ký tự và không vượt quá giới hạn cho phép." }, { status: 400 });
  }

  const sql = await getDb();
  if (!sql) return NextResponse.json({ message: "Chưa cấu hình cơ sở dữ liệu." }, { status: 500 });
  const rows = await sql`SELECT username FROM gf_users WHERE id = ${id} LIMIT 1`;
  if (!rows.length) return NextResponse.json({ message: "Không tìm thấy thành viên." }, { status: 404 });

  const username = rows[0].username as string;
  if (username === "GLOBAL" && session.username !== "GLOBAL") {
    return NextResponse.json({ message: "Không thể đặt lại mật khẩu tài khoản GLOBAL." }, { status: 403 });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await sql`UPDATE gf_users SET password_hash = ${passwordHash}, password_version = password_version + 1 WHERE id = ${id}`;
  await logAdmin(sql, session.username, `Đặt lại mật khẩu cho ${username}`);
  return NextResponse.json({ message: `Đã đặt lại mật khẩu cho @${username}.` });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || (session.staffRole !== "super_admin" && session.staffRole !== "admin")) {
    return NextResponse.json({ message: "Chỉ Super Admin hoặc Admin được cộng điểm." }, { status: 403 });
  }
  const body = (await request.json().catch(() => ({}))) as { username?: unknown; amount?: unknown; resetAll?: unknown };
  if (body.resetAll === true) {
    if (session.staffRole !== "super_admin") return NextResponse.json({ message: "Chỉ Super Admin được đặt lại điểm." }, { status: 403 });
    const db = await getDb();
    if (!db) return NextResponse.json({ message: "Chưa cấu hình cơ sở dữ liệu." }, { status: 500 });
    const old = await db`SELECT username, points FROM gf_predict_points WHERE points <> 0`;
    const r = await db`UPDATE gf_predict_points SET points = 0 WHERE points <> 0 RETURNING username`;
    for (const o of old) await logTx(db, { username: o.username as string, amount: -Number(o.points), balance: 0, kind: "reset", note: "Đưa tất cả điểm về 0", actor: session.username });
    await logAdmin(db, session.username, `Đặt lại điểm ảo của tất cả thành viên về 0 (${r.length} tài khoản)`);
    return NextResponse.json({ message: `Đã đưa ${r.length} tài khoản về 0 điểm` });
  }
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const amount = Math.trunc(Number(body.amount));
  if (!username || !Number.isFinite(amount) || amount === 0 || Math.abs(amount) > MAX_ADJUST) {
    return NextResponse.json({ message: "Số điểm không hợp lệ." }, { status: 400 });
  }
  const sql = await getDb();
  if (!sql) return NextResponse.json({ message: "Chưa cấu hình cơ sở dữ liệu." }, { status: 500 });
  const exists = await sql`SELECT 1 FROM gf_users WHERE username = ${username} LIMIT 1`;
  if (!exists.length) return NextResponse.json({ message: "Không tìm thấy thành viên." }, { status: 404 });

  await getPoints(sql, username); // tạo ví điểm nếu chưa có
  const r = await sql`UPDATE gf_predict_points SET points = GREATEST(0, points + ${amount}) WHERE username = ${username} RETURNING points`;
  const points = Number(r[0].points);
  await logTx(sql, { username, amount, balance: points, kind: amount > 0 ? "admin_add" : "admin_sub", note: amount > 0 ? "Admin cộng điểm" : "Admin trừ điểm", actor: session.username });
  await logAdmin(sql, session.username, `${amount > 0 ? "Cộng" : "Trừ"} ${Math.abs(amount).toLocaleString("vi-VN")} điểm ảo cho ${username} (còn ${points.toLocaleString("vi-VN")})`);
  return NextResponse.json({ message: amount > 0 ? "Đã cộng điểm" : "Đã trừ điểm", points });
}
