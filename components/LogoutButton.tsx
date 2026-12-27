"use client";

export default function LogoutButton({ to = "/login" }: { to?: string }) {
  return (
    <button
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.href = to;
      }}
      className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10"
    >
      Đăng xuất
    </button>
  );
}
