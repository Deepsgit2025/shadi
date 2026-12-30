import { NextResponse } from "next/server";
import { canContribute, canManageOperations, getCurrentSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { TRADITION_PRESETS } from "@/lib/traditions";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canContribute(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }

  const wid = session.weddingId || 1;
  try {
    const b = await request.json();
    const db = await getDb();

    if (b.action === "apply_preset") {
      const presetKey = String(b.preset ?? "");
      const preset = TRADITION_PRESETS[presetKey];
      if (!preset) {
        return NextResponse.json({ error: "Invalid tradition preset." }, { status: 400 });
      }
      const allEvents = (await db
        .prepare("SELECT id, template_key FROM events WHERE wedding_id = ?")
        .all(wid)) as { id: number; template_key: string }[];
      const updateStmt = db.prepare("UPDATE events SET is_enabled = ? WHERE id = ? AND wedding_id = ?");
      for (const ev of allEvents) {
        await updateStmt.run(preset.keys.includes(ev.template_key) ? 1 : 0, ev.id, wid);
      }
      await db.prepare("UPDATE wedding_profile SET tradition_style = ? WHERE id = ?").run(presetKey, wid);
      return NextResponse.json({ ok: true });
    }

    if (b.action === "toggle_event_guest") {
      const eventId = Number(b.event_id);
      const guestId = Number(b.guest_id);
      if (!eventId || !guestId) {
        return NextResponse.json({ error: "Event and guest required." }, { status: 400 });
      }
      const exists = (await db
        .prepare("SELECT id FROM event_guests WHERE event_id = ? AND guest_id = ? AND wedding_id = ?")
        .get(eventId, guestId, wid)) as { id: number } | undefined;
      if (exists) {
        await db.prepare("DELETE FROM event_guests WHERE id = ?").run(exists.id);
        return NextResponse.json({ invited: false });
      } else {
        await db.prepare("INSERT INTO event_guests (wedding_id, event_id, guest_id) VALUES (?, ?, ?)").run(
          wid,
          eventId,
          guestId
        );
        return NextResponse.json({ invited: true });
      }
    }

    const title = String(b.title ?? "").trim();
    const eventDate = String(b.event_date ?? "").trim();
    if (!title || !eventDate) {
      return NextResponse.json({ error: "Event title and date are required." }, { status: 400 });
    }

    const info = await db
      .prepare(
        `INSERT INTO events (wedding_id, template_key, title, hindi_title, event_date, start_time, end_time, venue, dress_code, coordinator_name, assigned_family, vendor_requirements, required_guests_group, description, is_enabled, sort_order, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 0)`
      )
      .run(
        wid,
        String(b.template_key ?? "custom"),
        title,
        String(b.hindi_title ?? "").trim(),
        eventDate,
        String(b.start_time ?? "11:00"),
        String(b.end_time ?? "14:00"),
        String(b.venue ?? "").trim(),
        String(b.dress_code ?? "").trim(),
        String(b.coordinator_name ?? "").trim(),
        String(b.assigned_family ?? "").trim(),
        String(b.vendor_requirements ?? "").trim(),
        String(b.required_guests_group ?? "All Guests"),
        String(b.description ?? "").trim(),
        Number(b.sort_order ?? 50)
      );

    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save event." }, { status: 500 });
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
    if (!id) return NextResponse.json({ error: "Event ID required." }, { status: 400 });

    const db = await getDb();
    const existing = (await db
      .prepare("SELECT * FROM events WHERE id = ? AND wedding_id = ?")
      .get(id, wid)) as Record<string, unknown> | undefined;
    if (!existing) return NextResponse.json({ error: "Event not found." }, { status: 404 });

    await db.prepare(
      `UPDATE events SET title = ?, hindi_title = ?, event_date = ?, start_time = ?, end_time = ?, venue = ?, dress_code = ?, coordinator_name = ?, assigned_family = ?, vendor_requirements = ?, required_guests_group = ?, description = ?, is_enabled = ? WHERE id = ? AND wedding_id = ?`
    ).run(
      b.title ?? existing.title,
      b.hindi_title !== undefined ? b.hindi_title : existing.hindi_title,
      b.event_date ?? existing.event_date,
      b.start_time ?? existing.start_time,
      b.end_time ?? existing.end_time,
      b.venue !== undefined ? b.venue : existing.venue,
      b.dress_code !== undefined ? b.dress_code : existing.dress_code,
      b.coordinator_name !== undefined ? b.coordinator_name : existing.coordinator_name,
      b.assigned_family !== undefined ? b.assigned_family : existing.assigned_family,
      b.vendor_requirements !== undefined ? b.vendor_requirements : existing.vendor_requirements,
      b.required_guests_group !== undefined
        ? b.required_guests_group
        : existing.required_guests_group,
      b.description !== undefined ? b.description : existing.description,
      b.is_enabled !== undefined ? (b.is_enabled ? 1 : 0) : existing.is_enabled,
      id,
      wid
    );

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update event." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Event ID required." }, { status: 400 });

  const wid = session.weddingId || 1;
  const db = await getDb();
  await db.prepare("DELETE FROM events WHERE id = ? AND wedding_id = ?").run(id, wid);
  return NextResponse.json({ ok: true });
}
