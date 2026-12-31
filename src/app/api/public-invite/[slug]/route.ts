import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(request.url);
  const guestToken = String(searchParams.get("guest") ?? "").trim();

  const db = await getDb();
  const invitation = (await db
    .prepare("SELECT * FROM invitations WHERE share_slug = ?")
    .get(slug)) as { wedding_id: number } | undefined;

  if (!invitation) {
    return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
  }

  const profile = await db
    .prepare(
      "SELECT wedding_name, bride_name, groom_name, wedding_date, wedding_location, city FROM wedding_profile WHERE id = ?"
    )
    .get(invitation.wedding_id);
  const events = await db
    .prepare(
      "SELECT id, title, hindi_title, event_date, start_time, end_time, venue, dress_code FROM events WHERE wedding_id = ? AND is_enabled = 1 ORDER BY sort_order ASC, event_date ASC"
    )
    .all(invitation.wedding_id);

  let guestDetails: Record<string, unknown> | null = null;
  let assignedRoom: Record<string, unknown> | null = null;
  let assignedTransports: unknown[] = [];

  if (guestToken) {
    const guest = (await db
      .prepare(
        "SELECT id, full_name, phone, rsvp_status, guest_count, invited_count, meal_preference, arrival_date, departure_date, allergies, room_id FROM guests WHERE wedding_id = ? AND rsvp_token = ?"
      )
      .get(invitation.wedding_id, guestToken)) as
      | { id: number; full_name: string; guest_count: number; invited_count: number | null; room_id: number | null }
      | undefined;

    if (guest) {
      guestDetails = {
        ...(guest as Record<string, unknown>),
        invited_count: guest.invited_count ?? guest.guest_count,
      };
      if (guest.room_id) {
        assignedRoom =
          ((await db
            .prepare(
              "SELECT hotel_name, room_number, room_type, floor, check_in_date, check_out_date FROM rooms WHERE id = ?"
            )
            .get(guest.room_id)) as Record<string, unknown> | undefined) || null;
      }
      assignedTransports = await db
        .prepare(
          "SELECT trip_type, vehicle_name, vehicle_number, driver_name, driver_phone, pickup_location, pickup_time, status FROM transports WHERE wedding_id = ? AND (assigned_guests LIKE ? OR assigned_guests LIKE '%All%')"
        )
        .all(invitation.wedding_id, `%${guest.full_name.split(" ")[0]}%`);
    }
  }

  return NextResponse.json({
    invitation,
    profile,
    events,
    guestDetails,
    assignedRoom,
    assignedTransports,
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = await getDb();
  const invitation = (await db
    .prepare("SELECT wedding_id FROM invitations WHERE share_slug = ?")
    .get(slug)) as { wedding_id: number } | undefined;

  if (!invitation) {
    return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
  }

  try {
    const b = await request.json();
    const guestToken = String(b.guest_token ?? "").trim();
    const fullName = String(b.full_name ?? "").trim();
    const phone = String(b.phone ?? "").trim();
    const rsvpStatus = ["Confirmed", "Declined"].includes(b.rsvp_status)
      ? b.rsvp_status
      : "Confirmed";
    const rawAttending = Number(b.attending_count ?? b.guest_count ?? 1);
    const mealPreference = String(b.meal_preference ?? "Pure Veg");
    const arrivalDate = String(b.arrival_date ?? "");
    const departureDate = String(b.departure_date ?? "");
    const allergies = String(b.allergies ?? "").trim();

    if (!fullName && !guestToken) {
      return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
    }

    const existing = guestToken
      ? ((await db
          .prepare("SELECT id, guest_count, invited_count FROM guests WHERE wedding_id = ? AND rsvp_token = ?")
          .get(invitation.wedding_id, guestToken)) as
          | { id: number; guest_count: number; invited_count: number | null }
          | undefined)
      : ((await db
          .prepare(
            "SELECT id, guest_count, invited_count FROM guests WHERE wedding_id = ? AND (lower(full_name) = lower(?) OR (? != '' AND phone = ?))"
          )
          .get(invitation.wedding_id, fullName, phone, phone)) as
          | { id: number; guest_count: number; invited_count: number | null }
          | undefined);

    if (existing) {
      const maxAllowed = Math.max(1, Number(existing.invited_count ?? existing.guest_count ?? 1));
      if (rsvpStatus === "Confirmed") {
        if (!Number.isFinite(rawAttending) || rawAttending < 1 || rawAttending > maxAllowed) {
          return NextResponse.json(
            { error: `Total attending cannot exceed ${maxAllowed} invited guests.` },
            { status: 400 }
          );
        }
      }
      const finalCount = rsvpStatus === "Declined" ? 0 : Math.floor(rawAttending);
      await db.prepare(
        `UPDATE guests SET rsvp_status = ?, guest_count = ?, invited_count = ?, meal_preference = ?, arrival_date = ?, departure_date = ?, allergies = ?, invitation_status = 'Confirmed' WHERE id = ?`
      ).run(
        rsvpStatus,
        finalCount,
        maxAllowed,
        mealPreference,
        arrivalDate,
        departureDate,
        allergies,
        existing.id
      );
    } else {
      const invitedCount = Math.min(20, Math.max(1, Math.floor(Number(b.invited_count ?? rawAttending ?? 1))));
      if (rsvpStatus === "Confirmed" && (rawAttending < 1 || rawAttending > invitedCount)) {
        return NextResponse.json(
          { error: `Total attending cannot exceed ${invitedCount} invited guests.` },
          { status: 400 }
        );
      }
      const finalCount = rsvpStatus === "Declined" ? 0 : Math.min(invitedCount, Math.max(1, Math.floor(rawAttending)));
      const token = `g-${invitation.wedding_id}-${Date.now().toString(36)}`;
      await db.prepare(
        `INSERT INTO guests (wedding_id, full_name, side, category, phone, rsvp_status, guest_count, invited_count, meal_preference, arrival_date, departure_date, allergies, rsvp_token, invitation_status, notes, is_demo)
         VALUES (?, ?, 'Both', 'Family', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', 'RSVP submitted via digital invitation link', 0)`
      ).run(
        invitation.wedding_id,
        fullName,
        phone,
        rsvpStatus,
        finalCount,
        invitedCount,
        mealPreference,
        arrivalDate,
        departureDate,
        allergies,
        token
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not submit RSVP." }, { status: 500 });
  }
}
