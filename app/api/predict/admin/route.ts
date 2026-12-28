import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb, logAdmin, logTx } from "@/lib/db";
import { DEFAULT_CFG, getState, loadLeagues, loadMatches, setState } from "@/lib/predict-server";
import { can } from "@/lib/roles";
import { initialMatches, LEAGUES, type LeagueInfo, type PMatch } from "@/lib/predict-data";
import { sanitizeLeague, sanitizeMatch } from "@/lib/match-validate";
import { generateExtras, liveMinute } from "@/lib/predict-data";
import { findMatch, settleMatch, updateMatch } from "@/lib/match-store";

const MAX_MATCHES = 1000;
const MAX_LEAGUES = 200;

type Body = {
  action?: string; id?: string; ids?: unknown; data?: Record<string, unknown>; match?: unknown; league?: unknown; key?: string;
  backup?: { matches?: unknown; leagues?: unknown }; code?: string; status?: string; config?: { maxStake?: number; open?: boolean };
  locked?: boolean; reason?: string; final?: { score?: unknown; corners?: unknown; yellow?: unknown; ht?: unknown };
};

// ===== Sửa nhanh trên bảng Admin (inline) =====
const fnum = (x: unknown, d = 0) => (Number.isFinite(Number(x)) ? Number(x) : d);
const fodd = (x: unknown) => Math.min(1000, Math.max(1.01, Math.round(fnum(x, 1.01) * 100) / 100));
const fline = (x: unknown) => Math.max(-10, Math.min(20, Math.round(fnum(x) * 4) / 4));
const fpair = (x: unknown): [number, number] | null => (Array.isArray(x) && x.length === 2 ? [Math.max(0, Math.min(99, Math.floor(fnum(x[0])))), Math.max(0, Math.min(99, Math.floor(fnum(x[1]))))] : null);
const fstr = (x: unknown, n = 60) => String(x ?? "").trim().slice(0, n);

/** Chỉ nhận các trường được phép sửa trực tiếp, đã làm sạch. */
function quickPatch(d: Record<string, unknown>, cur: PMatch): Partial<PMatch> {
  const p: Partial<PMatch> = {};
  if (d.odds && typeof d.odds === "object") { const o = d.odds as Record<string, unknown>; p.odds = { home: fodd(o.home ?? cur.odds.home), draw: fodd(o.draw ?? cur.odds.draw), away: fodd(o.away ?? cur.odds.away) }; }
  if (d.hdp && typeof d.hdp === "object") { const o = d.hdp as Record<string, unknown>; p.hdp = { line: fline(o.line ?? cur.hdp.line), home: fodd(o.home ?? cur.hdp.home), away: fodd(o.away ?? cur.hdp.away) }; }
  if (d.ou && typeof d.ou === "object") { const o = d.ou as Record<string, unknown>; p.ou = { line: fline(o.line ?? cur.ou.line), over: fodd(o.over ?? cur.ou.over), under: fodd(o.under ?? cur.ou.under) }; }
  for (const k of ["score", "corners", "yellow", "ht"] as const) { const v = fpair(d[k]); if (v) p[k] = v; }
  if (typeof d.home === "string" && fstr(d.home)) p.home = fstr(d.home);
  if (typeof d.away === "string" && fstr(d.away)) p.away = fstr(d.away);
  if (typeof d.kickoff === "string" && /^\d{1,2}:\d{2}$/.test(d.kickoff.trim())) p.kickoff = d.kickoff.trim().padStart(5, "0");
  if (typeof d.leagueKey === "string" && /^[a-z0-9-]{1,50}$/.test(d.leagueKey) && typeof d.league === "string" && fstr(d.league, 80)) { p.leagueKey = d.leagueKey; p.league = fstr(d.league, 80); }
  if (typeof d.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.date)) p.date = d.date;
  if (d.minute !== undefined) { p.minute = Math.max(0, Math.min(130, Math.floor(fnum(d.minute)))); p.minuteAt = Date.now(); }
  if (d.status === "live" || d.status === "upcoming" || d.status === "finished") {
    p.status = d.status;
    if (d.status === "live" && cur.status !== "live" && p.minute === undefined) { p.minute = cur.minute && cur.minute > 0 ? cur.minute : 1; p.minuteAt = Date.now(); }
    if (d.status !== "live" && cur.status === "live") { p.minute = liveMinute(cur, Date.now()); p.minuteAt = undefined; }
  }
  return p;
}

const FOOTBALL_ACTIONS = ["patch", "lock_set", "extras_gen", "settle", "odds", "lock", "match_save", "match_delete", "matches_delete", "league_save", "league_delete", "league_add", "matches_reset", "reset_all", "import"];

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session?.staffRole) return NextResponse.json({ error: "Không có quyền." }, { status: 403 });
  const sql = await getDb();
  if (!sql) return NextResponse.json({ error: "Chưa cấu hình cơ sở dữ liệu." }, { status: 500 });
  const b = (await request.json().catch(() => ({}))) as Body;

  // Phân quyền phía máy chủ: giải/trận/kèo cần quyền "football"; phiếu và cấu hình cần quyền "members".
  const need = FOOTBALL_ACTIONS.includes(b.action ?? "") ? "football" : "members";
  if (!can(session.staffRole, need)) return NextResponse.json({ error: "Vai trò của bạn không có quyền thao tác này." }, { status: 403 });
  const isSuper = session.staffRole === "super_admin";
  const isTop = isSuper || session.staffRole === "admin";

  // ===== SỬA TRỰC TIẾP TRÊN BẢNG / CẢNH BÁO LIVE =====
  if ((b.action === "patch" || b.action === "lock_set" || b.action === "extras_gen" || b.action === "settle") && b.id) {
    const cur = await findMatch(sql, b.id);
    if (!cur) return NextResponse.json({ error: "Không tìm thấy trận." }, { status: 404 });
    const label = `${cur.home} vs ${cur.away}`;
    if (b.action === "settle") {
      if (!isTop) return NextResponse.json({ error: "Chỉ Super Admin / Admin được chốt kết quả và trả thưởng." }, { status: 403 });
      const f = b.final ?? {};
      const final = { score: fpair(f.score) ?? cur.score, corners: fpair(f.corners) ?? cur.corners, yellow: fpair(f.yellow) ?? cur.yellow, ht: fpair(f.ht) };
      const r = await settleMatch(sql, b.id, final, session.username);
      await logAdmin(sql, session.username, `Chốt kết quả ${cur.home} ${final.score[0]}-${final.score[1]} ${cur.away}: ${r.won} thắng, ${r.lost} thua, ${r.refunded} hoàn, ${r.pending} xiên chờ`);
      return NextResponse.json({ ok: true, result: r });
    }
    if (b.action === "lock_set") {
      const lock = typeof b.locked === "boolean" ? b.locked : !cur.locked;
      const m = await updateMatch(sql, b.id, (x) => ({ ...x, locked: lock ? fstr(b.reason, 40) || "Admin khóa" : undefined }));
      await logAdmin(sql, session.username, `${lock ? "Khóa" : "Mở"} kèo ${label}`);
      return NextResponse.json({ ok: true, match: m });
    }
    if (b.action === "extras_gen") {
      const markets = generateExtras(cur);
      const m = await updateMatch(sql, b.id, (x) => ({ ...x, markets, extra: markets.length }));
      await logAdmin(sql, session.username, `Sinh ${markets.length} kèo phụ cho ${label}`);
      return NextResponse.json({ ok: true, match: m, count: markets.length });
    }
    const p = quickPatch(b.data ?? {}, cur);
    if (!Object.keys(p).length) return NextResponse.json({ error: "Không có thay đổi hợp lệ." }, { status: 400 });
    const m = await updateMatch(sql, b.id, (x) => ({ ...x, ...p }));
    const what = p.score ? `tỷ số ${p.score[0]}-${p.score[1]}` : p.odds || p.hdp || p.ou ? "tỷ lệ kèo" : Object.keys(p).filter((k) => k !== "minuteAt").join(", ");
    await logAdmin(sql, session.username, `Cập nhật ${what} • ${label}`);
    return NextResponse.json({ ok: true, match: m });
  }

  // ===== TRẬN ĐẤU =====
  if (b.action === "match_save") {
    const m = sanitizeMatch(b.match);
    if (!m) return NextResponse.json({ error: "Dữ liệu trận không hợp lệ (cần đội nhà, đội khách, giải đấu)." }, { status: 400 });
    const list = await loadMatches(sql);
    const i = list.findIndex((x) => x.id === m.id);
    if (i < 0 && list.length >= MAX_MATCHES) return NextResponse.json({ error: "Đã đạt tối đa số trận." }, { status: 400 });
    await setState(sql, "matches", i >= 0 ? list.map((x) => (x.id === m.id ? m : x)) : [m, ...list]);
    // Bỏ tỷ lệ ghi đè cũ của trận này để giá trị vừa lưu được áp dụng.
    const ov = await getState<Record<string, Record<string, unknown>>>(sql, "overrides", {});
    if (ov[m.id]) { delete ov[m.id]; await setState(sql, "overrides", ov); }
    // Giải chưa có trong danh sách (Admin tự gõ) được thêm vào nhóm "Khác".
    const leagues = await loadLeagues(sql);
    if (!leagues.some((l) => l.key === m.leagueKey)) await setState(sql, "league_list", [...leagues, { key: m.leagueKey, label: m.league, name: m.league.toUpperCase(), group: "Khác", flag: "⚽" }]);
    await logAdmin(sql, session.username, `${i >= 0 ? "Sửa" : "Thêm"} trận ${m.home} vs ${m.away} (${m.league}) ${m.score[0]}-${m.score[1]}`);
    return NextResponse.json({ ok: true, match: m });
  }
  if (b.action === "match_delete" || b.action === "matches_delete") {
    const ids = new Set(b.action === "match_delete" ? [b.id] : Array.isArray(b.ids) ? b.ids.filter((x): x is string => typeof x === "string").slice(0, MAX_MATCHES) : []);
    const list = await loadMatches(sql);
    const gone = list.filter((x) => ids.has(x.id));
    if (!gone.length) return NextResponse.json({ error: "Không tìm thấy trận." }, { status: 404 });
    await setState(sql, "matches", list.filter((x) => !ids.has(x.id)));
    await logAdmin(sql, session.username, gone.length === 1 ? `Xóa trận ${gone[0].home} vs ${gone[0].away} (${gone[0].league})` : `Xóa ${gone.length} trận`);
    return NextResponse.json({ ok: true, deleted: gone.length });
  }

  // ===== GIẢI ĐẤU =====
  if (b.action === "league_save" || b.action === "league_add") {
    const l = sanitizeLeague(b.league);
    if (!l) return NextResponse.json({ error: "Tên giải không hợp lệ." }, { status: 400 });
    const leagues = await loadLeagues(sql);
    const i = leagues.findIndex((x) => x.key === l.key);
    if (i < 0 && leagues.length >= MAX_LEAGUES) return NextResponse.json({ error: "Đã đạt tối đa số giải." }, { status: 400 });
    await setState(sql, "league_list", i >= 0 ? leagues.map((x) => (x.key === l.key ? l : x)) : [...leagues, l]);
    // Đổi tên giải thì đổi luôn tên giải trên các trận thuộc giải đó.
    if (i >= 0 && leagues[i].name !== l.name) {
      const list = await loadMatches(sql);
      if (list.some((m) => m.leagueKey === l.key)) await setState(sql, "matches", list.map((m) => (m.leagueKey === l.key ? { ...m, league: l.name } : m)));
    }
    await logAdmin(sql, session.username, `${i >= 0 ? "Sửa" : "Thêm"} giải ${l.label}${l.hidden ? " (ẩn)" : ""}`);
    return NextResponse.json({ ok: true, league: l });
  }
  if (b.action === "league_delete" && b.key) {
    const leagues = await loadLeagues(sql);
    const l = leagues.find((x) => x.key === b.key);
    if (!l) return NextResponse.json({ error: "Không tìm thấy giải." }, { status: 404 });
    const list = await loadMatches(sql);
    const n = list.filter((m) => m.leagueKey === b.key).length;
    await setState(sql, "league_list", leagues.filter((x) => x.key !== b.key));
    if (n) await setState(sql, "matches", list.filter((m) => m.leagueKey !== b.key));
    await logAdmin(sql, session.username, `Xóa giải ${l.label} và ${n} trận`);
    return NextResponse.json({ ok: true, deletedMatches: n });
  }

  // ===== SAO LƯU / KHÔI PHỤC =====
  if (b.action === "matches_reset" || b.action === "reset_all") {
    if (!isSuper) return NextResponse.json({ error: "Chỉ Super Admin được khôi phục dữ liệu mặc định." }, { status: 403 });
    await setState(sql, "matches", initialMatches);
    await setState(sql, "overrides", {});
    if (b.action === "reset_all") await setState(sql, "league_list", LEAGUES);
    await logAdmin(sql, session.username, b.action === "reset_all" ? "Khôi phục toàn bộ giải và trận mặc định" : "Khôi phục danh sách trận mẫu");
    return NextResponse.json({ ok: true });
  }
  if (b.action === "import") {
    if (!isSuper) return NextResponse.json({ error: "Chỉ Super Admin được nhập dữ liệu." }, { status: 403 });
    const rawM = Array.isArray(b.backup?.matches) ? b.backup!.matches as unknown[] : null;
    const rawL = Array.isArray(b.backup?.leagues) ? b.backup!.leagues as unknown[] : null;
    if (!rawM || !rawL) return NextResponse.json({ error: "File sao lưu không đúng định dạng." }, { status: 400 });
    const matches = rawM.slice(0, MAX_MATCHES).map(sanitizeMatch).filter((m): m is PMatch => !!m);
    const leagues = rawL.slice(0, MAX_LEAGUES).map(sanitizeLeague).filter((l): l is LeagueInfo => !!l);
    if (!leagues.length) return NextResponse.json({ error: "File sao lưu không có giải đấu hợp lệ." }, { status: 400 });
    await setState(sql, "matches", matches);
    await setState(sql, "league_list", leagues);
    await setState(sql, "overrides", {});
    await logAdmin(sql, session.username, `Nhập dữ liệu sao lưu: ${leagues.length} giải, ${matches.length} trận`);
    return NextResponse.json({ ok: true, leagues: leagues.length, matches: matches.length });
  }

  // ===== KÈO (tương thích cũ) =====
  if ((b.action === "odds" || b.action === "lock") && b.id) {
    const ov = await getState<Record<string, Record<string, unknown>>>(sql, "overrides", {});
    const cur = ov[b.id] ?? {};
    ov[b.id] = b.action === "lock" ? { ...cur, locked: cur.locked ? null : "Khóa khẩn cấp" } : { ...cur, ...b.data };
    await setState(sql, "overrides", ov);
    await logAdmin(sql, session.username, b.action === "lock" ? `${ov[b.id].locked ? "Khóa" : "Mở"} kèo trận ${b.id}` : `Sửa tỷ lệ trận ${b.id}`);
    return NextResponse.json({ ok: true });
  }

  // ===== PHIẾU & CẤU HÌNH =====
  if (b.action === "ticket" && b.code && (b.status === "paid" || b.status === "cancelled")) {
    if (!isTop) return NextResponse.json({ error: "Chỉ Super Admin / Admin được trả thưởng hoặc hoàn điểm." }, { status: 403 });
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
