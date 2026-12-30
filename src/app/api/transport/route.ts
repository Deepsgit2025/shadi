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
    const vehicleName = String(b.vehicle_name ?? "").trim();
    const pickupLocation = String(b.pickup_location ?? "").trim();
    if (!vehicleName || !pickupLocation) {
      return NextResponse.json(
        { error: "Vehicle name and pickup location are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const info = await db
      .prepare(
        `INSERT INTO transports (wedding_id, trip_type, vehicle_name, vehicle_number, driver_name, driver_phone, pickup_location, pickup_time, assigned_guests, status, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        wid,
        String(b.trip_type ?? "Airport Pickup"),
        vehicleName,
        String(b.vehicle_number ?? "").trim(),
        String(b.driver_name ?? "").trim(),
        String(b.driver_phone ?? "").trim(),
        pickupLocation,
        String(b.pickup_time ?? "").trim(),
        String(b.assigned_guests ?? "").trim(),
        ["Scheduled", "En Route", "Completed"].includes(b.status) ? b.status : "Scheduled"
      );

    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save transport." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canContribute(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const wid = session.weddingId || 1;
  const b = await request.json();
  const id = Number(b.id);
  if (!id) return NextResponse.json({ error: "ID required." }, { status: 400 });

  const db = await getDb();
  await db
    .prepare("UPDATE transports SET status = ? WHERE id = ? AND wedding_id = ?")
    .run(b.status ?? "Scheduled", id, wid);
  return NextResponse.json({ ok: true });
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
  await db.prepare("DELETE FROM transports WHERE id = ? AND wedding_id = ?").run(id, wid);
  return NextResponse.json({ ok: true });
}
