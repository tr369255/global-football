// Danh sách dự án trong GLOBAL SYSTEM (hiển thị trong Admin → Hệ thống).
export const projects: { name: string; description: string; category: string; icon: string; status: string; href: string; connected: boolean }[] = [
  {
    name: "GLOBAL FOOTBALL",
    description: "Hệ thống tin tức, tỷ số và dữ liệu bóng đá quốc tế.",
    category: "THỂ THAO",
    icon: "⚽",
    status: "Đang xây dựng",
    href: "/",
    connected: true,
  },
  {
    name: "LIVESCORE & TIN TỨC",
    description: "Tỷ số trực tuyến, thống kê trận đấu và tin tức bóng đá.",
    category: "THỂ THAO",
    icon: "📊",
    status: "Đã kết nối",
    href: "/bongda",
    connected: true,
  },
  {
    name: "GLOBAL TOOLS",
    description: "Không gian công cụ AI và tiện ích sáng tạo.",
    category: "CÔNG NGHỆ AI",
    icon: "🤖",
    status: "Chờ kết nối",
    href: "",
    connected: false,
  },
  {
    name: "CHINA JAPAN ORDER",
    description: "Hệ thống đặt hàng và quản lý đơn hàng quốc tế.",
    category: "THƯƠNG MẠI",
    icon: "📦",
    status: "Chờ kết nối",
    href: "",
    connected: false,
  },
];
