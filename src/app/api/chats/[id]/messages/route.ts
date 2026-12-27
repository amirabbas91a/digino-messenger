import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import {
  addMessage,
  editOrDeleteMessage,
  getActiveUser,
  listMessages,
  reactToMessage,
  votePoll,
} from "@/lib/store";
import type { MessageFileMeta, MessageGiftMeta, MessageKind } from "@/lib/types";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const messages = await listMessages(id);
  return NextResponse.json({ messages });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getSessionFromCookies();
    const user = await getActiveUser(session?.userId);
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
      voiceWaveform?: number[];
      voiceTranscript?: string;
      fileMeta?: MessageFileMeta;
      poll?: { question: string; options: string[] };
      gift?: MessageGiftMeta;
    };

    const pollPayload = body.poll
      ? {
          question: body.poll.question,
          totalVotes: 0,
          options: body.poll.options.map((t, i) => ({
            id: `opt_${Date.now()}_${i}`,
            text: t,
            votes: 0,
          })),
        }
      : undefined;

    const result = await addMessage({
      chatId: id,
      senderId: user.id,
      senderName: user.displayName,
      senderPremium: user.isPremium,
      senderEmoji: user.premiumEmoji,
      kind: body.kind || "text",
      text: body.text || "",
      spoiler: body.spoiler,
      silent: body.silent,
      selfDestructSec: body.selfDestructSec,
      replyToId: body.replyToId,
      replyPreview: body.replyPreview,
      forwardedFrom: body.forwardedFrom,
      voiceDurationSec: body.voiceDurationSec,
      voiceWaveform: body.voiceWaveform,
      voiceTranscript: body.voiceTranscript,
      fileMeta: body.fileMeta,
      poll: pollPayload,
      gift: body.gift,
    });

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
    const { id } = await context.params;
    const body = (await req.json()) as {
      action: "react" | "vote" | "edit" | "delete" | "pin";
      messageId: string;
      emoji?: string;
      isStarReaction?: boolean;
      optionId?: string;
      newText?: string;
    };

    if (body.action === "react" && body.emoji) {
      const updated = await reactToMessage(
        id,
        body.messageId,
        body.emoji,
        Boolean(body.isStarReaction)
      );
      return NextResponse.json({ message: updated });
    }
    if (body.action === "vote" && body.optionId) {
      const updated = await votePoll(id, body.messageId, body.optionId);
      return NextResponse.json({ message: updated });
    }
    if (body.action === "edit" || body.action === "delete" || body.action === "pin") {
      await editOrDeleteMessage(id, body.messageId, body.action, body.newText);
      const messages = await listMessages(id);
      return NextResponse.json({ ok: true, messages });
    }
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 500 }
    );
  }
}
