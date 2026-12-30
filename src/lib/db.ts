import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { hashPassword } from "./auth";
import { MemoryDatabase } from "./memory-db";
import { INDIAN_WEDDING_TRADITIONS } from "./traditions";

interface DbLike {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...params: unknown[]): { lastInsertRowid: number | bigint; changes: number | bigint };
    get(...params: unknown[]): unknown;
    all(...params: unknown[]): unknown[];
  };
  close(): void;
}

let dbInstance: DbLike | null = null;

export function getDb(): DbLike {
  if (dbInstance) return dbInstance;

  let db: DbLike;
  try {
    // Load node:sqlite lazily so edge/Cloudflare runtimes never crash at module load
    const req = Function("return require")() as (id: string) => {
      DatabaseSync: new (loc: string) => DbLike;
    };
    const { DatabaseSync } = req("node:sqlite");

    let dataDir = process.env.NETLIFY
      ? path.join(os.tmpdir(), "shadi-data")
      : path.join(process.cwd(), "data");
    try {
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
    } catch {
      dataDir = path.join(os.tmpdir(), "shadi-data");
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
    }

    const dbPath = path.join(dataDir, "wedding.db");
    db = new DatabaseSync(dbPath);
    db.exec("PRAGMA foreign_keys = ON;");
    db.exec("PRAGMA journal_mode = WAL;");
  } catch {
    db = new MemoryDatabase();
  }

  initSchema(db);
  migrateSchema(db);
  seedInitialData(db);

  dbInstance = db;
  return db;
}

function ensureColumn(db: DbLike, table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function initSchema(db: DbLike) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS wedding_profile (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_name TEXT NOT NULL,
      bride_name TEXT NOT NULL,
      groom_name TEXT NOT NULL,
      bride_parents TEXT NOT NULL DEFAULT '',
      groom_parents TEXT NOT NULL DEFAULT '',
      wedding_date TEXT NOT NULL,
      wedding_location TEXT NOT NULL,
      city TEXT NOT NULL,
      tradition_style TEXT NOT NULL DEFAULT 'North Indian Grand',
      total_budget REAL NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('Wedding Owner', 'Family Administrator', 'Family Member', 'Guest', 'Vendor')),
      phone TEXT DEFAULT '',
      side TEXT DEFAULT 'Both',
      relation TEXT DEFAULT '',
      security_question TEXT DEFAULT 'What is the wedding city?',
      security_answer_hash TEXT DEFAULT '',
      simple_mode_default INTEGER NOT NULL DEFAULT 0,
      preferred_lang TEXT NOT NULL DEFAULT 'en',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      hotel_name TEXT NOT NULL,
      room_number TEXT NOT NULL,
      room_type TEXT NOT NULL DEFAULT 'Deluxe',
      floor TEXT NOT NULL DEFAULT 'Ground Floor',
      beds_count INTEGER NOT NULL DEFAULT 1,
      elder_accessible INTEGER NOT NULL DEFAULT 0,
      capacity INTEGER NOT NULL DEFAULT 2,
      check_in_date TEXT DEFAULT '2027-02-12',
      check_out_date TEXT DEFAULT '2027-02-16',
      status TEXT NOT NULL DEFAULT 'Available' CHECK(status IN ('Available', 'Reserved', 'Occupied')),
      payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK(payment_status IN ('Paid', 'Advance Paid', 'Pending')),
      notes TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS guests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      full_name TEXT NOT NULL,
      family_group TEXT NOT NULL DEFAULT '',
      side TEXT NOT NULL DEFAULT 'Bride' CHECK(side IN ('Bride', 'Groom', 'Both')),
      category TEXT NOT NULL DEFAULT 'Family' CHECK(category IN ('Family', 'VIP', 'Friend', 'Elder')),
      phone TEXT DEFAULT '',
      city TEXT DEFAULT '',
      rsvp_status TEXT NOT NULL DEFAULT 'Pending' CHECK(rsvp_status IN ('Confirmed', 'Pending', 'Declined')),
      guest_count INTEGER NOT NULL DEFAULT 1,
      meal_preference TEXT NOT NULL DEFAULT 'Pure Veg',
      arrival_date TEXT DEFAULT '',
      departure_date TEXT DEFAULT '',
      attended INTEGER NOT NULL DEFAULT 0,
      elder_care_needed INTEGER NOT NULL DEFAULT 0,
      wheelchair_access INTEGER NOT NULL DEFAULT 0,
      room_needed INTEGER NOT NULL DEFAULT 0,
      room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
      invitation_status TEXT NOT NULL DEFAULT 'Not Sent' CHECK(invitation_status IN ('Not Sent', 'Sent via WhatsApp', 'Sent via Email', 'Printed Card', 'Confirmed')),
      special_requirements TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      template_key TEXT NOT NULL,
      title TEXT NOT NULL,
      hindi_title TEXT NOT NULL DEFAULT '',
      event_date TEXT NOT NULL,
      start_time TEXT NOT NULL DEFAULT '10:00',
      end_time TEXT NOT NULL DEFAULT '13:00',
      venue TEXT NOT NULL DEFAULT '',
      dress_code TEXT NOT NULL DEFAULT '',
      coordinator_name TEXT NOT NULL DEFAULT '',
      assigned_family TEXT DEFAULT '',
      vendor_requirements TEXT DEFAULT '',
      required_guests_group TEXT DEFAULT 'All Guests',
      description TEXT NOT NULL DEFAULT '',
      is_enabled INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 1,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS event_guests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
      UNIQUE(event_id, guest_id)
    );

    CREATE TABLE IF NOT EXISTS vendors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      contact_person TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      quoted_price REAL NOT NULL DEFAULT 0,
      contract_amount REAL NOT NULL DEFAULT 0,
      amount_paid REAL NOT NULL DEFAULT 0,
      booking_date TEXT DEFAULT '',
      contract_notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Booked' CHECK(status IN ('Booked', 'Advance Paid', 'Fully Paid', 'Pending')),
      assigned_event TEXT NOT NULL DEFAULT '',
      notes TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      estimated_amount REAL NOT NULL DEFAULT 0,
      amount REAL NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'Paid' CHECK(payment_status IN ('Paid', 'Advance', 'Pending')),
      payment_method TEXT NOT NULL DEFAULT 'UPI',
      paid_by TEXT NOT NULL DEFAULT '',
      expense_date TEXT NOT NULL,
      vendor_id INTEGER REFERENCES vendors(id) ON DELETE SET NULL,
      notes TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS budget_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      category TEXT NOT NULL,
      estimated_amount REAL NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 0,
      UNIQUE(wedding_id, category)
    );

    CREATE TABLE IF NOT EXISTS invitations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      style TEXT NOT NULL DEFAULT 'Traditional' CHECK(style IN ('Formal', 'Traditional', 'Simple')),
      language TEXT NOT NULL DEFAULT 'en' CHECK(language IN ('en', 'hi')),
      patrika_pdf_url TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      message_template TEXT NOT NULL DEFAULT '',
      share_slug TEXT NOT NULL UNIQUE,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      event_title TEXT NOT NULL DEFAULT 'General',
      assigned_to TEXT NOT NULL DEFAULT '',
      due_date TEXT NOT NULL DEFAULT '',
      priority TEXT NOT NULL DEFAULT 'Medium' CHECK(priority IN ('High', 'Medium', 'Low')),
      status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'In Progress', 'Completed', 'Overdue')),
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      author_name TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'Normal' CHECK(priority IN ('Urgent', 'Normal')),
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS family_invites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      code TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'Family Member',
      relation TEXT DEFAULT '',
      created_by TEXT NOT NULL,
      used_by TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS gallery (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      album TEXT NOT NULL DEFAULT 'Engagement',
      image_url TEXT NOT NULL,
      uploaded_by TEXT NOT NULL DEFAULT '',
      caption TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      trip_type TEXT NOT NULL DEFAULT 'Airport Pickup',
      vehicle_name TEXT NOT NULL DEFAULT '',
      vehicle_number TEXT NOT NULL DEFAULT '',
      driver_name TEXT NOT NULL DEFAULT '',
      driver_phone TEXT NOT NULL DEFAULT '',
      pickup_location TEXT NOT NULL DEFAULT '',
      pickup_time TEXT NOT NULL DEFAULT '',
      assigned_guests TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Scheduled' CHECK(status IN ('Scheduled', 'En Route', 'Completed')),
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS catering_menus (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      event_title TEXT NOT NULL,
      expected_plates INTEGER NOT NULL DEFAULT 100,
      veg_count INTEGER NOT NULL DEFAULT 80,
      jain_count INTEGER NOT NULL DEFAULT 15,
      non_veg_count INTEGER NOT NULL DEFAULT 5,
      menu_items TEXT NOT NULL DEFAULT '',
      elder_friendly_notes TEXT DEFAULT '',
      vendor_name TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wedding_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      doc_category TEXT NOT NULL DEFAULT 'Patrika',
      file_url TEXT NOT NULL,
      file_type TEXT NOT NULL DEFAULT 'application/pdf',
      uploaded_by TEXT NOT NULL DEFAULT '',
      is_private INTEGER NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

function migrateSchema(db: DbLike) {
  // Safe additive migrations for existing Phase 1 databases
  ensureColumn(db, "users", "wedding_id", "INTEGER NOT NULL DEFAULT 1");
  ensureColumn(db, "rooms", "wedding_id", "INTEGER NOT NULL DEFAULT 1");
  ensureColumn(db, "rooms", "beds_count", "INTEGER NOT NULL DEFAULT 1");
  ensureColumn(db, "rooms", "check_in_date", "TEXT DEFAULT '2027-02-12'");
  ensureColumn(db, "rooms", "check_out_date", "TEXT DEFAULT '2027-02-16'");
  ensureColumn(db, "rooms", "payment_status", "TEXT NOT NULL DEFAULT 'Pending'");

  ensureColumn(db, "guests", "wedding_id", "INTEGER NOT NULL DEFAULT 1");
  ensureColumn(db, "guests", "arrival_date", "TEXT DEFAULT ''");
  ensureColumn(db, "guests", "departure_date", "TEXT DEFAULT ''");
  ensureColumn(db, "guests", "attended", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "guests", "special_requirements", "TEXT DEFAULT ''");
  ensureColumn(db, "guests", "rsvp_token", "TEXT DEFAULT ''");
  ensureColumn(db, "guests", "allergies", "TEXT DEFAULT ''");

  ensureColumn(db, "events", "wedding_id", "INTEGER NOT NULL DEFAULT 1");
  ensureColumn(db, "events", "assigned_family", "TEXT DEFAULT ''");
  ensureColumn(db, "events", "vendor_requirements", "TEXT DEFAULT ''");
  ensureColumn(db, "events", "required_guests_group", "TEXT DEFAULT 'All Guests'");

  ensureColumn(db, "vendors", "wedding_id", "INTEGER NOT NULL DEFAULT 1");
  ensureColumn(db, "vendors", "quoted_price", "REAL NOT NULL DEFAULT 0");
  ensureColumn(db, "vendors", "booking_date", "TEXT DEFAULT ''");
  ensureColumn(db, "vendors", "contract_notes", "TEXT DEFAULT ''");

  ensureColumn(db, "expenses", "wedding_id", "INTEGER NOT NULL DEFAULT 1");
  ensureColumn(db, "expenses", "estimated_amount", "REAL NOT NULL DEFAULT 0");
  ensureColumn(db, "expenses", "payment_status", "TEXT NOT NULL DEFAULT 'Paid'");

  ensureColumn(db, "tasks", "wedding_id", "INTEGER NOT NULL DEFAULT 1");
  ensureColumn(db, "gallery", "wedding_id", "INTEGER NOT NULL DEFAULT 1");
  ensureColumn(db, "wedding_profile", "bride_parents", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "wedding_profile", "groom_parents", "TEXT NOT NULL DEFAULT ''");
}

function seedInitialData(db: DbLike) {
  const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
  if (userCount.count === 0) {
    const answerHash = hashPassword("mehta");
    const insertUser = db.prepare(`
      INSERT INTO users (wedding_id, username, password_hash, full_name, role, phone, side, relation, security_question, security_answer_hash, simple_mode_default, preferred_lang, is_demo)
      VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `);

    insertUser.run("owner", hashPassword("Wedding@2027"), "Archit Mehta", "Wedding Owner", "", "Groom", "Groom", "What is the groom family surname?", answerHash, 1, "en");
    insertUser.run("admin", hashPassword("Family@2027"), "Trishla Mehta", "Family Administrator", "", "Groom", "Mother of the Groom", "What is the groom family surname?", answerHash, 1, "en");
  }

  const profileCount = db.prepare("SELECT COUNT(*) as count FROM wedding_profile").get() as { count: number };
  if (profileCount.count === 0) {
    db.prepare(`
      INSERT OR REPLACE INTO wedding_profile (id, wedding_name, bride_name, groom_name, bride_parents, groom_parents, wedding_date, wedding_location, city, tradition_style, total_budget, is_demo)
      VALUES (1, 'Ostwal & Mehta Wedding', 'Shubhangi Ostwal', 'Archit Mehta', '', 'Late Rajesh Mehta & Trishla Mehta', '2027-02-14', 'Venue To Be Decided', '', 'North Indian Grand', 0, 0)
    `).run();

    // Seed clean 10-category budget structure (0 estimated until user sets it)
    const cats = [
      "Venue",
      "Food",
      "Decoration",
      "Clothing",
      "Jewellery",
      "Photography",
      "Accommodation",
      "Transportation",
      "Gifts",
      "Miscellaneous",
    ];
    const catStmt = db.prepare(
      "INSERT OR IGNORE INTO budget_categories (wedding_id, category, estimated_amount, is_demo) VALUES (1, ?, 0, 0)"
    );
    for (const cat of cats) {
      catStmt.run(cat);
    }

    // Seed default digital invitation template (no dummy names)
    db.prepare(`
      INSERT INTO invitations (wedding_id, title, style, language, patrika_pdf_url, image_url, message_template, share_slug, is_demo)
      VALUES (1, 'Wedding Invitation', 'Traditional', 'en', '', '', 'With the blessings of Late Rajesh Mehta & Trishla Mehta, we warmly invite {guest_name} to the wedding of Shubhangi Ostwal & Archit Mehta.', 'shubhangi-archit-wedding', 0)
    `).run();
  }
}

export function seedDemoWeddingContent(db: DbLike, weddingId = 1) {
  db.prepare(`
    INSERT OR REPLACE INTO wedding_profile (id, wedding_name, bride_name, groom_name, bride_parents, groom_parents, wedding_date, wedding_location, city, tradition_style, total_budget, is_demo)
    VALUES (?, 'Ostwal & Mehta Wedding', 'Shubhangi Ostwal', 'Archit Mehta', '', 'Late Rajesh Mehta & Trishla Mehta', '2027-02-14', 'The Taj Lake Palace & City Courtyard', 'Udaipur, Rajasthan', 'North Indian Grand', 4500000, 1)
  `).run(weddingId);

  const roomCount = db.prepare("SELECT COUNT(*) as count FROM rooms WHERE wedding_id = ?").get(weddingId) as { count: number };
  let roomIds: number[] = [];
  if (roomCount.count === 0) {
    const insertRoom = db.prepare(`
      INSERT INTO rooms (wedding_id, hotel_name, room_number, room_type, floor, beds_count, elder_accessible, capacity, check_in_date, check_out_date, status, payment_status, notes, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const demoRooms = [
      ["Taj Lake Palace", "101", "Suite", "Ground Floor", 2, 1, 3, "2027-02-12", "2027-02-16", "Occupied", "Paid", "Near lift & courtyard for elders"],
      ["Taj Lake Palace", "102", "Deluxe", "Ground Floor", 2, 1, 2, "2027-02-12", "2027-02-16", "Occupied", "Paid", "Wheelchair accessible bath"],
      ["Taj Lake Palace", "104", "Family Room", "Ground Floor", 2, 1, 4, "2027-02-12", "2027-02-16", "Reserved", "Advance Paid", "Reserved for Groom's grandparents"],
      ["Taj Lake Palace", "201", "Suite", "First Floor", 1, 0, 2, "2027-02-12", "2027-02-16", "Occupied", "Paid", "Bride's parents suite"],
      ["Taj Lake Palace", "205", "Deluxe", "First Floor", 2, 0, 2, "2027-02-12", "2027-02-16", "Reserved", "Advance Paid", "Close to bridal prep room"],
      ["Fateh Prakash Wing", "302", "Standard", "Second Floor", 1, 0, 2, "2027-02-12", "2027-02-16", "Available", "Pending", "Lake view"],
      ["Fateh Prakash Wing", "304", "Deluxe", "Second Floor", 2, 0, 3, "2027-02-12", "2027-02-16", "Available", "Pending", "Extra bed available"],
      ["City Courtyard Haveli", "G-03", "Family Room", "Ground Floor", 2, 1, 4, "2027-02-12", "2027-02-16", "Available", "Pending", "Easy car drop-off access"],
    ] as const;

    for (const r of demoRooms) {
      const info = insertRoom.run(weddingId, ...r);
      roomIds.push(Number(info.lastInsertRowid));
    }
  } else {
    roomIds = (db.prepare("SELECT id FROM rooms WHERE wedding_id = ? ORDER BY id ASC").all(weddingId) as { id: number }[]).map((r) => r.id);
  }

  const guestCount = db.prepare("SELECT COUNT(*) as count FROM guests WHERE wedding_id = ?").get(weddingId) as { count: number };
  if (guestCount.count === 0) {
    const insertGuest = db.prepare(`
      INSERT INTO guests (wedding_id, full_name, family_group, side, category, phone, city, rsvp_status, guest_count, meal_preference, arrival_date, departure_date, attended, elder_care_needed, wheelchair_access, room_needed, room_id, invitation_status, special_requirements, notes, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const demoGuests = [
      ["Shri Harishchandra & Smt. Kamla Mehta", "Mehta Senior Family", "Bride", "Elder", "+91 98201 99887", "Mumbai", "Confirmed", 2, "Jain", "2027-02-12", "2027-02-16", 0, 1, 1, 1, roomIds[0] ?? null, "Confirmed", "Wheelchair & warm water service", "Requires ground floor room"],
      ["Rajesh & Meera Mehta", "Mehta Immediate", "Bride", "Family", "+91 98201 11223", "Mumbai", "Confirmed", 4, "Pure Veg", "2027-02-11", "2027-02-16", 1, 0, 0, 1, roomIds[3] ?? null, "Confirmed", "", "Bride's parents"],
      ["Mahendra & Sushila Kapoor", "Kapoor Senior Family", "Groom", "Elder", "+91 98110 22334", "New Delhi", "Confirmed", 2, "Pure Veg", "2027-02-12", "2027-02-16", 0, 1, 0, 1, roomIds[1] ?? null, "Confirmed", "Low-spice meals", "Groom's grandparents"],
      ["Vikram & Priya Kapoor", "Kapoor Immediate", "Groom", "Family", "+91 98112 33445", "New Delhi", "Confirmed", 3, "Veg & Non-Veg", "2027-02-12", "2027-02-16", 0, 0, 0, 1, roomIds[4] ?? null, "Confirmed", "", "Groom's brother & sister-in-law"],
      ["Dr. Arvind & Sunita Sharma", "Sharma Family", "Both", "VIP", "+91 98450 55667", "Bengaluru", "Confirmed", 2, "Pure Veg", "2027-02-12", "2027-02-15", 0, 0, 0, 1, null, "Sent via WhatsApp", "Airport pickup needed", "Arriving morning of Feb 12"],
      ["Neha & Siddharth Joshi", "College Friends", "Bride", "Friend", "+91 97654 12345", "Pune", "Pending", 2, "Veg & Non-Veg", "2027-02-13", "2027-02-15", 0, 0, 0, 1, null, "Sent via Email", "", "Follow up for flight details"],
      ["Rameshwar & Geeta Agarwal", "Bua Ji Family", "Groom", "Elder", "+91 94140 88990", "Jaipur", "Confirmed", 4, "Pure Veg", "2027-02-12", "2027-02-16", 0, 1, 0, 1, roomIds[2] ?? null, "Printed Card", "Ground floor dining seat", "Arriving by car on Feb 12 afternoon"],
      ["Karan Malhotra", "Malhotra Associates", "Groom", "VIP", "+91 98100 77889", "Gurugram", "Pending", 1, "Veg & Non-Veg", "2027-02-14", "2027-02-16", 0, 0, 0, 0, null, "Not Sent", "", "Send digital card + reception invite"],
    ];
    for (const g of demoGuests) {
      insertGuest.run(weddingId, ...g);
    }
  }

  const eventCount = db.prepare("SELECT COUNT(*) as count FROM events WHERE wedding_id = ?").get(weddingId) as { count: number };
  if (eventCount.count === 0) {
    const insertEvent = db.prepare(`
      INSERT INTO events (wedding_id, template_key, title, hindi_title, event_date, start_time, end_time, venue, dress_code, coordinator_name, assigned_family, vendor_requirements, required_guests_group, description, is_enabled, sort_order, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const scheduleMap: Record<string, { date: string; start: string; end: string; venue: string; coord: string; family: string; vendors: string; group: string; enabled: number }> = {
      roka: { date: "2026-11-20", start: "11:00", end: "13:00", venue: "Mehta Residence, Mumbai", coord: "Rajesh Mehta", family: "Mehta & Kapoor Elders", vendors: "Caterers, Photographers", group: "Immediate Family", enabled: 1 },
      engagement: { date: "2027-02-12", start: "18:00", end: "21:00", venue: "City Courtyard Lawn", coord: "Vikram Kapoor", family: "Vikram & Priya Kapoor", vendors: "Decorators, Photographers, DJs", group: "All Guests", enabled: 1 },
      tilak: { date: "2027-02-12", start: "16:00", end: "17:30", venue: "Courtyard Darbar Hall", coord: "Rameshwar Agarwal", family: "Groom Family", vendors: "Pandits, Caterers", group: "Family & Elders", enabled: 0 },
      ganesh_sthapana: { date: "2027-02-13", start: "08:30", end: "10:00", venue: "Palace Temple Courtyard", coord: "Harishchandra Mehta", family: "Mehta Elders", vendors: "Pandits", group: "Immediate Family", enabled: 1 },
      haldi: { date: "2027-02-13", start: "10:30", end: "13:30", venue: "Lily Pond Terrace", coord: "Meera Mehta", family: "Meera & Priya", vendors: "Decorators, Photographers, Caterers", group: "All Guests", enabled: 1 },
      mehendi: { date: "2027-02-13", start: "15:00", end: "18:30", venue: "Mewar Verandah", coord: "Priya Kapoor", family: "Priya & Ananya", vendors: "Mehendi artists, Caterers, Lighting and sound", group: "All Guests", enabled: 1 },
      sangeet: { date: "2027-02-13", start: "19:30", end: "23:30", venue: "Grand Heritage Ballroom", coord: "Vikram Kapoor", family: "Vikram Kapoor", vendors: "DJs, Lighting and sound, Photographers, Caterers", group: "All Guests", enabled: 1 },
      mandap_muhurat: { date: "2027-02-14", start: "09:00", end: "10:30", venue: "Lakefront Mandap", coord: "Harishchandra Mehta", family: "Elders", vendors: "Pandits, Decorators", group: "Immediate Family", enabled: 0 },
      baraat: { date: "2027-02-14", start: "16:30", end: "18:00", venue: "Palace Main Gate", coord: "Vikram Kapoor", family: "Kapoor Family", vendors: "DJs, Transport providers, Photographers", group: "Groom & All Guests", enabled: 1 },
      jaimala: { date: "2027-02-14", start: "18:15", end: "19:00", venue: "Sunset Jetty Stage", coord: "Meera Mehta", family: "Mehta & Kapoor", vendors: "Decorators, Photographers, Lighting and sound", group: "All Guests", enabled: 1 },
      wedding_ceremony: { date: "2027-02-14", start: "19:30", end: "21:30", venue: "Lakefront Mandap", coord: "Pandit Devdutt Shastri", family: "Both Families", vendors: "Pandits, Decorators, Photographers", group: "All Guests", enabled: 1 },
      kanyadaan: { date: "2027-02-14", start: "20:15", end: "21:00", venue: "Lakefront Mandap", coord: "Rajesh Mehta", family: "Rajesh & Meera Mehta", vendors: "Pandits, Photographers", group: "Family & Elders", enabled: 1 },
      pheras: { date: "2027-02-14", start: "21:00", end: "22:30", venue: "Lakefront Mandap", coord: "Pandit Devdutt Shastri", family: "Both Families", vendors: "Pandits, Photographers", group: "All Guests", enabled: 1 },
      vidaai: { date: "2027-02-15", start: "09:30", end: "10:30", venue: "Palace Courtyard", coord: "Rajesh Mehta", family: "Mehta Family", vendors: "Transport providers, Photographers", group: "Immediate Family", enabled: 1 },
      reception: { date: "2027-02-15", start: "19:30", end: "23:00", venue: "City Courtyard Grand Lawn", coord: "Vikram Kapoor", family: "Both Families", vendors: "Caterers, Decorators, Photographers, DJs", group: "All Guests", enabled: 1 },
      griha_pravesh: { date: "2027-02-16", start: "11:00", end: "12:30", venue: "Kapoor Residence, New Delhi", coord: "Mahendra Kapoor", family: "Kapoor Elders", vendors: "Pandits", group: "Immediate Family", enabled: 0 },
    };

    for (const t of INDIAN_WEDDING_TRADITIONS) {
      const s = scheduleMap[t.key];
      insertEvent.run(
        weddingId,
        t.key,
        t.title,
        t.hindiTitle,
        s.date,
        s.start,
        s.end,
        s.venue,
        t.suggestedDressCode,
        s.coord,
        s.family,
        s.vendors,
        s.group,
        t.description,
        s.enabled,
        t.defaultOrder
      );
    }
  }

  const vendorCount = db.prepare("SELECT COUNT(*) as count FROM vendors WHERE wedding_id = ?").get(weddingId) as { count: number };
  let vendorIds: number[] = [];
  if (vendorCount.count === 0) {
    const insertVendor = db.prepare(`
      INSERT INTO vendors (wedding_id, name, category, contact_person, phone, quoted_price, contract_amount, amount_paid, booking_date, contract_notes, status, assigned_event, notes, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const demoVendors = [
      ["Royal Marigold Caterers", "Caterers", "Suresh Rathore", "+91 99280 44556", 1500000, 1400000, 700000, "2026-11-15", "Signed contract #RM-204", "Advance Paid", "All Events", "Pure Veg, Jain & Elder-friendly low-oil counter confirmed"],
      ["Udaipur Floral & Mandap Studio", "Decorators", "Kavita Singhania", "+91 98290 11220", 920000, 850000, 425000, "2026-11-28", "Signed decor agreement", "Advance Paid", "Haldi, Mehendi, Pheras", "Ivory & white floral mandap setup"],
      ["Lumiere Heritage Photography", "Photographers", "Rohan Verma", "+91 98111 66778", 500000, 450000, 225000, "2026-12-01", "Full 3-day photo + film", "Advance Paid", "All Events", "4-person crew including drone"],
      ["Pandit Devdutt Shastri", "Pandits", "Pandit Devdutt", "+91 94141 33221", 51000, 51000, 21000, "2026-12-10", "Vedic rituals & samagri", "Advance Paid", "Ganesh Sthapana & Pheras", "Samagri list shared with family"],
      ["Mewar Royal Band & Dhol", "DJs", "Mahesh Solanki", "+91 98281 55443", 135000, 120000, 60000, "2026-12-14", "12-piece band + DJ console", "Booked", "Baraat & Sangeet", "12-piece brass band + 4 dhol players"],
    ];
    for (const v of demoVendors) {
      const info = insertVendor.run(weddingId, ...v);
      vendorIds.push(Number(info.lastInsertRowid));
    }
  } else {
    vendorIds = (db.prepare("SELECT id FROM vendors WHERE wedding_id = ? ORDER BY id ASC").all(weddingId) as { id: number }[]).map((v) => v.id);
  }

  const expenseCount = db.prepare("SELECT COUNT(*) as count FROM expenses WHERE wedding_id = ?").get(weddingId) as { count: number };
  if (expenseCount.count === 0) {
    const insertExpense = db.prepare(`
      INSERT INTO expenses (wedding_id, title, category, estimated_amount, amount, payment_status, payment_method, paid_by, expense_date, vendor_id, notes, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const demoExpenses = [
      ["Taj Lake Palace Venue Deposit", "Venue", 1200000, 1200000, "Paid", "Bank Transfer", "Rajesh Mehta", "2026-11-25", null, "Block booking for 8 rooms + courtyard"],
      ["Catering Advance (50%)", "Food", 1400000, 700000, "Advance", "Bank Transfer", "Mahendra Kapoor", "2026-12-05", vendorIds[0] ?? null, "Invoice #RM-204"],
      ["Mandap & Floral Advance", "Decoration", 850000, 425000, "Advance", "UPI", "Meera Mehta", "2026-12-12", vendorIds[1] ?? null, "White jasmine & marigold theme"],
      ["Photography Booking", "Photography", 450000, 225000, "Advance", "Bank Transfer", "Vikram Kapoor", "2026-12-15", vendorIds[2] ?? null, "Includes pre-wedding & 3-day coverage"],
      ["Pandit Ji Dakshina Advance", "Miscellaneous", 51000, 21000, "Advance", "UPI", "Harishchandra Mehta", "2026-12-18", vendorIds[3] ?? null, "Puja samagri advance"],
    ];
    for (const e of demoExpenses) {
      insertExpense.run(weddingId, ...e);
    }
  }

  seedPhase2Extras(db, weddingId);

  const galleryCount = db.prepare("SELECT COUNT(*) as count FROM gallery WHERE wedding_id = ?").get(weddingId) as { count: number };
  if (galleryCount.count === 0) {
    const insertGallery = db.prepare(`
      INSERT INTO gallery (wedding_id, title, album, image_url, uploaded_by, caption, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);
    const svgCard = (label: string, sub: string) =>
      `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520"><rect width="800" height="520" fill="#111111"/><rect x="24" y="24" width="752" height="472" fill="none" stroke="#333333" stroke-width="2"/><text x="400" y="245" fill="#ffffff" font-family="Georgia, serif" font-size="36" text-anchor="middle">${label}</text><text x="400" y="290" fill="#a1a1a1" font-family="Arial, sans-serif" font-size="18" text-anchor="middle">${sub}</text></svg>`
      )}`;

    insertGallery.run(weddingId, "Roka Blessing Ceremony", "Roka", svgCard("ROKA CEREMONY", "Mehta & Kapoor Families • Mumbai"), "Rajesh Mehta", "Both families exchanging blessings and sweets.");
    insertGallery.run(weddingId, "Taj Lake Palace Venue Inspection", "Venue", svgCard("TAJ LAKE PALACE", "Udaipur • Mandap Site"), "Vikram Kapoor", "Evening view of the lakefront mandap site.");
    insertGallery.run(weddingId, "Grandparents Portrait", "Family Portraits", svgCard("FAMILY ELDERS", "Blessings from Dadaji & Dadiji"), "Meera Mehta", "Pre-wedding family portrait at home.");
  }
}

function seedPhase2Extras(db: DbLike, weddingId: number) {
  // Preload 10 requested checklist tasks if fewer than 6 exist
  const taskCount = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE wedding_id = ?").get(weddingId) as { count: number };
  if (taskCount.count === 0) {
    const insertTask = db.prepare(`
      INSERT INTO tasks (wedding_id, title, event_title, assigned_to, due_date, priority, status, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const preloadedTasks = [
      ["Finalise venue", "Wedding Ceremony", "Rajesh Mehta", "2026-12-01", "High", "Completed"],
      ["Book caterer", "All Events", "Mahendra Kapoor", "2026-12-10", "High", "Completed"],
      ["Finalise guest list", "General", "Meera Mehta", "2027-01-10", "High", "In Progress"],
      ["Print Patrika", "Invitations", "Harishchandra Mehta", "2027-01-15", "High", "In Progress"],
      ["Book rooms", "Accommodation", "Vikram Kapoor", "2027-01-20", "High", "Completed"],
      ["Arrange transportation", "Baraat", "Vikram Kapoor", "2027-02-01", "Medium", "Pending"],
      ["Confirm vendors", "All Events", "Rajesh Mehta", "2027-02-03", "High", "Pending"],
      ["Purchase wedding outfits", "Wedding Ceremony", "Meera Mehta", "2027-01-28", "Medium", "In Progress"],
      ["Arrange gifts", "Reception", "Priya Kapoor", "2027-02-05", "Medium", "Pending"],
      ["Finalise ritual arrangements", "Ganesh Sthapana", "Harishchandra Mehta", "2027-02-08", "High", "Pending"],
    ];
    for (const t of preloadedTasks) {
      insertTask.run(weddingId, ...t);
    }
  }

  // Budget Categories
  const catCount = db.prepare("SELECT COUNT(*) as count FROM budget_categories WHERE wedding_id = ?").get(weddingId) as { count: number };
  if (catCount.count === 0) {
    const cats = [
      ["Venue", 1200000],
      ["Food", 1400000],
      ["Decoration", 850000],
      ["Clothing", 300000],
      ["Jewellery", 250000],
      ["Photography", 450000],
      ["Accommodation", 350000],
      ["Transportation", 150000],
      ["Gifts", 150000],
      ["Miscellaneous", 100000],
    ] as const;
    const stmt = db.prepare("INSERT OR IGNORE INTO budget_categories (wedding_id, category, estimated_amount, is_demo) VALUES (?, ?, ?, 1)");
    for (const [cat, est] of cats) {
      stmt.run(weddingId, cat, est);
    }
  }

  // Digital Invitations & Patrika templates
  const invCount = db.prepare("SELECT COUNT(*) as count FROM invitations WHERE wedding_id = ?").get(weddingId) as { count: number };
  if (invCount.count === 0) {
    const stmt = db.prepare(`
      INSERT INTO invitations (wedding_id, title, style, language, patrika_pdf_url, image_url, message_template, share_slug, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    stmt.run(
      weddingId,
      "Royal Udaipur Traditional Patrika",
      "Traditional",
      "en",
      "",
      "",
      "॥ Shri Ganeshaya Namah ॥\nWith the blessings of Shri Harishchandra & Smt. Kamla Mehta, we cordially invite {guest_name} to the wedding of Ananya & Aarav on 14 February 2027 at The Taj Lake Palace, Udaipur.",
      "mehta-kapoor-royal",
    );
    stmt.run(
      weddingId,
      "पारिवारिक शुभ विवाह निमंत्रण (हिंदी)",
      "Traditional",
      "hi",
      "",
      "",
      "॥ श्री गणेशाय नमः ॥\nआदरणीय {guest_name}, श्री हरीशचंद्र मेहता एवं परिवार की ओर से अनन्या और आरव के शुभ विवाह (14 फरवरी 2027, उदयपुर) में सपरिवार पधारने का स्नेहभरा निमंत्रण है।",
      "mehta-kapoor-hindi",
    );
    stmt.run(
      weddingId,
      "Minimalist Black & White Formal Card",
      "Formal",
      "en",
      "",
      "",
      "Dear {guest_name}, Rajesh & Meera Mehta warmly invite you to celebrate the wedding of Ananya Mehta & Aarav Kapoor in Udaipur, 12–15 February 2027.",
      "mehta-kapoor-formal",
    );
  }

  // Family Announcements
  const annCount = db.prepare("SELECT COUNT(*) as count FROM announcements WHERE wedding_id = ?").get(weddingId) as { count: number };
  if (annCount.count === 0) {
    const stmt = db.prepare(`
      INSERT INTO announcements (wedding_id, title, message, author_name, priority, is_demo)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    stmt.run(
      weddingId,
      "Ground-Floor Rooms & Wheelchairs Confirmed",
      "All senior family members have been assigned ground-floor rooms near the courtyard lift at Taj Lake Palace.",
      "Vikram Kapoor",
      "Normal"
    );
    stmt.run(
      weddingId,
      "Airport Sedan Pickup Schedule",
      "Please update guest arrival dates by Feb 5 so transport sedans can be scheduled for Udaipur Airport.",
      "Rajesh Mehta",
      "Urgent"
    );
  }

  // Ensure every guest has a unique rsvp_token
  const guestsWithoutToken = db
    .prepare("SELECT id FROM guests WHERE wedding_id = ? AND (rsvp_token IS NULL OR rsvp_token = '')")
    .all(weddingId) as { id: number }[];
  const updateToken = db.prepare("UPDATE guests SET rsvp_token = ? WHERE id = ?");
  for (const g of guestsWithoutToken) {
    updateToken.run(`g-${weddingId}-${g.id}-${(g.id * 7919).toString(36)}`, g.id);
  }

  // Seed Transports
  const trCount = db.prepare("SELECT COUNT(*) as count FROM transports WHERE wedding_id = ?").get(weddingId) as { count: number };
  if (trCount.count === 0) {
    const stmt = db.prepare(`
      INSERT INTO transports (wedding_id, trip_type, vehicle_name, vehicle_number, driver_name, driver_phone, pickup_location, pickup_time, assigned_guests, status, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    stmt.run(weddingId, "Airport Pickup", "Toyota Innova Crysta", "RJ-27-TA-4421", "Mahendra Singh", "+91 98291 11002", "Maharana Pratap Airport, Udaipur", "2027-02-12 10:30", "Dr. Arvind & Sunita Sharma", "Scheduled");
    stmt.run(weddingId, "Railway Station Pickup", "Mercedes E-Class", "RJ-27-CA-9001", "Raghavendra Rao", "+91 98291 22003", "Udaipur City Railway Station", "2027-02-12 13:00", "Shri Harishchandra & Smt. Kamla Mehta", "Scheduled");
    stmt.run(weddingId, "Guest Shuttle Bus", "Volvo Luxury Coach (40 Seater)", "RJ-27-PA-7788", "Kishan Lal", "+91 98291 33004", "City Courtyard Haveli → Lake Palace", "2027-02-14 16:00", "All Hotel Guests", "Scheduled");
  }

  // Seed Catering Menus
  const catMenuCount = db.prepare("SELECT COUNT(*) as count FROM catering_menus WHERE wedding_id = ?").get(weddingId) as { count: number };
  if (catMenuCount.count === 0) {
    const stmt = db.prepare(`
      INSERT INTO catering_menus (wedding_id, event_title, expected_plates, veg_count, jain_count, non_veg_count, menu_items, elder_friendly_notes, vendor_name, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    stmt.run(weddingId, "Haldi", 120, 95, 25, 0, "Kesar Thandai, Poha, Jalebi, Rajasthani Dal Baati, Fresh Fruit Chaat", "Low-oil khichdi & warm herbal tea counter for elders", "Royal Marigold Caterers");
    stmt.run(weddingId, "Sangeet", 220, 140, 30, 50, "Live Chaat Counter, Paneer Tikka, Dal Makhani, Assorted Kebabs, Gulab Jamun", "Early 7:30 PM seating with mild spice options", "Royal Marigold Caterers");
    stmt.run(weddingId, "Wedding Ceremony", 280, 230, 50, 0, "Pure Veg & Jain Royal Thali, Saffron Pulao, Malai Kofta, Moong Dal Halwa", "Dedicated Jain & no-onion-garlic counter", "Royal Marigold Caterers");
  }

  // Seed Document Vault
  const docCount = db.prepare("SELECT COUNT(*) as count FROM documents WHERE wedding_id = ?").get(weddingId) as { count: number };
  if (docCount.count === 0) {
    const samplePdf = `data:text/plain;charset=utf-8,${encodeURIComponent("Mehta & Kapoor Wedding — Official Document Record")}`;
    const stmt = db.prepare(`
      INSERT INTO documents (wedding_id, title, doc_category, file_url, file_type, uploaded_by, is_private, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    stmt.run(weddingId, "Wedding Schedule & Muhurat Sheet", "Event Schedules", samplePdf, "text/plain", "Rajesh Mehta", 0);
    stmt.run(weddingId, "Taj Lake Palace Room Block Confirmation", "Hotel Confirmations", samplePdf, "text/plain", "Vikram Kapoor", 0);
    stmt.run(weddingId, "Royal Marigold Caterers Signed Contract", "Vendor Contracts", samplePdf, "text/plain", "Rajesh Mehta", 1);
  }
}

export function clearDemoData(db: DbLike, weddingId = 1) {
  db.prepare("DELETE FROM guests WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM rooms WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM events WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM expenses WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM vendors WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM tasks WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM gallery WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM invitations WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM announcements WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM budget_categories WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM transports WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM catering_menus WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("DELETE FROM documents WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  db.prepare("UPDATE wedding_profile SET is_demo = 0 WHERE id = ?").run(weddingId);
}
