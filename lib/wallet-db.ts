import type { NeonQueryFunction } from "@neondatabase/serverless";
import { getDb } from "@/lib/db";
import { DDL } from "@/lib/wallet-sql";

// ============================================================================
// GLOBAL WALLET – ví nội bộ cho thanh toán dịch vụ hợp pháp và hoàn tiền.
// - Hoàn toàn tách biệt với điểm dự đoán (gf_predict_*): không bảng, hàm hay API nào chuyển ví ↔ điểm.
// - Mọi thay đổi số dư chạy trong hàm PL/pgSQL (một giao dịch DB, khóa FOR UPDATE, idempotency).
// - Trigger chặn sửa số dư ngoài các hàm này và chặn sửa/xóa sổ cái, nhật ký.
// - Tiền lưu theo đơn vị nhỏ nhất (BIGINT), không dùng số thực.
// ============================================================================

type Sql = NeonQueryFunction<false, false>;


let ready: Promise<void> | null = null;

/** Tạo bảng, trigger và hàm của ví (chỉ thêm, an toàn khi chạy nhiều lần). */
export function ensureWallet(sql: Sql): Promise<void> {
  if (!ready) {
    ready = (async () => {
      for (const q of DDL) await sql.query(q);
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}

export async function getWalletDb(): Promise<Sql | null> {
  const sql = await getDb();
  if (!sql) return null;
  await ensureWallet(sql);
  return sql;
}

/** Thông báo lỗi tiếng Việt cho các mã lỗi do hàm ví ném ra. */
const ERRORS: Record<string, [number, string]> = {
  GW_SERVICE_UNAVAILABLE: [400, "Dịch vụ không còn được cung cấp."],
  GW_WALLET_FROZEN: [403, "Ví đang bị tạm khóa. Vui lòng liên hệ quản trị viên."],
  GW_INSUFFICIENT_FUNDS: [400, "Số dư không đủ."],
  GW_BAD_AMOUNT: [400, "Số tiền không hợp lệ."],
  GW_BAD_CURRENCY: [400, "Loại tiền không được hỗ trợ."],
  GW_TXN_NOT_FOUND: [404, "Không tìm thấy giao dịch."],
  GW_AMOUNT_MISMATCH: [400, "Số tiền xác nhận không khớp giao dịch."],
  GW_ORDER_NOT_FOUND: [404, "Không tìm thấy đơn hàng."],
  GW_REFUND_TOO_LARGE: [400, "Số tiền hoàn vượt quá số đã thanh toán còn lại."],
  GW_REFUND_NOT_FOUND: [404, "Không tìm thấy yêu cầu hoàn tiền."],
  GW_WALLET_NOT_FOUND: [404, "Không tìm thấy ví."],
  GW_DIRECT_BALANCE_EDIT_FORBIDDEN: [403, "Không được sửa số dư trực tiếp."],
};
export function walletError(e: unknown): { status: number; message: string } {
  const msg = String((e as { message?: string })?.message ?? "");
  const code = (e as { code?: string })?.code;
  for (const k of Object.keys(ERRORS)) if (msg.includes(k)) return { status: ERRORS[k][0], message: ERRORS[k][1] };
  if (code === "23505") return { status: 409, message: "Giao dịch trùng lặp, vui lòng tải lại." };
  return { status: 500, message: "Không xử lý được giao dịch. Vui lòng thử lại." };
}

/** Định dạng số tiền từ đơn vị nhỏ nhất. */
export const MINOR_UNITS: Record<string, number> = { USD: 2, KHR: 0, VND: 0 };
