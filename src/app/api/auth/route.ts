import { NextResponse } from "next/server";
import {
  getSessionCookieName,
  getSessionFromCookies,
  signSession,
} from "@/lib/auth";
import {
  loginUser,
  registerUser,
  updateUserProfile,
} from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action: "login" | "register" | "logout" | "updateProfile";
      username?: string;
      displayName?: string;
      password?: string;
      patch?: Record<string, unknown>;
    };

    if (body.action === "logout") {
      const res = NextResponse.json({ ok: true });
      res.cookies.set(getSessionCookieName(), "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return res;
    }

    if (body.action === "register") {
      // Instant signup — NO SMS or Email verification code required
      const result = await registerUser(
        body.username || "",
        body.displayName || "",
        body.password || ""
      );
      if (result.error || !result.user) {
        return NextResponse.json(
          { error: result.error || "خطا در ساخت حساب" },
          { status: 400 }
        );
      }
      const token = signSession({
        userId: result.user.id,
        username: result.user.username,
        displayName: result.user.displayName,
      });
      const res = NextResponse.json({ user: result.user, authenticated: true });
      res.cookies.set(getSessionCookieName(), token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
      return res;
    }

    if (body.action === "login") {
      const result = await loginUser(body.username || "", body.password || "");
      if (result.error || !result.user) {
        return NextResponse.json(
          { error: result.error || "ورود ناموفق بود" },
          { status: 401 }
        );
      }
      const token = signSession({
        userId: result.user.id,
        username: result.user.username,
        displayName: result.user.displayName,
      });
      const res = NextResponse.json({ user: result.user, authenticated: true });
      res.cookies.set(getSessionCookieName(), token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
      return res;
    }

    if (body.action === "updateProfile") {
      const session = await getSessionFromCookies();
      if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const updated = await updateUserProfile(session.userId, (body.patch || {}) as never);
      return NextResponse.json({ user: updated });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Auth error" },
      { status: 500 }
    );
  }
}
