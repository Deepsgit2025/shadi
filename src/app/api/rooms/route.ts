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

    if (b.action === "unassign") {
      const guestId = Number(b.guest_id);
      if (!guestId) {
        return NextResponse.json({ error: "Guest is required." }, { status: 400 });
      }
      const guest = (await db
        .prepare("SELECT id, room_id FROM guests WHERE id = ? AND wedding_id = ?")
        .get(guestId, wid)) as { id: number; room_id: number | null } | undefined;
      if (!guest) {
        return NextResponse.json({ error: "Guest not found." }, { status: 404 });
      }
      await db
        .prepare("UPDATE guests SET room_id = NULL WHERE id = ? AND wedding_id = ?")
        .run(guestId, wid);
      if (guest.room_id) {
        const remaining = (await db
          .prepare("SELECT COUNT(*) as cnt FROM guests WHERE room_id = ? AND wedding_id = ?")
          .get(guest.room_id, wid)) as { cnt: number };
        if (remaining.cnt === 0) {
          await db
            .prepare("UPDATE rooms SET status = 'Available' WHERE id = ? AND wedding_id = ?")
            .run(guest.room_id, wid);
        }
      }
      return NextResponse.json({ ok: true });
    }

    if (b.action === "assign" || b.action === "move") {
      const roomId = Number(b.room_id);
      const guestIds: number[] = Array.isArray(b.guest_ids)
        ? b.guest_ids.map((id: unknown) => Number(id)).filter((n: number) => n > 0)
        : b.guest_id
        ? [Number(b.guest_id)]
        : [];
      if (!roomId || guestIds.length === 0) {
        return NextResponse.json({ error: "Both room and at least one guest are required." }, { status: 400 });
      }

      const room = (await db
        .prepare("SELECT * FROM rooms WHERE id = ? AND wedding_id = ?")
        .get(roomId, wid)) as { id: number; capacity: number; room_number: string } | undefined;
      if (!room) {
        return NextResponse.json({ error: "Room not found." }, { status: 404 });
      }

      const selectedGuests: { id: number; guest_count: number; room_id: number | null }[] = [];
      for (const gid of guestIds) {
        const g = (await db
          .prepare("SELECT id, guest_count, room_id FROM guests WHERE id = ? AND wedding_id = ?")
          .get(gid, wid)) as { id: number; guest_count: number; room_id: number | null } | undefined;
        if (g) selectedGuests.push(g);
      }
      if (selectedGuests.length === 0) {
        return NextResponse.json({ error: "Selected guests not found." }, { status: 404 });
      }

      // Existing occupants in this room (excluding guests being re-assigned)
      const existingOccupants = (await db
        .prepare("SELECT id, guest_count FROM guests WHERE room_id = ? AND wedding_id = ?")
        .all(roomId, wid)) as { id: number; guest_count: number }[];
      const selectedSet = new Set(selectedGuests.map((g) => g.id));
      const existingOtherPax = existingOccupants
        .filter((o) => !selectedSet.has(o.id))
        .reduce((sum, o) => sum + Number(o.guest_count || 1), 0);
      const addedPax = selectedGuests.reduce((sum, g) => sum + Number(g.guest_count || 1), 0);

      if (existingOtherPax + addedPax > room.capacity && !b.force) {
        return NextResponse.json(
          {
            error: `Capacity alert: Room ${room.room_number} capacity is ${room.capacity}, and fitting ${selectedGuests.length} guest(s) will reach ${existingOtherPax + addedPax} people.`,
            doubleBooking: true,
          },
          { status: 409 }
        );
      }

      const oldRoomIds = new Set<number>();
      for (const g of selectedGuests) {
        if (g.room_id && g.room_id !== roomId) oldRoomIds.add(g.room_id);
        await db
          .prepare("UPDATE guests SET room_id = ?, room_needed = 1 WHERE id = ? AND wedding_id = ?")
          .run(roomId, g.id, wid);
      }
      await db.prepare("UPDATE rooms SET status = 'Occupied' WHERE id = ? AND wedding_id = ?").run(
        roomId,
        wid
      );

      for (const oldRoomId of oldRoomIds) {
        const remaining = (await db
          .prepare("SELECT COUNT(*) as cnt FROM guests WHERE room_id = ? AND wedding_id = ?")
          .get(oldRoomId, wid)) as { cnt: number };
        if (remaining.cnt === 0) {
          await db.prepare("UPDATE rooms SET status = 'Available' WHERE id = ? AND wedding_id = ?").run(
            oldRoomId,
            wid
          );
        }
      }

      return NextResponse.json({ ok: true });
    }

    const hotelName = String(b.hotel_name ?? "").trim();
    const roomNumber = String(b.room_number ?? "").trim();
    if (!hotelName || !roomNumber) {
      return NextResponse.json({ error: "Hotel name and room number are required." }, { status: 400 });
    }

    const dupRoom = await db
      .prepare(
        "SELECT id FROM rooms WHERE wedding_id = ? AND lower(hotel_name) = lower(?) AND lower(room_number) = lower(?)"
      )
      .get(wid, hotelName, roomNumber);
    if (dupRoom) {
      return NextResponse.json(
        { error: `Room ${roomNumber} at ${hotelName} already exists.` },
        { status: 409 }
      );
    }

    const info = await db
      .prepare(
        `INSERT INTO rooms (wedding_id, hotel_name, room_number, room_type, floor, beds_count, elder_accessible, capacity, check_in_date, check_out_date, status, payment_status, notes, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        wid,
        hotelName,
        roomNumber,
        String(b.room_type ?? "Deluxe"),
        String(b.floor ?? "Ground Floor"),
        Math.max(1, Number(b.beds_count ?? 1)),
        b.elder_accessible ? 1 : 0,
        Math.max(1, Number(b.capacity ?? 2)),
        String(b.check_in_date ?? "2027-02-12"),
        String(b.check_out_date ?? "2027-02-16"),
        ["Available", "Reserved", "Occupied"].includes(b.status) ? b.status : "Available",
        ["Paid", "Advance Paid", "Pending"].includes(b.payment_status) ? b.payment_status : "Pending",
        String(b.notes ?? "").trim()
      );

    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save room." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canContribute(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }

  const wid = session.weddingId || 1;
  try {
    const b = await request.json();
    const id = Number(b.id);
    if (!id) return NextResponse.json({ error: "Room ID required." }, { status: 400 });

    const db = await getDb();
    const existing = (await db
      .prepare("SELECT * FROM rooms WHERE id = ? AND wedding_id = ?")
      .get(id, wid)) as Record<string, unknown> | undefined;
    if (!existing) return NextResponse.json({ error: "Room not found." }, { status: 404 });

    await db.prepare(
      `UPDATE rooms SET hotel_name = ?, room_number = ?, room_type = ?, floor = ?, beds_count = ?, elder_accessible = ?, capacity = ?, check_in_date = ?, check_out_date = ?, status = ?, payment_status = ?, notes = ? WHERE id = ? AND wedding_id = ?`
    ).run(
      b.hotel_name ?? existing.hotel_name,
      b.room_number ?? existing.room_number,
      b.room_type ?? existing.room_type,
      b.floor ?? existing.floor,
      b.beds_count !== undefined ? Math.max(1, Number(b.beds_count)) : existing.beds_count,
      b.elder_accessible !== undefined ? (b.elder_accessible ? 1 : 0) : existing.elder_accessible,
      b.capacity !== undefined ? Math.max(1, Number(b.capacity)) : existing.capacity,
      b.check_in_date ?? existing.check_in_date,
      b.check_out_date ?? existing.check_out_date,
      b.status ?? existing.status,
      b.payment_status ?? existing.payment_status,
      b.notes !== undefined ? String(b.notes) : existing.notes,
      id,
      wid
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update room." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Room ID required." }, { status: 400 });

  const wid = session.weddingId || 1;
  const db = await getDb();
  await db.prepare("UPDATE guests SET room_id = NULL WHERE room_id = ? AND wedding_id = ?").run(id, wid);
  await db.prepare("DELETE FROM rooms WHERE id = ? AND wedding_id = ?").run(id, wid);
  return NextResponse.json({ ok: true });
}
