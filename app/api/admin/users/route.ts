import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb, logAdmin } from "@/lib/db";
import { isStaffRole, roleInfo } from "@/lib/roles";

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
