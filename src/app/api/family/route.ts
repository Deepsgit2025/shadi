import { NextResponse } from "next/server";
import { canManageOperations, getCurrentSession, hashPassword, isOwner } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Only Wedding Owner or Family Admin can add family accounts." }, { status: 403 });
  }
  try {
    const b = await request.json();
    const username = String(b.username ?? "").trim().toLowerCase();
    const fullName = String(b.full_name ?? "").trim();
    const password = String(b.password ?? "");

    if (!username || !fullName || password.length < 6) {
      return NextResponse.json(
        { error: "Username, full name, and a password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const role = String(b.role ?? "Family Member");
    if (role === "Wedding Owner" && !isOwner(session.role)) {
      return NextResponse.json({ error: "Only Wedding Owner can assign Owner role." }, { status: 403 });
    }

    const db = await getDb();
    const exists = await db.prepare("SELECT id FROM users WHERE lower(username) = ?").get(username);
    if (exists) {
      return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
    }

    const info = await db
      .prepare(
        `INSERT INTO users (username, password_hash, full_name, role, phone, side, relation, security_question, security_answer_hash, simple_mode_default, preferred_lang, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        username,
        hashPassword(password),
        fullName,
        role,
        String(b.phone ?? "").trim(),
        String(b.side ?? "Both"),
        String(b.relation ?? "").trim(),
        "What is the wedding city?",
        hashPassword(String(b.security_answer ?? "udaipur").trim().toLowerCase()),
        b.simple_mode_default ? 1 : 0,
        b.preferred_lang === "hi" ? "hi" : "en"
      );

    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not add family member." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || !isOwner(session.role)) {
    return NextResponse.json({ error: "Only Wedding Owner can update member roles." }, { status: 403 });
  }
  try {
    const b = await request.json();
    const id = Number(b.id);
    if (!id) return NextResponse.json({ error: "User ID required." }, { status: 400 });

    const db = await getDb();
    const existing = (await db.prepare("SELECT * FROM users WHERE id = ?").get(id)) as
      | Record<string, unknown>
      | undefined;
    if (!existing) return NextResponse.json({ error: "Member not found." }, { status: 404 });

    await db.prepare(
      "UPDATE users SET role = ?, phone = ?, relation = ?, simple_mode_default = ? WHERE id = ?"
    ).run(
      b.role ?? existing.role,
      b.phone ?? existing.phone,
      b.relation ?? existing.relation,
      b.simple_mode_default !== undefined ? (b.simple_mode_default ? 1 : 0) : existing.simple_mode_default,
      id
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update member." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || !isOwner(session.role)) {
    return NextResponse.json({ error: "Only Wedding Owner can remove members." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id || id === session.id) {
    return NextResponse.json({ error: "Cannot remove current active account." }, { status: 400 });
  }
  const db = await getDb();
  await db.prepare("DELETE FROM users WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
