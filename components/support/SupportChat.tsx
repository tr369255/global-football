"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { MessageCircle, Send, X } from "lucide-react";

type Conversation = { id: string; token: string; status: "open" | "closed" };
type Message = {
  id: string;
  sender: "customer" | "staff";
  name: string;
  body: string;
  createdAt: string;
};

const STORAGE_KEY = "gf_support_conversation";

async function readSavedConversation(): Promise<Conversation | null> {
  await Promise.resolve();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    const parsed: unknown = JSON.parse(saved);
    if (
      parsed && typeof parsed === "object" &&
      "id" in parsed && typeof parsed.id === "string" &&
      "token" in parsed && typeof parsed.token === "string"
    ) {
      return { id: parsed.id, token: parsed.token, status: "open" };
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return null;
}

async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json() as T & { message?: string };
  if (!response.ok) throw new Error(data.message || "Đã xảy ra lỗi. Vui lòng thử lại.");
  return data;
}

export default function SupportChat() {
  const [open, setOpen] = useState(false);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const conversationId = conversation?.id;
  const conversationToken = conversation?.token;

  const refreshConversation = useCallback(async (current: Conversation) => {
    const params = new URLSearchParams({ id: current.id });
    const response = await fetch(`/api/support/tickets?${params}`, {
      headers: { authorization: `Bearer ${current.token}` },
      cache: "no-store",
    });
    const data = await readResponse<{ id: string; status: Conversation["status"]; messages: Message[] }>(response);
    setConversation({ id: data.id, token: current.token, status: data.status });
    setMessages(data.messages);
  }, []);

  useEffect(() => {
    let active = true;
    void readSavedConversation().then((saved) => {
      if (active && saved) setConversation(saved);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!open || !conversationId || !conversationToken) return;
    const current = { id: conversationId, token: conversationToken };
    let active = true;
    const refresh = async () => {
      try {
        const params = new URLSearchParams({ id: current.id });
        const response = await fetch(`/api/support/tickets?${params}`, {
          headers: { authorization: `Bearer ${current.token}` },
          cache: "no-store",
        });
        const data = await readResponse<{ id: string; status: Conversation["status"]; messages: Message[] }>(response);
        if (active) {
          setConversation({ id: data.id, token: current.token, status: data.status });
          setMessages(data.messages);
          setError("");
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Không thể tải cuộc trò chuyện.");
      }
    };
    void refresh();
    const interval = window.setInterval(() => void refresh(), 10_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [open, conversationId, conversationToken]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) return;
    setLoading(true);
    setError("");

    try {
      const payload = conversation
        ? { ticketId: conversation.id, token: conversation.token, message }
        : { name, email, message };
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (conversation) {
        await readResponse<{ ok: boolean }>(response);
        setMessage("");
        await refreshConversation(conversation);
      } else {
        const data = await readResponse<{
          id: string;
          token: string;
          status: Conversation["status"];
          messages: Message[];
        }>(response);
        const created = { id: data.id, token: data.token, status: data.status };
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: created.id, token: created.token }));
        setConversation(created);
        setMessages(data.messages);
        setName("");
        setEmail("");
        setMessage("");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể gửi tin nhắn.");
    } finally {
      setLoading(false);
    }
  }

  function startNewConversation() {
    localStorage.removeItem(STORAGE_KEY);
    setConversation(null);
    setMessages([]);
    setError("");
  }

  return (
    <div className="fixed bottom-24 right-4 z-[60] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section
          aria-label="Trò chuyện với chăm sóc khách hàng"
          className="flex h-[min(32rem,calc(100dvh-9rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0f1a2e] text-white shadow-2xl"
        >
          <header className="flex items-center justify-between bg-emerald-500 px-4 py-3 text-slate-950">
            <div>
              <h2 className="font-black">GLOBAL FOOTBALL • CSKH</h2>
              <p className="text-xs opacity-80">Chúng tôi sẵn sàng hỗ trợ bạn</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Đóng cửa sổ chat" className="rounded-lg p-2 hover:bg-black/10">
              <X size={19} />
            </button>
          </header>

          {conversation ? (
            <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
              {messages.map((item) => (
                <div key={item.id} className={`flex ${item.sender === "customer" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${item.sender === "customer" ? "bg-emerald-500 text-slate-950" : "bg-white/10 text-slate-100"}`}>
                    <p className="mb-1 text-[11px] font-bold opacity-70">{item.sender === "customer" ? "Bạn" : "CSKH"}</p>
                    <p className="whitespace-pre-wrap break-words">{item.body}</p>
                  </div>
                </div>
              ))}
              {conversation.status === "closed" && (
                <div className="rounded-xl border border-white/10 p-3 text-center text-xs text-slate-300">
                  Yêu cầu này đã đóng.
                  <button type="button" onClick={startNewConversation} className="ml-1 font-bold text-emerald-400 underline">Tạo yêu cầu mới</button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-4 text-sm text-slate-300">
              <p>Gửi tin nhắn cho đội ngũ chăm sóc khách hàng. Email là tùy chọn để chúng tôi có thể liên hệ lại.</p>
              <p className="mt-2 text-xs text-slate-500">Vui lòng không gửi mật khẩu hoặc thông tin thanh toán.</p>
            </div>
          )}

          <form onSubmit={sendMessage} className="space-y-2 border-t border-white/10 p-3">
            {!conversation && (
              <>
                <label className="sr-only" htmlFor="support-name">Tên của bạn</label>
                <input id="support-name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} placeholder="Tên của bạn" className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400" />
                <label className="sr-only" htmlFor="support-email">Email (không bắt buộc)</label>
                <input id="support-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} placeholder="Email (không bắt buộc)" className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400" />
              </>
            )}
            {conversation?.status === "open" || !conversation ? (
              <div className="flex items-end gap-2">
                <label className="sr-only" htmlFor="support-message">Nội dung tin nhắn</label>
                <textarea id="support-message" value={message} onChange={(event) => setMessage(event.target.value)} required maxLength={2_000} rows={2} placeholder="Nhập tin nhắn..." className="min-h-11 flex-1 resize-none rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400" />
                <button type="submit" disabled={loading || !message.trim()} aria-label="Gửi tin nhắn" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-slate-950 disabled:opacity-50">
                  <Send size={17} />
                </button>
              </div>
            ) : null}
            {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
          </form>
        </section>
      )}

      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Đóng hỗ trợ trực tuyến" : "Mở hỗ trợ trực tuyến"}
        onClick={() => setOpen((value) => !value)}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-950/40 transition hover:scale-105"
      >
        {open ? <X size={24} /> : <MessageCircle size={25} />}
      </button>
    </div>
  );
}
