"use client";

import React, { useState } from "react";
import {
  Bell,
  Car,
  Copy,
  Download,
  FileText,
  Lock,
  MessageCircle,
  Phone,
  Plus,
  Send,
  Trash2,
  Upload,
  Utensils,
} from "lucide-react";
import type { DocumentItem, WorkspaceData } from "@/types/wedding";
import { canContribute, canManageOperations, canViewFinances } from "@/lib/roles";
import { ModalFrame } from "@/components/Modals";

export function ControlCentreSection({ data }: { data: WorkspaceData }) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysEvents = data.events.filter((e) => e.is_enabled === 1 && e.event_date === todayStr);
  const arrivals = data.guests.filter((g) => g.arrival_date);
  const departures = data.guests.filter((g) => g.departure_date);
  const importantTasks = data.tasks.filter((t) => t.status !== "Completed").slice(0, 5);
  const showFinances = canViewFinances(data.user.role);
  const pendingVendorTotal = data.vendors.reduce(
    (s, v) => s + Math.max(0, Number(v.contract_amount) - Number(v.amount_paid)),
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl sm:text-3xl text-white">
          Wedding Control Centre
        </h2>
        <p className="text-sm sm:text-base text-[#A1A1A1]">
          Live operations overview for the wedding management team
        </p>
      </div>

      {/* Top Live Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Today&apos;s Events</p>
          <p className="font-serif text-3xl text-white mt-2">{todaysEvents.length}</p>
          <p className="text-xs text-[#A1A1A1] mt-1">
            {todaysEvents[0]?.title || "No rituals today"}
          </p>
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Room Occupancy</p>
          <p className="font-serif text-3xl text-white mt-2">
            {data.summary.roomSummary.booked_rooms} / {data.summary.roomSummary.total_rooms}
          </p>
          <p className="text-xs text-[#A1A1A1] mt-1">Rooms occupied or reserved</p>
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Vendor Status</p>
          <p className="font-serif text-3xl text-white mt-2">{data.vendors.length}</p>
          <p className="text-xs text-[#A1A1A1] mt-1">
            {data.vendors.filter((v) => v.status === "Fully Paid").length} fully paid
          </p>
        </div>
        {showFinances ? (
          <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Pending Payments</p>
            <p className="font-serif text-2xl sm:text-3xl text-white mt-2">
              ₹{pendingVendorTotal.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-[#A1A1A1] mt-1">Remaining vendor balances</p>
          </div>
        ) : (
          <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Active Tasks</p>
            <p className="font-serif text-3xl text-white mt-2">{importantTasks.length}</p>
            <p className="text-xs text-[#A1A1A1] mt-1">Pending family actions</p>
          </div>
        )}
      </div>

      {/* Arrivals & Departures */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-3">
          <h3 className="font-serif text-xl text-white">Guest Arrivals</h3>
          {arrivals.slice(0, 6).map((g) => (
            <div
              key={g.id}
              className="bg-[#171717] border border-[#262626] rounded-xl p-3 flex items-center justify-between gap-2 text-sm"
            >
              <span className="text-white font-medium">{g.full_name}</span>
              <span className="text-[#A1A1A1]">{g.arrival_date}</span>
            </div>
          ))}
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-3">
          <h3 className="font-serif text-xl text-white">Guest Departures</h3>
          {departures.slice(0, 6).map((g) => (
            <div
              key={g.id}
              className="bg-[#171717] border border-[#262626] rounded-xl p-3 flex items-center justify-between gap-2 text-sm"
            >
              <span className="text-white font-medium">{g.full_name}</span>
              <span className="text-[#A1A1A1]">{g.departure_date}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Important Tasks & Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-3">
          <h3 className="font-serif text-xl text-white">Important Tasks</h3>
          {importantTasks.map((t) => (
            <div
              key={t.id}
              className="bg-[#171717] border border-[#262626] rounded-xl p-3 flex items-center justify-between gap-2 text-sm"
            >
              <span className="text-white">{t.title}</span>
              <span className="text-xs text-[#A1A1A1]">{t.assigned_to}</span>
            </div>
          ))}
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-3">
          <h3 className="font-serif text-xl text-white">Family Announcements</h3>
          {data.announcements.map((a) => (
            <div
              key={a.id}
              className="bg-[#171717] border border-[#262626] rounded-xl p-3 space-y-1 text-sm"
            >
              <p className="font-medium text-white">{a.title}</p>
              <p className="text-[#A1A1A1]">{a.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WhatsAppSection({
  data,
  onToast,
}: {
  data: WorkspaceData;
  onToast: (msg: string) => void;
}) {
  const [broadcastMode, setBroadcastMode] = useState(true);
  const [guestId, setGuestId] = useState(data.guests[0]?.id?.toString() || "");
  const [templateType, setTemplateType] = useState<
    "invite" | "event" | "room" | "directions" | "rsvp" | "announcement" | "custom"
  >("invite");
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [customText, setCustomText] = useState("");
  const [sentIds, setSentIds] = useState<number[]>([]);
  const [sendingApi, setSendingApi] = useState(false);

  const guest = data.guests.find((g) => g.id.toString() === guestId);
  const inviteSlug = data.invitations[0]?.share_slug || "mehta-kapoor-royal";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const uniqueGuestLink = guest
    ? `${origin}/invite/${inviteSlug}?guest=${encodeURIComponent(guest.rsvp_token || "")}`
    : `${origin}/invite/${inviteSlug}`;

  const nextEvent = data.events.find((e) => e.is_enabled === 1);
  const latestAnnouncement = data.announcements[0];
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${data.profile.wedding_location}, ${data.profile.city}`
  )}`;

  const getMessageForGuest = (targetGuest?: (typeof data.guests)[number]) => {
    const gName = targetGuest?.full_name || "Family";
    const gLink = targetGuest
      ? `${origin}/invite/${inviteSlug}?guest=${encodeURIComponent(targetGuest.rsvp_token || "")}`
      : `${origin}/invite/${inviteSlug}`;

    if (templateType === "custom") {
      return customText.replace("{guest_name}", gName) || `Namaste ${gName},`;
    }

    const templates: Record<Exclude<typeof templateType, "custom">, { en: string; hi: string }> = {
      invite: {
        en: `Namaste ${gName},\nYou are warmly invited to the ${data.profile.wedding_name} (${data.profile.bride_name} & ${data.profile.groom_name}) on ${data.profile.wedding_date} at ${data.profile.wedding_location}, ${data.profile.city}.\n\nView your personal invitation, Patrika & confirm RSVP:\n${gLink}`,
        hi: `नमस्ते ${gName},\nआपको ${data.profile.wedding_name} (${data.profile.bride_name} और ${data.profile.groom_name}) में दिनांक ${data.profile.wedding_date} को ${data.profile.wedding_location}, ${data.profile.city} में सपरिवार पधारने का स्नेहभरा निमंत्रण है।\n\nअपना निमंत्रण और RSVP देखने के लिए लिंक खोलें:\n${gLink}`,
      },
      event: {
        en: `Namaste ${gName},\nReminder for ${nextEvent?.title || "Wedding Ceremony"} on ${nextEvent?.event_date || data.profile.wedding_date} at ${nextEvent?.start_time || "10:00"} — Venue: ${nextEvent?.venue || data.profile.wedding_location}. Attire: ${nextEvent?.dress_code || "Traditional"}.`,
        hi: `नमस्ते ${gName},\n${nextEvent?.hindi_title || nextEvent?.title || "कार्यक्रम"} का समय: ${nextEvent?.event_date || data.profile.wedding_date}, ${nextEvent?.start_time || "10:00"} बजे। स्थान: ${nextEvent?.venue || data.profile.wedding_location}।`,
      },
      room: {
        en: `Namaste ${gName},\nYour stay details for ${data.profile.wedding_name}:\n${targetGuest?.room_number ? `Hotel: ${targetGuest.hotel_name}\nRoom Number: ${targetGuest.room_number}` : "Room allocation will be shared shortly."}\nCheck details anytime: ${gLink}`,
        hi: `नमस्ते ${gName},\nआपके ठहरने का विवरण:\n${targetGuest?.room_number ? `होटल: ${targetGuest.hotel_name}\nकमरा नंबर: ${targetGuest.room_number}` : "कमरे की जानकारी शीघ्र ही साझा की जाएगी।"}\nलिंक: ${gLink}`,
      },
      directions: {
        en: `Namaste ${gName},\nWedding Venue Location & Directions:\n${data.profile.wedding_location}, ${data.profile.city}\nGoogle Maps: ${mapsUrl}`,
        hi: `नमस्ते ${gName},\nविवाह स्थल का पता और मैप लिंक:\n${data.profile.wedding_location}, ${data.profile.city}\nGoogle Maps: ${mapsUrl}`,
      },
      rsvp: {
        en: `Namaste ${gName},\nKindly confirm your arrival & departure dates and meal preferences for ${data.profile.wedding_name} using your personal link:\n${gLink}`,
        hi: `नमस्ते ${gName},\nकृपया अपने आने-जाने की तारीख और भोजन की पसंद इस लिंक पर दर्ज करें:\n${gLink}`,
      },
      announcement: {
        en: `Family Update (${data.profile.wedding_name}):\n${latestAnnouncement?.title || "Update"}\n${latestAnnouncement?.message || ""}`,
        hi: `परिवार सूचना (${data.profile.wedding_name}):\n${latestAnnouncement?.title || "सूचना"}\n${latestAnnouncement?.message || ""}`,
      },
    };
    return templates[templateType][lang];
  };

  const composedMessage = getMessageForGuest(guest);
  const cleanPhone = (guest?.phone || "").replace(/[^0-9]/g, "");
  const guestsWithPhone = data.guests.filter((g) => g.phone && g.phone.replace(/[^0-9]/g, "").length >= 8);

  async function sendViaOfficialApi() {
    setSendingApi(true);
    const res = await fetch("/api/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: cleanPhone, message: composedMessage }),
    });
    const out = await res.json();
    setSendingApi(false);
    if (!res.ok) {
      onToast(out.error || "Official WhatsApp API not configured.");
    } else {
      onToast(`Sent via WhatsApp Business API (ID: ${out.messageId})`);
    }
  }

  async function sendBroadcastViaApi() {
    setSendingApi(true);
    let okCount = 0;
    for (const g of guestsWithPhone) {
      const phone = g.phone.replace(/[^0-9]/g, "");
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, message: getMessageForGuest(g) }),
      });
      if (res.ok) {
        okCount++;
        setSentIds((prev) => [...prev, g.id]);
      }
    }
    setSendingApi(false);
    onToast(`Sent ${okCount} of ${guestsWithPhone.length} messages via Cloud API.`);
  }

  async function postToAnnouncements() {
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Broadcast Message",
        message: getMessageForGuest(undefined),
        priority: "Normal",
      }),
    });
    if (res.ok) {
      onToast("Message also posted to Family Announcements.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white">
            WhatsApp Communication Centre
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1A1]">
            {data.whatsappConfigured
              ? "WhatsApp Business Cloud API connected + Click-to-Chat enabled"
              : "Send personalised messages to one guest or broadcast to everyone"}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setBroadcastMode(true)}
            className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold border cursor-pointer ${
              broadcastMode
                ? "bg-white text-[#080808] border-white"
                : "bg-[#171717] text-white border-[#2E2E2E]"
            }`}
          >
            Send to Everyone
          </button>
          <button
            type="button"
            onClick={() => setBroadcastMode(false)}
            className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold border cursor-pointer ${
              !broadcastMode
                ? "bg-white text-[#080808] border-white"
                : "bg-[#171717] text-white border-[#2E2E2E]"
            }`}
          >
            Single Guest
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4">
          {!broadcastMode && (
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1.5">Select Guest / Family</label>
              <select
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={guestId}
                onChange={(e) => setGuestId(e.target.value)}
              >
                {data.guests.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.full_name} {g.phone ? `(${g.phone})` : "(No phone)"}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1.5">Message Type</label>
              <select
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                value={templateType}
                onChange={(e) =>
                  setTemplateType(e.target.value as typeof templateType)
                }
              >
                <option value="invite">Personalised Invitation + Link</option>
                <option value="event">Event Reminder</option>
                <option value="room">Room Allocation Details</option>
                <option value="directions">Venue Location &amp; Directions</option>
                <option value="rsvp">RSVP Reminder</option>
                <option value="announcement">Family Announcement</option>
                <option value="custom">Write Custom Message</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1.5">Language</label>
              <select
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                value={lang}
                onChange={(e) => setLang(e.target.value as "en" | "hi")}
              >
                <option value="en">English</option>
                <option value="hi">Simple Hindi (हिंदी)</option>
              </select>
            </div>
          </div>

          {templateType === "custom" ? (
            <textarea
              rows={5}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Write any message for everyone... (Tip: use {guest_name} to auto-insert each guest's name)"
              className="w-full bg-[#171717] border border-[#2E2E2E] rounded-xl p-4 text-sm text-white"
            />
          ) : (
            <div className="bg-[#171717] border border-[#262626] rounded-xl p-4 text-sm text-white whitespace-pre-line">
              {composedMessage}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {!broadcastMode ? (
              <>
                <a
                  href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(composedMessage)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[48px] px-5 bg-white text-[#080808] font-semibold rounded-xl inline-flex items-center gap-2 hover:bg-[#E5E5E5]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Open in WhatsApp</span>
                </a>
                {data.whatsappConfigured && (
                  <button
                    type="button"
                    disabled={sendingApi || !cleanPhone}
                    onClick={sendViaOfficialApi}
                    className="min-h-[48px] px-5 bg-[#171717] border border-[#2E2E2E] text-white rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{sendingApi ? "Sending..." : "Send via Cloud API"}</span>
                  </button>
                )}
              </>
            ) : (
              <>
                {data.whatsappConfigured && (
                  <button
                    type="button"
                    disabled={sendingApi || guestsWithPhone.length === 0}
                    onClick={sendBroadcastViaApi}
                    className="min-h-[48px] px-5 bg-white text-[#080808] font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {sendingApi
                        ? "Sending to Everyone..."
                        : `Send to All (${guestsWithPhone.length}) via API`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={postToAnnouncements}
                  className="min-h-[48px] px-5 bg-[#171717] border border-[#2E2E2E] text-white rounded-xl inline-flex items-center gap-2 cursor-pointer hover:border-white"
                >
                  <Bell className="w-4 h-4" />
                  <span>Post to Family Portal</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(composedMessage);
                onToast("Message copied.");
              }}
              className="min-h-[48px] px-4 bg-[#171717] border border-[#2E2E2E] text-white rounded-xl inline-flex items-center gap-2 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>Copy</span>
            </button>
          </div>
        </div>

        {/* Send to Everyone List OR Unique Links */}
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4">
          <h3 className="font-serif text-xl text-white">
            {broadcastMode
              ? `Send to Everyone (${guestsWithPhone.length} Guests with Phone)`
              : "Unique Guest Invitation Links"}
          </h3>
          <p className="text-sm text-[#A1A1A1]">
            {broadcastMode
              ? `Sent ${sentIds.length} of ${guestsWithPhone.length} in this session.`
              : "Each guest has a private link showing their RSVP status, room, and transport."}
          </p>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {data.guests.map((g) => {
              const gPhone = g.phone.replace(/[^0-9]/g, "");
              const gMsg = getMessageForGuest(g);
              const isSent = sentIds.includes(g.id);
              const link = `${origin}/invite/${inviteSlug}?guest=${encodeURIComponent(
                g.rsvp_token || ""
              )}`;
              return (
                <div
                  key={g.id}
                  className="bg-[#171717] border border-[#262626] rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{g.full_name}</p>
                    <p className="text-xs text-[#A1A1A1]">
                      {g.phone || "No phone"} • RSVP: {g.rsvp_status}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {gPhone && (
                      <a
                        href={`https://wa.me/${gPhone}?text=${encodeURIComponent(gMsg)}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => setSentIds((prev) => [...new Set([...prev, g.id])])}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                          isSent
                            ? "bg-[#111111] border border-[#2E2E2E] text-[#A1A1A1]"
                            : "bg-white text-[#080808]"
                        }`}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{isSent ? "Sent" : "Send"}</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(link);
                        onToast(`Copied unique link for ${g.full_name}`);
                      }}
                      className="min-h-[38px] px-2.5 bg-[#111111] border border-[#2E2E2E] rounded-lg text-xs text-white cursor-pointer"
                    >
                      Link
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TransportSection({
  data,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [tripType, setTripType] = useState("Airport Pickup");
  const [vehicleName, setVehicleName] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [assignedGuests, setAssignedGuests] = useState("");

  const canEdit = canContribute(data.user.role);
  const canDelete = canManageOperations(data.user.role);

  async function addTransport(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/transport", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        trip_type: tripType,
        vehicle_name: vehicleName,
        vehicle_number: vehicleNumber,
        driver_name: driverName,
        driver_phone: driverPhone,
        pickup_location: pickupLocation,
        pickup_time: pickupTime,
        assigned_guests: assignedGuests,
      }),
    });
    if (res.ok) {
      setAddOpen(false);
      setVehicleName("");
      setPickupLocation("");
      onToast("Transport arrangement added.");
      onRefresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white">
            Transport Coordination
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1A1]">
            Airport pickups, railway transfers, buses, drivers &amp; passenger lists
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="min-h-[52px] px-5 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>Add Transport</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.transports.map((tr) => (
          <div
            key={tr.id}
            className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">
                  {tr.trip_type}
                </p>
                <h3 className="font-serif text-xl text-white flex items-center gap-2 mt-0.5">
                  <Car className="w-5 h-5 text-[#A1A1A1]" />
                  {tr.vehicle_name} ({tr.vehicle_number})
                </h3>
              </div>
              <select
                aria-label="Transport status"
                value={tr.status}
                onChange={async (e) => {
                  const res = await fetch("/api/transport", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: tr.id, status: e.target.value }),
                  });
                  if (res.ok) {
                    onToast("Transport status updated.");
                    onRefresh();
                  }
                }}
                className="min-h-[38px] bg-[#171717] border border-[#2E2E2E] rounded-lg px-2.5 text-xs text-white"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="En Route">En Route</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <p className="text-sm text-[#A1A1A1]">
              Pickup: <strong className="text-white">{tr.pickup_location}</strong> •{" "}
              {tr.pickup_time}
            </p>
            <p className="text-sm text-[#A1A1A1]">
              Passengers: <strong className="text-white">{tr.assigned_guests || "TBD"}</strong>
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-[#262626]">
              {tr.driver_phone ? (
                <a
                  href={`tel:${tr.driver_phone}`}
                  className="min-h-[42px] px-3 bg-[#171717] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  <span>
                    {tr.driver_name} ({tr.driver_phone})
                  </span>
                </a>
              ) : (
                <span className="text-sm text-[#A1A1A1]">{tr.driver_name}</span>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Remove ${tr.vehicle_name}?`)) return;
                    const res = await fetch(`/api/transport?id=${tr.id}`, { method: "DELETE" });
                    if (res.ok) {
                      onToast("Transport removed.");
                      onRefresh();
                    }
                  }}
                  className="min-h-[42px] px-3 text-sm text-[#A1A1A1] hover:text-white cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {addOpen && (
        <ModalFrame title="Add Transport Arrangement" onClose={() => setAddOpen(false)}>
          <form onSubmit={addTransport} className="space-y-4">
            <select
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={tripType}
              onChange={(e) => setTripType(e.target.value)}
            >
              <option value="Airport Pickup">Airport Pickup</option>
              <option value="Railway Station Pickup">Railway Station Pickup</option>
              <option value="Guest Shuttle Bus">Guest Shuttle Bus</option>
              <option value="VIP Car">VIP Car</option>
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Vehicle (e.g. Innova) *"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={vehicleName}
                onChange={(e) => setVehicleName(e.target.value)}
              />
              <input
                placeholder="Vehicle Number"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Driver Name"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
              />
              <input
                placeholder="Driver Phone"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
              />
            </div>
            <input
              required
              placeholder="Pickup Location *"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
            />
            <input
              placeholder="Pickup Date & Time (e.g. 2027-02-12 10:30)"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={pickupTime}
              onChange={(e) => setPickupTime(e.target.value)}
            />
            <input
              placeholder="Assigned Guests / Passengers"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={assignedGuests}
              onChange={(e) => setAssignedGuests(e.target.value)}
            />
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Save Transport
            </button>
          </form>
        </ModalFrame>
      )}
    </div>
  );
}

export function CateringSection({
  data,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState("Reception");
  const [expectedPlates, setExpectedPlates] = useState(250);
  const [vegCount, setVegCount] = useState(200);
  const [jainCount, setJainCount] = useState(30);
  const [nonVegCount, setNonVegCount] = useState(20);
  const [menuItems, setMenuItems] = useState("");
  const [elderNotes, setElderNotes] = useState("");
  const [vendorName, setVendorName] = useState("Royal Marigold Caterers");

  const canEdit = canContribute(data.user.role);

  const vegGuests = data.guests
    .filter((g) => g.meal_preference === "Pure Veg")
    .reduce((s, g) => s + g.guest_count, 0);
  const jainGuests = data.guests
    .filter((g) => g.meal_preference === "Jain")
    .reduce((s, g) => s + g.guest_count, 0);
  const nonVegGuests = data.guests
    .filter((g) => g.meal_preference === "Veg & Non-Veg")
    .reduce((s, g) => s + g.guest_count, 0);
  const allergyNotes = data.guests.filter((g) => g.allergies);

  async function addMenu(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/catering", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_title: eventTitle,
        expected_plates: expectedPlates,
        veg_count: vegCount,
        jain_count: jainCount,
        non_veg_count: nonVegCount,
        menu_items: menuItems,
        elder_friendly_notes: elderNotes,
        vendor_name: vendorName,
      }),
    });
    if (res.ok) {
      setAddOpen(false);
      setMenuItems("");
      onToast("Event catering menu saved.");
      onRefresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white">
            Food &amp; Catering Management
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1A1]">
            Dietary counts, Jain preferences, allergies &amp; event-wise menus
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="min-h-[52px] px-5 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>Add Event Menu</span>
          </button>
        )}
      </div>

      {/* Guest Meal Preference Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Pure Veg Guests</p>
          <p className="font-serif text-3xl text-white mt-2">{vegGuests}</p>
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Jain Food Guests</p>
          <p className="font-serif text-3xl text-white mt-2">{jainGuests}</p>
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Veg &amp; Non-Veg</p>
          <p className="font-serif text-3xl text-white mt-2">{nonVegGuests}</p>
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Allergy Alerts</p>
          <p className="font-serif text-3xl text-white mt-2">{allergyNotes.length}</p>
        </div>
      </div>

      {/* Event-wise Menus */}
      <div className="space-y-4">
        {data.cateringMenus.map((m) => {
          const recommendedOrder = Math.ceil(m.expected_plates * 1.1);
          return (
            <div
              key={m.id}
              className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="font-serif text-xl text-white flex items-center gap-2">
                  <Utensils className="w-5 h-5 text-[#A1A1A1]" />
                  {m.event_title} Menu
                </h3>
                <span className="text-xs px-3 py-1 rounded-full bg-[#171717] border border-[#2E2E2E] text-white">
                  {m.expected_plates} Plates (Est. Order w/ 10% buffer: {recommendedOrder})
                </span>
              </div>
              <p className="text-sm text-[#A1A1A1]">
                Veg: {m.veg_count} • Jain: {m.jain_count} • Non-Veg: {m.non_veg_count} •
                Caterer: {m.vendor_name || "TBD"}
              </p>
              <p className="text-base text-white">{m.menu_items}</p>
              {m.elder_friendly_notes && (
                <p className="text-sm text-[#A1A1A1]">
                  Elder-Friendly Note: {m.elder_friendly_notes}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {addOpen && (
        <ModalFrame title="Add Event Catering Menu" onClose={() => setAddOpen(false)}>
          <form onSubmit={addMenu} className="space-y-4">
            <input
              required
              placeholder="Event Name *"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="block text-xs text-[#A1A1A1] mb-1">Plates</label>
                <input
                  type="number"
                  className="w-full min-h-[44px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                  value={expectedPlates}
                  onChange={(e) => setExpectedPlates(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-xs text-[#A1A1A1] mb-1">Veg</label>
                <input
                  type="number"
                  className="w-full min-h-[44px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                  value={vegCount}
                  onChange={(e) => setVegCount(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-xs text-[#A1A1A1] mb-1">Jain</label>
                <input
                  type="number"
                  className="w-full min-h-[44px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                  value={jainCount}
                  onChange={(e) => setJainCount(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-xs text-[#A1A1A1] mb-1">Non-Veg</label>
                <input
                  type="number"
                  className="w-full min-h-[44px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                  value={nonVegCount}
                  onChange={(e) => setNonVegCount(Number(e.target.value))}
                />
              </div>
            </div>
            <textarea
              rows={3}
              required
              placeholder="Menu Items (Starters, Main Course, Desserts) *"
              className="w-full bg-[#171717] border border-[#2E2E2E] rounded-xl p-4 text-white"
              value={menuItems}
              onChange={(e) => setMenuItems(e.target.value)}
            />
            <input
              placeholder="Elder-Friendly / Low-Spice Counter Notes"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={elderNotes}
              onChange={(e) => setElderNotes(e.target.value)}
            />
            <input
              placeholder="Caterer Name"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={vendorName}
              onChange={(e) => setVendorName(e.target.value)}
            />
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Save Catering Menu
            </button>
          </form>
        </ModalFrame>
      )}
    </div>
  );
}

export function DocumentVaultSection({
  data,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Patrika");
  const [fileUrl, setFileUrl] = useState("");
  const [fileType, setFileType] = useState("application/pdf");

  const canEdit = canContribute(data.user.role);
  const canDelete = canManageOperations(data.user.role);
  const showFinances = canViewFinances(data.user.role);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileType(file.type || "application/pdf");
    if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ""));
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setFileUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function saveDoc(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        doc_category: category,
        file_url: fileUrl,
        file_type: fileType,
      }),
    });
    const out = await res.json();
    if (res.ok) {
      setAddOpen(false);
      setTitle("");
      setFileUrl("");
      onToast("Document saved to vault.");
      onRefresh();
    } else {
      onToast(out.error || "Could not upload document.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white">Document Vault</h2>
          <p className="text-sm sm:text-base text-[#A1A1A1]">
            Patrika, vendor contracts, hotel confirmations, bills &amp; schedules
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="min-h-[52px] px-5 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>Upload Document</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.documents.map((doc) => (
          <div
            key={doc.id}
            className="bg-[#111111] border border-[#262626] rounded-2xl p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">
                    {doc.doc_category}
                  </p>
                  <h3 className="font-serif text-lg text-white flex items-center gap-2 mt-0.5">
                    <FileText className="w-4 h-4 text-[#A1A1A1]" />
                    {doc.title}
                  </h3>
                </div>
                {doc.is_private === 1 && (
                  <span className="text-xs px-2.5 py-1 rounded-full bg-[#171717] border border-[#2E2E2E] text-white inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Private
                  </span>
                )}
              </div>
              <p className="text-xs text-[#737373] mt-1">Uploaded by {doc.uploaded_by}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#262626]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDoc(doc)}
                  className="min-h-[40px] px-3 bg-[#171717] border border-[#2E2E2E] rounded-xl text-sm text-white cursor-pointer"
                >
                  Preview
                </button>
                <a
                  href={doc.file_url}
                  download={doc.title}
                  className="min-h-[40px] px-3 bg-white text-[#080808] rounded-xl text-sm font-medium inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </a>
              </div>
              {canDelete && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Remove "${doc.title}"?`)) return;
                    const res = await fetch(`/api/documents?id=${doc.id}`, {
                      method: "DELETE",
                    });
                    if (res.ok) {
                      onToast("Document removed.");
                      onRefresh();
                    }
                  }}
                  className="min-h-[40px] px-2 text-[#A1A1A1] hover:text-white cursor-pointer"
                  aria-label="Delete document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {addOpen && (
        <ModalFrame title="Upload to Document Vault" onClose={() => setAddOpen(false)}>
          <form onSubmit={saveDoc} className="space-y-4">
            <label className="min-h-[56px] bg-[#171717] border border-dashed border-[#2E2E2E] rounded-xl px-4 flex items-center justify-center gap-2 cursor-pointer hover:border-white">
              <Upload className="w-5 h-5" />
              <span>{fileUrl ? "File Selected" : "Choose PDF, Image or Document"}</span>
              <input type="file" onChange={handleFile} className="hidden" />
            </label>
            <input
              required
              placeholder="Document Title *"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <select
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Patrika">Patrika</option>
              <option value="Hotel Confirmations">Hotel Booking Confirmations</option>
              <option value="Event Schedules">Event Schedules</option>
              <option value="Guest Lists">Guest Lists</option>
              <option value="Important PDFs">Important PDFs</option>
              {showFinances && (
                <>
                  <option value="Vendor Contracts">Vendor Contracts (Private)</option>
                  <option value="Bills">Bills (Private)</option>
                  <option value="Payment Receipts">Payment Receipts (Private)</option>
                </>
              )}
            </select>
            <button
              type="submit"
              disabled={!fileUrl}
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] disabled:opacity-50"
            >
              Save Document
            </button>
          </form>
        </ModalFrame>
      )}

      {previewDoc && (
        <ModalFrame title={previewDoc.title} onClose={() => setPreviewDoc(null)}>
          {previewDoc.file_type.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewDoc.file_url} alt={previewDoc.title} className="w-full rounded-xl" />
          ) : (
            <iframe
              src={previewDoc.file_url}
              title={previewDoc.title}
              className="w-full h-96 bg-white rounded-xl"
            />
          )}
        </ModalFrame>
      )}
    </div>
  );
}

export function NotificationsDrawer({
  data,
  onClose,
}: {
  data: WorkspaceData;
  onClose: () => void;
}) {
  const reminders: { title: string; detail: string }[] = [];

  const pendingRsvps = data.guests.filter((g) => g.rsvp_status === "Pending").length;
  if (pendingRsvps > 0) {
    reminders.push({
      title: "Guest RSVP Reminder",
      detail: `${pendingRsvps} guest family/families have not confirmed their RSVP yet.`,
    });
  }

  const unassignedRooms = data.guests.filter((g) => g.room_needed === 1 && !g.room_id).length;
  if (unassignedRooms > 0) {
    reminders.push({
      title: "Room Confirmation Reminder",
      detail: `${unassignedRooms} guest family/families need room assignments.`,
    });
  }

  const pendingTasks = data.tasks.filter((t) => t.status !== "Completed").length;
  if (pendingTasks > 0) {
    reminders.push({
      title: "Task Reminder",
      detail: `${pendingTasks} wedding tasks are still open.`,
    });
  }

  if (canViewFinances(data.user.role)) {
    const pendingVendors = data.vendors.filter(
      (v) => Number(v.contract_amount) - Number(v.amount_paid) > 0
    ).length;
    if (pendingVendors > 0) {
      reminders.push({
        title: "Vendor Payment Reminder",
        detail: `${pendingVendors} vendor(s) have remaining balances due.`,
      });
    }
  }

  return (
    <ModalFrame title="Notifications & Reminders" onClose={onClose}>
      <div className="space-y-3">
        {reminders.length === 0 ? (
          <p className="text-[#A1A1A1]">All caught up! No pending reminders.</p>
        ) : (
          reminders.map((r, i) => (
            <div
              key={i}
              className="bg-[#171717] border border-[#262626] rounded-xl p-4 flex items-start gap-3"
            >
              <Bell className="w-5 h-5 text-white shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-white">{r.title}</p>
                <p className="text-sm text-[#A1A1A1]">{r.detail}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </ModalFrame>
  );
}
