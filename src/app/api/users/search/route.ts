import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { searchUsersAndChannels } from "@/lib/store";

export async function GET(req: Request) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const results = await searchUsersAndChannels(q, session.userId);
  return NextResponse.json(results);
}
