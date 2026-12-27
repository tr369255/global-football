import { NextResponse, connection } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { DEFAULT_CFG, getPoints, getState, rowToTicket } from "@/lib/predict-server";

export async function GET(request: Request) {
  await connection();
  const sql = await getDb();
  if (!sql) return NextResponse.json({ overrides: {}, config: DEFAULT_CFG, me: null, tickets: [] });
  const session = await getCurrentSession();
  const all = new URL(request.url).searchParams.get("all") === "1" && !!session?.staffRole;
  const [overrides, config] = await Promise.all([getState(sql, "overrides", {}), getState(sql, "config", DEFAULT_CFG)]);
  let me = null;
  let tickets: ReturnType<typeof rowToTicket>[] = [];
  if (session) {
    me = { username: session.username, points: await getPoints(sql, session.username) };
    const rows = all
      ? await sql`SELECT * FROM gf_predict_tickets ORDER BY created_at DESC LIMIT 200`
      : await sql`SELECT * FROM gf_predict_tickets WHERE username = ${session.username} ORDER BY created_at DESC LIMIT 50`;
    tickets = rows.map(rowToTicket);
  }
  const res = NextResponse.json({ overrides, config: { ...DEFAULT_CFG, ...config }, me, tickets });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
