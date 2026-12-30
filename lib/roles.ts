export type StaffRole = "super_admin" | "admin" | "football_manager" | "editor" | "moderator" | "analyst";

export const ROLES: { id: StaffRole; name: string; scope: string; color: string; permissions: string[] }[] = [
  { id: "super_admin", name: "Super Admin", scope: "Toàn quyền", color: "bg-red-500/15 text-red-300 border-red-500/30",
    permissions: ["dashboard", "members", "roles", "football", "news", "comments", "stats", "settings", "logs", "wallet", "appearance", "blocks"] },
  { id: "admin", name: "Admin", scope: "Quản lý website", color: "bg-blue-500/15 text-blue-300 border-blue-500/30",
    permissions: ["dashboard", "members", "football", "news", "comments", "stats", "settings", "logs", "appearance", "blocks"] },
  { id: "football_manager", name: "Football Manager", scope: "Quản lý dữ liệu bóng đá", color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    permissions: ["dashboard", "football"] },
  { id: "editor", name: "Editor", scope: "Quản lý tin tức", color: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    permissions: ["dashboard", "news", "blocks"] },
  { id: "moderator", name: "Moderator", scope: "Quản lý thành viên và bình luận", color: "bg-violet-500/15 text-violet-300 border-violet-500/30",
    permissions: ["dashboard", "members", "comments"] },
  { id: "analyst", name: "Analyst", scope: "Xem thống kê, báo cáo", color: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    permissions: ["dashboard", "stats"] },
];

export const PERMISSION_LABELS: Record<string, string> = {
  dashboard: "Xem trang tổng quan", members: "Quản lý thành viên", roles: "Phân quyền vai trò",
  football: "Dữ liệu bóng đá", news: "Tin tức", comments: "Bình luận", stats: "Thống kê & báo cáo",
  settings: "Cài đặt hệ thống", logs: "Nhật ký hoạt động", wallet: "Quản trị GLOBAL WALLET",
  appearance: "Quản lý giao diện (cài đặt, menu, trang, sao lưu)", blocks: "Sửa khối nội dung trang",
};

export const isStaffRole = (r: unknown): r is StaffRole => ROLES.some((x) => x.id === r);
export const roleInfo = (r: StaffRole) => ROLES.find((x) => x.id === r)!;
export const can = (r: StaffRole | null | undefined, perm: string) => !!r && roleInfo(r).permissions.includes(perm);

/** Tài khoản GLOBAL luôn là Super Admin. */
export function effectiveRole(username: string, dbRole: string | null | undefined): StaffRole | null {
  if (username === "GLOBAL") return "super_admin";
  return isStaffRole(dbRole) ? dbRole : null;
}
