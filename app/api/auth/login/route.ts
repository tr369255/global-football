
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import { ensureUsersTable, logAdmin } from "@/lib/db";
import { effectiveRole } from "@/lib/roles";
import { createHmac } from "crypto";

export async function POST(request: NextRequest) {
  try {
    const databaseUrl = process.env.DATABASE_URL;
    const sessionSecret = process.env.SESSION_SECRET;

    if (!databaseUrl || !sessionSecret || sessionSecret.length < 32) {
      return NextResponse.json(
        { message: "Máy chủ chưa được cấu hình xác thực." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const username =
      typeof body.username === "string" ? body.username.trim() : "";
    const password =
      typeof body.password === "string" ? body.password : "";

    if (
      !/^[a-zA-Z0-9_]{4,20}$/.test(username) ||
      !password ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return NextResponse.json(
        { message: "Tên đăng nhập hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    const sql = neon(databaseUrl);
    await ensureUsersTable(sql);

    const users = await sql`
      SELECT id, full_name, username, password_hash, staff_role, password_version
      FROM gf_users
      WHERE username = ${username}
      LIMIT 1
    `;

    if (users.length === 0) {
      return NextResponse.json(
        { message: "Tên đăng nhập hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    const user = users[0];

    const passwordValid = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordValid) {
      return NextResponse.json(
        { message: "Tên đăng nhập hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    const staffRole = effectiveRole(user.username, user.staff_role);
    const role = staffRole ? "admin" : "user";

    await sql`UPDATE gf_users SET last_login = NOW() WHERE id = ${user.id}`;
    if (staffRole) await logAdmin(sql, user.username, "Đăng nhập khu vực quản trị");

    const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7;

    const payload = Buffer.from(
      JSON.stringify({
        id: user.id,
        username: user.username,
        role,
        staffRole,
        exp: expiresAt,
        passwordVersion: Number(user.password_version),
      })
    ).toString("base64url");

    const signature = createHmac("sha256", sessionSecret)
      .update(payload)
      .digest("base64url");

    const response = NextResponse.json(
      {
        message: "Đăng nhập thành công.",
        user: {
          id: user.id,
          fullName: user.full_name,
          username: user.username,
          role,
          staffRole,
        },
      },
      { status: 200 }
    );

    response.cookies.set("gf_session", `${payload}.${signature}`, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    response.headers.set("Cache-Control", "no-store");

    return response;
  } catch {
    return NextResponse.json(
      { message: "Không thể đăng nhập. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
