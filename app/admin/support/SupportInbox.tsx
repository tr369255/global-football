"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Send } from "lucide-react";
import { Panel } from "@/components/AdminShell";

type Ticket = {
  id: string;
  name: string;
  email: string | null;
  status: "open" | "closed";
  createdAt: string;
  updatedAt: string;
  messages: { id: string; sender: "customer" | "staff"; name: string; body: string; createdAt: string }[];
};

type Filter = "open" | "closed" | "all";

async function requestTickets(filter: Filter): Promise<Ticket[]> {
  const response = await fetch(`/api/admin/support?status=${filter === "all" ? "" : filter}`, { cache: "no-store" });
  const data = await response.json() as { tickets?: Ticket[]; message?: string };
  if (!response.ok) throw new Error(data.message || "Không thể tải hộp thư CSKH.");
  return data.tickets ?? [];
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SupportInbox() {
  const [filter, setFilter] = useState<Filter>("open");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const selected = tickets.find((ticket) => ticket.id === selectedId) ?? null;

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const nextTickets = await requestTickets(filter);
      setTickets(nextTickets);
      setSelectedId((current) => nextTickets.some((ticket) => ticket.id === current) ? current : nextTickets[0]?.id ?? "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải hộp thư CSKH.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    let active = true;
    void requestTickets(filter).then((nextTickets) => {
      if (!active) return;
      setTickets(nextTickets);
      setSelectedId((current) => nextTickets.some((ticket) => ticket.id === current) ? current : nextTickets[0]?.id ?? "");
      setError("");
      setLoading(false);
    }).catch((cause: unknown) => {
      if (!active) return;
      setError(cause instanceof Error ? cause.message : "Không thể tải hộp thư CSKH.");
      setLoading(false);
    });
    return () => { active = false; };
  }, [filter]);

  async function updateTicket(status?: Ticket["status"]) {
    if (!selected || saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/admin/support", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: selected.id,
          ...(reply.trim() ? { reply: reply.trim() } : {}),
          ...(status ? { status } : {}),
        }),
      });
      const data = await response.json() as { ticket?: Ticket; message?: string };
      if (!response.ok || !data.ticket) throw new Error(data.message || "Không thể cập nhật yêu cầu.");
      setTickets((current) => current.map((ticket) => ticket.id === data.ticket?.id ? data.ticket! : ticket));
      setReply("");
      if (status) await loadTickets();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể cập nhật yêu cầu.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.4fr)]">
      <Panel
        title="Yêu cầu hỗ trợ"
        subtitle="Tối đa 100 cuộc trò chuyện gần nhất"
        right={<button type="button" onClick={() => void loadTickets()} disabled={loading} aria-label="Làm mới" className="rounded-lg p-2 text-slate-300 hover:bg-white/10 disabled:opacity-50"><RefreshCw size={17} /></button>}
      >
        <div className="mb-3 flex gap-2">
          {(["open", "closed", "all"] as const).map((item) => (
            <button key={item} type="button" onClick={() => setFilter(item)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${filter === item ? "bg-emerald-500 text-slate-950" : "bg-white/5 text-slate-300"}`}>
              {item === "open" ? "Đang mở" : item === "closed" ? "Đã đóng" : "Tất cả"}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mb-3 rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
        {loading && !tickets.length ? <p className="text-sm text-slate-400">Đang tải...</p> : tickets.length ? (
          <ul className="max-h-[65vh] space-y-2 overflow-y-auto">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <button type="button" onClick={() => setSelectedId(ticket.id)} className={`w-full rounded-xl border p-3 text-left ${selectedId === ticket.id ? "border-emerald-400/50 bg-emerald-500/10" : "border-white/5 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                  <span className="flex items-center justify-between gap-2">
                    <b className="truncate text-sm">{ticket.name}</b>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${ticket.status === "open" ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-500/20 text-slate-400"}`}>{ticket.status === "open" ? "Đang mở" : "Đã đóng"}</span>
                  </span>
                  <span className="mt-1 block truncate text-xs text-slate-400">{ticket.messages.at(-1)?.body ?? "Chưa có tin nhắn"}</span>
                  <span className="mt-2 block text-[10px] text-slate-500">{formatDate(ticket.updatedAt)}{ticket.email ? ` • ${ticket.email}` : ""}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : !error ? <p className="text-sm text-slate-400">{loading ? "Đang tải..." : "Chưa có yêu cầu nào."}</p> : null}
      </Panel>

      <Panel title={selected ? `Trò chuyện với ${selected.name}` : "Chọn một yêu cầu"} subtitle={selected?.email ?? undefined}>
        {selected ? (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 text-xs text-slate-400">
              <span>Tạo lúc {formatDate(selected.createdAt)} • Cập nhật {formatDate(selected.updatedAt)}</span>
              <button type="button" onClick={() => void updateTicket(selected.status === "open" ? "closed" : "open")} disabled={saving} className="rounded-lg border border-white/10 px-3 py-1.5 font-bold text-slate-200 hover:bg-white/5 disabled:opacity-50">
                {selected.status === "open" ? "Đóng yêu cầu" : "Mở lại"}
              </button>
            </div>
            <div className="mb-4 max-h-[50vh] space-y-3 overflow-y-auto pr-1">
              {selected.messages.map((message) => (
                <div key={message.id} className={`flex ${message.sender === "staff" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-xl px-3 py-2 ${message.sender === "staff" ? "bg-sky-500/15 text-sky-100" : "bg-white/5 text-slate-100"}`}>
                    <div className="mb-1 flex items-center gap-2 text-[11px] text-slate-400"><b>{message.sender === "staff" ? `CSKH • ${message.name}` : message.name}</b><span>{formatDate(message.createdAt)}</span></div>
                    <p className="whitespace-pre-wrap break-words text-sm">{message.body}</p>
                  </div>
                </div>
              ))}
            </div>
            {selected.status === "open" ? (
              <form onSubmit={(event) => { event.preventDefault(); void updateTicket(); }} className="flex items-end gap-2">
                <label className="sr-only" htmlFor="support-reply">Nội dung phản hồi</label>
                <textarea id="support-reply" value={reply} onChange={(event) => setReply(event.target.value)} rows={3} maxLength={2_000} placeholder="Nhập phản hồi..." className="min-h-12 flex-1 resize-y rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400" />
                <button type="submit" disabled={saving || !reply.trim()} className="flex h-11 items-center gap-2 rounded-lg bg-emerald-500 px-3 text-sm font-bold text-slate-950 disabled:opacity-50"><Send size={16} />Gửi</button>
              </form>
            ) : <p className="rounded-lg bg-white/5 p-3 text-sm text-slate-400">Yêu cầu đã đóng. Hãy mở lại để tiếp tục phản hồi.</p>}
          </>
        ) : <p className="text-sm text-slate-400">Chọn cuộc trò chuyện trong danh sách để xem và phản hồi.</p>}
      </Panel>
    </div>
  );
}
