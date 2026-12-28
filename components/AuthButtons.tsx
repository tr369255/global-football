"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Me = { username: string; role: "admin" | "user" } | null;

export default function AuthButtons() {
  const router = useRouter();
  const [me, setMe] = useState<Me | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => alive && setMe(d.user ?? null))
      .catch(() => alive && setMe(null));
    return () => {
      alive = false;
    };
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  if (me === undefined) return <div className="h-10 w-48" />;

  if (!me) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/login"
          className="rounded-lg border border-green-400 px-5 py-2.5 text-sm font-bold text-green-400 transition hover:bg-green-400/10"
        >
          ĐĂNG NHẬP
        </Link>
        <Link
          href="/register"
          className="rounded-lg bg-green-500 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-green-400"
        >
          ĐĂNG KÝ
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm text-gray-300">
        Xin chào, <b className="text-green-400">{me.username}</b>
      </span>
      <Link
        href="/profile"
        className="rounded-lg bg-green-500 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-green-400"
      >
        TÀI KHOẢN
      </Link>
      <button
        onClick={logout}
        className="rounded-lg border border-white/20 px-4 py-2.5 text-sm font-bold text-gray-300 hover:bg-white/10"
      >
        Đăng xuất
      </button>
    </div>
  );
}
