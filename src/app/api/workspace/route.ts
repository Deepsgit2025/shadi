import { NextResponse } from "next/server";
import { canManageOperations, getCurrentSession } from "@/lib/auth";
import { canViewFinances } from "@/lib/roles";
import { getDb, getDbMode } from "@/lib/db";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const wid = session.weddingId || 1;
  const db = await getDb();
  const profile = await db.prepare("SELECT * FROM wedding_profile WHERE id = ?").get(wid);
  const events = await db
    .prepare(
      "SELECT * FROM events WHERE wedding_id = ? ORDER BY sort_order ASC, event_date ASC, start_time ASC"
    )
    .all(wid);
  const eventGuests = await db
    .prepare("SELECT id, event_id, guest_id FROM event_guests WHERE wedding_id = ?")
    .all(wid);
  const gallery = await db
    .prepare("SELECT * FROM gallery WHERE wedding_id = ? ORDER BY id DESC")
    .all(wid);
  const invitations = await db
    .prepare("SELECT * FROM invitations WHERE wedding_id = ? ORDER BY id DESC")
    .all(wid);
  const announcements = await db
    .prepare("SELECT * FROM announcements WHERE wedding_id = ? ORDER BY id DESC")
    .all(wid);

  const isGuest = session.role === "Guest";
  const isVendor = session.role === "Vendor";
  const showFinances = canViewFinances(session.role);

  const guests =
    isGuest || isVendor
      ? []
      : await db
          .prepare(
            `SELECT g.*, r.hotel_name, r.room_number
             FROM guests g
             LEFT JOIN rooms r ON g.room_id = r.id
             WHERE g.wedding_id = ?
             ORDER BY g.id DESC`
          )
          .all(wid);

  const rooms =
    isGuest || isVendor
      ? []
      : await db
          .prepare(
            "SELECT * FROM rooms WHERE wedding_id = ? ORDER BY hotel_name ASC, room_number ASC"
          )
          .all(wid);

  const vendors = isGuest
    ? []
    : showFinances
    ? await db.prepare("SELECT * FROM vendors WHERE wedding_id = ? ORDER BY id DESC").all(wid)
    : await db
        .prepare(
          "SELECT id, wedding_id, name, category, contact_person, phone, 0 as quoted_price, 0 as contract_amount, 0 as amount_paid, booking_date, '' as contract_notes, status, assigned_event, notes, is_demo FROM vendors WHERE wedding_id = ? ORDER BY id DESC"
        )
        .all(wid);

  const expenses = showFinances
    ? await db
        .prepare(
          "SELECT * FROM expenses WHERE wedding_id = ? ORDER BY expense_date DESC, id DESC"
        )
        .all(wid)
    : [];

  const budgetCategories = showFinances
    ? await db
        .prepare("SELECT * FROM budget_categories WHERE wedding_id = ? ORDER BY id ASC")
        .all(wid)
    : [];

  const tasks = isGuest
    ? []
    : await db
        .prepare(
          "SELECT * FROM tasks WHERE wedding_id = ? ORDER BY CASE status WHEN 'Overdue' THEN 0 WHEN 'Pending' THEN 1 WHEN 'In Progress' THEN 2 ELSE 3 END, due_date ASC"
        )
        .all(wid);

  const family = isGuest
    ? []
    : await db
        .prepare(
          "SELECT id, wedding_id, username, full_name, role, phone, side, relation, simple_mode_default, preferred_lang, is_demo FROM users WHERE wedding_id = ? ORDER BY id ASC"
        )
        .all(wid);

  const familyInvites = canManageOperations(session.role)
    ? await db
        .prepare("SELECT * FROM family_invites WHERE wedding_id = ? ORDER BY id DESC")
        .all(wid)
    : [];

  const transports = isGuest
    ? []
    : await db
        .prepare("SELECT * FROM transports WHERE wedding_id = ? ORDER BY pickup_time ASC, id DESC")
        .all(wid);

  const cateringMenus = isGuest
    ? []
    : await db
        .prepare("SELECT * FROM catering_menus WHERE wedding_id = ? ORDER BY id ASC")
        .all(wid);

  const documents = isGuest
    ? []
    : showFinances
    ? await db.prepare("SELECT * FROM documents WHERE wedding_id = ? ORDER BY id DESC").all(wid)
    : await db
        .prepare(
          "SELECT * FROM documents WHERE wedding_id = ? AND is_private = 0 ORDER BY id DESC"
        )
        .all(wid);

  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
  );

  const demoCounts = await db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM guests WHERE is_demo = 1 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM rooms WHERE is_demo = 1 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM events WHERE is_demo = 1 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM vendors WHERE is_demo = 1 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM expenses WHERE is_demo = 1 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM tasks WHERE is_demo = 1 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM gallery WHERE is_demo = 1 AND wedding_id = ?) AS demo_records,
        (SELECT COUNT(*) FROM guests WHERE is_demo = 0 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM rooms WHERE is_demo = 0 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM events WHERE is_demo = 0 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM vendors WHERE is_demo = 0 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM expenses WHERE is_demo = 0 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM tasks WHERE is_demo = 0 AND wedding_id = ?) +
        (SELECT COUNT(*) FROM gallery WHERE is_demo = 0 AND wedding_id = ?) AS live_records`
    )
    .get(wid, wid, wid, wid, wid, wid, wid, wid, wid, wid, wid, wid, wid, wid);

  const guestSummary = await db
    .prepare(
      `SELECT
        COALESCE(SUM(guest_count), 0) AS total_headcount,
        COALESCE(SUM(CASE WHEN rsvp_status = 'Confirmed' THEN guest_count ELSE 0 END), 0) AS confirmed_headcount,
        COUNT(*) AS total_families
       FROM guests WHERE wedding_id = ?`
    )
    .get(wid);

  const roomSummary = await db
    .prepare(
      `SELECT
        COUNT(*) AS total_rooms,
        SUM(CASE WHEN status IN ('Occupied', 'Reserved') THEN 1 ELSE 0 END) AS booked_rooms
       FROM rooms WHERE wedding_id = ?`
    )
    .get(wid);

  return NextResponse.json({
    user: session,
    profile,
    guests,
    rooms,
    events,
    eventGuests,
    vendors,
    expenses,
    budgetCategories,
    invitations,
    tasks,
    announcements,
    familyInvites,
    gallery,
    family,
    transports,
    cateringMenus,
    documents,
    whatsappConfigured,
    dbMode: getDbMode(),
    demoCounts,
    summary: {
      guestSummary,
      roomSummary,
    },
  });
}
