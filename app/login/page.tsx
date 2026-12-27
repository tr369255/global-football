
"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Đăng nhập không thành công.");
        return;
      }

      setMessage("Đăng nhập thành công!");

      const next = new URLSearchParams(window.location.search).get("next");
      const target = next === "/admin" && data.user?.role === "admin" ? "/admin" : "/";
      setTimeout(() => {
        router.push(target);
        router.refresh();
      }, 800);
    } catch {
      setMessage("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080d18] px-5 py-12 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111a2b] p-8 shadow-2xl">
        <Link href="/" className="text-2xl font-black">
          <span className="text-green-400">GLOBAL</span> FOOTBALL
        </Link>

        <p className="mt-8 text-sm font-bold tracking-widest text-green-400">
          WELCOME BACK
        </p>

        <h1 className="mt-2 text-3xl font-black">Đăng nhập</h1>

        <p className="mt-3 text-sm text-gray-400">
          Đăng nhập để sử dụng các tính năng cá nhân.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleLogin}>
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Tên đăng nhập
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Nhập tên đăng nhập của bạn"
              autoComplete="username"
              className="w-full rounded-lg border border-white/10 bg-[#080d18] px-4 py-3 outline-none focus:border-green-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Mật khẩu
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Nhập mật khẩu"
              autoComplete="current-password"
              className="w-full rounded-lg border border-white/10 bg-[#080d18] px-4 py-3 outline-none focus:border-green-400"
            />
          </div>

          <div className="text-right">
            <Link
              href="/forgot-password"
              className="text-sm text-green-400 hover:underline"
            >
              Quên mật khẩu?
            </Link>
          </div>

          {message && (
            <p
              role="status"
              className="rounded-lg border border-white/10 bg-[#080d18] p-3 text-sm text-green-400"
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-green-500 py-3 font-bold text-black hover:bg-green-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "ĐANG ĐĂNG NHẬP..." : "ĐĂNG NHẬP"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-gray-400">
          Chưa có tài khoản?{" "}
          <Link
            href="/register"
            className="font-bold text-green-400 hover:underline"
          >
            Đăng ký ngay
          </Link>
        </p>

        <Link
          href="/"
          className="mt-6 block text-center text-sm text-gray-500 hover:text-white"
        >
          ← Trở về trang chủ
        </Link>
      </div>
    </main>
  );
}
