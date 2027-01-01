import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import {
  createSupportMessage,
  createSupportToken,
  getSupportTickets,
  hashSupportToken,
  type SupportTicket,
} from "@/lib/support";

const MAX_BODY_LENGTH = 2_000;
const MAX_REQUEST_BYTES = 8_192;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

type RequestBody = {
  ticketId?: unknown;
  token?: unknown;
  name?: unknown;
  email?: unknown;
  message?: unknown;
};

async function readBody(request: Request): Promise<RequestBody | null> {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) return null;

  try {
    const text = await request.text();
    if (text.length > MAX_REQUEST_BYTES) return null;
    const body: unknown = JSON.parse(text);
    return body && typeof body === "object" ? body as RequestBody : null;
  } catch {
    return null;
  }
}

function messageText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function publicMessages(ticket: SupportTicket) {
  return ticket.messages.map((message) => ({
    id: message.id,
    sender: message.sender,
    name: message.name,
    body: message.body,
    createdAt: message.createdAt.toISOString(),
  }));
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = params.get("id") ?? "";
  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "") ?? "";
  if (!ObjectId.isValid(id) || !TOKEN_PATTERN.test(token)) {
    return NextResponse.json({ message: "Không tìm thấy cuộc trò chuyện." }, { status: 404 });
  }

  try {
    const ticket = await (await getSupportTickets()).findOne({
      _id: new ObjectId(id),
      customerTokenHash: hashSupportToken(token),
    });
    if (!ticket) return NextResponse.json({ message: "Không tìm thấy cuộc trò chuyện." }, { status: 404 });
    return NextResponse.json({
      id: ticket._id.toHexString(),
      status: ticket.status,
      messages: publicMessages(ticket),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Unable to load support conversation", error);
    return NextResponse.json({ message: "Dịch vụ CSKH tạm thời không khả dụng." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const body = await readBody(request);
  if (!body) return NextResponse.json({ message: "Yêu cầu không hợp lệ." }, { status: 400 });

  const message = messageText(body.message);
  if (!message || message.length > MAX_BODY_LENGTH) {
    return NextResponse.json({ message: `Tin nhắn cần có từ 1 đến ${MAX_BODY_LENGTH} ký tự.` }, { status: 400 });
  }

  const ticketId = typeof body.ticketId === "string" ? body.ticketId : "";
  if (ticketId) {
    const token = typeof body.token === "string" ? body.token : "";
    if (!ObjectId.isValid(ticketId) || !TOKEN_PATTERN.test(token)) {
      return NextResponse.json({ message: "Không tìm thấy cuộc trò chuyện." }, { status: 404 });
    }

    try {
      const tickets = await getSupportTickets();
      const filter = { _id: new ObjectId(ticketId), customerTokenHash: hashSupportToken(token) };
      const ticket = await tickets.findOne(filter);
      if (!ticket) return NextResponse.json({ message: "Không tìm thấy cuộc trò chuyện." }, { status: 404 });
      if (ticket.status === "closed") {
        return NextResponse.json({ message: "Cuộc trò chuyện đã đóng. Hãy bắt đầu yêu cầu mới." }, { status: 409 });
      }

      const result = await tickets.updateOne(
        { ...filter, status: "open" },
        {
          $push: { messages: createSupportMessage("customer", ticket.name, message) },
          $set: { updatedAt: new Date() },
        },
      );
      if (!result.matchedCount) {
        return NextResponse.json({ message: "Cuộc trò chuyện đã đóng. Hãy bắt đầu yêu cầu mới." }, { status: 409 });
      }
      return NextResponse.json({ ok: true });
    } catch (error) {
      console.error("Unable to append support message", error);
      return NextResponse.json({ message: "Không thể gửi tin nhắn lúc này." }, { status: 503 });
    }
  }

  const name = messageText(body.name).slice(0, 80);
  const email = messageText(body.email).slice(0, 254) || null;
  if (!name) return NextResponse.json({ message: "Vui lòng nhập tên của bạn." }, { status: 400 });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ message: "Email không hợp lệ." }, { status: 400 });
  }

  try {
    const token = createSupportToken();
    const createdAt = new Date();
    const ticket: SupportTicket = {
      _id: new ObjectId(),
      customerTokenHash: hashSupportToken(token),
      name,
      email,
      status: "open",
      messages: [createSupportMessage("customer", name, message)],
      createdAt,
      updatedAt: createdAt,
    };
    const result = await (await getSupportTickets()).insertOne(ticket);
    return NextResponse.json({
      id: result.insertedId.toHexString(),
      token,
      status: ticket.status,
      messages: ticket.messages.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
      })),
    }, { status: 201 });
  } catch (error) {
    console.error("Unable to create support conversation", error);
    return NextResponse.json({ message: "Không thể gửi yêu cầu CSKH lúc này." }, { status: 503 });
  }
}
