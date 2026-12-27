import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ message: "Đã đăng xuất." });
  response.cookies.set("gf_session", "", { httpOnly: true, path: "/", maxAge: 0 });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
