/**
 * Cấu hình giao diện toàn trang (CMS) – kiểu dữ liệu, giá trị mặc định và hàm chuẩn hóa/kiểm tra.
 * Dùng chung cho server (lưu CSDL) và trình duyệt (xem trước trong Admin). Không truy cập CSDL ở đây.
 */
import { cleanColor, cleanIframe, cleanImage, cleanLink, cleanText, sanitizeHtml } from "@/lib/sanitize";
import { leagues } from "@/lib/football";

/* ============================ Kiểu dữ liệu ============================ */

export type FieldKind = "text" | "textarea" | "link" | "image" | "iframe" | "color" | "number" | "bool" | "select" | "html" | "list";
export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  max?: number;
  min?: number;
  options?: { v: string; label: string }[];
  fields?: FieldDef[];
  maxItems?: number;
  help?: string;
  placeholder?: string;
}

export type Animation = "none" | "fade" | "slide-up" | "slide-left" | "zoom";
export interface BlockStyle {
  bg: string;
  bgImage: string;
  text: string;
  padTop: number;
  padBottom: number;
  padX: number;
  marginTop: number;
  container: boolean;
  radius: number;
  align: "" | "left" | "center" | "right";
  animation: Animation;
  hideOn: "none" | "mobile" | "desktop";
}
export type BlockZone = "main" | "top" | "bottom";
export interface Block {
  id: string;
  type: string;
  /** Tên gợi nhớ trong Admin */
  name: string;
  hidden: boolean;
  zone: BlockZone;
  style: BlockStyle;
  data: Record<string, unknown>;
}

export interface FooterLink { label: string; href: string; newTab: boolean }
export interface BottomNavItem { id: string; kind: "link" | "slip" | "account"; label: string; href: string; icon: string; hidden: boolean }

export interface SiteSettings {
  brand: { name1: string; name2: string; logoEmoji: string; logoUrl: string; tagline: string; faviconEmoji: string; metaTitle: string; metaDescription: string };
  colors: { primary: string; accent: string; darkBg: string; darkSurface: string; darkText: string; lightBg: string; lightSurface: string; lightText: string };
  typography: { scale: number; font: string };
  header: { showViewToggles: boolean };
  footer: { brandVisible: boolean; text: string; shellText: string; links: FooterLink[] };
  announcement: { enabled: boolean; text: string; href: string; bg: string; color: string; marquee: boolean; speed: number; dismissible: boolean; scope: "all" | "home" };
  effects: { blockAnimations: boolean; particles: "none" | "snow" | "coins" | "stars" | "confetti" | "hearts"; particleCount: number; buttonGlow: boolean; homeOnly: boolean };
  bottomNav: { enabled: boolean; items: BottomNavItem[] };
}
export interface PageState { enabled: boolean; message: string }
export interface CustomPage { slug: string; title: string; description: string; enabled: boolean }
export interface SiteConfig {
  v: 1;
  updatedAt: string;
  updatedBy: string;
  settings: SiteSettings;
  /** Bật/tắt trang theo đường dẫn ("/baccarat" …). Không có = đang bật. */
  pages: Record<string, PageState>;
  /** Khối theo trang: "/" = trang chủ, "/news" …, "/p/<slug>" = trang tự tạo. */
  blocks: Record<string, Block[]>;
  customPages: CustomPage[];
}

/* ============================ Tùy chọn ============================ */

export const FONT_PRESETS: { v: string; label: string; stack: string; google?: string }[] = [
  { v: "inter", label: "Inter (mặc định)", stack: '"Inter", "Plus Jakarta Sans", system-ui, sans-serif' },
  { v: "system", label: "Phông hệ thống", stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  { v: "be-vietnam", label: "Be Vietnam Pro (Google)", stack: '"Be Vietnam Pro", system-ui, sans-serif', google: "Be+Vietnam+Pro:wght@400;600;700;900" },
  { v: "roboto", label: "Roboto (Google)", stack: '"Roboto", system-ui, sans-serif', google: "Roboto:wght@400;500;700;900" },
  { v: "montserrat", label: "Montserrat (Google)", stack: '"Montserrat", system-ui, sans-serif', google: "Montserrat:wght@400;600;700;900" },
  { v: "nunito", label: "Nunito (Google)", stack: '"Nunito", system-ui, sans-serif', google: "Nunito:wght@400;600;800;900" },
  { v: "serif", label: "Có chân (Serif)", stack: 'Georgia, "Times New Roman", serif' },
];

export const PARTICLE_OPTIONS = [
  { v: "none", label: "Không" }, { v: "snow", label: "❄️ Tuyết rơi" }, { v: "coins", label: "🪙 Mưa xu" },
  { v: "stars", label: "✨ Sao lấp lánh" }, { v: "confetti", label: "🎉 Pháo giấy" }, { v: "hearts", label: "💖 Trái tim" },
] as const;

export const ANIMATIONS: { v: Animation; label: string }[] = [
  { v: "none", label: "Không" }, { v: "fade", label: "Hiện dần" }, { v: "slide-up", label: "Trượt lên" },
  { v: "slide-left", label: "Trượt ngang" }, { v: "zoom", label: "Phóng to" },
];

/** Biểu tượng dùng được cho thanh điều hướng dưới (tên lucide) – ngoài ra có thể nhập emoji. */
export const BOTTOM_ICONS = ["House", "CalendarDays", "Ticket", "Trophy", "User", "Radio", "Newspaper", "Gamepad2", "Wallet", "Star", "Search", "Coins", "Dice5", "Fish", "BarChart3", "Target"];

export const WIDGETS: { v: string; label: string; help: string }[] = [
  { v: "home_header", label: "Thanh đầu trang (trang chủ)", help: "Logo, điểm, tìm kiếm, menu – ô tìm kiếm lọc danh sách trận" },
  { v: "site_header", label: "Thanh đầu trang (kiểu trang con)", help: "Header có menu Danh mục và trò chơi" },
  { v: "live_strip", label: "Dải trận đang LIVE (gọn)", help: "Chỉ hiện khi có trận đang đá" },
  { v: "live_ticker", label: "Dải LIVE kèm nút kèo", help: "Như trên các trang con" },
  { v: "match_list", label: "Danh sách trận + bộ lọc giải", help: "Khối chính của trang chủ" },
  { v: "standings", label: "Bảng xếp hạng", help: "Chọn giải ở ô “Giải đấu”" },
  { v: "game_cards", label: "Thẻ trò chơi (Baccarat, Nổ Hũ, Bắn Cá)", help: "Lấy theo menu: mục ẩn/khóa sẽ không hiện" },
];


/* ============================ Loại khối ============================ */

export interface BlockTypeDef { type: string; label: string; icon: string; description: string; fields: FieldDef[]; defaults: Record<string, unknown> }

export const BLOCK_TYPES: BlockTypeDef[] = [
  {
    type: "hero", label: "Banner lớn (Hero)", icon: "🖼️", description: "Tiêu đề nổi bật, mô tả, nút bấm, ảnh/emoji",
    fields: [
      { key: "layout", label: "Kiểu hiển thị", kind: "select", options: [{ v: "compact", label: "Gọn (1 dòng)" }, { v: "banner", label: "Banner lớn" }] },
      { key: "emoji", label: "Emoji/biểu tượng", kind: "text", max: 8 },
      { key: "image", label: "Ảnh (URL)", kind: "image", help: "Kiểu Banner: làm ảnh nền; kiểu Gọn: thay emoji" },
      { key: "title", label: "Tiêu đề", kind: "text", max: 120 },
      { key: "highlight", label: "Phần tiêu đề tô màu", kind: "text", max: 80 },
      { key: "subtitle", label: "Mô tả (đã đăng nhập)", kind: "text", max: 240 },
      { key: "subtitleGuest", label: "Mô tả (khách chưa đăng nhập)", kind: "text", max: 240, help: "Để trống = dùng mô tả trên" },
      { key: "ctaText", label: "Chữ trên nút (đã đăng nhập)", kind: "text", max: 40 },
      { key: "ctaHref", label: "Liên kết nút (đã đăng nhập)", kind: "link" },
      { key: "ctaTextGuest", label: "Chữ trên nút (khách)", kind: "text", max: 40 },
      { key: "ctaHrefGuest", label: "Liên kết nút (khách)", kind: "link" },
    ],
    defaults: { layout: "banner", emoji: "⚽", image: "", title: "Tiêu đề mới", highlight: "", subtitle: "Mô tả ngắn", subtitleGuest: "", ctaText: "Xem ngay", ctaHref: "/", ctaTextGuest: "", ctaHrefGuest: "" },
  },
  {
    type: "text", label: "Văn bản", icon: "📝", description: "Tiêu đề và đoạn văn",
    fields: [
      { key: "heading", label: "Tiêu đề", kind: "text", max: 200 },
      { key: "level", label: "Thẻ tiêu đề", kind: "select", options: [{ v: "h1", label: "H1" }, { v: "h2", label: "H2" }, { v: "h3", label: "H3" }, { v: "p", label: "Chữ thường" }] },
      { key: "size", label: "Cỡ chữ tiêu đề", kind: "select", options: [{ v: "plain", label: "Không định dạng" }, { v: "sm", label: "Nhỏ" }, { v: "md", label: "Vừa" }, { v: "lg", label: "Lớn" }, { v: "xl", label: "Rất lớn" }] },
      { key: "body", label: "Nội dung", kind: "textarea", max: 4000, help: "Xuống dòng 2 lần để tách đoạn" },
    ],
    defaults: { heading: "Tiêu đề", level: "h2", size: "md", body: "Nội dung văn bản…" },
  },
  {
    type: "image", label: "Hình ảnh", icon: "🏞️", description: "Một ảnh, có thể bấm mở liên kết",
    fields: [
      { key: "src", label: "Ảnh (URL)", kind: "image" },
      { key: "alt", label: "Mô tả ảnh (alt)", kind: "text", max: 160 },
      { key: "href", label: "Liên kết khi bấm", kind: "link" },
      { key: "caption", label: "Chú thích", kind: "text", max: 200 },
      { key: "maxWidth", label: "Rộng tối đa (px, 0 = đầy)", kind: "number", min: 0, max: 2000 },
    ],
    defaults: { src: "", alt: "", href: "", caption: "", maxWidth: 0 },
  },
  {
    type: "slider", label: "Trình chiếu ảnh (Slider)", icon: "🎞️", description: "Nhiều ảnh tự chuyển",
    fields: [
      { key: "items", label: "Ảnh", kind: "list", maxItems: 12, fields: [
        { key: "src", label: "Ảnh (URL)", kind: "image" }, { key: "alt", label: "Mô tả", kind: "text", max: 160 },
        { key: "href", label: "Liên kết", kind: "link" }, { key: "caption", label: "Chú thích", kind: "text", max: 160 },
      ] },
      { key: "interval", label: "Thời gian mỗi ảnh (giây)", kind: "number", min: 2, max: 30 },
      { key: "height", label: "Chiều cao (px)", kind: "number", min: 120, max: 800 },
    ],
    defaults: { items: [], interval: 5, height: 280 },
  },
  {
    type: "button", label: "Nút bấm (CTA)", icon: "🔘", description: "Một nút dẫn tới trang/ liên kết",
    fields: [
      { key: "text", label: "Chữ trên nút", kind: "text", max: 60 },
      { key: "href", label: "Liên kết", kind: "link" },
      { key: "newTab", label: "Mở tab mới", kind: "bool" },
      { key: "variant", label: "Kiểu nút", kind: "select", options: [{ v: "primary", label: "Nổi bật" }, { v: "outline", label: "Viền" }, { v: "ghost", label: "Nhẹ" }] },
      { key: "size", label: "Cỡ", kind: "select", options: [{ v: "sm", label: "Nhỏ" }, { v: "md", label: "Vừa" }, { v: "lg", label: "Lớn" }] },
    ],
    defaults: { text: "Bấm vào đây", href: "/", newTab: false, variant: "primary", size: "md" },
  },
  {
    type: "link_grid", label: "Lưới liên kết / thẻ tin", icon: "🔗", description: "Tiêu đề + nhiều thẻ liên kết",
    fields: [
      { key: "title", label: "Tiêu đề khu vực", kind: "text", max: 120 },
      { key: "moreText", label: "Chữ “Xem tất cả”", kind: "text", max: 40 },
      { key: "moreHref", label: "Liên kết “Xem tất cả”", kind: "link" },
      { key: "columns", label: "Số cột (máy tính)", kind: "number", min: 1, max: 4 },
      { key: "items", label: "Thẻ", kind: "list", maxItems: 24, fields: [
        { key: "category", label: "Nhãn nhỏ", kind: "text", max: 40 }, { key: "title", label: "Tiêu đề", kind: "text", max: 160 },
        { key: "href", label: "Liên kết", kind: "link" }, { key: "image", label: "Ảnh (URL)", kind: "image" },
      ] },
    ],
    defaults: { title: "Liên kết", moreText: "", moreHref: "", columns: 3, items: [] },
  },
  {
    type: "embed", label: "Nhúng (iframe)", icon: "🧩", description: "Nhúng video/bản đồ/… chỉ chấp nhận https://",
    fields: [
      { key: "src", label: "Địa chỉ nhúng (https://)", kind: "iframe" },
      { key: "title", label: "Tiêu đề (cho trình đọc màn hình)", kind: "text", max: 120 },
      { key: "height", label: "Chiều cao (px)", kind: "number", min: 80, max: 1600 },
    ],
    defaults: { src: "", title: "Nội dung nhúng", height: 360 },
  },
  {
    type: "html", label: "Nội dung tự do (HTML an toàn)", icon: "🧾", description: "Viết HTML; script/iframe/sự kiện bị loại bỏ tự động",
    fields: [{ key: "content", label: "HTML", kind: "html", max: 20000, help: "Cho phép: p, b, i, a, img, ul/ol, h1-h6, table… Không cho phép script, style, iframe, onclick…" }],
    defaults: { content: "<p>Nội dung <b>mới</b></p>" },
  },
  {
    type: "spacer", label: "Khoảng trống / đường kẻ", icon: "➖", description: "Tạo khoảng cách giữa các khối",
    fields: [{ key: "height", label: "Chiều cao (px)", kind: "number", min: 0, max: 400 }, { key: "line", label: "Có đường kẻ", kind: "bool" }],
    defaults: { height: 24, line: false },
  },
  {
    type: "widget", label: "Mô-đun có sẵn (trận đấu, BXH, trò chơi…)", icon: "⚙️", description: "Các khối động của trang web",
    fields: [
      { key: "widget", label: "Mô-đun", kind: "select", options: WIDGETS.map((w) => ({ v: w.v, label: w.label })) },
      { key: "league", label: "Giải đấu (cho Bảng xếp hạng)", kind: "select", options: leagues.map((l) => ({ v: l.slug, label: `${l.flag} ${l.name}` })) },
      { key: "title", label: "Tiêu đề (tùy chọn)", kind: "text", max: 120 },
    ],
    defaults: { widget: "match_list", league: leagues[0]?.slug ?? "", title: "" },
  },
  {
    type: "site_footer", label: "Chân trang", icon: "🔻", description: "Lấy nội dung ở Cài đặt chung › Chân trang",
    fields: [],
    defaults: {},
  },
];

export const blockTypeDef = (t: string) => BLOCK_TYPES.find((b) => b.type === t);

/* ============================ Mặc định ============================ */

export const EMPTY_STYLE: BlockStyle = { bg: "", bgImage: "", text: "", padTop: 0, padBottom: 0, padX: 0, marginTop: 0, container: false, radius: 0, align: "", animation: "none", hideOn: "none" };

const st = (s: Partial<BlockStyle>): BlockStyle => ({ ...EMPTY_STYLE, ...s });

/** Khối mặc định của trang chủ – tái hiện y nguyên trang chủ trước khi có CMS. */
export const HOME_DEFAULT_BLOCKS: Block[] = [
  { id: "home-seo", type: "text", name: "Tiêu đề SEO", hidden: false, zone: "main", style: st({}), data: { heading: "GLOBAL FOOTBALL - Tỷ số, lịch thi đấu và tin tức bóng đá quốc tế", level: "h1", size: "plain", body: "Theo dõi tỷ số bóng đá trực tuyến, lịch thi đấu đầy đủ và tin tức bóng đá quốc tế mới nhất mỗi ngày tại GLOBAL FOOTBALL." } },
  { id: "home-header", type: "widget", name: "Thanh đầu trang", hidden: false, zone: "main", style: st({}), data: { widget: "home_header", league: "premier-league", title: "" } },
  { id: "home-live", type: "widget", name: "Dải trận LIVE", hidden: false, zone: "main", style: st({}), data: { widget: "live_strip", league: "premier-league", title: "" } },
  { id: "home-hero", type: "hero", name: "Banner chào mừng", hidden: false, zone: "main", style: st({ container: true, padX: 12, padTop: 12 }), data: { layout: "compact", emoji: "⚽", image: "", title: "THẾ GIỚI BÓNG ĐÁ", highlight: "TRONG TẦM TAY", subtitle: "Dự đoán miễn phí bằng điểm ảo", subtitleGuest: "Đăng nhập để tham gia dự đoán bằng điểm ảo", ctaText: "Xem", ctaHref: "/predictions", ctaTextGuest: "Đăng nhập", ctaHrefGuest: "/login" } },
  { id: "home-matches", type: "widget", name: "Danh sách trận đấu", hidden: false, zone: "main", style: st({ container: true, padX: 12, padTop: 12 }), data: { widget: "match_list", league: "premier-league", title: "" } },
  { id: "home-news", type: "link_grid", name: "Tin tức bóng đá", hidden: false, zone: "main", style: st({ container: true, padX: 12, marginTop: 32 }), data: { title: "Tin tức bóng đá", moreText: "Xem tất cả", moreHref: "/news", columns: 3, items: [
    { category: "TIN QUỐC TẾ", title: "Những câu chuyện đáng chú ý của bóng đá thế giới", href: "/news", image: "" },
    { category: "CHUYỂN NHƯỢNG", title: "Thị trường chuyển nhượng và những thương vụ được quan tâm", href: "/news", image: "" },
    { category: "PHÂN TÍCH", title: "Chiến thuật và những cuộc đối đầu đáng chờ đợi", href: "/news", image: "" },
  ] } },
  { id: "home-footer", type: "site_footer", name: "Chân trang", hidden: false, zone: "main", style: st({}), data: {} },
];

export const DEFAULT_BOTTOM_NAV: BottomNavItem[] = [
  { id: "bn-home", kind: "link", label: "Trang chủ", href: "/", icon: "House", hidden: false },
  { id: "bn-fixtures", kind: "link", label: "Lịch đấu", href: "/fixtures", icon: "CalendarDays", hidden: false },
  { id: "bn-slip", kind: "slip", label: "Vé cược", href: "", icon: "Ticket", hidden: false },
  { id: "bn-standings", kind: "link", label: "BXH", href: "/standings", icon: "Trophy", hidden: false },
  { id: "bn-account", kind: "account", label: "Tài khoản", href: "", icon: "User", hidden: false },
];

export const DEFAULT_SETTINGS: SiteSettings = {
  brand: { name1: "GLOBAL", name2: "FOOTBALL", logoEmoji: "⚽", logoUrl: "", tagline: "Tỷ số, lịch thi đấu và tin tức bóng đá quốc tế", faviconEmoji: "", metaTitle: "GLOBAL FOOTBALL", metaDescription: "Tỷ số, lịch thi đấu và tin tức bóng đá quốc tế" },
  colors: { primary: "#10b981", accent: "#ef4444", darkBg: "#0b1116", darkSurface: "#131a2a", darkText: "#ededed", lightBg: "#f8fafc", lightSurface: "#ffffff", lightText: "#0f172a" },
  typography: { scale: 100, font: "inter" },
  header: { showViewToggles: true },
  footer: { brandVisible: true, text: "Điểm ảo miễn phí – không nạp, không rút, không quy đổi ra tiền. © 2026 GLOBAL FOOTBALL.", shellText: "© 2026 GLOBAL FOOTBALL • Dữ liệu minh họa", links: [] },
  announcement: { enabled: false, text: "", href: "", bg: "#10b981", color: "#000000", marquee: true, speed: 20, dismissible: true, scope: "all" },
  effects: { blockAnimations: true, particles: "none", particleCount: 40, buttonGlow: false, homeOnly: false },
  bottomNav: { enabled: true, items: DEFAULT_BOTTOM_NAV },
};

export function defaultConfig(): SiteConfig {
  return JSON.parse(JSON.stringify({ v: 1, updatedAt: "", updatedBy: "", settings: DEFAULT_SETTINGS, pages: {}, blocks: { "/": HOME_DEFAULT_BLOCKS }, customPages: [] })) as SiteConfig;
}

/* ============================ Chuẩn hóa / kiểm tra ============================ */

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const num = (v: unknown, d: number, min: number, max: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : d;
};
const pick = <T extends string>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d);
const txt = (v: unknown, d: string, max: number) => (typeof v === "string" ? cleanText(v, max) : d);
/** Emoji/ký hiệu ngắn: bỏ < > & ngoặc */
export const cleanIcon = (v: unknown, max = 8) => (typeof v === "string" ? v.replace(/[<>"'&`]/g, "").trim().slice(0, max) : "");
const linkOr = (v: unknown, d: string) => (typeof v === "string" ? cleanLink(v) : d);

export const newId = (p = "b") => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const cleanId = (v: unknown, p: string) => (typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : newId(p));

export function normalizeField(f: FieldDef, v: unknown, d: unknown): unknown {
  switch (f.kind) {
    case "text": return typeof v === "string" ? cleanText(v, f.max ?? 200) : (d ?? "");
    case "textarea": return typeof v === "string" ? cleanText(v, f.max ?? 4000) : (d ?? "");
    case "link": return typeof v === "string" ? cleanLink(v) : (d ?? "");
    case "image": return typeof v === "string" ? cleanImage(v) : (d ?? "");
    case "iframe": return typeof v === "string" ? cleanIframe(v) : (d ?? "");
    case "color": return cleanColor(v, typeof d === "string" ? d : "");
    case "number": return num(v, typeof d === "number" ? d : (f.min ?? 0), f.min ?? -1e9, f.max ?? 1e9);
    case "bool": return bool(v, typeof d === "boolean" ? d : false);
    case "select": { const opts = (f.options ?? []).map((o) => o.v); return opts.includes(v as string) ? v : (opts.includes(d as string) ? d : opts[0] ?? ""); }
    case "html": return typeof v === "string" ? sanitizeHtml(v, f.max ?? 20000) : (d ?? "");
    case "list": {
      if (!Array.isArray(v)) return Array.isArray(d) ? d : [];
      return v.slice(0, f.maxItems ?? 20).map((it) => { const o = obj(it); const r: Obj = {}; for (const sf of f.fields ?? []) r[sf.key] = normalizeField(sf, o[sf.key], sf.kind === "number" ? sf.min ?? 0 : sf.kind === "bool" ? false : ""); return r; });
    }
  }
}

export function normalizeStyle(v: unknown): BlockStyle {
  const s = obj(v);
  return {
    bg: cleanColor(s.bg, ""),
    bgImage: cleanImage(s.bgImage),
    text: cleanColor(s.text, ""),
    padTop: num(s.padTop, 0, 0, 200),
    padBottom: num(s.padBottom, 0, 0, 200),
    padX: num(s.padX, 0, 0, 120),
    marginTop: num(s.marginTop, 0, 0, 200),
    container: bool(s.container, false),
    radius: num(s.radius, 0, 0, 48),
    align: pick(s.align, ["", "left", "center", "right"] as const, ""),
    animation: pick(s.animation, ["none", "fade", "slide-up", "slide-left", "zoom"] as const, "none"),
    hideOn: pick(s.hideOn, ["none", "mobile", "desktop"] as const, "none"),
  };
}

export function normalizeBlock(v: unknown): Block | null {
  const b = obj(v);
  const def = blockTypeDef(String(b.type));
  if (!def) return null;
  const raw = obj(b.data);
  const data: Obj = {};
  for (const f of def.fields) data[f.key] = normalizeField(f, raw[f.key], def.defaults[f.key]);
  return {
    id: cleanId(b.id, "b"),
    type: def.type,
    name: txt(b.name, def.label, 80) || def.label,
    hidden: bool(b.hidden, false),
    zone: pick(b.zone, ["main", "top", "bottom"] as const, "main"),
    style: normalizeStyle(b.style),
    data,
  };
}

export function normalizeBlocks(v: unknown, max = 60): Block[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const out: Block[] = [];
  for (const it of v.slice(0, max)) {
    const b = normalizeBlock(it);
    if (!b) continue;
    if (seen.has(b.id)) b.id = newId("b");
    seen.add(b.id);
    out.push(b);
  }
  return out;
}

/** Đường dẫn trang hợp lệ làm khóa: "/", "/news", "/p/khuyen-mai". */
export const cleanPagePath = (v: unknown): string | null => (typeof v === "string" && /^\/[a-z0-9\-/]{0,80}$/.test(v) && !v.includes("//") ? (v.length > 1 ? v.replace(/\/$/, "") : v) : null);
export const cleanSlug = (v: unknown): string | null => (typeof v === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) && v.length <= 60 ? v : null);

export function normalizeSettings(v: unknown): SiteSettings {
  const s = obj(v);
  const D = DEFAULT_SETTINGS;
  const br = obj(s.brand), co = obj(s.colors), ty = obj(s.typography), he = obj(s.header), fo = obj(s.footer), an = obj(s.announcement), ef = obj(s.effects), bn = obj(s.bottomNav);
  const links: FooterLink[] = Array.isArray(fo.links)
    ? fo.links.slice(0, 20).map((l) => { const o = obj(l); return { label: txt(o.label, "", 60), href: cleanLink(o.href), newTab: bool(o.newTab, false) }; }).filter((l) => l.label && l.href)
    : D.footer.links;
  let items: BottomNavItem[] = Array.isArray(bn.items)
    ? bn.items.slice(0, 8).map((it) => { const o = obj(it); const kind = pick(o.kind, ["link", "slip", "account"] as const, "link"); return { id: cleanId(o.id, "bn"), kind, label: txt(o.label, "", 24), href: kind === "link" ? cleanLink(o.href) : "", icon: cleanIcon(o.icon, 16), hidden: bool(o.hidden, false) }; }).filter((it) => it.label && (it.kind !== "link" || it.href))
    : D.bottomNav.items;
  if (!items.length) items = D.bottomNav.items;
  return {
    brand: {
      name1: txt(br.name1, D.brand.name1, 30), name2: txt(br.name2, D.brand.name2, 30),
      logoEmoji: br.logoEmoji === undefined ? D.brand.logoEmoji : cleanIcon(br.logoEmoji), logoUrl: cleanImage(br.logoUrl),
      tagline: txt(br.tagline, D.brand.tagline, 160), faviconEmoji: br.faviconEmoji === undefined ? D.brand.faviconEmoji : cleanIcon(br.faviconEmoji, 4),
      metaTitle: txt(br.metaTitle, D.brand.metaTitle, 80) || D.brand.metaTitle, metaDescription: txt(br.metaDescription, D.brand.metaDescription, 300),
    },
    colors: {
      primary: cleanColor(co.primary, D.colors.primary), accent: cleanColor(co.accent, D.colors.accent),
      darkBg: cleanColor(co.darkBg, D.colors.darkBg), darkSurface: cleanColor(co.darkSurface, D.colors.darkSurface), darkText: cleanColor(co.darkText, D.colors.darkText),
      lightBg: cleanColor(co.lightBg, D.colors.lightBg), lightSurface: cleanColor(co.lightSurface, D.colors.lightSurface), lightText: cleanColor(co.lightText, D.colors.lightText),
    },
    typography: { scale: num(ty.scale, D.typography.scale, 80, 130), font: pick(ty.font, FONT_PRESETS.map((f) => f.v), D.typography.font) },
    header: { showViewToggles: bool(he.showViewToggles, D.header.showViewToggles) },
    footer: { brandVisible: bool(fo.brandVisible, D.footer.brandVisible), text: txt(fo.text, D.footer.text, 500), shellText: txt(fo.shellText, D.footer.shellText, 300), links },
    announcement: {
      enabled: bool(an.enabled, D.announcement.enabled), text: txt(an.text, D.announcement.text, 300), href: linkOr(an.href, D.announcement.href),
      bg: cleanColor(an.bg, D.announcement.bg), color: cleanColor(an.color, D.announcement.color), marquee: bool(an.marquee, D.announcement.marquee),
      speed: num(an.speed, D.announcement.speed, 5, 120), dismissible: bool(an.dismissible, D.announcement.dismissible), scope: pick(an.scope, ["all", "home"] as const, D.announcement.scope),
    },
    effects: {
      blockAnimations: bool(ef.blockAnimations, D.effects.blockAnimations),
      particles: pick(ef.particles, PARTICLE_OPTIONS.map((p) => p.v), D.effects.particles),
      particleCount: num(ef.particleCount, D.effects.particleCount, 5, 150), buttonGlow: bool(ef.buttonGlow, D.effects.buttonGlow), homeOnly: bool(ef.homeOnly, D.effects.homeOnly),
    },
    bottomNav: { enabled: bool(bn.enabled, D.bottomNav.enabled), items },
  };
}

export function normalizePages(v: unknown): Record<string, PageState> {
  const out: Record<string, PageState> = {};
  for (const [k, val] of Object.entries(obj(v)).slice(0, 300)) {
    const p = cleanPagePath(k);
    if (!p || p === "/" || p === "/login" || p.startsWith("/admin") || p.startsWith("/api")) continue;
    const o = obj(val);
    out[p] = { enabled: bool(o.enabled, true), message: txt(o.message, "", 300) };
  }
  return out;
}

export function normalizeCustomPages(v: unknown): CustomPage[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const out: CustomPage[] = [];
  for (const it of v.slice(0, 100)) {
    const o = obj(it);
    const slug = cleanSlug(o.slug);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push({ slug, title: txt(o.title, slug, 120) || slug, description: txt(o.description, "", 300), enabled: bool(o.enabled, true) });
  }
  return out;
}

/** Chuẩn hóa toàn bộ cấu hình (dùng khi đọc CSDL và khi nhập file JSON). */
export function normalizeConfig(v: unknown): SiteConfig {
  const c = obj(v);
  const blocks: Record<string, Block[]> = {};
  const rawBlocks = obj(c.blocks);
  for (const [k, list] of Object.entries(rawBlocks).slice(0, 200)) {
    const p = cleanPagePath(k);
    if (p) blocks[p] = normalizeBlocks(list);
  }
  if (!("/" in rawBlocks)) blocks["/"] = JSON.parse(JSON.stringify(HOME_DEFAULT_BLOCKS));
  return {
    v: 1,
    updatedAt: typeof c.updatedAt === "string" ? c.updatedAt.slice(0, 40) : "",
    updatedBy: txt(c.updatedBy, "", 60),
    settings: normalizeSettings(c.settings),
    pages: normalizePages(c.pages),
    blocks,
    customPages: normalizeCustomPages(c.customPages),
  };
}

/** Trang đang bị Admin tạm đóng? (khớp đúng hoặc trang con). Trả về thông báo nếu bị đóng. */
export function closedPageFor(path: string, cfg: SiteConfig): { label: string; message: string } | null {
  if (path === "/" || path.startsWith("/admin") || path.startsWith("/api") || path === "/login") return null;
  for (const [p, s] of Object.entries(cfg.pages)) {
    if (s.enabled) continue;
    if (path === p || path.startsWith(p + "/")) return { label: p, message: s.message };
  }
  const m = /^\/p\/([a-z0-9-]+)/.exec(path);
  if (m) {
    const cp = cfg.customPages.find((x) => x.slug === m[1]);
    if (cp && !cp.enabled) return { label: cp.title, message: "" };
  }
  return null;
}
