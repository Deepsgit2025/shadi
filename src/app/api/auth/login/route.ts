import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { setSessionCookie, UserRole, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = String(body.username ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const rememberMe = Boolean(body.rememberMe);

    if (!username || !password) {
      return NextResponse.json(
        { error: "Please enter both username and password." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const user = (await db
      .prepare(
        `SELECT id, wedding_id, username, password_hash, full_name, role, simple_mode_default, preferred_lang
         FROM users WHERE lower(username) = ?`
      )
      .get(username)) as
      | {
          id: number;
          wedding_id: number;
          username: string;
          password_hash: string;
          full_name: string;
          role: UserRole;
          simple_mode_default: number;
          preferred_lang: string;
        }
      | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        { error: "Invalid username or password. Please check and try again." },
        { status: 401 }
      );
    }

    const sessionUser = {
      id: user.id,
      weddingId: user.wedding_id || 1,
      username: user.username,
      fullName: user.full_name,
      role: user.role,
      simpleModeDefault: Boolean(user.simple_mode_default),
      preferredLang: (user.preferred_lang === "hi" ? "hi" : "en") as "en" | "hi",
    };

    const isHttps = request.headers.get("x-forwarded-proto") === "https" || request.url.startsWith("https://");
    await setSessionCookie(sessionUser, rememberMe, isHttps);

    return NextResponse.json({ user: sessionUser });
  } catch {
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
