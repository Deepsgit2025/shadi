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

    if (b.action === "assign" || b.action === "move") {
      const roomId = Number(b.room_id);
      const guestId = Number(b.guest_id);
      if (!roomId || !guestId) {
        return NextResponse.json({ error: "Both room and guest are required." }, { status: 400 });
      }

      const room = (await db
        .prepare("SELECT * FROM rooms WHERE id = ? AND wedding_id = ?")
        .get(roomId, wid)) as { id: number; capacity: number; room_number: string } | undefined;
      const guest = (await db
        .prepare("SELECT * FROM guests WHERE id = ? AND wedding_id = ?")
        .get(guestId, wid)) as { id: number; guest_count: number; room_id: number | null } | undefined;

      if (!room || !guest) {
        return NextResponse.json({ error: "Room or guest not found." }, { status: 404 });
      }

      // Double-booking / occupancy check
      const currentOccupants = (await db
        .prepare(
          "SELECT COALESCE(SUM(guest_count), 0) as total FROM guests WHERE room_id = ? AND wedding_id = ? AND id != ?"
        )
        .get(roomId, wid, guestId)) as { total: number };

      if (currentOccupants.total + guest.guest_count > room.capacity && !b.force) {
        return NextResponse.json(
          {
            error: `Double-booking warning: Room ${room.room_number} capacity is ${room.capacity}, and assigning this family (${guest.guest_count}) would reach ${currentOccupants.total + guest.guest_count} guests.`,
            doubleBooking: true,
          },
          { status: 409 }
        );
      }

      const oldRoomId = guest.room_id;
      await db.prepare("UPDATE guests SET room_id = ?, room_needed = 1 WHERE id = ? AND wedding_id = ?").run(
        roomId,
        guestId,
        wid
      );
      await db.prepare("UPDATE rooms SET status = 'Occupied' WHERE id = ? AND wedding_id = ?").run(
        roomId,
        wid
      );

      // If moved from another room, mark old room Available if now empty
      if (oldRoomId && oldRoomId !== roomId) {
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
