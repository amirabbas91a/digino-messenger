import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { createStory, getActiveUser, listStories } from "@/lib/store";

export async function GET() {
  const stories = await listStories();
  return NextResponse.json({ stories });
}

export async function POST(req: Request) {
  try {
    const session = await getSessionFromCookies();
    const user = await getActiveUser(session?.userId);
    const body = (await req.json()) as {
      caption?: string;
      gradient?: string;
      mediaEmoji?: string;
      expiresHours?: number;
    };
    if (!body.caption?.trim()) {
      return NextResponse.json({ error: "متن استوری الزامی است" }, { status: 400 });
    }
    const story = await createStory({
      authorId: user.id,
      authorName: user.displayName,
      authorHandle: `@${user.username}`,
      authorColor: user.avatarColor,
      authorInitials: user.avatarInitials,
      authorPremium: user.isPremium,
      caption: body.caption.trim(),
      gradient:
        body.gradient ||
        "linear-gradient(150deg, #090A16 0%, #1E1B4B 48%, #5B21B6 100%)",
      mediaEmoji: body.mediaEmoji || "✦",
      expiresHours: body.expiresHours || 24,
    });
    return NextResponse.json({ story }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Create story failed" },
      { status: 500 }
    );
  }
}
