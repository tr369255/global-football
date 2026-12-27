import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { visitorId?: unknown; newVisit?: unknown };
    const visitorId = typeof body.visitorId === "string" && /^[a-zA-Z0-9-]{8,64}$/.test(body.visitorId) ? body.visitorId : null;
    const sql = await getDb();
    if (!sql || !visitorId) return NextResponse.json({ ok: false });
    const session = await getCurrentSession();
    const username = session?.username ?? null;
    await sql`
      INSERT INTO gf_presence (visitor_id, username, last_seen) VALUES (${visitorId}, ${username}, NOW())
      ON CONFLICT (visitor_id) DO UPDATE SET last_seen = NOW(), username = EXCLUDED.username
    `;
    if (body.newVisit === true) {
      await sql`
        INSERT INTO gf_visits (day, visits) VALUES ((NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, 1)
        ON CONFLICT (day) DO UPDATE SET visits = gf_visits.visits + 1
      `;
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false });
  }
}
