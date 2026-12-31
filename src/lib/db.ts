import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { hashPassword } from "./auth";
import { MemoryDatabase } from "./memory-db";
import { INDIAN_WEDDING_TRADITIONS } from "./traditions";

export interface DbRunResult {
  lastInsertRowid: number | bigint;
  changes: number | bigint;
}

export interface AsyncStatement {
  run(...params: unknown[]): Promise<DbRunResult>;
  get(...params: unknown[]): Promise<unknown>;
  all(...params: unknown[]): Promise<unknown[]>;
}

export interface AsyncDb {
  exec(sql: string): Promise<void>;
  prepare(sql: string): AsyncStatement;
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<{ results?: T[] }>;
  run(): Promise<{ meta?: { last_row_id?: number; changes?: number } }>;
}

interface D1Database {
  exec(query: string): Promise<unknown>;
  prepare(query: string): D1PreparedStatement;
}

function getCloudflareD1(): D1Database | null {
  try {
    const g = globalThis as Record<symbol | string, unknown>;
    const cfCtx = g[Symbol.for("__cloudflare-context__")] as
      | { env?: { DB?: D1Database } }
      | undefined;
    if (cfCtx?.env?.DB && typeof cfCtx.env.DB.prepare === "function") {
      return cfCtx.env.DB;
    }
    const envDb = (process.env as unknown as { DB?: D1Database }).DB;
    if (envDb && typeof envDb.prepare === "function") {
      return envDb;
    }
    const gDb = g.DB as D1Database | undefined;
    if (gDb && typeof gDb.prepare === "function") {
      return gDb;
    }
  } catch {
    // Ignore when not in Cloudflare context
  }
  return null;
}

export function getDbMode(): "d1" | "sqlite" | "memory" {
  if (getCloudflareD1()) return "d1";
  if (localSyncDb && !(localSyncDb instanceof MemoryDatabase)) return "sqlite";
  return "memory";
}

function wrapD1(d1: D1Database): AsyncDb {
  const clean = (params: unknown[]) => params.map((p) => (p === undefined ? null : p));
  return {
    async exec(sql: string) {
      const statements = sql
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean);
      for (const stmt of statements) {
        await d1.prepare(stmt).run();
      }
    },
    prepare(sql: string): AsyncStatement {
      return {
        async run(...params: unknown[]) {
          const p = clean(params);
          const stmt = p.length > 0 ? d1.prepare(sql).bind(...p) : d1.prepare(sql);
          const res = await stmt.run();
          return {
            lastInsertRowid: res.meta?.last_row_id ?? 0,
            changes: res.meta?.changes ?? 0,
          };
        },
        async get(...params: unknown[]) {
          const p = clean(params);
          const stmt = p.length > 0 ? d1.prepare(sql).bind(...p) : d1.prepare(sql);
          const row = await stmt.first();
          return row ?? undefined;
        },
        async all(...params: unknown[]) {
          const p = clean(params);
          const stmt = p.length > 0 ? d1.prepare(sql).bind(...p) : d1.prepare(sql);
          const res = await stmt.all();
          return res.results ?? [];
        },
      };
    },
  };
}

interface SyncDbLike {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...params: unknown[]): DbRunResult;
    get(...params: unknown[]): unknown;
    all(...params: unknown[]): unknown[];
  };
}

function wrapSyncDb(syncDb: SyncDbLike): AsyncDb {
  return {
    async exec(sql: string) {
      syncDb.exec(sql);
    },
    prepare(sql: string): AsyncStatement {
      const stmt = syncDb.prepare(sql);
      return {
        async run(...params: unknown[]) {
          return stmt.run(...params);
        },
        async get(...params: unknown[]) {
          return stmt.get(...params);
        },
        async all(...params: unknown[]) {
          return stmt.all(...params);
        },
      };
    },
  };
}

let localSyncDb: SyncDbLike | null = null;
const initializedDbs = new WeakSet<object>();
let localInitialized = false;

export async function getDb(): Promise<AsyncDb> {
  const d1 = getCloudflareD1();
  if (d1) {
    const db = wrapD1(d1);
    if (!initializedDbs.has(d1)) {
      const hasUsers = await db
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
        .get();
      if (!hasUsers) {
        await initSchema(db);
      }
      await migrateSchema(db);
      await seedInitialData(db);
      initializedDbs.add(d1);
    }
    return db;
  }

  if (!localSyncDb) {
    try {
      const req = Function("return require")() as (id: string) => {
        DatabaseSync: new (loc: string) => SyncDbLike;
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
      localSyncDb = new DatabaseSync(dbPath);
      localSyncDb.exec("PRAGMA foreign_keys = ON;");
      localSyncDb.exec("PRAGMA journal_mode = WAL;");
    } catch {
      localSyncDb = new MemoryDatabase();
    }
  }

  const db = wrapSyncDb(localSyncDb);
  if (!localInitialized) {
    await initSchema(db);
    await migrateSchema(db);
    await seedInitialData(db);
    localInitialized = true;
  }
  return db;
}

async function ensureColumn(db: AsyncDb, table: string, column: string, definition: string) {
  try {
    const cols = (await db.prepare(`PRAGMA table_info(${table})`).all()) as { name: string }[];
    if (cols.length > 0 && !cols.some((c) => c.name === column)) {
      await db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  } catch {
    // Ignore if column already exists
  }
}

async function initSchema(db: AsyncDb) {
  await db.exec(`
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
      invited_count INTEGER DEFAULT NULL,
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
      allergies TEXT DEFAULT '',
      rsvp_token TEXT DEFAULT '',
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

async function migrateSchema(db: AsyncDb) {
  await ensureColumn(db, "wedding_profile", "bride_parents", "TEXT NOT NULL DEFAULT ''");
  await ensureColumn(db, "wedding_profile", "groom_parents", "TEXT NOT NULL DEFAULT ''");
  await ensureColumn(db, "guests", "rsvp_token", "TEXT DEFAULT ''");
  await ensureColumn(db, "guests", "allergies", "TEXT DEFAULT ''");
  await ensureColumn(db, "guests", "invited_count", "INTEGER DEFAULT NULL");
}

async function seedInitialData(db: AsyncDb) {
  const profileCount = (await db
    .prepare("SELECT COUNT(*) as count FROM wedding_profile")
    .get()) as { count: number };
  if (profileCount.count === 0) {
    await db
      .prepare(
        `INSERT OR REPLACE INTO wedding_profile (id, wedding_name, bride_name, groom_name, bride_parents, groom_parents, wedding_date, wedding_location, city, tradition_style, total_budget, is_demo)
         VALUES (1, 'Ostwal & Mehta Wedding', 'Shubhangi Ostwal', 'Archit Mehta', '', 'Late Rajesh Mehta & Trishla Mehta', '2027-02-21', 'Indraprasth Garden, Near Bus Stand', 'Barnagar, Madhya Pradesh', 'North Indian Grand', 0, 0)`
      )
      .run();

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
      await catStmt.run(cat);
    }

    await db
      .prepare(
        `INSERT OR IGNORE INTO invitations (wedding_id, title, style, language, patrika_pdf_url, image_url, message_template, share_slug, is_demo)
         VALUES (1, 'Wedding Invitation', 'Traditional', 'en', '', '', 'With the blessings of Late Rajesh Mehta & Trishla Mehta, we warmly invite {guest_name} to the wedding of Shubhangi Ostwal & Archit Mehta.', 'shubhangi-archit-wedding', 0)`
      )
      .run();
  }

  const userCount = (await db.prepare("SELECT COUNT(*) as count FROM users").get()) as {
    count: number;
  };
  if (userCount.count === 0) {
    const answerHash = hashPassword("mehta");
    const insertUser = db.prepare(`
      INSERT INTO users (wedding_id, username, password_hash, full_name, role, phone, side, relation, security_question, security_answer_hash, simple_mode_default, preferred_lang, is_demo)
      VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `);

    await insertUser.run("owner", hashPassword("Wedding@2027"), "Archit Mehta", "Wedding Owner", "", "Groom", "Groom", "What is the groom family surname?", answerHash, 1, "en");
    await insertUser.run("admin", hashPassword("Family@2027"), "Trishla Mehta", "Family Administrator", "", "Groom", "Mother of the Groom", "What is the groom family surname?", answerHash, 1, "en");
  }
}

export async function seedDemoWeddingContent(db: AsyncDb, weddingId = 1) {
  const eventCount = (await db
    .prepare("SELECT COUNT(*) as count FROM events WHERE wedding_id = ?")
    .get(weddingId)) as { count: number };
  if (eventCount.count === 0) {
    const insertEvent = db.prepare(`
      INSERT INTO events (wedding_id, template_key, title, hindi_title, event_date, start_time, end_time, venue, dress_code, coordinator_name, assigned_family, vendor_requirements, required_guests_group, description, is_enabled, sort_order, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 1)
    `);
    for (const t of INDIAN_WEDDING_TRADITIONS) {
      await insertEvent.run(
        weddingId,
        t.key,
        t.title,
        t.hindiTitle,
        "2027-02-14",
        "10:00",
        "13:00",
        "",
        t.suggestedDressCode,
        "Archit Mehta",
        "",
        "",
        "All Guests",
        t.description,
        t.defaultOrder
      );
    }
  }
}

export async function clearDemoData(db: AsyncDb, weddingId = 1) {
  await db.prepare("DELETE FROM guests WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM rooms WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM events WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM expenses WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM vendors WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM tasks WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM gallery WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM invitations WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM announcements WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM budget_categories WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM transports WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM catering_menus WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("DELETE FROM documents WHERE is_demo = 1 AND wedding_id = ?").run(weddingId);
  await db.prepare("UPDATE wedding_profile SET is_demo = 0 WHERE id = ?").run(weddingId);
}
