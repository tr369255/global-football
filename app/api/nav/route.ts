import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getDb } from "@/lib/db";
import { FALLBACK_NAV, listNav } from "@/lib/nav";


// Menu công khai: các mục không bị ẩn (mục bị khóa vẫn trả về để hiển thị biểu tượng khóa).
export async function GET() {
  await connection();
  const sql = await getDb();
  if (!sql) return NextResponse.json({ items: FALLBACK_NAV });
  try {
    const items = (await listNav(sql)).filter((i) => !i.hidden);
    return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ items: FALLBACK_NAV });
  }
}
