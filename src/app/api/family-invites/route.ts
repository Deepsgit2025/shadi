import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { canManageOperations, getCurrentSession, hashPassword, setSessionCookie } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = String(searchParams.get("code") ?? "").trim().toUpperCase();
  if (!code) return NextResponse.json({ error: "Invite code required." }, { status: 400 });

  const db = await getDb();
  const invite = (await db
    .prepare(
      `SELECT fi.code, fi.role, fi.relation, fi.used_by, wp.wedding_name, wp.bride_name, wp.groom_name
       FROM family_invites fi
       JOIN wedding_profile wp ON wp.id = fi.wedding_id
       WHERE fi.code = ?`
    )
    .get(code)) as
    | {
        code: string;
        role: string;
        relation: string;
        used_by: string;
        wedding_name: string;
        bride_name: string;
        groom_name: string;
      }
    | undefined;

  if (!invite || invite.used_by) {
    return NextResponse.json({ error: "Invite link is invalid or already used." }, { status: 404 });
  }
  return NextResponse.json({ invite });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const wid = session.weddingId || 1;
  const b = await request.json();
  const code = `VIVAH-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const role = ["Family Administrator", "Family Member", "Guest"].includes(b.role)
    ? b.role
    : "Family Member";
  const relation = String(b.relation ?? "").trim();

  const db = await getDb();
  const info = await db
    .prepare(
      "INSERT INTO family_invites (wedding_id, code, role, relation, created_by) VALUES (?, ?, ?, ?, ?)"
    )
    .run(wid, code, role, relation, session.fullName);

  return NextResponse.json({ id: Number(info.lastInsertRowid), code }, { status: 201 });
}

export async function PUT(request: Request) {
  try {
    const b = await request.json();
    const code = String(b.code ?? "").trim().toUpperCase();
    const fullName = String(b.full_name ?? "").trim();
    const username = String(b.username ?? "").trim().toLowerCase();
    const password = String(b.password ?? "");
    const phone = String(b.phone ?? "").trim();

    if (!code || !fullName || !username || password.length < 6) {
      return NextResponse.json(
        { error: "All fields and a password of at least 6 characters are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const invite = (await db
      .prepare("SELECT * FROM family_invites WHERE code = ? AND used_by = ''")
      .get(code)) as
      | { id: number; wedding_id: number; role: string; relation: string }
      | undefined;

    if (!invite) {
      return NextResponse.json({ error: "Invalid or already used invite code." }, { status: 404 });
    }

    const exists = await db.prepare("SELECT id FROM users WHERE lower(username) = ?").get(username);
    if (exists) {
      return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
    }

    const info = await db
      .prepare(
        `INSERT INTO users (wedding_id, username, password_hash, full_name, role, phone, relation, security_question, security_answer_hash, simple_mode_default, preferred_lang, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'What is the wedding city?', ?, ?, 'en', 0)`
      )
      .run(
        invite.wedding_id,
        username,
        hashPassword(password),
        fullName,
        invite.role,
        phone,
        invite.relation,
        hashPassword("mehta"),
        b.simple_mode_default ? 1 : 0
      );

    await db.prepare("UPDATE family_invites SET used_by = ? WHERE id = ?").run(fullName, invite.id);

    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" || request.url.startsWith("https://");
    await setSessionCookie(
      {
        id: Number(info.lastInsertRowid),
        weddingId: invite.wedding_id,
        username,
        fullName,
        role: invite.role as "Family Administrator" | "Family Member" | "Guest",
        simpleModeDefault: Boolean(b.simple_mode_default),
        preferredLang: "en",
      },
      true,
      isHttps
    );

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not complete registration." }, { status: 500 });
  }
}
