
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { isStaffRole, type StaffRole } from "@/lib/roles";

export type UserSession = {
  id: string;
  username: string;
  role: "admin" | "user";
  staffRole?: StaffRole | null;
  exp: number;
};

export async function getCurrentSession(): Promise<UserSession | null> {
  // Đọc cookie NGOÀI try/catch: nếu nuốt lỗi ở đây, Next sẽ prerender trang thành tĩnh
  // (luôn coi như chưa đăng nhập) — nguyên nhân lỗi sau khi đăng nhập.
  const cookieStore = await cookies();
  try {
    const secret = process.env.SESSION_SECRET;

    if (!secret || secret.length < 32) {
      return null;
    }

    const sessionCookie = cookieStore.get("gf_session")?.value;

    if (!sessionCookie) {
      return null;
    }

    const parts = sessionCookie.split(".");

    if (parts.length !== 2) {
      return null;
    }

    const [payload, signature] = parts;

    const expectedSignature = createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");

    const receivedBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSignature);

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as UserSession;

    if (
      !decoded.id ||
      typeof decoded.username !== "string" ||
      !["admin", "user"].includes(decoded.role) ||
      !Number.isFinite(decoded.exp) ||
      decoded.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    // Phiên cũ (trước khi có vai trò): GLOBAL/admin coi như Super Admin
    if (!isStaffRole(decoded.staffRole)) {
      decoded.staffRole = decoded.role === "admin" ? "super_admin" : null;
    }

    return decoded;
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<UserSession> {
  const session = await getCurrentSession();

  if (!session || session.role !== "admin") {
    throw new Error("Bạn không có quyền truy cập khu vực Admin.");
  }

  return session;
}

export async function requireStaff(): Promise<UserSession & { staffRole: StaffRole }> {
  const session = await getCurrentSession();
  if (!session || !session.staffRole) {
    throw new Error("Bạn không có quyền truy cập khu vực Admin.");
  }
  return session as UserSession & { staffRole: StaffRole };
}
