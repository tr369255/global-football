
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!/^[a-zA-Z0-9_]{4,20}$/.test(username)) {
      setMessage("Tên đăng nhập phải có 4–20 ký tự, chỉ gồm chữ, số và dấu gạch dưới.");
      return;
    }

    if (!/^\+?[0-9\s-]{8,20}$/.test(phone)) {
      setMessage("Vui lòng nhập số điện thoại hợp lệ.");
      return;
    }

    if (password.length < 8) {
      setMessage("Mật khẩu phải có ít nhất 8 ký tự.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: name,
          username,
          phone,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Đăng ký thất bại.");
        return;
      }

      setMessage("Đăng ký thành công! Đang chuyển đến trang đăng nhập...");

      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch {
      setMessage("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-white/10 bg-[#080d18] px-4 py-3 text-white outline-none focus:border-green-400";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080d18] px-5 py-12 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111a2b] p-8 shadow-2xl">
        <Link href="/" className="text-2xl font-black">
          <span className="text-green-400">GLOBAL</span> FOOTBALL
        </Link>

        <p className="mt-8 text-sm font-bold tracking-widest text-green-400">
          JOIN OUR COMMUNITY
        </p>

        <h1 className="mt-2 text-3xl font-black">Tạo tài khoản</h1>

        <p className="mt-3 text-sm text-gray-400">
          Tham gia cộng đồng bóng đá toàn cầu.
        </p>

        <form onSubmit={handleRegister} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold">Họ và tên</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nhập họ và tên"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Tên đăng nhập</label>
            <input
              required
              minLength={4}
              maxLength={20}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ví dụ: football2026"
              autoComplete="username"
              className={inputClass}
            />
            <p className="mt-1 text-xs text-gray-500">
              4–20 ký tự, chữ không dấu, số hoặc dấu gạch dưới.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Số điện thoại</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Nhập số điện thoại"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Mật khẩu</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ít nhất 8 ký tự"
              autoComplete="new-password"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Xác nhận mật khẩu
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu"
              autoComplete="new-password"
              className={inputClass}
            />
          </div>

          {message && (
            <p role="status" className="rounded-lg bg-white/5 p-3 text-sm text-green-400">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-green-500 py-3 font-bold text-black hover:bg-green-400 disabled:opacity-50"
          >
            {loading ? "ĐANG XỬ LÝ..." : "ĐĂNG KÝ TÀI KHOẢN"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-gray-400">
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-bold text-green-400 hover:underline">
            Đăng nhập
          </Link>
        </p>

        <Link href="/" className="mt-6 block text-center text-sm text-gray-500 hover:text-white">
          ← Trở về trang chủ
        </Link>
      </div>
    </main>
  );
}
