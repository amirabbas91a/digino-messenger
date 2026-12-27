import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import {
  addMemberByUsername,
  createGroupOrChannel,
  joinPublicChat,
  listUserChats,
  startDirectChat,
} from "@/lib/store";

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const chats = await listUserChats(session.userId);
  return NextResponse.json({ chats });
}

export async function POST(req: Request) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = (await req.json()) as {
      action?: "dm" | "secret" | "create" | "join" | "addMember";
      targetUserId?: string;
      selfDestructSec?: number;
      title?: string;
      kind?: "group" | "channel";
      handle?: string;
      description?: string;
      isPublic?: boolean;
      memberUsernames?: string[];
      chatId?: string;
      username?: string;
    };

    if ((body.action === "dm" || body.action === "secret") && body.targetUserId) {
      const chat = await startDirectChat(
        session.userId,
        body.targetUserId,
        body.action,
        body.selfDestructSec || 30
      );
      return NextResponse.json({ chat }, { status: 201 });
    }

    if (body.action === "join" && body.chatId) {
      const chat = await joinPublicChat(session.userId, body.chatId);
      if (!chat) return NextResponse.json({ error: "کانال یا گروه یافت نشد" }, { status: 404 });
      return NextResponse.json({ chat });
    }

    if (body.action === "addMember" && body.chatId && body.username) {
      const res = await addMemberByUsername(body.chatId, session.userId, body.username);
      if (res.error) return NextResponse.json({ error: res.error }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    const created = await createGroupOrChannel(session.userId, {
      title: body.title || "",
      kind: body.kind || "group",
      handle: body.handle,
      description: body.description,
      isPublic: body.isPublic,
      memberUsernames: body.memberUsernames,
    });
    if (created.error || !created.chat) {
      return NextResponse.json({ error: created.error || "Failed" }, { status: 400 });
    }
    return NextResponse.json({ chat: created.chat }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Chat error" },
      { status: 500 }
    );
  }
}
