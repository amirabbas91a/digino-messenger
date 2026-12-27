import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import {
  getUserById,
  listChatMessages,
  markChatRead,
  modifyMessage,
  sendMessage,
  toggleReaction,
  voteInPoll,
} from "@/lib/store";
import type { MessageFileMeta, MessageKind } from "@/lib/types";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  await markChatRead(id, session.userId);
  const messages = await listChatMessages(id, session.userId);
  return NextResponse.json({ messages });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const sender = await getUserById(session.userId);
    if (!sender) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = (await req.json()) as {
      kind?: MessageKind;
      text?: string;
      spoiler?: boolean;
      silent?: boolean;
      selfDestructSec?: number;
      replyToId?: string;
      replyPreview?: { senderName: string; text: string };
      forwardedFrom?: string;
      voiceDurationSec?: number;
      voiceNodeId?: string;
      fileMeta?: MessageFileMeta;
      poll?: { question: string; options: string[] };
    };

    const result = await sendMessage(id, sender, body);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 403 });
    }
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    const body = (await req.json()) as {
      action: "react" | "vote" | "edit" | "delete" | "pin";
      messageId: string;
      emoji?: string;
      optionId?: string;
      newText?: string;
    };

    if (body.action === "react" && body.emoji) {
      await toggleReaction(id, body.messageId, session.userId, body.emoji);
    } else if (body.action === "vote" && body.optionId) {
      await voteInPoll(id, body.messageId, session.userId, body.optionId);
    } else if (
      body.action === "edit" ||
      body.action === "delete" ||
      body.action === "pin"
    ) {
      await modifyMessage(
        id,
        body.messageId,
        session.userId,
        body.action,
        body.newText
      );
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const messages = await listChatMessages(id, session.userId);
    return NextResponse.json({ ok: true, messages });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 500 }
    );
  }
}
