import { NextResponse } from "next/server";
import { getCurrentSession, setSessionCookie } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ user: session });
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const simpleModeDefault =
    typeof body.simpleModeDefault === "boolean"
      ? body.simpleModeDefault
      : session.simpleModeDefault;
  const preferredLang =
    body.preferredLang === "hi" || body.preferredLang === "en"
      ? body.preferredLang
      : session.preferredLang;

  const fullName =
    typeof body.fullName === "string" && body.fullName.trim()
      ? body.fullName.trim()
      : session.fullName;

  const db = await getDb();
  await db.prepare(
    "UPDATE users SET full_name = ?, simple_mode_default = ?, preferred_lang = ? WHERE id = ?"
  ).run(fullName, simpleModeDefault ? 1 : 0, preferredLang, session.id);

  const updated = {
    ...session,
    fullName,
    simpleModeDefault,
    preferredLang,
  };
  const isHttps = request.headers.get("x-forwarded-proto") === "https" || request.url.startsWith("https://");
  await setSessionCookie(updated, true, isHttps);

  return NextResponse.json({ user: updated });
}
