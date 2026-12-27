"use client";

import { useEffect } from "react";

/** Ghi nhận lượt truy cập (1 lần mỗi phiên trình duyệt) và trạng thái trực tuyến (mỗi 60 giây). */
export default function VisitTracker() {
  useEffect(() => {
    let id = localStorage.getItem("gf-visitor");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("gf-visitor", id);
    }
    const isNew = !sessionStorage.getItem("gf-visited");
    sessionStorage.setItem("gf-visited", "1");
    const ping = (newVisit: boolean) =>
      fetch("/api/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ visitorId: id, newVisit }) }).catch(() => {});
    ping(isNew);
    const t = setInterval(() => ping(false), 60_000);
    return () => clearInterval(t);
  }, []);
  return null;
}
