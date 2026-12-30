import { NextResponse } from "next/server";
import { canContribute, canManageOperations, getCurrentSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || (!canContribute(session.role) && session.role !== "Vendor")) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  try {
    const b = await request.json();
    const title = String(b.title ?? "").trim();
    const imageUrl = String(b.image_url ?? "").trim();
    if (!title || !imageUrl) {
      return NextResponse.json({ error: "Photo title and image are required." }, { status: 400 });
    }
    const db = await getDb();
    const info = await db
      .prepare(
        `INSERT INTO gallery (title, album, image_url, uploaded_by, caption, is_demo)
         VALUES (?, ?, ?, ?, ?, 0)`
      )
      .run(
        title,
        String(b.album ?? "Family Portraits"),
        imageUrl,
        session.fullName,
        String(b.caption ?? "").trim()
      );
    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not upload photo." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Photo ID required." }, { status: 400 });
  const db = await getDb();
  await db.prepare("DELETE FROM gallery WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
