import { NextResponse } from "next/server";
import { canContribute, canManageOperations, getCurrentSession } from "@/lib/auth";
import { canViewFinances } from "@/lib/roles";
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
    const fileUrl = String(b.file_url ?? "").trim();
    if (!title || !fileUrl) {
      return NextResponse.json({ error: "Document title and file are required." }, { status: 400 });
    }
    const category = String(b.doc_category ?? "Important PDFs");
    const isPrivate =
      b.is_private !== undefined
        ? b.is_private
          ? 1
          : 0
        : ["Vendor Contracts", "Bills", "Payment Receipts"].includes(category)
        ? 1
        : 0;

    if (isPrivate && !canViewFinances(session.role)) {
      return NextResponse.json({ error: "Only Owner or Admin can upload private financial documents." }, { status: 403 });
    }

    const db = await getDb();
    const info = await db
      .prepare(
        `INSERT INTO documents (wedding_id, title, doc_category, file_url, file_type, uploaded_by, is_private, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        wid,
        title,
        category,
        fileUrl,
        String(b.file_type ?? "application/pdf"),
        session.fullName,
        isPrivate
      );
    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not upload document." }, { status: 500 });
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
  await db.prepare("DELETE FROM documents WHERE id = ? AND wedding_id = ?").run(id, wid);
  return NextResponse.json({ ok: true });
}
