import crypto from "node:crypto";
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
    if (!title) {
      return NextResponse.json({ error: "Invitation title required." }, { status: 400 });
    }
    const slugBase = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    const shareSlug = `${slugBase || "invite"}-${crypto.randomBytes(3).toString("hex")}`;

    const db = await getDb();
    const info = await db
      .prepare(
        `INSERT INTO invitations (wedding_id, title, style, language, patrika_pdf_url, image_url, message_template, share_slug, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        wid,
        title,
        ["Formal", "Traditional", "Simple"].includes(b.style) ? b.style : "Traditional",
        b.language === "hi" ? "hi" : "en",
        String(b.patrika_pdf_url ?? ""),
        String(b.image_url ?? ""),
        String(b.message_template ?? ""),
        shareSlug
      );

    return NextResponse.json(
      { id: Number(info.lastInsertRowid), share_slug: shareSlug },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Could not save invitation design." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Invitation ID required." }, { status: 400 });
  const wid = session.weddingId || 1;
  const db = await getDb();
  await db.prepare("DELETE FROM invitations WHERE id = ? AND wedding_id = ?").run(id, wid);
  return NextResponse.json({ ok: true });
}
