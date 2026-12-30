"use client";

import React, { useState } from "react";
import {
  BedDouble,
  Calendar,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  IndianRupee,
  Mail,
  MapPin,
  Store,
  UserPlus,
  Users,
} from "lucide-react";
import type { SectionId, WorkspaceData } from "@/types/wedding";
import type { Lang } from "@/lib/i18n";
import { TRANSLATIONS } from "@/lib/i18n";
import { canContribute } from "@/lib/roles";

interface DashboardProps {
  data: WorkspaceData;
  simpleMode: boolean;
  lang: Lang;
  onNavigate: (section: SectionId) => void;
  onQuickAction: (
    action: "guest" | "room" | "event" | "vendor" | "invite" | "expense"
  ) => void;
}

export default function DashboardSection({
  data,
  simpleMode,
  lang,
  onNavigate,
  onQuickAction,
}: DashboardProps) {
  const [expanded, setExpanded] = useState(false);
  const [nowTime] = useState(() => Date.now());
  const t = TRANSLATIONS[lang];
  const { profile, summary, events, guests, tasks, expenses } = data;
  const canEdit = canContribute(data.user.role);

  // Countdown calculation
  const weddingTime = new Date(`${profile.wedding_date}T00:00:00`).getTime();
  const daysLeft = Math.max(0, Math.ceil((weddingTime - nowTime) / (1000 * 60 * 60 * 24)));

  // Upcoming enabled event
  const todayStr = new Date().toISOString().slice(0, 10);
  const enabledEvents = events.filter((e) => e.is_enabled === 1);
  const upcomingEvent =
    enabledEvents.find((e) => e.event_date >= todayStr) || enabledEvents[0];

  const totalSpent = expenses.reduce((acc, item) => acc + Number(item.amount || 0), 0);
  const pendingTasks = tasks.filter((item) => item.status !== "Completed").length;
  const confirmedGuests = summary.guestSummary.confirmed_headcount;
  const totalGuests = summary.guestSummary.total_headcount;

  const formattedDate = new Date(`${profile.wedding_date}T00:00:00`).toLocaleDateString(
    lang === "hi" ? "hi-IN" : "en-IN",
    { day: "numeric", month: "long", year: "numeric" }
  );

  return (
    <div className="space-y-6">
      {/* Top Wedding Hero Banner */}
      <section className="bg-[#111111] border border-[#262626] rounded-2xl p-4 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.25em] text-[#A1A1A1]">
              {profile.wedding_name}
            </p>
            <h2
              className={`font-serif font-semibold text-white tracking-tight ${
                simpleMode ? "text-3xl sm:text-4xl" : "text-2xl sm:text-4xl"
              }`}
            >
              {profile.bride_name} &amp; {profile.groom_name}
            </h2>
            <div className="text-sm text-[#A1A1A1] space-y-0.5 pt-1">
              {profile.groom_parents && (
                <p>
                  Groom&apos;s Parents: <span className="text-white">{profile.groom_parents}</span>
                </p>
              )}
              <p>
                Bride&apos;s Parents:{" "}
                <span className="text-white">
                  {profile.bride_parents || "To be added"}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-[#A1A1A1] text-base">
              <span className="inline-flex items-center gap-2 text-white">
                <Calendar className="w-4 h-4 text-[#A1A1A1]" />
                {formattedDate}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#A1A1A1]" />
                {profile.wedding_location}, {profile.city}
              </span>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onNavigate("settings")}
                  className="text-sm text-white underline underline-offset-4 hover:text-[#A1A1A1] cursor-pointer"
                >
                  Edit Wedding &amp; Date
                </button>
              )}
            </div>
          </div>

          {/* Countdown Box */}
          <div className="bg-[#171717] border border-[#2E2E2E] rounded-2xl px-6 py-5 text-left lg:text-right shrink-0">
            <p className="text-xs uppercase tracking-[0.2em] text-[#A1A1A1]">
              {t.daysToGo}
            </p>
            <p className="font-serif text-4xl sm:text-5xl font-semibold text-white mt-1">
              {daysLeft}
            </p>
          </div>
        </div>

        {/* 3 Essential Key Metrics (Clean, Uncrowded) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-[#262626]">
          <button
            type="button"
            onClick={() => onNavigate("guests")}
            className="bg-[#171717] hover:bg-[#1E1E1E] border border-[#262626] rounded-xl p-5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#A1A1A1] mb-2">
              <span className={simpleMode ? "text-base font-medium" : "text-sm"}>
                {t.totalGuests}
              </span>
              <Users className="w-5 h-5" />
            </div>
            <p className="text-2xl sm:text-3xl font-semibold text-white">
              {totalGuests}
            </p>
            <p className="text-sm text-[#A1A1A1] mt-1">
              {confirmedGuests} {lang === "hi" ? "पुष्ट (Confirmed)" : "Confirmed"}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("rooms")}
            className="bg-[#171717] hover:bg-[#1E1E1E] border border-[#262626] rounded-xl p-5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#A1A1A1] mb-2">
              <span className={simpleMode ? "text-base font-medium" : "text-sm"}>
                {t.roomsBooked}
              </span>
              <BedDouble className="w-5 h-5" />
            </div>
            <p className="text-2xl sm:text-3xl font-semibold text-white">
              {summary.roomSummary.booked_rooms} / {summary.roomSummary.total_rooms}
            </p>
            <p className="text-sm text-[#A1A1A1] mt-1">
              {lang === "hi" ? "कमरे आरक्षित" : "Rooms Reserved / Occupied"}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("events")}
            className="bg-[#171717] hover:bg-[#1E1E1E] border border-[#262626] rounded-xl p-5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#A1A1A1] mb-2">
              <span className={simpleMode ? "text-base font-medium" : "text-sm"}>
                {t.upcomingEvent}
              </span>
              <Calendar className="w-5 h-5" />
            </div>
            <p className="text-xl sm:text-2xl font-semibold text-white truncate">
              {upcomingEvent
                ? lang === "hi" && upcomingEvent.hindi_title
                  ? upcomingEvent.hindi_title
                  : upcomingEvent.title
                : "No events"}
            </p>
            <p className="text-sm text-[#A1A1A1] mt-1 truncate">
              {upcomingEvent
                ? `${upcomingEvent.event_date} • ${upcomingEvent.start_time}`
                : ""}
            </p>
          </button>
        </div>
      </section>

      {/* Quick Actions Area */}
      {canEdit && (
        <section className="bg-[#111111] border border-[#262626] rounded-2xl p-4 sm:p-6">
          <h3
            className={`font-serif text-white mb-4 ${
              simpleMode ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"
            }`}
          >
            {t.quickActions}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onQuickAction("guest")}
              className="min-h-[52px] bg-white text-[#080808] hover:bg-[#E5E5E5] rounded-xl px-2.5 sm:px-4 py-2.5 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>{t.addGuest}</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction("room")}
              className="min-h-[52px] bg-[#171717] text-white hover:bg-[#222222] border border-[#2E2E2E] rounded-xl px-2.5 sm:px-4 py-2.5 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
            >
              <BedDouble className="w-4 h-4 shrink-0" />
              <span>{t.assignRoom}</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction("event")}
              className="min-h-[52px] bg-[#171717] text-white hover:bg-[#222222] border border-[#2E2E2E] rounded-xl px-2.5 sm:px-4 py-2.5 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
            >
              <CalendarPlus className="w-4 h-4 shrink-0" />
              <span>{t.addEvent}</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction("invite")}
              className="min-h-[52px] bg-[#171717] text-white hover:bg-[#222222] border border-[#2E2E2E] rounded-xl px-2.5 sm:px-4 py-2.5 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>{t.sendInvitation}</span>
            </button>
            {!simpleMode && (
              <>
                <button
                  type="button"
                  onClick={() => onQuickAction("vendor")}
                  className="min-h-[52px] bg-[#171717] text-white hover:bg-[#222222] border border-[#2E2E2E] rounded-xl px-2.5 sm:px-4 py-2.5 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
                >
                  <Store className="w-4 h-4 shrink-0" />
                  <span>{t.addVendor}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onQuickAction("expense")}
                  className="min-h-[52px] bg-[#171717] text-white hover:bg-[#222222] border border-[#2E2E2E] rounded-xl px-2.5 sm:px-4 py-2.5 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
                >
                  <IndianRupee className="w-4 h-4 shrink-0" />
                  <span>{t.addExpense}</span>
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {/* Simple Mode Large Navigation Cards */}
      {simpleMode && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(
            [
              { id: "guests", title: t.nav.guests, sub: `${totalGuests} Guests` },
              {
                id: "rooms",
                title: t.nav.rooms,
                sub: `${summary.roomSummary.booked_rooms} Booked`,
              },
              {
                id: "events",
                title: t.nav.events,
                sub: `${enabledEvents.length} Rituals`,
              },
              { id: "invitations", title: t.nav.invitations, sub: "Digital Card & WhatsApp" },
              { id: "family", title: t.nav.family, sub: "Call Family Coordinators" },
              { id: "gallery", title: t.nav.gallery, sub: "Wedding Photos" },
            ] as { id: SectionId; title: string; sub: string }[]
          ).map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="min-h-[100px] bg-[#111111] hover:bg-[#171717] border border-[#262626] rounded-2xl p-6 text-left transition-colors cursor-pointer"
            >
              <p className="font-serif text-2xl text-white">{card.title}</p>
              <p className="text-base text-[#A1A1A1] mt-1">{card.sub}</p>
            </button>
          ))}
        </section>
      )}

      {/* Expandable Additional Details (keeps first screen uncrowded) */}
      {!simpleMode && (
        <section className="bg-[#111111] border border-[#262626] rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="w-full min-h-[56px] px-6 py-4 flex items-center justify-between text-left hover:bg-[#171717] transition-colors cursor-pointer"
          >
            <span className="font-serif text-lg text-white">
              {expanded ? t.lessDetails : t.moreDetails}
            </span>
            {expanded ? (
              <ChevronUp className="w-5 h-5 text-[#A1A1A1]" />
            ) : (
              <ChevronDown className="w-5 h-5 text-[#A1A1A1]" />
            )}
          </button>

          {expanded && (
            <div className="p-6 pt-2 border-t border-[#262626] grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-[#171717] border border-[#262626] rounded-xl p-5">
                <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">
                  Elder Care &amp; Accessibility
                </p>
                <p className="text-2xl font-semibold text-white mt-2">
                  {guests.filter((g) => g.elder_care_needed === 1).length} Families
                </p>
                <p className="text-sm text-[#A1A1A1] mt-1">
                  {guests.filter((g) => g.wheelchair_access === 1).length} need wheelchair access
                </p>
              </div>

              <div className="bg-[#171717] border border-[#262626] rounded-xl p-5">
                <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">
                  Budget Utilized
                </p>
                <p className="text-2xl font-semibold text-white mt-2">
                  ₹{totalSpent.toLocaleString("en-IN")}
                </p>
                <p className="text-sm text-[#A1A1A1] mt-1">
                  of ₹{Number(profile.total_budget || 0).toLocaleString("en-IN")} planned
                </p>
              </div>

              <div className="bg-[#171717] border border-[#262626] rounded-xl p-5">
                <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">
                  Open Family Tasks
                </p>
                <p className="text-2xl font-semibold text-white mt-2">
                  {pendingTasks} Pending
                </p>
                <p className="text-sm text-[#A1A1A1] mt-1">
                  {enabledEvents.length} rituals active ({profile.tradition_style})
                </p>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
