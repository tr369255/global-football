import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb, logAdmin } from "@/lib/db";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ message: "Bạn cần đăng nhập để đổi mật khẩu." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { currentPassword?: unknown; newPassword?: unknown };
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (!currentPassword || Buffer.byteLength(currentPassword, "utf8") > 72 || newPassword.length < 8 || Buffer.byteLength(newPassword, "utf8") > 72) {
    return NextResponse.json({ message: "Mật khẩu mới phải có ít nhất 8 ký tự và không vượt quá giới hạn cho phép." }, { status: 400 });
  }

  const sql = await getDb();
  if (!sql) {
    return NextResponse.json({ message: "Chưa cấu hình cơ sở dữ liệu." }, { status: 500 });
  }

  const rows = await sql`
    SELECT id, password_hash
    FROM gf_users
    WHERE username = ${session.username}
    LIMIT 1
  `;
  if (!rows.length) {
    return NextResponse.json({ message: "Không tìm thấy tài khoản." }, { status: 404 });
  }

  const valid = await bcrypt.compare(currentPassword, rows[0].password_hash as string);
  if (!valid) {
    return NextResponse.json({ message: "Mật khẩu hiện tại không chính xác." }, { status: 400 });
  }
  if (await bcrypt.compare(newPassword, rows[0].password_hash as string)) {
    return NextResponse.json({ message: "Mật khẩu mới phải khác mật khẩu hiện tại." }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await sql`
    UPDATE gf_users
    SET password_hash = ${passwordHash}, password_version = password_version + 1
    WHERE id = ${rows[0].id}
  `;
  if (session.staffRole) {
    await logAdmin(sql, session.username, "Đổi mật khẩu tài khoản quản trị");
  }
  return NextResponse.json({ message: "Đã đổi mật khẩu thành công. Vui lòng đăng nhập lại." });
}
