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
    const eventTitle = String(b.event_title ?? "").trim();
    const menuItems = String(b.menu_items ?? "").trim();
    if (!eventTitle || !menuItems) {
      return NextResponse.json(
        { error: "Event name and menu items are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const info = await db
      .prepare(
        `INSERT INTO catering_menus (wedding_id, event_title, expected_plates, veg_count, jain_count, non_veg_count, menu_items, elder_friendly_notes, vendor_name, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        wid,
        eventTitle,
        Math.max(1, Number(b.expected_plates ?? 100)),
        Math.max(0, Number(b.veg_count ?? 80)),
        Math.max(0, Number(b.jain_count ?? 10)),
        Math.max(0, Number(b.non_veg_count ?? 0)),
        menuItems,
        String(b.elder_friendly_notes ?? "").trim(),
        String(b.vendor_name ?? "").trim()
      );
    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save menu." }, { status: 500 });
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
  await db.prepare("DELETE FROM catering_menus WHERE id = ? AND wedding_id = ?").run(id, wid);
  return NextResponse.json({ ok: true });
}
