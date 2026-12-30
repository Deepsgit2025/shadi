"use client";

import React, { useState } from "react";
import {
  Bell,
  Calendar,
  Check,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";
import type { Guest, InvitationDesign, WeddingEvent, WorkspaceData } from "@/types/wedding";
import { TRADITION_PRESETS } from "@/lib/traditions";
import { canContribute } from "@/lib/roles";
import { ModalFrame } from "@/components/Modals";
import type { Lang } from "@/lib/i18n";

export function EventsSection({
  data,
  lang,
  onAddEvent,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  lang: Lang;
  onAddEvent: () => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [viewMode, setViewMode] = useState<"timeline" | "calendar" | "today" | "upcoming">(
    "timeline"
  );
  const [showAllRituals, setShowAllRituals] = useState(false);
  const [editing, setEditing] = useState<WeddingEvent | null>(null);
  const [guestListEvent, setGuestListEvent] = useState<WeddingEvent | null>(null);
  const canEdit = canContribute(data.user.role);

  const todayStr = new Date().toISOString().slice(0, 10);
  const baseEvents = showAllRituals
    ? data.events
    : data.events.filter((e) => e.is_enabled === 1);

  const filteredEvents = baseEvents.filter((ev) => {
    if (viewMode === "today") return ev.event_date === todayStr;
    if (viewMode === "upcoming") return ev.event_date >= todayStr;
    return true;
  });

  const eventsNeedingAttention = data.events.filter(
    (e) => e.is_enabled === 1 && (!e.coordinator_name || !e.venue)
  );

  const dates = Array.from(new Set(filteredEvents.map((e) => e.event_date))).sort();

  async function applyPreset(presetKey: string) {
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "apply_preset", preset: presetKey }),
    });
    if (res.ok) {
      onToast(`Applied "${presetKey}" ritual selection.`);
      onRefresh();
    }
  }

  async function toggleEvent(ev: WeddingEvent) {
    const res = await fetch("/api/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ev.id, is_enabled: ev.is_enabled ? 0 : 1 }),
    });
    if (res.ok) {
      onToast(
        ev.is_enabled
          ? `${ev.title} hidden from your family schedule.`
          : `${ev.title} added to your family schedule.`
      );
      onRefresh();
    }
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch("/api/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    if (res.ok) {
      setEditing(null);
      onToast("Event schedule updated.");
      onRefresh();
    }
  }

  async function toggleEventGuest(eventId: number, guestId: number) {
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_event_guest", event_id: eventId, guest_id: guestId }),
    });
    if (res.ok) {
      onRefresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white">
            Events &amp; Ritual Scheduler
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1A1]">
            Timeline, Calendar, and Event-Specific Guest Lists
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowAllRituals((v) => !v)}
              className="min-h-[48px] px-4 bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] rounded-xl text-sm text-white cursor-pointer"
            >
              {showAllRituals ? "Active Only" : "Customize All 16 Rituals"}
            </button>
            <button
              type="button"
              onClick={onAddEvent}
              className="min-h-[48px] px-4 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <span>Add Event</span>
            </button>
          </div>
        )}
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "timeline", label: "Timeline View" },
            { id: "calendar", label: "Calendar View" },
            { id: "upcoming", label: "Upcoming Events" },
            { id: "today", label: "Today's Events" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setViewMode(tab.id)}
            className={`min-h-[42px] px-4 rounded-xl text-sm border cursor-pointer ${
              viewMode === tab.id
                ? "bg-white text-[#080808] border-white font-semibold"
                : "bg-[#111111] text-[#A1A1A1] border-[#262626]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Event Reminders */}
      {eventsNeedingAttention.length > 0 && (
        <div className="bg-[#111111] border border-white/30 rounded-2xl p-4 flex items-start gap-3">
          <Bell className="w-5 h-5 text-white shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-white">Event Setup Reminder</p>
            <p className="text-[#A1A1A1]">
              {eventsNeedingAttention.length} active ritual(s) still need a venue or
              responsible person assigned.
            </p>
          </div>
        </div>
      )}

      {/* Tradition Preset Selector */}
      {canEdit && (
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-white shrink-0" />
            <div>
              <p className="text-base font-medium text-white">Family Tradition Template</p>
              <p className="text-sm text-[#A1A1A1]">
                Active style: {data.profile.tradition_style}
              </p>
            </div>
          </div>
          <select
            aria-label="Apply tradition preset"
            value={data.profile.tradition_style}
            onChange={(e) => applyPreset(e.target.value)}
            className="min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-base text-white cursor-pointer"
          >
            {Object.entries(TRADITION_PRESETS).map(([key, preset]) => (
              <option key={key} value={key}>
                {preset.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {filteredEvents.length === 0 ? (
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-8 text-center text-[#A1A1A1]">
          No events scheduled for this filter.
        </div>
      ) : viewMode === "calendar" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {dates.map((date) => (
            <div
              key={date}
              className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-3"
            >
              <p className="font-serif text-lg text-white border-b border-[#262626] pb-2">
                {date}
              </p>
              {filteredEvents
                .filter((e) => e.event_date === date)
                .map((ev) => (
                  <div
                    key={ev.id}
                    className="bg-[#171717] border border-[#262626] rounded-xl p-3 space-y-1"
                  >
                    <p className="font-medium text-white">{ev.title}</p>
                    <p className="text-xs text-[#A1A1A1]">
                      {ev.start_time} – {ev.end_time} • {ev.venue || "TBD"}
                    </p>
                  </div>
                ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEvents.map((ev) => {
            const specificCount = data.eventGuests.filter((eg) => eg.event_id === ev.id).length;
            return (
              <div
                key={ev.id}
                className={`bg-[#111111] border rounded-2xl p-5 sm:p-6 transition-colors ${
                  ev.is_enabled ? "border-[#262626]" : "border-[#1C1C1C] opacity-60"
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-serif text-xl sm:text-2xl text-white">
                        {lang === "hi" && ev.hindi_title ? ev.hindi_title : ev.title}
                      </h3>
                      {ev.hindi_title && lang === "en" && (
                        <span className="text-sm text-[#A1A1A1]">({ev.hindi_title})</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm sm:text-base text-[#A1A1A1]">
                      <span className="inline-flex items-center gap-1.5 text-white">
                        <Calendar className="w-4 h-4 text-[#A1A1A1]" />
                        {ev.event_date}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        {ev.start_time} – {ev.end_time}
                      </span>
                      {ev.venue && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-4 h-4" />
                          {ev.venue}
                        </span>
                      )}
                    </div>

                    {ev.description && (
                      <p className="text-sm text-[#A1A1A1]">{ev.description}</p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      {ev.coordinator_name && (
                        <span className="text-xs px-3 py-1 rounded-lg bg-[#171717] border border-[#262626] text-white">
                          Lead: {ev.coordinator_name}
                        </span>
                      )}
                      {ev.assigned_family && (
                        <span className="text-xs px-3 py-1 rounded-lg bg-[#171717] border border-[#262626] text-[#A1A1A1]">
                          Family: {ev.assigned_family}
                        </span>
                      )}
                      {ev.vendor_requirements && (
                        <span className="text-xs px-3 py-1 rounded-lg bg-[#171717] border border-[#262626] text-[#A1A1A1]">
                          Vendors: {ev.vendor_requirements}
                        </span>
                      )}
                      <span className="text-xs px-3 py-1 rounded-lg bg-[#171717] border border-[#262626] text-[#A1A1A1]">
                        {specificCount > 0
                          ? `${specificCount} Selected Guests`
                          : ev.required_guests_group || "All Guests"}
                      </span>
                    </div>
                  </div>

                  {canEdit && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {data.guests.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setGuestListEvent(ev)}
                          className="min-h-[44px] px-3 bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Users className="w-4 h-4" />
                          <span>Guest List</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditing(ev)}
                        className="min-h-[44px] px-3 bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleEvent(ev)}
                        className={`min-h-[44px] px-3 rounded-xl text-sm font-medium cursor-pointer ${
                          ev.is_enabled
                            ? "bg-[#171717] text-[#A1A1A1] border border-[#2E2E2E] hover:text-white"
                            : "bg-white text-[#080808] hover:bg-[#E5E5E5]"
                        }`}
                      >
                        {ev.is_enabled ? "Hide" : "Include"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Event-specific guest list modal */}
      {guestListEvent && (
        <ModalFrame
          title={`Guest List: ${guestListEvent.title}`}
          onClose={() => setGuestListEvent(null)}
        >
          <p className="text-sm text-[#A1A1A1]">
            Select specific guests for {guestListEvent.title} (leave unselected to invite{" "}
            {guestListEvent.required_guests_group || "All Guests"}).
          </p>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {data.guests.map((g) => {
              const invited = data.eventGuests.some(
                (eg) => eg.event_id === guestListEvent.id && eg.guest_id === g.id
              );
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleEventGuest(guestListEvent.id, g.id)}
                  className={`w-full min-h-[48px] px-4 rounded-xl border flex items-center justify-between text-left cursor-pointer ${
                    invited
                      ? "bg-white text-[#080808] border-white font-semibold"
                      : "bg-[#171717] text-white border-[#262626]"
                  }`}
                >
                  <span>
                    {g.full_name} ({g.side})
                  </span>
                  {invited && <Check className="w-4 h-4" />}
                </button>
              );
            })}
          </div>
        </ModalFrame>
      )}

      {editing && (
        <ModalFrame title={`Edit ${editing.title}`} onClose={() => setEditing(null)}>
          <form onSubmit={saveEdit} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-3 sm:col-span-1">
                <label className="block text-sm text-[#A1A1A1] mb-1">Date</label>
                <input
                  type="date"
                  className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                  value={editing.event_date}
                  onChange={(e) => setEditing({ ...editing, event_date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm text-[#A1A1A1] mb-1">Start</label>
                <input
                  type="time"
                  className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                  value={editing.start_time}
                  onChange={(e) => setEditing({ ...editing, start_time: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm text-[#A1A1A1] mb-1">End</label>
                <input
                  type="time"
                  className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                  value={editing.end_time}
                  onChange={(e) => setEditing({ ...editing, end_time: e.target.value })}
                />
              </div>
            </div>
            <input
              placeholder="Venue"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={editing.venue}
              onChange={(e) => setEditing({ ...editing, venue: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Responsible Person"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={editing.coordinator_name}
                onChange={(e) =>
                  setEditing({ ...editing, coordinator_name: e.target.value })
                }
              />
              <input
                placeholder="Assigned Family Members"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={editing.assigned_family || ""}
                onChange={(e) =>
                  setEditing({ ...editing, assigned_family: e.target.value })
                }
              />
            </div>
            <input
              placeholder="Vendor Requirements (e.g. Pandits, Caterers)"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={editing.vendor_requirements || ""}
              onChange={(e) =>
                setEditing({ ...editing, vendor_requirements: e.target.value })
              }
            />
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Save Changes
            </button>
          </form>
        </ModalFrame>
      )}
    </div>
  );
}

export function InvitationsSection({
  data,
  onSendInvitation,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  onSendInvitation: () => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const { profile, invitations, guests } = data;
  const [selectedDesign, setSelectedDesign] = useState<InvitationDesign | null>(
    invitations[0] ?? null
  );
  const [selectedGuestId, setSelectedGuestId] = useState<string>(
    guests[0]?.id?.toString() || ""
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [style, setStyle] = useState<"Formal" | "Traditional" | "Simple">("Traditional");
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [patrikaPdfUrl, setPatrikaPdfUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [msgTemplate, setMsgTemplate] = useState(
    `With the blessings of our elders, we warmly invite {guest_name} to the ${profile.wedding_name} on ${profile.wedding_date} at ${profile.wedding_location}.`
  );

  const canEdit = canContribute(data.user.role);
  const activeDesign = selectedDesign || invitations[0];
  const selectedGuest = guests.find((g) => g.id.toString() === selectedGuestId);

  const personalizedMsg = (activeDesign?.message_template || msgTemplate).replace(
    "{guest_name}",
    selectedGuest?.full_name || "Dear Family"
  );

  const shareUrl =
    typeof window !== "undefined" && activeDesign
      ? `${window.location.origin}/invite/${activeDesign.share_slug}`
      : "";

  function readFileAsDataUrl(
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setter(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function saveDesign(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        style,
        language,
        patrika_pdf_url: patrikaPdfUrl,
        image_url: imageUrl,
        message_template: msgTemplate,
      }),
    });
    if (res.ok) {
      setCreateOpen(false);
      setTitle("");
      setPatrikaPdfUrl("");
      setImageUrl("");
      onToast("Invitation & Patrika design saved.");
      onRefresh();
    }
  }

  async function markSent(guest: Guest, status: Guest["invitation_status"]) {
    const res = await fetch("/api/guests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: guest.id, invitation_status: status }),
    });
    if (res.ok) {
      onToast(`${guest.full_name}: ${status}`);
      onRefresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white">
            Invitations &amp; Patrika
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1A1]">
            Patrika PDFs, Hindi/English templates, shareable RSVP links &amp; WhatsApp
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="min-h-[48px] px-4 bg-[#171717] text-white border border-[#2E2E2E] rounded-xl hover:bg-[#222222] inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <span>New Design / Patrika</span>
            </button>
            <button
              type="button"
              onClick={onSendInvitation}
              className="min-h-[48px] px-4 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-5 h-5" />
              <span>Track Delivery</span>
            </button>
          </div>
        )}
      </div>

      {/* Stored Designs Selector */}
      <div className="flex flex-wrap gap-2">
        {invitations.map((inv) => (
          <button
            key={inv.id}
            type="button"
            onClick={() => setSelectedDesign(inv)}
            className={`min-h-[44px] px-4 rounded-xl text-sm border cursor-pointer ${
              activeDesign?.id === inv.id
                ? "bg-white text-[#080808] border-white font-semibold"
                : "bg-[#111111] text-[#A1A1A1] border-[#262626]"
            }`}
          >
            {inv.title} ({inv.style} • {inv.language.toUpperCase()})
          </button>
        ))}
      </div>

      {/* Preview + Personalised WhatsApp Share */}
      {activeDesign && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#111111] border border-[#2E2E2E] rounded-2xl p-6 sm:p-8 text-center space-y-4">
            <p className="text-xs uppercase tracking-[0.35em] text-[#A1A1A1]">
              ॥ श्री गणेशाय नमः ॥
            </p>
            <p className="text-xs uppercase tracking-[0.2em] text-[#A1A1A1]">
              {activeDesign.style} • {activeDesign.language === "hi" ? "हिंदी" : "English"}
            </p>
            <h3 className="font-serif text-3xl text-white">
              {profile.bride_name} &amp; {profile.groom_name}
            </h3>
            <p className="text-sm text-[#A1A1A1]">
              {profile.wedding_date} • {profile.wedding_location}, {profile.city}
            </p>
            {activeDesign.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeDesign.image_url}
                alt={activeDesign.title}
                className="w-full rounded-xl border border-[#262626]"
              />
            )}
            <p className="text-base text-white whitespace-pre-line leading-relaxed pt-2">
              {personalizedMsg}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <a
                href={`/invite/${activeDesign.share_slug}`}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] px-4 bg-[#171717] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open Public Invite &amp; RSVP</span>
              </a>
              {activeDesign.patrika_pdf_url && (
                <a
                  href={activeDesign.patrika_pdf_url}
                  download="Wedding-Patrika.pdf"
                  className="min-h-[44px] px-4 bg-white text-[#080808] rounded-xl text-sm font-semibold inline-flex items-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  <span>Download Patrika PDF</span>
                </a>
              )}
            </div>
          </div>

          <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4">
            <h3 className="font-serif text-xl text-white">
              Personalise &amp; Share via WhatsApp
            </h3>
            {guests.length > 0 && (
              <div>
                <label className="block text-sm text-[#A1A1A1] mb-1.5">
                  Personalise for Guest
                </label>
                <select
                  className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                  value={selectedGuestId}
                  onChange={(e) => setSelectedGuestId(e.target.value)}
                >
                  {guests.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.full_name} ({g.invitation_status})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="bg-[#171717] border border-[#262626] rounded-xl p-4 text-sm text-white whitespace-pre-line">
              {personalizedMsg}
              {"\n\n"}RSVP Link: {shareUrl}
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={`https://wa.me/${(selectedGuest?.phone || "").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                  `${personalizedMsg}\n\nRSVP & Details: ${shareUrl}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="min-h-[48px] px-5 bg-white text-[#080808] font-semibold rounded-xl inline-flex items-center gap-2 hover:bg-[#E5E5E5]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Share on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(`${personalizedMsg}\n\n${shareUrl}`);
                  onToast("Personalised message & link copied.");
                }}
                className="min-h-[48px] px-5 bg-[#171717] border border-[#2E2E2E] text-white rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Copy Link &amp; Text</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guest Delivery & RSVP Tracker */}
      {guests.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-serif text-xl text-white">Delivery &amp; RSVP Tracker</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {guests.map((g) => (
              <div
                key={g.id}
                className="bg-[#111111] border border-[#262626] rounded-xl p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-base font-medium text-white">{g.full_name}</p>
                  <p className="text-sm text-[#A1A1A1]">
                    Invite: {g.invitation_status} • RSVP: {g.rsvp_status}
                  </p>
                </div>
                {canEdit && g.invitation_status === "Not Sent" ? (
                  <button
                    type="button"
                    onClick={() => markSent(g, "Sent via WhatsApp")}
                    className="min-h-[42px] px-3 bg-white text-[#080808] rounded-xl text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Mark Sent</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full bg-[#171717] border border-[#2E2E2E] text-white shrink-0">
                    <Check className="w-3.5 h-3.5" />
                    {g.invitation_status}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {createOpen && (
        <ModalFrame title="Create Invitation / Upload Patrika" onClose={() => setCreateOpen(false)}>
          <form onSubmit={saveDesign} className="space-y-4">
            <input
              required
              placeholder="Design Title (e.g. Royal Patrika 2027) *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={style}
                onChange={(e) =>
                  setStyle(e.target.value as "Formal" | "Traditional" | "Simple")
                }
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              >
                <option value="Traditional">Traditional</option>
                <option value="Formal">Formal</option>
                <option value="Simple">Simple</option>
              </select>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as "en" | "hi")}
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिंदी)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="min-h-[48px] bg-[#171717] border border-dashed border-[#2E2E2E] rounded-xl px-3 flex items-center justify-center gap-2 cursor-pointer text-sm">
                <Upload className="w-4 h-4" />
                <span>{patrikaPdfUrl ? "PDF Ready" : "Upload Patrika PDF"}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => readFileAsDataUrl(e, setPatrikaPdfUrl)}
                  className="hidden"
                />
              </label>
              <label className="min-h-[48px] bg-[#171717] border border-dashed border-[#2E2E2E] rounded-xl px-3 flex items-center justify-center gap-2 cursor-pointer text-sm">
                <Upload className="w-4 h-4" />
                <span>{imageUrl ? "Image Ready" : "Upload Card Image"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => readFileAsDataUrl(e, setImageUrl)}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              rows={4}
              value={msgTemplate}
              onChange={(e) => setMsgTemplate(e.target.value)}
              placeholder="Use {guest_name} to personalise..."
              className="w-full bg-[#171717] border border-[#2E2E2E] rounded-xl p-4 text-white"
            />
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Save Invitation Design
            </button>
          </form>
        </ModalFrame>
      )}
    </div>
  );
}
