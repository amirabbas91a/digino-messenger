import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import {
  getActiveUser,
  getServerDiagnostics,
  listChats,
  listCyDriveNodes,
  listStarTransactions,
  listStories,
} from "@/lib/store";

export async function GET() {
  try {
    const session = await getSessionFromCookies();
    const user = await getActiveUser(session?.userId);
    const [chats, stories, cydriveNodes, transactions, diagnostics] =
      await Promise.all([
        listChats(),
        listStories(),
        listCyDriveNodes(),
        listStarTransactions(user.id),
        getServerDiagnostics(),
      ]);

    return NextResponse.json({
      user,
      authenticated: Boolean(session),
      chats,
      stories,
      cydriveNodes,
      transactions,
      diagnostics,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Bootstrap failed" },
      { status: 500 }
    );
  }
}
