import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  const response = NextResponse.json(
    session ? { user: { username: session.username, role: session.role } } : { user: null }
  );
  response.headers.set("Cache-Control", "no-store");
  return response;
}
