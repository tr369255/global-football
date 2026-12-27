import Link from "next/link";

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080d18] px-5 py-12 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111a2b] p-8 shadow-2xl">
        <Link href="/" className="text-2xl font-black">
          <span className="text-green-400">GLOBAL</span> FOOTBALL
        </Link>
        <p className="mt-8 text-sm font-bold tracking-widest text-green-400">KHÔI PHỤC TÀI KHOẢN</p>
        <h1 className="mt-2 text-3xl font-black">Quên mật khẩu</h1>
        <p className="mt-4 text-sm leading-6 text-gray-400">
          Vui lòng liên hệ quản trị viên GLOBAL FOOTBALL và cung cấp tên đăng nhập cùng số điện thoại đã
          đăng ký. Quản trị viên sẽ xác minh và cấp lại mật khẩu cho bạn.
        </p>
        <Link
          href="/login"
          className="mt-8 block w-full rounded-lg bg-green-500 py-3 text-center font-bold text-black hover:bg-green-400"
        >
          QUAY LẠI ĐĂNG NHẬP
        </Link>
        <Link href="/" className="mt-6 block text-center text-sm text-gray-500 hover:text-white">
          ← Trở về trang chủ
        </Link>
      </div>
    </main>
  );
}
