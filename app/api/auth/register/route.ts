
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import { ensureUsersTable } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    if (!process.env.DATABASE_URL) {
      return NextResponse.json(
        { message: "Chưa cấu hình kết nối cơ sở dữ liệu." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";
    const username =
      typeof body.username === "string" ? body.username.trim() : "";
    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";
    const password =
      typeof body.password === "string" ? body.password : "";

    if (fullName.length < 2 || fullName.length > 100) {
      return NextResponse.json(
        { message: "Họ tên phải có từ 2 đến 100 ký tự." },
        { status: 400 }
      );
    }

    if (!/^[a-zA-Z0-9_]{4,20}$/.test(username)) {
      return NextResponse.json(
        { message: "Tên đăng nhập phải có 4–20 ký tự, chỉ gồm chữ, số và dấu gạch dưới." },
        { status: 400 }
      );
    }

    // Tên dành riêng cho Super Admin hệ thống: không cho đăng ký mới (mọi kiểu chữ hoa/thường).
    if (/^global$/i.test(username)) {
      return NextResponse.json(
        { message: "Tên đăng nhập này không được phép sử dụng." },
        { status: 400 }
      );
    }

    if (!/^\+?[0-9\s-]{8,20}$/.test(phone)) {
      return NextResponse.json(
        { message: "Số điện thoại không hợp lệ." },
        { status: 400 }
      );
    }

    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return NextResponse.json(
        { message: "Mật khẩu phải có ít nhất 8 ký tự và không vượt quá giới hạn cho phép." },
        { status: 400 }
      );
    }

    const sql = neon(process.env.DATABASE_URL);
    await ensureUsersTable(sql);
    const passwordHash = await bcrypt.hash(password, 12);

    const users = await sql`
      INSERT INTO gf_users (
        full_name,
        username,
        phone,
        password_hash
      )
      VALUES (
        ${fullName},
        ${username},
        ${phone},
        ${passwordHash}
      )
      RETURNING
        id,
        full_name,
        username,
        phone,
        phone_verified,
        created_at
    `;

    return NextResponse.json(
      {
        message: "Đăng ký tài khoản thành công.",
        user: users[0],
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const dbError = error as {
      code?: string;
      constraint?: string;
    };

    if (dbError.code === "23505") {
      const message =
        dbError.constraint === "gf_users_phone_unique"
          ? "Số điện thoại này đã được đăng ký."
          : "Tên đăng nhập hoặc số điện thoại đã tồn tại.";

      return NextResponse.json({ message }, { status: 409 });
    }

    return NextResponse.json(
      { message: "Đã xảy ra lỗi khi đăng ký. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
