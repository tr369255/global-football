import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb, logAdmin, logTx } from "@/lib/db";
import { DEFAULT_CFG, getState, setState } from "@/lib/predict-server";
import { can } from "@/lib/roles";
import { initialMatches, type LeagueInfo, type PMatch } from "@/lib/predict-data";
import { sanitizeLeague, sanitizeMatch } from "@/lib/match-validate";

const MAX_MATCHES = 500;
async function loadMatches(sql: NonNullable<Awaited<ReturnType<typeof getDb>>>) {
  return (await getState<PMatch[] | null>(sql, "matches", null)) ?? initialMatches;
}

type Body = { action?: string; id?: string; data?: Record<string, unknown>; match?: unknown; league?: unknown; code?: string; status?: string; config?: { maxStake?: number; open?: boolean } };

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session?.staffRole) return NextResponse.json({ error: "Không có quyền." }, { status: 403 });
  const sql = await getDb();
  if (!sql) return NextResponse.json({ error: "Chưa cấu hình cơ sở dữ liệu." }, { status: 500 });
  const b = (await request.json().catch(() => ({}))) as Body;

  // Phân quyền phía máy chủ: kèo/trận cần quyền "football"; phiếu và cấu hình cần quyền "members".
  const footballActions = ["odds", "lock", "match_save", "match_delete", "matches_reset", "league_add"];
  const need = footballActions.includes(b.action ?? "") ? "football" : "members";
  if (!can(session.staffRole, need)) return NextResponse.json({ error: "Vai trò của bạn không có quyền thao tác này." }, { status: 403 });

  if (b.action === "match_save") {
    const m = sanitizeMatch(b.match);
    if (!m) return NextResponse.json({ error: "Dữ liệu trận không hợp lệ (cần đội nhà, đội khách, giải đấu)." }, { status: 400 });
    const list = await loadMatches(sql);
    const i = list.findIndex((x) => x.id === m.id);
    if (i < 0 && list.length >= MAX_MATCHES) return NextResponse.json({ error: "Đã đạt tối đa số trận." }, { status: 400 });
    const next = i >= 0 ? list.map((x) => (x.id === m.id ? m : x)) : [m, ...list];
    await setState(sql, "matches", next);
    // Bỏ tỷ lệ ghi đè cũ của trận này để giá trị vừa lưu được áp dụng.
    const ov = await getState<Record<string, Record<string, unknown>>>(sql, "overrides", {});
    if (ov[m.id]) { delete ov[m.id]; await setState(sql, "overrides", ov); }
    // Giải mới do Admin tự gõ được ghi lại để chọn lần sau.
    const leagues = await getState<LeagueInfo[]>(sql, "leagues", []);
    if (m.leagueKey.startsWith("x-") && !leagues.some((l) => l.key === m.leagueKey)) {
      await setState(sql, "leagues", [...leagues, { key: m.leagueKey, label: m.league, name: m.league.toUpperCase(), group: "Khác" }]);
    }
    await logAdmin(sql, session.username, `${i >= 0 ? "Sửa" : "Thêm"} trận ${m.home} vs ${m.away} (${m.league}) ${m.score[0]}-${m.score[1]}`);
    return NextResponse.json({ ok: true, match: m });
  }
  if (b.action === "match_delete" && b.id) {
    const list = await loadMatches(sql);
    const m = list.find((x) => x.id === b.id);
    if (!m) return NextResponse.json({ error: "Không tìm thấy trận." }, { status: 404 });
    await setState(sql, "matches", list.filter((x) => x.id !== b.id));
    await logAdmin(sql, session.username, `Xóa trận ${m.home} vs ${m.away} (${m.league})`);
    return NextResponse.json({ ok: true });
  }
  if (b.action === "matches_reset") {
    if (session.staffRole !== "super_admin") return NextResponse.json({ error: "Chỉ Super Admin được khôi phục dữ liệu mẫu." }, { status: 403 });
    await setState(sql, "matches", initialMatches);
    await setState(sql, "overrides", {});
    await logAdmin(sql, session.username, "Khôi phục danh sách trận mẫu");
    return NextResponse.json({ ok: true });
  }
  if (b.action === "league_add") {
    const l = sanitizeLeague(b.league);
    if (!l) return NextResponse.json({ error: "Tên giải không hợp lệ." }, { status: 400 });
    const leagues = await getState<LeagueInfo[]>(sql, "leagues", []);
    if (!leagues.some((x) => x.key === l.key)) await setState(sql, "leagues", [...leagues, l]);
    await logAdmin(sql, session.username, `Thêm giải đấu ${l.label}`);
    return NextResponse.json({ ok: true, league: l });
  }

  if ((b.action === "odds" || b.action === "lock") && b.id) {
    const ov = await getState<Record<string, Record<string, unknown>>>(sql, "overrides", {});
    const cur = ov[b.id] ?? {};
    ov[b.id] = b.action === "lock" ? { ...cur, locked: cur.locked ? null : "Khóa khẩn cấp" } : { ...cur, ...b.data };
    await setState(sql, "overrides", ov);
    await logAdmin(sql, session.username, b.action === "lock" ? `${ov[b.id].locked ? "Khóa" : "Mở"} kèo trận ${b.id}` : `Sửa tỷ lệ trận ${b.id}`);
    return NextResponse.json({ ok: true });
  }
  if (b.action === "ticket" && b.code && (b.status === "paid" || b.status === "cancelled")) {
    const r = await sql`UPDATE gf_predict_tickets SET status = ${b.status} WHERE code = ${b.code} AND status = 'running' RETURNING username, stake, payout`;
    if (!r.length) return NextResponse.json({ error: "Phiếu không còn ở trạng thái đang chạy." }, { status: 400 });
    const add = b.status === "paid" ? Number(r[0].payout) : Number(r[0].stake);
    const bal = await sql`UPDATE gf_predict_points SET points = points + ${add} WHERE username = ${r[0].username as string} RETURNING points`;
    await logTx(sql, { username: r[0].username as string, amount: add, balance: bal.length ? Number(bal[0].points) : null, kind: b.status === "paid" ? "payout" : "refund", note: `${b.status === "paid" ? "Trả thưởng" : "Hoàn điểm hủy"} phiếu ${b.code}`, actor: session.username });
    await logAdmin(sql, session.username, `${b.status === "paid" ? "Trả thưởng" : "Hủy"} phiếu ${b.code}`);
    return NextResponse.json({ ok: true });
  }
  if (b.action === "config" && b.config) {
    const c = { maxStake: Math.max(1, Math.floor(Number(b.config.maxStake) || DEFAULT_CFG.maxStake)), open: !!b.config.open };
    await setState(sql, "config", c);
    await logAdmin(sql, session.username, `Cập nhật cấu hình dự đoán (tối đa ${c.maxStake}, ${c.open ? "bật" : "tắt"})`);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
}
