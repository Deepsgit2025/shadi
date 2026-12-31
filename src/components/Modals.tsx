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
  const [familyGroup, setFamilyGroup] = useState("Mama Pariwar");
  const [side, setSide] = useState<"Bride" | "Groom" | "Both">("Groom");
  const [phone, setPhone] = useState("");
  const [guestCount, setGuestCount] = useState(2);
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
        category: "Family",
        phone,
        rsvp_status: "Confirmed",
        guest_count: guestCount,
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
            placeholder="e.g. Ramesh Ji & Family"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Total Guests</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setGuestCount((c) => Math.max(1, c - 1))}
                className="min-h-[48px] min-w-[44px] bg-[#171717] border border-[#2E2E2E] rounded-xl text-xl text-white"
              >
                -
              </button>
              <span className="flex-1 text-center text-lg font-semibold">{guestCount}</span>
              <button
                type="button"
                onClick={() => setGuestCount((c) => c + 1)}
                className="min-h-[48px] min-w-[44px] bg-[#171717] border border-[#2E2E2E] rounded-xl text-xl text-white"
              >
                +
              </button>
            </div>
          </div>
          <div>
            <label className={labelCls}>Phone Number</label>
            <input
              type="tel"
              className={inputCls}
              placeholder="+91 98..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>From Which Side</label>
            <select
              className={inputCls}
              value={side}
              onChange={(e) => setSide(e.target.value as "Bride" | "Groom" | "Both")}
            >
              <option value="Groom">Groom Side (Archit)</option>
              <option value="Bride">Bride Side (Shubhangi)</option>
              <option value="Both">Both Sides</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Pariwar / Family</label>
            <select
              className={inputCls}
              value={familyGroup}
              onChange={(e) => setFamilyGroup(e.target.value)}
            >
              <option value="Mama Pariwar">Mama Pariwar</option>
              <option value="Bua Pariwar">Bua Pariwar</option>
              <option value="Chacha Pariwar">Chacha Pariwar</option>
              <option value="Tau Pariwar">Tau Pariwar</option>
              <option value="Mausi Pariwar">Mausi Pariwar</option>
              <option value="Nana-Nani Pariwar">Nana-Nani Pariwar</option>
              <option value="Dada-Dadi Pariwar">Dada-Dadi Pariwar</option>
              <option value="Jija-Didi Pariwar">Jija-Didi Pariwar</option>
              <option value="Friends">Friends</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
        {rooms.length > 0 && (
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
                  {r.hotel_name} — Room {r.room_number}
                </option>
              ))}
            </select>
          </div>
        )}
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
  const [selectedIds, setSelectedIds] = useState<number[]>(() => {
    const firstUnassigned = guests.find((g) => !g.room_id)?.id;
    return firstUnassigned ? [firstUnassigned] : [];
  });
  const [guestSearch, setGuestSearch] = useState("");
  const [roomId, setRoomId] = useState(
    defaultRoomId?.toString() ||
      rooms.find((r) => r.status === "Available")?.id?.toString() ||
      rooms[0]?.id?.toString() ||
      ""
  );
  const [saving, setSaving] = useState(false);
  const [warn, setWarn] = useState("");

  const filteredGuests = guests.filter(
    (g) =>
      !guestSearch.trim() ||
      g.full_name.toLowerCase().includes(guestSearch.toLowerCase()) ||
      (g.family_group || "").toLowerCase().includes(guestSearch.toLowerCase())
  );

  const selectedRoom = rooms.find((r) => r.id === Number(roomId));
  const selectedTotalPax = guests
    .filter((g) => selectedIds.includes(g.id))
    .reduce((sum, g) => sum + Number(g.guest_count || 1), 0);

  function toggleGuest(id: number) {
    setWarn("");
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function submit(e: React.FormEvent, force = false) {
    e.preventDefault();
    if (selectedIds.length === 0 || !roomId) {
      setWarn("Please select at least 1 guest.");
      return;
    }
    setSaving(true);
    setWarn("");
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "assign",
        guest_ids: selectedIds,
        room_id: Number(roomId),
        force,
      }),
    });
    const out = await res.json();
    setSaving(false);
    if (res.status === 409 && out.doubleBooking) {
      setWarn(out.error);
    } else if (res.ok) {
      onSaved(`Assigned ${selectedIds.length} guest(s) to room.`);
    } else {
      setWarn(out.error || "Could not assign room.");
    }
  }

  return (
    <ModalFrame title="Assign Guests to Room" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Select Room</label>
          <select
            className={inputCls}
            value={roomId}
            onChange={(e) => {
              setRoomId(e.target.value);
              setWarn("");
            }}
            required
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.hotel_name} — Room {r.room_number} (Max {r.capacity}) [{r.status}]
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs sm:text-sm font-medium text-[#A1A1A1]">
              Tap to Select 1, 2 or 3+ Guests
            </label>
            <span className="text-xs text-white font-medium">
              {selectedIds.length} selected ({selectedTotalPax} pax)
              {selectedRoom ? ` / Max ${selectedRoom.capacity}` : ""}
            </span>
          </div>
          <input
            type="text"
            placeholder="Search guest name..."
            value={guestSearch}
            onChange={(e) => setGuestSearch(e.target.value)}
            className="w-full min-h-[42px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-sm text-white placeholder-[#737373] focus:outline-none focus:border-white"
          />
          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {filteredGuests.map((g) => {
              const checked = selectedIds.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGuest(g.id)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    checked
                      ? "bg-white text-[#080808] border-white font-medium"
                      : "bg-[#171717] text-white border-[#262626] hover:border-[#404040]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm truncate">{g.full_name}</p>
                    <p
                      className={`text-[11px] truncate ${
                        checked ? "text-[#404040]" : "text-[#A1A1A1]"
                      }`}
                    >
                      {g.guest_count} pax{g.room_number ? ` • Currently Room ${g.room_number}` : " • Unassigned"}
                    </p>
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-md border shrink-0 ${
                      checked
                        ? "bg-[#080808] text-white border-[#080808]"
                        : "bg-[#111111] text-[#A1A1A1] border-[#2E2E2E]"
                    }`}
                  >
                    {checked ? "Selected" : "Select"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {warn && (
          <div className="bg-[#171717] border border-white/50 rounded-xl p-3 text-sm text-white">
            {warn}
          </div>
        )}
        {warn && selectedIds.length > 0 ? (
          <button
            type="button"
            disabled={saving}
            onClick={(e) => submit(e as unknown as React.FormEvent, true)}
            className={primaryBtn}
          >
            Confirm Anyway (Fit All {selectedIds.length} in Room)
          </button>
        ) : (
          <button type="submit" disabled={saving || selectedIds.length === 0} className={primaryBtn}>
            {saving ? "Assigning..." : `Assign ${selectedIds.length || ""} Guest${selectedIds.length === 1 ? "" : "s"} to Room`}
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
  const [venue, setVenue] = useState("");
  const [dressCode, setDressCode] = useState("Yellow & Ivory");
  const [coordinator, setCoordinator] = useState("Archit Mehta");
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
  const [paidBy, setPaidBy] = useState("Archit Mehta");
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
