import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import {
  addMessage,
  getActiveUser,
  recordStarTransaction,
  updateUserProfile,
} from "@/lib/store";
import type { MessageGiftMeta } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const session = await getSessionFromCookies();
    const user = await getActiveUser(session?.userId);
    const body = (await req.json()) as {
      action: "topup" | "sendGift" | "togglePremium";
      amount?: number;
      chatId?: string;
      gift?: Omit<MessageGiftMeta, "senderName">;
    };

    if (body.action === "topup") {
      const amt = Math.min(Math.max(Number(body.amount || 500), 50), 50000);
      const res = await recordStarTransaction(user.id, {
        title: `شارژ ${amt.toLocaleString("en-US")} Digi Stars`,
        amount: amt,
        kind: "credit",
      });
      return NextResponse.json(res);
    }

    if (body.action === "togglePremium") {
      const updated = await updateUserProfile(user.id, {
        isPremium: !user.isPremium,
      });
      return NextResponse.json({ user: updated });
    }

    if (body.action === "sendGift" && body.chatId && body.gift) {
      const cost = Number(body.gift.starsCost || 100);
      if (user.starsBalance < cost) {
        return NextResponse.json(
          { error: "موجودی Digi Stars کافی نیست" },
          { status: 400 }
        );
      }
      const txRes = await recordStarTransaction(user.id, {
        title: `ارسال هدیه ${body.gift.title}`,
        amount: -cost,
        kind: "gift",
      });
      const msgRes = await addMessage({
        chatId: body.chatId,
        senderId: user.id,
        senderName: user.displayName,
        senderPremium: user.isPremium,
        senderEmoji: user.premiumEmoji,
        kind: "gift",
        text: `🎁 هدیه ${body.gift.title} ارسال شد`,
        gift: {
          ...body.gift,
          senderName: user.displayName,
        },
      });
      return NextResponse.json({
        user: txRes.user,
        transaction: txRes.transaction,
        message: msgRes.message,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Stars error" },
      { status: 500 }
    );
  }
}
