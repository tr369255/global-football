"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Monitor, Moon, Smartphone, Sun } from "lucide-react";

// Tùy chọn giao diện: Sáng/Tối và Máy tính/Điện thoại, lưu trong localStorage.
export type Theme = "dark" | "light";
export type ViewMode = "desktop" | "mobile";
type Ctx = { theme: Theme; view: ViewMode; setTheme: (t: Theme) => void; setView: (v: ViewMode) => void };

const C = createContext<Ctx>({ theme: "dark", view: "desktop", setTheme: () => {}, setView: () => {} });
export const useUiPrefs = () => useContext(C);

/** Chạy trước khi trang hiển thị để không bị nháy màu. */
export const UI_PREFS_SCRIPT = `try{var t=localStorage.getItem("gf_theme");var v=localStorage.getItem("gf_view");var d=document.documentElement;d.dataset.theme=t==="light"?"light":"dark";d.dataset.view=v==="mobile"?"mobile":"desktop";}catch(e){}`;

export default function UiPrefsProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("dark");
  const [view, setViewState] = useState<ViewMode>("desktop");

  useEffect(() => {
    const d = document.documentElement;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setThemeState(d.dataset.theme === "light" ? "light" : "dark");
    setViewState(d.dataset.view === "mobile" ? "mobile" : "desktop");
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("gf_theme", t); } catch {}
  }, []);
  const setView = useCallback((v: ViewMode) => {
    setViewState(v);
    document.documentElement.dataset.view = v;
    try { localStorage.setItem("gf_view", v); } catch {}
  }, []);

  return <C.Provider value={{ theme, view, setTheme, setView }}>{children}</C.Provider>;
}

function Pill<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; icon: React.ReactNode; title: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="gf-pill flex h-9 items-center rounded-full border border-[#1E293B] bg-[#131A2A] p-0.5">
      {options.map((o) => {
        const on = value === o.v;
        return (
          <button key={o.v} type="button" title={o.title} aria-label={o.title} aria-pressed={on} onClick={() => onChange(o.v)}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-200 ${on ? "bg-[#10B981] text-black" : "text-slate-400 hover:text-white"}`}>
            {o.icon}
          </button>
        );
      })}
    </div>
  );
}

/** Hai nút chuyển nhanh trên Header: Sáng/Tối và Máy tính/Điện thoại. */
export function ViewToggles() {
  const { theme, view, setTheme, setView } = useUiPrefs();
  return (
    <div className="flex items-center gap-1.5">
      <Pill label="Giao diện sáng tối" value={theme} onChange={setTheme} options={[{ v: "light", icon: <Sun size={16} />, title: "Giao diện sáng" }, { v: "dark", icon: <Moon size={16} />, title: "Giao diện tối" }]} />
      <Pill label="Chế độ hiển thị" value={view} onChange={setView} options={[{ v: "desktop", icon: <Monitor size={16} />, title: "Máy tính" }, { v: "mobile", icon: <Smartphone size={16} />, title: "Điện thoại" }]} />
    </div>
  );
}
