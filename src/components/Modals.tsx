"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import type { Guest, Room, WeddingEvent } from "@/types/wedding";
import { INDIAN_WEDDING_TRADITIONS } from "@/lib/traditions";

interface ModalFrameProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function ModalFrame({ title, onClose, children }: ModalFrameProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-lg bg-[#111111] border border-[#2E2E2E] rounded-t-2xl sm:rounded-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#262626]">
          <h3 className="font-serif text-xl sm:text-2xl text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A1A1A1] hover:text-white hover:bg-[#171717]"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4">{children}</div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-base text-white placeholder-[#737373] focus:outline-none focus:border-white";
const labelCls = "block text-sm font-medium text-[#A1A1A1] mb-1.5";
const primaryBtn =
  "w-full min-h-[52px] bg-white text-[#080808] font-semibold text-base rounded-xl hover:bg-[#E5E5E5] cursor-pointer disabled:opacity-50";

export function AddGuestModal({
  rooms,
  onClose,
  onSaved,
}: {
  rooms: Room[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [fullName, setFullName] = useState("");
  const [familyGroup, setFamilyGroup] = useState("");
  const [side, setSide] = useState<"Bride" | "Groom" | "Both">("Bride");
  const [category, setCategory] = useState<"Family" | "VIP" | "Friend" | "Elder">("Family");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Mumbai");
  const [rsvpStatus, setRsvpStatus] = useState<"Confirmed" | "Pending" | "Declined">("Confirmed");
  const [guestCount, setGuestCount] = useState(2);
  const [mealPreference, setMealPreference] = useState("Pure Veg");
  const [elderCare, setElderCare] = useState(false);
  const [arrivalDate, setArrivalDate] = useState("2027-02-12");
  const [departureDate, setDepartureDate] = useState("2027-02-16");
  const [specialReq, setSpecialReq] = useState("");
  const [roomId, setRoomId] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [dupWarning, setDupWarning] = useState(false);

  async function submit(e: React.FormEvent, force = false) {
    e.preventDefault();
    setSaving(true);
    setErr("");
    setDupWarning(false);
    const res = await fetch("/api/guests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: fullName,
        family_group: familyGroup,
        side,
        category,
        phone,
        city,
        rsvp_status: rsvpStatus,
        guest_count: guestCount,
        meal_preference: mealPreference,
        arrival_date: arrivalDate,
        departure_date: departureDate,
        special_requirements: specialReq,
        elder_care_needed: elderCare,
        room_needed: Boolean(roomId),
        room_id: roomId ? Number(roomId) : null,
        force,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (res.status === 409 && data.duplicate) {
      setDupWarning(true);
      setErr(data.error);
    } else if (!res.ok) {
      setErr(data.error || "Could not add guest.");
    } else {
      onSaved(`${fullName} added to guest list.`);
    }
  }

  return (
    <ModalFrame title="Add Guest / Family" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Full Name / Family Name *</label>
          <input
            className={inputCls}
            required
            placeholder="e.g. Shri Ramesh & Sunita Verma"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Family Side</label>
            <select
              className={inputCls}
              value={side}
              onChange={(e) => setSide(e.target.value as "Bride" | "Groom" | "Both")}
            >
              <option value="Bride">Bride Side</option>
              <option value="Groom">Groom Side</option>
              <option value="Both">Both Families</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Category</label>
            <select
              className={inputCls}
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as "Family" | "VIP" | "Friend" | "Elder")
              }
            >
              <option value="Family">Family</option>
              <option value="Elder">Elder / Senior</option>
              <option value="VIP">VIP</option>
              <option value="Friend">Friend</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Number of Guests</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setGuestCount((c) => Math.max(1, c - 1))}
                className="min-h-[48px] min-w-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl text-xl text-white"
              >
                -
              </button>
              <span className="flex-1 text-center text-lg font-semibold">{guestCount}</span>
              <button
                type="button"
                onClick={() => setGuestCount((c) => c + 1)}
                className="min-h-[48px] min-w-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl text-xl text-white"
              >
                +
              </button>
            </div>
          </div>
          <div>
            <label className={labelCls}>RSVP Status</label>
            <select
              className={inputCls}
              value={rsvpStatus}
              onChange={(e) =>
                setRsvpStatus(e.target.value as "Confirmed" | "Pending" | "Declined")
              }
            >
              <option value="Confirmed">Confirmed</option>
              <option value="Pending">Pending</option>
              <option value="Declined">Declined</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Meal Preference</label>
            <select
              className={inputCls}
              value={mealPreference}
              onChange={(e) => setMealPreference(e.target.value)}
            >
              <option value="Pure Veg">Pure Veg</option>
              <option value="Jain">Jain (No Onion/Garlic)</option>
              <option value="Veg & Non-Veg">Veg &amp; Non-Veg</option>
              <option value="Vegan">Vegan</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>City</label>
            <select
              className={inputCls}
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              <option value="Mumbai">Mumbai</option>
              <option value="New Delhi">New Delhi</option>
              <option value="Jaipur">Jaipur</option>
              <option value="Udaipur">Udaipur</option>
              <option value="Bengaluru">Bengaluru</option>
              <option value="Ahmedabad">Ahmedabad</option>
              <option value="Pune">Pune</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Phone Number</label>
            <input
              className={inputCls}
              placeholder="+91 98..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Family Group</label>
            <input
              className={inputCls}
              placeholder="e.g. Mama Ji Family"
              value={familyGroup}
              onChange={(e) => setFamilyGroup(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Assign Room (Optional)</label>
          <select
            className={inputCls}
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
          >
            <option value="">No room assigned yet</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.hotel_name} — Room {r.room_number} ({r.floor}
                {r.elder_accessible ? ", Elder-Friendly" : ""})
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Arrival Date</label>
            <input
              type="date"
              className={inputCls}
              value={arrivalDate}
              onChange={(e) => setArrivalDate(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Departure Date</label>
            <input
              type="date"
              className={inputCls}
              value={departureDate}
              onChange={(e) => setDepartureDate(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Special Requirements (Optional)</label>
          <input
            className={inputCls}
            placeholder="e.g. Wheelchair, Airport Pickup, Low-spice meal"
            value={specialReq}
            onChange={(e) => setSpecialReq(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
          <input
            type="checkbox"
            checked={elderCare}
            onChange={(e) => setElderCare(e.target.checked)}
            className="w-5 h-5 accent-white"
          />
          <span className="text-base text-white">
            Requires Elder Care / Ground-Floor Comfort
          </span>
        </label>
        {err && <p className="text-sm text-white border border-white/40 p-3 rounded-xl">{err}</p>}
        {dupWarning ? (
          <button
            type="button"
            disabled={saving}
            onClick={(e) => submit(e as unknown as React.FormEvent, true)}
            className={primaryBtn}
          >
            Add Anyway (Allow Duplicate)
          </button>
        ) : (
          <button type="submit" disabled={saving} className={primaryBtn}>
            {saving ? "Saving..." : "Save Guest"}
          </button>
        )}
      </form>
    </ModalFrame>
  );
}

export function AssignRoomModal({
  guests,
  rooms,
  defaultRoomId,
  onClose,
  onSaved,
}: {
  guests: Guest[];
  rooms: Room[];
  defaultRoomId?: number;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [guestId, setGuestId] = useState(
    guests.find((g) => !g.room_id)?.id?.toString() || guests[0]?.id?.toString() || ""
  );
  const [roomId, setRoomId] = useState(
    defaultRoomId?.toString() ||
      rooms.find((r) => r.status === "Available")?.id?.toString() ||
      rooms[0]?.id?.toString() ||
      ""
  );
  const [saving, setSaving] = useState(false);
  const [warn, setWarn] = useState("");

  async function submit(e: React.FormEvent, force = false) {
    e.preventDefault();
    if (!guestId || !roomId) return;
    setSaving(true);
    setWarn("");
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "assign",
        guest_id: Number(guestId),
        room_id: Number(roomId),
        force,
      }),
    });
    const out = await res.json();
    setSaving(false);
    if (res.status === 409 && out.doubleBooking) {
      setWarn(out.error);
    } else if (res.ok) {
      onSaved("Room assigned successfully.");
    }
  }

  return (
    <ModalFrame title="Assign Room to Guest" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Select Guest / Family</label>
          <select
            className={inputCls}
            value={guestId}
            onChange={(e) => setGuestId(e.target.value)}
            required
          >
            {guests.map((g) => (
              <option key={g.id} value={g.id}>
                {g.full_name} ({g.guest_count} guests
                {g.elder_care_needed ? " • Elder Care" : ""})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Select Room</label>
          <select
            className={inputCls}
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            required
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.hotel_name} — Room {r.room_number} ({r.room_type}, {r.floor}
                {r.elder_accessible ? ", Elder-Friendly" : ""}) [{r.status}]
              </option>
            ))}
          </select>
        </div>
        {warn && (
          <div className="bg-[#171717] border border-white/50 rounded-xl p-3 text-sm text-white">
            {warn}
          </div>
        )}
        {warn ? (
          <button
            type="button"
            disabled={saving}
            onClick={(e) => submit(e as unknown as React.FormEvent, true)}
            className={primaryBtn}
          >
            Confirm Anyway (Override Capacity)
          </button>
        ) : (
          <button type="submit" disabled={saving} className={primaryBtn}>
            {saving ? "Assigning..." : "Confirm Room Assignment"}
          </button>
        )}
      </form>
    </ModalFrame>
  );
}

export function AddEventModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [templateKey, setTemplateKey] = useState("haldi");
  const [title, setTitle] = useState("Haldi Ceremony");
  const [hindiTitle, setHindiTitle] = useState("हल्दी");
  const [eventDate, setEventDate] = useState("2027-02-13");
  const [startTime, setStartTime] = useState("10:30");
  const [endTime, setEndTime] = useState("13:00");
  const [venue, setVenue] = useState("Courtyard Terrace");
  const [dressCode, setDressCode] = useState("Yellow & Ivory");
  const [coordinator, setCoordinator] = useState("Meera Mehta");
  const [saving, setSaving] = useState(false);

  function handleSelectTemplate(key: string) {
    setTemplateKey(key);
    const t = INDIAN_WEDDING_TRADITIONS.find((item) => item.key === key);
    if (t) {
      setTitle(t.title);
      setHindiTitle(t.hindiTitle);
      setDressCode(t.suggestedDressCode);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        template_key: templateKey,
        title,
        hindi_title: hindiTitle,
        event_date: eventDate,
        start_time: startTime,
        end_time: endTime,
        venue,
        dress_code: dressCode,
        coordinator_name: coordinator,
      }),
    });
    setSaving(false);
    if (res.ok) {
      onSaved(`${title} added to wedding schedule.`);
    }
  }

  return (
    <ModalFrame title="Add Ritual or Event" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Choose Indian Ritual Template</label>
          <select
            className={inputCls}
            value={templateKey}
            onChange={(e) => handleSelectTemplate(e.target.value)}
          >
            {INDIAN_WEDDING_TRADITIONS.map((t) => (
              <option key={t.key} value={t.key}>
                {t.title} ({t.hindiTitle})
              </option>
            ))}
            <option value="custom">Custom Family Event</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Event Name *</label>
          <input
            className={inputCls}
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-3 sm:col-span-1">
            <label className={labelCls}>Date *</label>
            <input
              type="date"
              className={inputCls}
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Start Time</label>
            <input
              type="time"
              className={inputCls}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>End Time</label>
            <input
              type="time"
              className={inputCls}
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Venue / Courtyard</label>
          <input
            className={inputCls}
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Dress Code</label>
            <input
              className={inputCls}
              value={dressCode}
              onChange={(e) => setDressCode(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Family Coordinator</label>
            <input
              className={inputCls}
              value={coordinator}
              onChange={(e) => setCoordinator(e.target.value)}
            />
          </div>
        </div>
        <button type="submit" disabled={saving} className={primaryBtn}>
          {saving ? "Saving..." : "Add Event to Schedule"}
        </button>
      </form>
    </ModalFrame>
  );
}

export function AddVendorModal({
  events,
  onClose,
  onSaved,
}: {
  events: WeddingEvent[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Caterers");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [quotedPrice, setQuotedPrice] = useState("160000");
  const [contractAmount, setContractAmount] = useState("150000");
  const [amountPaid, setAmountPaid] = useState("50000");
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().slice(0, 10));
  const [contractNotes, setContractNotes] = useState("");
  const [status, setStatus] = useState("Advance Paid");
  const [assignedEvent, setAssignedEvent] = useState("All Events");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/vendors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        category,
        contact_person: contactPerson,
        phone,
        quoted_price: Number(quotedPrice),
        contract_amount: Number(contractAmount),
        amount_paid: Number(amountPaid),
        booking_date: bookingDate,
        contract_notes: contractNotes,
        status,
        assigned_event: assignedEvent,
      }),
    });
    setSaving(false);
    if (res.ok) {
      onSaved(`${name} added to vendors.`);
    }
  }

  return (
    <ModalFrame title="Add Wedding Vendor" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Vendor / Company Name *</label>
          <input
            className={inputCls}
            required
            placeholder="e.g. Jaipur Royal Band"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Category</label>
            <select
              className={inputCls}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Caterers">Caterers</option>
              <option value="Decorators">Decorators</option>
              <option value="Photographers">Photographers</option>
              <option value="Videographers">Videographers</option>
              <option value="Makeup artists">Makeup artists</option>
              <option value="DJs">DJs</option>
              <option value="Mehendi artists">Mehendi artists</option>
              <option value="Pandits">Pandits</option>
              <option value="Transport providers">Transport providers</option>
              <option value="Hotels">Hotels</option>
              <option value="Lighting and sound">Lighting and sound</option>
              <option value="Invitation printers">Invitation printers</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Assigned Event</label>
            <select
              className={inputCls}
              value={assignedEvent}
              onChange={(e) => setAssignedEvent(e.target.value)}
            >
              <option value="All Events">All Events</option>
              {events
                .filter((ev) => ev.is_enabled)
                .map((ev) => (
                  <option key={ev.id} value={ev.title}>
                    {ev.title}
                  </option>
                ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Contact Person</label>
            <input
              className={inputCls}
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Phone Number</label>
            <input
              className={inputCls}
              placeholder="+91 98..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>Quoted (₹)</label>
            <input
              type="number"
              className={inputCls}
              value={quotedPrice}
              onChange={(e) => setQuotedPrice(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Final Price (₹)</label>
            <input
              type="number"
              className={inputCls}
              value={contractAmount}
              onChange={(e) => setContractAmount(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Advance Paid (₹)</label>
            <input
              type="number"
              className={inputCls}
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Booking Date</label>
            <input
              type="date"
              className={inputCls}
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select
              className={inputCls}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="Booked">Booked</option>
              <option value="Advance Paid">Advance Paid</option>
              <option value="Fully Paid">Fully Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls}>Contract Reference / Notes</label>
          <input
            className={inputCls}
            placeholder="e.g. Signed agreement #104"
            value={contractNotes}
            onChange={(e) => setContractNotes(e.target.value)}
          />
        </div>
        <button type="submit" disabled={saving} className={primaryBtn}>
          {saving ? "Saving..." : "Save Vendor"}
        </button>
      </form>
    </ModalFrame>
  );
}

export function SendInvitationModal({
  guests,
  onClose,
  onSaved,
}: {
  guests: Guest[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [guestId, setGuestId] = useState(
    guests.find((g) => g.invitation_status === "Not Sent")?.id?.toString() ||
      guests[0]?.id?.toString() ||
      ""
  );
  const [channel, setChannel] = useState<
    "Sent via WhatsApp" | "Sent via Email" | "Printed Card" | "Confirmed"
  >("Sent via WhatsApp");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!guestId) return;
    setSaving(true);
    const res = await fetch("/api/guests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: Number(guestId), invitation_status: channel }),
    });
    setSaving(false);
    if (res.ok) {
      onSaved(`Invitation marked as "${channel}".`);
    }
  }

  return (
    <ModalFrame title="Send Wedding Invitation" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Select Guest / Family</label>
          <select
            className={inputCls}
            value={guestId}
            onChange={(e) => setGuestId(e.target.value)}
            required
          >
            {guests.map((g) => (
              <option key={g.id} value={g.id}>
                {g.full_name} — Currently: {g.invitation_status}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Invitation Method</label>
          <select
            className={inputCls}
            value={channel}
            onChange={(e) =>
              setChannel(
                e.target.value as
                  | "Sent via WhatsApp"
                  | "Sent via Email"
                  | "Printed Card"
                  | "Confirmed"
              )
            }
          >
            <option value="Sent via WhatsApp">Send via WhatsApp</option>
            <option value="Sent via Email">Send via Email</option>
            <option value="Printed Card">Printed Card Delivered</option>
            <option value="Confirmed">Mark as Confirmed</option>
          </select>
        </div>
        <button type="submit" disabled={saving} className={primaryBtn}>
          {saving ? "Updating..." : "Update Invitation Status"}
        </button>
      </form>
    </ModalFrame>
  );
}

export function AddExpenseModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Food");
  const [estimatedAmount, setEstimatedAmount] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"Paid" | "Advance" | "Pending">("Paid");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [paidBy, setPaidBy] = useState("Rajesh Mehta");
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        category,
        estimated_amount: Number(estimatedAmount || amount),
        amount: Number(amount),
        payment_status: paymentStatus,
        payment_method: paymentMethod,
        paid_by: paidBy,
        expense_date: expenseDate,
      }),
    });
    setSaving(false);
    if (res.ok) {
      onSaved(`Expense "${title}" recorded.`);
    }
  }

  return (
    <ModalFrame title="Record Wedding Expense" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Expense Description *</label>
          <input
            className={inputCls}
            required
            placeholder="e.g. Haldi Marigold Flowers"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Category</label>
            <select
              className={inputCls}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Venue">Venue</option>
              <option value="Food">Food</option>
              <option value="Decoration">Decoration</option>
              <option value="Clothing">Clothing</option>
              <option value="Jewellery">Jewellery</option>
              <option value="Photography">Photography</option>
              <option value="Accommodation">Accommodation</option>
              <option value="Transportation">Transportation</option>
              <option value="Gifts">Gifts</option>
              <option value="Miscellaneous">Miscellaneous</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Payment Status</label>
            <select
              className={inputCls}
              value={paymentStatus}
              onChange={(e) =>
                setPaymentStatus(e.target.value as "Paid" | "Advance" | "Pending")
              }
            >
              <option value="Paid">Paid</option>
              <option value="Advance">Advance Paid</option>
              <option value="Pending">Pending Payment</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Actual Amount (₹) *</label>
            <input
              type="number"
              min="1"
              required
              className={inputCls}
              placeholder="25000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Estimated Cost (₹)</label>
            <input
              type="number"
              className={inputCls}
              placeholder="Optional"
              value={estimatedAmount}
              onChange={(e) => setEstimatedAmount(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Payment Method</label>
            <select
              className={inputCls}
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Date</label>
            <input
              type="date"
              className={inputCls}
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Paid By</label>
          <input
            className={inputCls}
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
          />
        </div>
        <button type="submit" disabled={saving} className={primaryBtn}>
          {saving ? "Recording..." : "Save Expense"}
        </button>
      </form>
    </ModalFrame>
  );
}
