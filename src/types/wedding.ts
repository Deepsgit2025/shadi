import type { UserRole } from "@/lib/roles";

export type SectionId =
  | "dashboard"
  | "control-centre"
  | "guests"
  | "rooms"
  | "events"
  | "transport"
  | "catering"
  | "vendors"
  | "invitations"
  | "whatsapp"
  | "expenses"
  | "family"
  | "tasks"
  | "vault"
  | "gallery"
  | "reports"
  | "settings";

export interface UserInfo {
  id: number;
  weddingId: number;
  username: string;
  fullName: string;
  role: UserRole;
  simpleModeDefault: boolean;
  preferredLang: "en" | "hi";
}

export interface WeddingProfile {
  id: number;
  wedding_name: string;
  bride_name: string;
  groom_name: string;
  bride_parents: string;
  groom_parents: string;
  wedding_date: string;
  wedding_location: string;
  city: string;
  tradition_style: string;
  total_budget: number;
  is_demo: number;
}

export interface Guest {
  id: number;
  wedding_id: number;
  full_name: string;
  family_group: string;
  side: "Bride" | "Groom" | "Both";
  category: "Family" | "VIP" | "Friend" | "Elder";
  phone: string;
  city: string;
  rsvp_status: "Confirmed" | "Pending" | "Declined";
  guest_count: number;
  meal_preference: string;
  arrival_date: string;
  departure_date: string;
  attended: number;
  elder_care_needed: number;
  wheelchair_access: number;
  room_needed: number;
  room_id: number | null;
  hotel_name?: string | null;
  room_number?: string | null;
  invitation_status:
    | "Not Sent"
    | "Sent via WhatsApp"
    | "Sent via Email"
    | "Printed Card"
    | "Confirmed";
  special_requirements: string;
  allergies: string;
  rsvp_token: string;
  notes: string;
  is_demo: number;
}

export interface Room {
  id: number;
  wedding_id: number;
  hotel_name: string;
  room_number: string;
  room_type: string;
  floor: string;
  beds_count: number;
  elder_accessible: number;
  capacity: number;
  check_in_date: string;
  check_out_date: string;
  status: "Available" | "Reserved" | "Occupied";
  payment_status: "Paid" | "Advance Paid" | "Pending";
  notes: string;
  is_demo: number;
}

export interface WeddingEvent {
  id: number;
  wedding_id: number;
  template_key: string;
  title: string;
  hindi_title: string;
  event_date: string;
  start_time: string;
  end_time: string;
  venue: string;
  dress_code: string;
  coordinator_name: string;
  assigned_family: string;
  vendor_requirements: string;
  required_guests_group: string;
  description: string;
  is_enabled: number;
  sort_order: number;
  is_demo: number;
}

export interface EventGuestLink {
  id: number;
  event_id: number;
  guest_id: number;
}

export interface Vendor {
  id: number;
  wedding_id: number;
  name: string;
  category: string;
  contact_person: string;
  phone: string;
  quoted_price: number;
  contract_amount: number;
  amount_paid: number;
  booking_date: string;
  contract_notes: string;
  status: "Booked" | "Advance Paid" | "Fully Paid" | "Pending";
  assigned_event: string;
  notes: string;
  is_demo: number;
}

export interface Expense {
  id: number;
  wedding_id: number;
  title: string;
  category: string;
  estimated_amount: number;
  amount: number;
  payment_status: "Paid" | "Advance" | "Pending";
  payment_method: string;
  paid_by: string;
  expense_date: string;
  vendor_id: number | null;
  notes: string;
  is_demo: number;
}

export interface BudgetCategory {
  id: number;
  wedding_id: number;
  category: string;
  estimated_amount: number;
}

export interface InvitationDesign {
  id: number;
  wedding_id: number;
  title: string;
  style: "Formal" | "Traditional" | "Simple";
  language: "en" | "hi";
  patrika_pdf_url: string;
  image_url: string;
  message_template: string;
  share_slug: string;
  created_at: string;
}

export interface TaskItem {
  id: number;
  wedding_id: number;
  title: string;
  event_title: string;
  assigned_to: string;
  due_date: string;
  priority: "High" | "Medium" | "Low";
  status: "Pending" | "In Progress" | "Completed" | "Overdue";
  is_demo: number;
}

export interface AnnouncementItem {
  id: number;
  wedding_id: number;
  title: string;
  message: string;
  author_name: string;
  priority: "Urgent" | "Normal";
  created_at: string;
}

export interface FamilyInviteItem {
  id: number;
  wedding_id: number;
  code: string;
  role: UserRole;
  relation: string;
  created_by: string;
  used_by: string;
  created_at: string;
}

export interface GalleryItem {
  id: number;
  wedding_id: number;
  title: string;
  album: string;
  image_url: string;
  uploaded_by: string;
  caption: string;
  is_demo: number;
}

export interface FamilyMember {
  id: number;
  wedding_id: number;
  username: string;
  full_name: string;
  role: UserRole;
  phone: string;
  side: string;
  relation: string;
  simple_mode_default: number;
  preferred_lang: string;
  is_demo: number;
}

export interface TransportItem {
  id: number;
  wedding_id: number;
  trip_type: string;
  vehicle_name: string;
  vehicle_number: string;
  driver_name: string;
  driver_phone: string;
  pickup_location: string;
  pickup_time: string;
  assigned_guests: string;
  status: "Scheduled" | "En Route" | "Completed";
  is_demo: number;
}

export interface CateringMenuItem {
  id: number;
  wedding_id: number;
  event_title: string;
  expected_plates: number;
  veg_count: number;
  jain_count: number;
  non_veg_count: number;
  menu_items: string;
  elder_friendly_notes: string;
  vendor_name: string;
  is_demo: number;
}

export interface DocumentItem {
  id: number;
  wedding_id: number;
  title: string;
  doc_category: string;
  file_url: string;
  file_type: string;
  uploaded_by: string;
  is_private: number;
  is_demo: number;
  created_at: string;
}

export interface WorkspaceData {
  user: UserInfo;
  profile: WeddingProfile;
  guests: Guest[];
  rooms: Room[];
  events: WeddingEvent[];
  eventGuests: EventGuestLink[];
  vendors: Vendor[];
  expenses: Expense[];
  budgetCategories: BudgetCategory[];
  invitations: InvitationDesign[];
  tasks: TaskItem[];
  announcements: AnnouncementItem[];
  familyInvites: FamilyInviteItem[];
  gallery: GalleryItem[];
  family: FamilyMember[];
  transports: TransportItem[];
  cateringMenus: CateringMenuItem[];
  documents: DocumentItem[];
  whatsappConfigured: boolean;
  dbMode?: "d1" | "sqlite" | "memory";
  demoCounts: {
    demo_records: number;
    live_records: number;
  };
  summary: {
    guestSummary: {
      total_headcount: number;
      confirmed_headcount: number;
      total_families: number;
    };
    roomSummary: {
      total_rooms: number;
      booked_rooms: number;
    };
  };
}
