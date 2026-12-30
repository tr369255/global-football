/**
 * SỔ ĐĂNG KÝ TRANG / MODULE (registry)
 * -------------------------------------
 * Mọi trang công khai của web được liệt kê ở đây để Admin bật/tắt (Tạm đóng), thêm vào menu
 * và gắn khối nội dung (nếu trang hỗ trợ). Khi thêm trang mới trong app/…/page.tsx:
 *   1. (Khuyến nghị) thêm 1 dòng vào SITE_PAGES bên dưới để có tên & nhóm đẹp.
 *   2. Nếu quên: lúc `npm run build`, script scripts/discover-routes.mjs tự quét thư mục app/
 *      và ghi lib/site-routes.generated.ts → trang mới vẫn tự hiện trong Admin › Quản lý giao diện ›
 *      Trang & module (nhóm “Tự phát hiện”), bật/tắt được ngay, không cần sửa code.
 * Trang do Admin tự tạo (/p/<slug>) được lưu trong CSDL, không cần code.
 */
import { DISCOVERED_ROUTES } from "@/lib/site-routes.generated";

export type PageGroup = "chung" | "bongda" | "trochoi" | "taikhoan" | "khac";

export interface SitePage {
  path: string;
  label: string;
  icon: string;
  group: PageGroup;
  /** Có thể tạm đóng (false: trang chủ, đăng nhập… để không ai tự khóa mình). */
  canDisable: boolean;
  /** Có vùng khối nội dung (trên/dưới) do Admin thêm. */
  blocks: boolean;
}

export const GROUP_LABELS: Record<PageGroup, string> = {
  chung: "Chung",
  bongda: "Bóng đá",
  trochoi: "Trò chơi",
  taikhoan: "Tài khoản & ví",
  khac: "Khác (tự phát hiện)",
};

export const SITE_PAGES: SitePage[] = [
  { path: "/", label: "Trang chủ", icon: "🏠", group: "chung", canDisable: false, blocks: true },
  { path: "/live", label: "Tỷ số trực tiếp", icon: "🔴", group: "bongda", canDisable: true, blocks: true },
  { path: "/fixtures", label: "Lịch đấu", icon: "📅", group: "bongda", canDisable: true, blocks: true },
  { path: "/results", label: "Kết quả", icon: "✅", group: "bongda", canDisable: true, blocks: true },
  { path: "/standings", label: "Bảng xếp hạng", icon: "🏆", group: "bongda", canDisable: true, blocks: true },
  { path: "/leagues", label: "Giải đấu", icon: "🏟️", group: "bongda", canDisable: true, blocks: true },
  { path: "/teams", label: "Đội bóng", icon: "👕", group: "bongda", canDisable: true, blocks: true },
  { path: "/players", label: "Cầu thủ", icon: "🏃", group: "bongda", canDisable: true, blocks: true },
  { path: "/statistics", label: "Thống kê", icon: "📊", group: "bongda", canDisable: true, blocks: true },
  { path: "/match", label: "Chi tiết trận đấu", icon: "⚽", group: "bongda", canDisable: true, blocks: true },
  { path: "/predictions", label: "Dự đoán", icon: "🎯", group: "bongda", canDisable: true, blocks: true },
  { path: "/news", label: "Tin tức", icon: "📰", group: "bongda", canDisable: true, blocks: true },
  { path: "/bongda", label: "Livescore", icon: "📡", group: "bongda", canDisable: true, blocks: false },
  { path: "/baccarat", label: "Baccarat", icon: "🃏", group: "trochoi", canDisable: true, blocks: false },
  { path: "/quay-hu", label: "Nổ Hũ", icon: "🎰", group: "trochoi", canDisable: true, blocks: false },
  { path: "/ban-ca", label: "Bắn Cá", icon: "🐟", group: "trochoi", canDisable: true, blocks: false },
  { path: "/wallet", label: "Ví của tôi", icon: "👛", group: "taikhoan", canDisable: true, blocks: false },
  { path: "/profile", label: "Tài khoản", icon: "👤", group: "taikhoan", canDisable: true, blocks: true },
  { path: "/favorites", label: "Yêu thích", icon: "⭐", group: "taikhoan", canDisable: true, blocks: true },
  { path: "/search", label: "Tìm kiếm", icon: "🔎", group: "chung", canDisable: true, blocks: true },
  { path: "/register", label: "Đăng ký", icon: "📝", group: "taikhoan", canDisable: true, blocks: false },
  { path: "/forgot-password", label: "Quên mật khẩu", icon: "🔑", group: "taikhoan", canDisable: true, blocks: false },
  { path: "/login", label: "Đăng nhập", icon: "🔐", group: "taikhoan", canDisable: false, blocks: false },
  { path: "/system", label: "GLOBAL SYSTEM", icon: "🛰️", group: "chung", canDisable: true, blocks: false },
];

/** Đường dẫn không bao giờ bị khóa (để Super Admin không tự khóa mình ngoài khu quản trị). */
export const NEVER_LOCK = ["/admin", "/api", "/login", "/_next"];

export function isNeverLocked(path: string): boolean {
  return path === "/" || NEVER_LOCK.some((p) => path === p || path.startsWith(p + "/"));
}

/** Registry + các trang tự phát hiện lúc build (chưa có trong SITE_PAGES). */
export function allSitePages(): SitePage[] {
  const known = new Set(SITE_PAGES.map((p) => p.path));
  const extra: SitePage[] = DISCOVERED_ROUTES.filter((p) => !known.has(p) && !isNeverLocked(p) && p !== "/p" && !p.startsWith("/p/")).map((p) => ({
    path: p, label: p, icon: "🧩", group: "khac", canDisable: true, blocks: false,
  }));
  return [...SITE_PAGES, ...extra];
}
