"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ListFilter, Search, X } from "lucide-react";
import { LEAGUE_GROUPS, matchDay, type LeagueInfo, type PMatch } from "@/lib/predict-data";
import { useUiPrefs } from "@/components/UiPrefs";

export type StatusFilter = "all" | "live" | "upcoming" | "finished";
export const STATUS_FILTERS: { k: StatusFilter; label: string }[] = [
  { k: "all", label: "Tất cả" },
  { k: "live", label: "LIVE" },
  { k: "upcoming", label: "Sắp đá" },
  { k: "finished", label: "Kết thúc" },
];

export type LeagueFilterState = { league: string; status: StatusFilter; query: string };

/** Lọc danh sách trận theo giải, trạng thái và từ khóa (giải hoặc đội bóng). */
export function filterMatches(matches: PMatch[], f: LeagueFilterState) {
  const q = f.query.trim().toLowerCase();
  return matches
    .filter((m) => f.status === "all" || m.status === f.status)
    .filter((m) => f.league === "all" || m.leagueKey === f.league)
    .filter((m) => !q || `${m.home} ${m.away} ${m.league}`.toLowerCase().includes(q))
    .sort((a, b) => {
      const rank = { live: 0, upcoming: 1, finished: 2 } as const;
      return rank[a.status] - rank[b.status] || matchDay(a) - matchDay(b) || (a.kickoff ?? "").localeCompare(b.kickoff ?? "");
    });
}

type Props = {
  matches: PMatch[];
  leagues: LeagueInfo[];
  value: LeagueFilterState;
  onChange: (v: LeagueFilterState) => void;
  title?: string;
};

function Panel({ matches, leagues, value, onChange, onPicked }: Props & { onPicked?: () => void }) {
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  // Số trận theo giải, tính theo trạng thái đang chọn để Admin thấy ngay giải nào có trận.
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const m of matches) if (value.status === "all" || m.status === value.status) c[m.leagueKey] = (c[m.leagueKey] ?? 0) + 1;
    return c;
  }, [matches, value.status]);
  const liveCount = useMemo(() => matches.filter((m) => m.status === "live").length, [matches]);
  const q = value.query.trim().toLowerCase();
  const total = Object.values(counts).reduce((s, n) => s + n, 0);
  const groups = [...LEAGUE_GROUPS, ...new Set(leagues.map((l) => l.group).filter((g) => !(LEAGUE_GROUPS as readonly string[]).includes(g)))];

  const pick = (league: string) => { onChange({ ...value, league }); onPicked?.(); };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-10 items-center gap-2 rounded-xl border border-[#1E293B] bg-[#0B0F19] px-3 focus-within:border-[#10B981]">
        <Search size={16} className="shrink-0 text-slate-500" />
        <input value={value.query} onChange={(e) => onChange({ ...value, query: e.target.value })} placeholder="Tìm giải đấu, đội bóng..." className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none" />
        {value.query && <button onClick={() => onChange({ ...value, query: "" })} aria-label="Xóa tìm kiếm"><X size={16} className="text-slate-400" /></button>}
      </div>

      <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#0B0F19] p-1 text-xs font-bold">
        {STATUS_FILTERS.map((s) => (
          <button key={s.k} onClick={() => onChange({ ...value, status: s.k })}
            className={`flex h-8 items-center justify-center gap-1 rounded-lg ${value.status === s.k ? (s.k === "live" ? "bg-[#EF4444] text-white" : "bg-[#10B981] text-black") : "text-slate-400 hover:text-white"}`}>
            {s.k === "live" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}{s.label}{s.k === "live" && liveCount ? ` ${liveCount}` : ""}
          </button>
        ))}
      </div>

      <button onClick={() => pick("all")} className={`flex h-9 items-center justify-between rounded-lg px-3 text-sm font-bold ${value.league === "all" ? "bg-[#10B981]/15 text-[#10B981]" : "text-slate-200 hover:bg-white/5"}`}>
        Tất cả giải đấu <span className="tabular-nums text-xs">{total}</span>
      </button>

      <div className="flex flex-col gap-2">
        {groups.map((g) => {
          const items = leagues.filter((l) => l.group === g).filter((l) => !q || l.label.toLowerCase().includes(q) || l.name.toLowerCase().includes(q) || matches.some((m) => m.leagueKey === l.key && `${m.home} ${m.away}`.toLowerCase().includes(q)));
          if (!items.length) return null;
          const isClosed = closed[g] && !q;
          return (
            <div key={g}>
              <button onClick={() => setClosed({ ...closed, [g]: !closed[g] })} className="flex w-full items-center justify-between px-1 py-1 text-[11px] font-black uppercase tracking-wider text-slate-500">
                {g}<ChevronDown size={14} className={`transition ${isClosed ? "-rotate-90" : ""}`} />
              </button>
              {!isClosed && (
                <div className="flex flex-col">
                  {items.map((l) => {
                    const on = value.league === l.key;
                    const n = counts[l.key] ?? 0;
                    return (
                      <button key={l.key} onClick={() => pick(l.key)} className={`flex h-9 items-center justify-between gap-2 rounded-lg px-3 text-left text-sm ${on ? "bg-[#10B981] font-bold text-black" : "text-slate-300 hover:bg-white/5"}`}>
                        <span className="truncate">{l.label}</span>
                        <span className={`min-w-6 rounded-full px-1.5 text-center text-[11px] tabular-nums ${on ? "bg-black/15" : n ? "bg-[#1E293B] text-slate-200" : "text-slate-600"}`}>{n}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Thanh lọc giải đấu dọc bên trái. Ở chế độ Điện thoại (hoặc màn hình nhỏ) thu gọn thành nút mở ngăn kéo trượt.
 */
export default function LeagueSidebar(props: Props) {
  const [open, setOpen] = useState(false);
  const { view } = useUiPrefs();
  const current = props.value.league === "all" ? "Tất cả giải đấu" : props.leagues.find((l) => l.key === props.value.league)?.label ?? "Giải đấu";
  return (
    <>
      {view === "desktop" && (
        <aside className="gf-desktop-only sticky top-16 hidden max-h-[calc(100vh-5rem)] w-72 shrink-0 overflow-y-auto rounded-2xl border border-[#1E293B] bg-[#131A2A] p-3 lg:block">
          <p className="mb-3 px-1 text-xs font-black uppercase tracking-wider text-slate-400">{props.title ?? "Giải đấu"}</p>
          <Panel {...props} />
        </aside>
      )}
      <button onClick={() => setOpen(true)} className={`${view === "desktop" ? "gf-mobile-only lg:hidden" : ""} flex h-10 w-full items-center gap-2 rounded-xl border border-[#1E293B] bg-[#131A2A] px-3 text-sm font-bold`}>
        <ListFilter size={16} className="text-[#10B981]" /><span className="truncate">{current}</span>
        <span className="ml-auto text-xs font-normal text-slate-400">Lọc giải</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <nav className="gf-drawer absolute left-0 top-0 flex h-full w-80 max-w-[88%] flex-col overflow-y-auto bg-[#131A2A] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between"><b>{props.title ?? "Giải đấu"}</b><button onClick={() => setOpen(false)} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5"><X size={18} /></button></div>
            <Panel {...props} onPicked={() => setOpen(false)} />
          </nav>
        </div>
      )}
    </>
  );
}
