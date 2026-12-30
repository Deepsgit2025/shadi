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
    const db = await getDb();

    // Batch import (Excel/CSV or multiple family members)
    if (b.action === "batch_import" && Array.isArray(b.guests)) {
      const insertStmt = db.prepare(
        `INSERT INTO guests (wedding_id, full_name, family_group, side, category, phone, city, rsvp_status, guest_count, meal_preference, arrival_date, departure_date, special_requirements, notes, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      );
      let imported = 0;
      let skippedDuplicates = 0;

      for (const item of b.guests) {
        const name = String(item.full_name ?? "").trim();
        const phone = String(item.phone ?? "").trim();
        if (!name) continue;

        // Duplicate detection by exact name or phone
        const dup = await db
          .prepare(
            "SELECT id FROM guests WHERE wedding_id = ? AND (lower(full_name) = lower(?) OR (? != '' AND phone = ?))"
          )
          .get(wid, name, phone, phone);
        if (dup && !b.allow_duplicates) {
          skippedDuplicates++;
          continue;
        }

        await insertStmt.run(
          wid,
          name,
          String(item.family_group ?? "").trim(),
          ["Bride", "Groom", "Both"].includes(item.side) ? item.side : "Bride",
          ["Family", "VIP", "Friend", "Elder"].includes(item.category) ? item.category : "Family",
          phone,
          String(item.city ?? "").trim(),
          ["Confirmed", "Pending", "Declined"].includes(item.rsvp_status) ? item.rsvp_status : "Pending",
          Math.max(1, Number(item.guest_count ?? 1)),
          String(item.meal_preference ?? "Pure Veg"),
          String(item.arrival_date ?? ""),
          String(item.departure_date ?? ""),
          String(item.special_requirements ?? ""),
          String(item.notes ?? "")
        );
        imported++;
      }

      return NextResponse.json({ imported, skippedDuplicates }, { status: 201 });
    }

    const fullName = String(b.full_name ?? "").trim();
    const phone = String(b.phone ?? "").trim();
    if (!fullName) {
      return NextResponse.json({ error: "Guest name is required." }, { status: 400 });
    }

    if (!b.force) {
      const dup = (await db
        .prepare(
          "SELECT id, full_name FROM guests WHERE wedding_id = ? AND (lower(full_name) = lower(?) OR (? != '' AND phone = ?))"
        )
        .get(wid, fullName, phone, phone)) as { id: number; full_name: string } | undefined;
      if (dup) {
        return NextResponse.json(
          {
            error: `Possible duplicate guest found: "${dup.full_name}".`,
            duplicate: true,
          },
          { status: 409 }
        );
      }
    }

    const roomId = b.room_id ? Number(b.room_id) : null;
    const rsvpToken = `g-${wid}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const info = await db
      .prepare(
        `INSERT INTO guests (wedding_id, full_name, family_group, side, category, phone, city, rsvp_status, guest_count, meal_preference, arrival_date, departure_date, attended, elder_care_needed, wheelchair_access, room_needed, room_id, invitation_status, special_requirements, allergies, rsvp_token, notes, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        wid,
        fullName,
        String(b.family_group ?? "").trim(),
        ["Bride", "Groom", "Both"].includes(b.side) ? b.side : "Bride",
        ["Family", "VIP", "Friend", "Elder"].includes(b.category) ? b.category : "Family",
        phone,
        String(b.city ?? "").trim(),
        ["Confirmed", "Pending", "Declined"].includes(b.rsvp_status) ? b.rsvp_status : "Pending",
        Math.max(1, Number(b.guest_count ?? 1)),
        String(b.meal_preference ?? "Pure Veg"),
        String(b.arrival_date ?? ""),
        String(b.departure_date ?? ""),
        b.attended ? 1 : 0,
        b.elder_care_needed ? 1 : 0,
        b.wheelchair_access ? 1 : 0,
        b.room_needed ? 1 : 0,
        roomId,
        String(b.invitation_status ?? "Not Sent"),
        String(b.special_requirements ?? "").trim(),
        String(b.allergies ?? "").trim(),
        rsvpToken,
        String(b.notes ?? "").trim()
      );

    if (roomId) {
      await db.prepare("UPDATE rooms SET status = 'Occupied' WHERE id = ? AND wedding_id = ?").run(
        roomId,
        wid
      );
    }

    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save guest." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canContribute(session.role) && session.role !== "Guest") {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }

  const wid = session.weddingId || 1;
  try {
    const b = await request.json();
    const id = Number(b.id);
    if (!id) {
      return NextResponse.json({ error: "Guest ID required." }, { status: 400 });
    }

    const db = await getDb();
    const existing = (await db
      .prepare("SELECT * FROM guests WHERE id = ? AND wedding_id = ?")
      .get(id, wid)) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Guest not found." }, { status: 404 });
    }

    const roomId =
      b.room_id !== undefined
        ? b.room_id
          ? Number(b.room_id)
          : null
        : (existing.room_id as number | null);

    await db.prepare(
      `UPDATE guests SET
        full_name = ?, family_group = ?, side = ?, category = ?, phone = ?, city = ?,
        rsvp_status = ?, guest_count = ?, meal_preference = ?, arrival_date = ?, departure_date = ?,
        attended = ?, elder_care_needed = ?, wheelchair_access = ?, room_needed = ?, room_id = ?,
        invitation_status = ?, special_requirements = ?, notes = ?
       WHERE id = ? AND wedding_id = ?`
    ).run(
      b.full_name !== undefined ? String(b.full_name).trim() : existing.full_name,
      b.family_group !== undefined ? String(b.family_group).trim() : existing.family_group,
      b.side ?? existing.side,
      b.category ?? existing.category,
      b.phone !== undefined ? String(b.phone).trim() : existing.phone,
      b.city !== undefined ? String(b.city).trim() : existing.city,
      b.rsvp_status ?? existing.rsvp_status,
      b.guest_count !== undefined ? Math.max(1, Number(b.guest_count)) : existing.guest_count,
      b.meal_preference ?? existing.meal_preference,
      b.arrival_date !== undefined ? String(b.arrival_date) : existing.arrival_date,
      b.departure_date !== undefined ? String(b.departure_date) : existing.departure_date,
      b.attended !== undefined ? (b.attended ? 1 : 0) : existing.attended,
      b.elder_care_needed !== undefined ? (b.elder_care_needed ? 1 : 0) : existing.elder_care_needed,
      b.wheelchair_access !== undefined ? (b.wheelchair_access ? 1 : 0) : existing.wheelchair_access,
      b.room_needed !== undefined ? (b.room_needed ? 1 : 0) : existing.room_needed,
      roomId,
      b.invitation_status ?? existing.invitation_status,
      b.special_requirements !== undefined
        ? String(b.special_requirements).trim()
        : existing.special_requirements,
      b.notes !== undefined ? String(b.notes).trim() : existing.notes,
      id,
      wid
    );

    if (roomId) {
      await db.prepare("UPDATE rooms SET status = 'Occupied' WHERE id = ? AND wedding_id = ?").run(
        roomId,
        wid
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update guest." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Only Owner or Family Admin can remove guests." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "Guest ID required." }, { status: 400 });
  }

  const wid = session.weddingId || 1;
  const db = await getDb();
  await db.prepare("DELETE FROM guests WHERE id = ? AND wedding_id = ?").run(id, wid);
  return NextResponse.json({ ok: true });
}
