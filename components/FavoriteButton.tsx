"use client";

import { useEffect, useState } from "react";

export const FAV_KEY = "gf-favorite-teams";

export function readFavorites(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export default function FavoriteButton({ team, compact = false }: { team: string; compact?: boolean }) {
  const [fav, setFav] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFav(readFavorites().includes(team));
  }, [team]);
  function toggle() {
    const list = readFavorites();
    const next = list.includes(team) ? list.filter((x) => x !== team) : [...list, team];
    localStorage.setItem(FAV_KEY, JSON.stringify(next));
    setFav(next.includes(team));
  }
  return (
    <button
      onClick={toggle}
      aria-label={fav ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
      className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${fav ? "border-amber-400 bg-amber-400/15 text-amber-300" : "border-white/15 text-slate-300 hover:border-amber-400 hover:text-amber-300"}`}
    >
      {fav ? "★" : "☆"}{compact ? "" : fav ? " Đã yêu thích" : " Yêu thích"}
    </button>
  );
}
