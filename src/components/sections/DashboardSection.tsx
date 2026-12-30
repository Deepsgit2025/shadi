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
  const totalGuests = summary.guestSummary.total_headcount;

  const formattedDate = new Date(`${profile.wedding_date}T00:00:00`).toLocaleDateString(
    lang === "hi" ? "hi-IN" : "en-IN",
    { day: "numeric", month: "long", year: "numeric" }
  );

  return (
    <div className="space-y-3 sm:space-y-5">
      {/* Ultra-Clean Top Card: Couple Name + Date + Countdown only */}
      <section className="bg-[#111111] border border-[#262626] rounded-2xl p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-serif font-semibold text-white tracking-tight text-lg sm:text-3xl leading-snug">
              {profile.bride_name} &amp; {profile.groom_name}
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1A1] mt-1 inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>{formattedDate}</span>
            </p>
          </div>

          {/* Compact Countdown Box */}
          <div className="bg-[#171717] border border-[#2E2E2E] rounded-xl px-3.5 py-2.5 text-center shrink-0">
            <p className="font-serif text-2xl sm:text-4xl font-semibold text-white leading-none">
              {daysLeft}
            </p>
            <p className="text-[10px] sm:text-xs uppercase tracking-wider text-[#A1A1A1] mt-1">
              {lang === "hi" ? "दिन शेष" : "Days"}
            </p>
          </div>
        </div>

        {/* 3 Even Metric Tiles */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 mt-4 pt-4 border-t border-[#262626]">
          <button
            type="button"
            onClick={() => onNavigate("guests")}
            className="bg-[#171717] hover:bg-[#1E1E1E] border border-[#262626] rounded-xl p-2.5 sm:p-4 text-center sm:text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-center sm:justify-between text-[#A1A1A1] mb-1">
              <span className="text-[11px] sm:text-sm truncate">{t.totalGuests}</span>
              <Users className="w-4 h-4 shrink-0 hidden sm:block" />
            </div>
            <p className="text-lg sm:text-2xl font-semibold text-white">
              {totalGuests}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("rooms")}
            className="bg-[#171717] hover:bg-[#1E1E1E] border border-[#262626] rounded-xl p-2.5 sm:p-4 text-center sm:text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-center sm:justify-between text-[#A1A1A1] mb-1">
              <span className="text-[11px] sm:text-sm truncate">{t.roomsBooked}</span>
              <BedDouble className="w-4 h-4 shrink-0 hidden sm:block" />
            </div>
            <p className="text-lg sm:text-2xl font-semibold text-white">
              {summary.roomSummary.booked_rooms}/{summary.roomSummary.total_rooms}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("events")}
            className="bg-[#171717] hover:bg-[#1E1E1E] border border-[#262626] rounded-xl p-2.5 sm:p-4 text-center sm:text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-center sm:justify-between text-[#A1A1A1] mb-1">
              <span className="text-[11px] sm:text-sm truncate">{t.upcomingEvent}</span>
              <Calendar className="w-4 h-4 shrink-0 hidden sm:block" />
            </div>
            <p className="text-sm sm:text-xl font-semibold text-white truncate">
              {upcomingEvent
                ? lang === "hi" && upcomingEvent.hindi_title
                  ? upcomingEvent.hindi_title
                  : upcomingEvent.title
                : "None"}
            </p>
          </button>
        </div>
      </section>

      {/* Even Quick Actions Grid */}
      {canEdit && (
        <section className="bg-[#111111] border border-[#262626] rounded-2xl p-4 sm:p-6">
          <h3 className="text-sm sm:text-base font-medium text-[#A1A1A1] mb-3">
            {t.quickActions}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <button
              type="button"
              onClick={() => onQuickAction("guest")}
              className="min-h-[48px] bg-white text-[#080808] hover:bg-[#E5E5E5] rounded-xl px-3 py-2.5 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>{t.addGuest}</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction("room")}
              className="min-h-[48px] bg-[#171717] text-white hover:bg-[#222222] border border-[#2E2E2E] rounded-xl px-3 py-2.5 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <BedDouble className="w-4 h-4 shrink-0" />
              <span>{t.assignRoom}</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction("event")}
              className="min-h-[48px] bg-[#171717] text-white hover:bg-[#222222] border border-[#2E2E2E] rounded-xl px-3 py-2.5 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4 shrink-0" />
              <span>{t.addEvent}</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction("invite")}
              className="min-h-[48px] bg-[#171717] text-white hover:bg-[#222222] border border-[#2E2E2E] rounded-xl px-3 py-2.5 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>{t.sendInvitation}</span>
            </button>
            {!simpleMode && (
              <>
                <button
                  type="button"
                  onClick={() => onQuickAction("vendor")}
                  className="min-h-[48px] bg-[#171717] text-white hover:bg-[#222222] border border-[#2E2E2E] rounded-xl px-3 py-2.5 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Store className="w-4 h-4 shrink-0" />
                  <span>{t.addVendor}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onQuickAction("expense")}
                  className="min-h-[48px] bg-[#171717] text-white hover:bg-[#222222] border border-[#2E2E2E] rounded-xl px-3 py-2.5 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <IndianRupee className="w-4 h-4 shrink-0" />
                  <span>{t.addExpense}</span>
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {/* Expandable Additional Details (hidden in Simple Mode) */}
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
