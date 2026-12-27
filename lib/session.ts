
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

export type UserSession = {
  id: string | number;
  username: string;
  exp: number;
};

export async function getSession(): Promise<UserSession | null> {
  try {
    const sessionSecret = process.env.SESSION_SECRET;

    if (!sessionSecret || sessionSecret.length < 32) {
      return null;
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("gf_session")?.value;

    if (!token) return null;

    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [payload, signature] = parts;

    const expectedSignature = createHmac("sha256", sessionSecret)
      .update(payload)
      .digest();

    const receivedSignature = Buffer.from(signature, "base64url");

    if (
      receivedSignature.length !== expectedSignature.length ||
      !timingSafeEqual(receivedSignature, expectedSignature)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    if (
      !decoded ||
      (typeof decoded.id !== "string" &&
        typeof decoded.id !== "number") ||
      typeof decoded.username !== "string" ||
      typeof decoded.exp !== "number" ||
      decoded.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return {
      id: decoded.id,
      username: decoded.username,
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}
