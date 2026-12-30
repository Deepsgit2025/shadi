import { NextResponse } from "next/server";
import { canContribute, canManageOperations, getCurrentSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canContribute(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const wid = session.weddingId || 1;
  try {
    const b = await request.json();
    const title = String(b.title ?? "").trim();
    const message = String(b.message ?? "").trim();
    if (!title || !message) {
      return NextResponse.json({ error: "Title and message are required." }, { status: 400 });
    }
    const db = await getDb();
    const info = await db
      .prepare(
        `INSERT INTO announcements (wedding_id, title, message, author_name, priority, is_demo)
         VALUES (?, ?, ?, ?, ?, 0)`
      )
      .run(
        wid,
        title,
        message,
        session.fullName,
        b.priority === "Urgent" ? "Urgent" : "Normal"
      );
    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not post announcement." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "ID required." }, { status: 400 });
  const wid = session.weddingId || 1;
  const db = await getDb();
  await db.prepare("DELETE FROM announcements WHERE id = ? AND wedding_id = ?").run(id, wid);
  return NextResponse.json({ ok: true });
}
