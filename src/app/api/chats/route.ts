import { NextResponse } from "next/server";
import { boostChat, createChat, listChats } from "@/lib/store";
import type { ChatKind } from "@/lib/types";

export async function GET() {
  const chats = await listChats();
  return NextResponse.json({ chats });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      title?: string;
      kind?: ChatKind;
      description?: string;
    };
    if (!body.title?.trim()) {
      return NextResponse.json({ error: "عنوان گفتگو الزامی است" }, { status: 400 });
    }
    const chat = await createChat({
      title: body.title,
      kind: body.kind || "group",
      description: body.description,
    });
    return NextResponse.json({ chat }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Create chat failed" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as { action?: string; chatId?: string };
    if (body.action === "boost" && body.chatId) {
      const chat = await boostChat(body.chatId);
      if (!chat) return NextResponse.json({ error: "Chat not found" }, { status: 404 });
      return NextResponse.json({ chat });
    }
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Patch failed" },
      { status: 500 }
    );
  }
}
