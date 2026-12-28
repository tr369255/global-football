"use client";

import { useEffect } from "react";

/** Khu Admin luôn ở giao diện tối + bố cục máy tính; rời Admin thì trả lại lựa chọn Sáng/Tối, Máy tính/Điện thoại của trang người dùng. */
export default function AdminPrefsLock() {
  useEffect(() => {
    const d = document.documentElement;
    d.dataset.theme = "dark";
    d.dataset.view = "desktop";
    return () => {
      try {
        d.dataset.theme = localStorage.getItem("gf_theme") === "light" ? "light" : "dark";
        d.dataset.view = localStorage.getItem("gf_view") === "mobile" ? "mobile" : "desktop";
      } catch {}
    };
  }, []);
  return null;
}
