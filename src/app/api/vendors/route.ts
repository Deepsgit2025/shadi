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
    const name = String(b.name ?? "").trim();
    if (!name) return NextResponse.json({ error: "Vendor name required." }, { status: 400 });

    const db = await getDb();
    const info = await db
      .prepare(
        `INSERT INTO vendors (wedding_id, name, category, contact_person, phone, quoted_price, contract_amount, amount_paid, booking_date, contract_notes, status, assigned_event, notes, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        wid,
        name,
        String(b.category ?? "Caterers"),
        String(b.contact_person ?? "").trim(),
        String(b.phone ?? "").trim(),
        Number(b.quoted_price ?? b.contract_amount ?? 0),
        Number(b.contract_amount ?? 0),
        Number(b.amount_paid ?? 0),
        String(b.booking_date ?? new Date().toISOString().slice(0, 10)),
        String(b.contract_notes ?? "").trim(),
        ["Booked", "Advance Paid", "Fully Paid", "Pending"].includes(b.status) ? b.status : "Booked",
        String(b.assigned_event ?? "All Events"),
        String(b.notes ?? "").trim()
      );
    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save vendor." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || (!canContribute(session.role) && session.role !== "Vendor")) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const wid = session.weddingId || 1;
  try {
    const b = await request.json();
    const id = Number(b.id);
    if (!id) return NextResponse.json({ error: "Vendor ID required." }, { status: 400 });
    const db = await getDb();
    const existing = (await db
      .prepare("SELECT * FROM vendors WHERE id = ? AND wedding_id = ?")
      .get(id, wid)) as Record<string, unknown> | undefined;
    if (!existing) return NextResponse.json({ error: "Vendor not found." }, { status: 404 });

    await db.prepare(
      `UPDATE vendors SET name = ?, category = ?, contact_person = ?, phone = ?, quoted_price = ?, contract_amount = ?, amount_paid = ?, booking_date = ?, contract_notes = ?, status = ?, assigned_event = ?, notes = ? WHERE id = ? AND wedding_id = ?`
    ).run(
      b.name ?? existing.name,
      b.category ?? existing.category,
      b.contact_person ?? existing.contact_person,
      b.phone ?? existing.phone,
      b.quoted_price !== undefined ? Number(b.quoted_price) : existing.quoted_price,
      b.contract_amount !== undefined ? Number(b.contract_amount) : existing.contract_amount,
      b.amount_paid !== undefined ? Number(b.amount_paid) : existing.amount_paid,
      b.booking_date ?? existing.booking_date,
      b.contract_notes ?? existing.contract_notes,
      b.status ?? existing.status,
      b.assigned_event ?? existing.assigned_event,
      b.notes !== undefined ? b.notes : existing.notes,
      id,
      wid
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update vendor." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Vendor ID required." }, { status: 400 });
  const wid = session.weddingId || 1;
  const db = await getDb();
  await db.prepare("DELETE FROM vendors WHERE id = ? AND wedding_id = ?").run(id, wid);
  return NextResponse.json({ ok: true });
}
