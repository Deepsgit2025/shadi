-- VIVAH (ShaadiSetu) Cloudflare D1 Relational Schema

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
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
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
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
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
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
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
  allergies TEXT DEFAULT '',
  rsvp_token TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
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
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  UNIQUE(event_id, guest_id)
);

CREATE TABLE IF NOT EXISTS vendors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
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
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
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
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  estimated_amount REAL NOT NULL DEFAULT 0,
  is_demo INTEGER NOT NULL DEFAULT 0,
  UNIQUE(wedding_id, category)
);

CREATE TABLE IF NOT EXISTS invitations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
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
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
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
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  author_name TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Normal' CHECK(priority IN ('Urgent', 'Normal')),
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS family_invites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'Family Member',
  relation TEXT DEFAULT '',
  created_by TEXT NOT NULL,
  used_by TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS transports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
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
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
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
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  doc_category TEXT NOT NULL DEFAULT 'Patrika',
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'application/pdf',
  uploaded_by TEXT NOT NULL DEFAULT '',
  is_private INTEGER NOT NULL DEFAULT 0,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS gallery (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wedding_id INTEGER NOT NULL DEFAULT 1 REFERENCES wedding_profile(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  album TEXT NOT NULL DEFAULT 'Engagement',
  image_url TEXT NOT NULL,
  uploaded_by TEXT NOT NULL DEFAULT '',
  caption TEXT DEFAULT '',
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
