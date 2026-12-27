import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import {
  getServerDiagnostics,
  getUserById,
  listActiveStories,
  listUserChats,
  listUserCyDriveNodes,
  touchUserPresence,
} from "@/lib/store";

export async function GET() {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      const diagnostics = await getServerDiagnostics();
      return NextResponse.json({
        authenticated: false,
        user: null,
        chats: [],
        stories: [],
        cydriveNodes: [],
        diagnostics,
      });
    }

    const user = await getUserById(session.userId);
    if (!user) {
      const diagnostics = await getServerDiagnostics();
      return NextResponse.json({
        authenticated: false,
        user: null,
        chats: [],
        stories: [],
        cydriveNodes: [],
        diagnostics,
      });
    }

    await touchUserPresence(user.id);
    const [chats, stories, cydriveNodes, diagnostics] = await Promise.all([
      listUserChats(user.id),
      listActiveStories(),
      listUserCyDriveNodes(user.id),
      getServerDiagnostics(user.id),
    ]);

    return NextResponse.json({
      authenticated: true,
      user,
      chats,
      stories,
      cydriveNodes,
      diagnostics,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database connection error" },
      { status: 500 }
    );
  }
}
