import { NextResponse } from "next/server";
import { ObjectId, type Filter, type UpdateFilter } from "mongodb";
import { getCurrentSession } from "@/lib/auth";
import { can } from "@/lib/roles";
import { createSupportMessage, getSupportTickets, type SupportTicket } from "@/lib/support";

const MAX_REPLY_LENGTH = 2_000;

type AdminRequestBody = { id?: unknown; reply?: unknown; status?: unknown };

async function getSupportStaff() {
  const session = await getCurrentSession();
  if (!session?.staffRole || !can(session.staffRole, "support")) return null;
  return session;
}

function serializeTicket(ticket: SupportTicket) {
  return {
    id: ticket._id.toHexString(),
    name: ticket.name,
    email: ticket.email,
    status: ticket.status,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
    messages: ticket.messages.map((message) => ({
      id: message.id,
      sender: message.sender,
      name: message.name,
      body: message.body,
      createdAt: message.createdAt.toISOString(),
    })),
  };
}

export async function GET(request: Request) {
  const session = await getSupportStaff();
  if (!session) return NextResponse.json({ message: "Bạn không có quyền quản lý yêu cầu CSKH." }, { status: 403 });

  const status = new URL(request.url).searchParams.get("status");
  if (status && status !== "open" && status !== "closed") {
    return NextResponse.json({ message: "Bộ lọc trạng thái không hợp lệ." }, { status: 400 });
  }

  try {
    const filter: Filter<SupportTicket> = status === "open" || status === "closed" ? { status } : {};
    const tickets = await (await getSupportTickets())
      .find(filter)
      .sort({ updatedAt: -1 })
      .limit(100)
      .toArray();
    return NextResponse.json({ tickets: tickets.map(serializeTicket) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Unable to load support inbox", error);
    return NextResponse.json({ message: "Không thể tải hộp thư CSKH. Kiểm tra cấu hình MongoDB." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSupportStaff();
  if (!session) return NextResponse.json({ message: "Bạn không có quyền quản lý yêu cầu CSKH." }, { status: 403 });

  let body: AdminRequestBody;
  try {
    body = await request.json() as AdminRequestBody;
  } catch {
    return NextResponse.json({ message: "Yêu cầu không hợp lệ." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const reply = typeof body.reply === "string" ? body.reply.trim() : "";
  const status = body.status;
  if (!ObjectId.isValid(id)) return NextResponse.json({ message: "Mã yêu cầu không hợp lệ." }, { status: 400 });
  if (body.reply !== undefined && (!reply || reply.length > MAX_REPLY_LENGTH)) {
    return NextResponse.json({ message: `Phản hồi cần có từ 1 đến ${MAX_REPLY_LENGTH} ký tự.` }, { status: 400 });
  }
  if (status !== undefined && status !== "open" && status !== "closed") {
    return NextResponse.json({ message: "Trạng thái không hợp lệ." }, { status: 400 });
  }
  if (!reply && status === undefined) {
    return NextResponse.json({ message: "Cần có nội dung phản hồi hoặc trạng thái mới." }, { status: 400 });
  }

  try {
    const update: UpdateFilter<SupportTicket> = { $set: { updatedAt: new Date() } };
    if (status === "open" || status === "closed") update.$set = { updatedAt: new Date(), status };
    if (reply) update.$push = { messages: createSupportMessage("staff", session.username, reply) };

    const tickets = await getSupportTickets();
    const filter = { _id: new ObjectId(id) };
    const result = await tickets.updateOne(filter, update);
    if (!result.matchedCount) return NextResponse.json({ message: "Không tìm thấy yêu cầu." }, { status: 404 });

    const ticket = await tickets.findOne(filter);
    if (!ticket) return NextResponse.json({ message: "Không tìm thấy yêu cầu sau khi cập nhật." }, { status: 404 });
    return NextResponse.json({ ticket: serializeTicket(ticket) });
  } catch (error) {
    console.error("Unable to update support ticket", error);
    return NextResponse.json({ message: "Không thể cập nhật yêu cầu CSKH lúc này." }, { status: 503 });
  }
}
