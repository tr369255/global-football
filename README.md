This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Quản lý giao diện (CMS) – `/admin/giao-dien`

Admin chỉnh toàn bộ trang mà không cần code:

- **Cài đặt chung**: tên web, logo, favicon, tiêu đề SEO, màu sắc (tối/sáng), phông & cỡ chữ, thanh thông báo chạy chữ, hiệu ứng (hạt rơi, nút phát sáng, hiệu ứng khối), chân trang, thanh điều hướng dưới.
- **Menu**: đổi tên, biểu tượng, kéo-thả sắp xếp, ẩn/hiện, khóa, xóa, thêm liên kết trong/ngoài (mở tab mới).
- **Khối nội dung**: trang chủ, trang tự tạo `/p/<slug>` và vùng đầu/cuối của các trang dùng `PublicShell`. Loại khối: hero, văn bản, ảnh, slider, nút, lưới liên kết, nhúng iframe (https), HTML an toàn, khoảng trống, mô-đun có sẵn (header, LIVE, danh sách trận, BXH, thẻ trò chơi), chân trang.
- **Trang & module**: bật/tắt từng trang (khách thấy “Tạm đóng”), tạo trang mới, thêm nhanh vào menu.
- **Sao lưu & phiên bản**: xuất/nhập JSON, khôi phục mặc định, 10 phiên bản gần nhất để hoàn tác.

Kỹ thuật:
- Dữ liệu lưu trong bảng `gf_predict_state` (key `site_cms`, `site_cms_history`), menu trong `gf_nav_items` (tự thêm cột `icon`, `new_tab`). Không cần migration tay.
- Đọc ở `app/layout.tsx` qua `getSiteConfig()` (`"use cache"` + tag `gf-site-config`, làm mới ngay khi lưu). CSDL lỗi → giá trị mặc định (`lib/site-config.ts`).
- Kiểm tra & làm sạch ở server: `lib/sanitize.ts` (HTML allowlist, URL, màu), `normalizeConfig()`.
- **Thêm trang mới**: tạo `app/<ten>/page.tsx` như bình thường. Nên thêm 1 dòng vào `SITE_PAGES` trong `lib/site-registry.ts`; nếu quên, `npm run build` (bước `prebuild` → `scripts/discover-routes.mjs`) vẫn tự phát hiện và đưa trang vào Admin.
- **Thêm loại khối mới**: thêm định nghĩa vào `BLOCK_TYPES` (`lib/site-config.ts`) và phần hiển thị trong `BlockView` (`components/site/BlockRenderer.tsx`) – form Admin tự sinh theo danh sách trường.
