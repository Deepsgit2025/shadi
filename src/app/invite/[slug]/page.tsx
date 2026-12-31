"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  BedDouble,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";

interface PublicInvitePayload {
  invitation: {
    title: string;
    style: string;
    language: "en" | "hi";
    patrika_pdf_url: string;
    image_url: string;
    message_template: string;
  };
  profile: {
    wedding_name: string;
    bride_name: string;
    groom_name: string;
    wedding_date: string;
    wedding_location: string;
    city: string;
  };
  events: {
    id: number;
    title: string;
    hindi_title: string;
    event_date: string;
    start_time: string;
    end_time: string;
    venue: string;
    dress_code: string;
  }[];
  guestDetails?: {
    full_name: string;
    phone: string;
    rsvp_status: "Confirmed" | "Pending" | "Declined";
    guest_count: number;
    invited_count?: number;
    meal_preference: string;
    arrival_date: string;
    departure_date: string;
    allergies: string;
  } | null;
  assignedRoom?: {
    hotel_name: string;
    room_number: string;
    room_type: string;
    floor: string;
    check_in_date: string;
    check_out_date: string;
  } | null;
  assignedTransports?: {
    trip_type: string;
    vehicle_name: string;
    vehicle_number: string;
    driver_name: string;
    driver_phone: string;
    pickup_location: string;
    pickup_time: string;
  }[];
}

function getDaysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
}

function PublicInviteContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const guestToken = searchParams.get("guest") || "";
  const [payload, setPayload] = useState<PublicInvitePayload | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [rsvpStatus, setRsvpStatus] = useState<"Confirmed" | "Declined">("Confirmed");
  const [invitedCount, setInvitedCount] = useState<number>(1);
  const [attendingCount, setAttendingCount] = useState<number>(1);
  const [isLockedInvited, setIsLockedInvited] = useState(false);
  const [limitWarning, setLimitWarning] = useState("");

  const [mealPreference, setMealPreference] = useState("Pure Veg");
  const [arrivalDate, setArrivalDate] = useState("2027-02-20");
  const [departureDate, setDepartureDate] = useState("2027-02-22");
  const [allergies, setAllergies] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const url = guestToken
      ? `/api/public-invite/${params.slug}?guest=${encodeURIComponent(guestToken)}`
      : `/api/public-invite/${params.slug}`;
    fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: PublicInvitePayload) => {
        setPayload(data);
        if (data.guestDetails) {
          setFullName(data.guestDetails.full_name || "");
          setPhone(data.guestDetails.phone || "");
          const maxInv = Math.max(
            1,
            Number(data.guestDetails.invited_count ?? data.guestDetails.guest_count ?? 1)
          );
          setInvitedCount(maxInv);
          setIsLockedInvited(true);
          if (data.guestDetails.rsvp_status === "Declined") {
            setRsvpStatus("Declined");
            setAttendingCount(0);
          } else {
            setRsvpStatus("Confirmed");
            const currentAttending = Number(data.guestDetails.guest_count || maxInv);
            setAttendingCount(Math.min(maxInv, Math.max(1, currentAttending)));
          }
          setMealPreference(data.guestDetails.meal_preference || "Pure Veg");
          if (data.guestDetails.arrival_date) setArrivalDate(data.guestDetails.arrival_date);
          if (data.guestDetails.departure_date) setDepartureDate(data.guestDetails.departure_date);
          if (data.guestDetails.allergies) setAllergies(data.guestDetails.allergies);
        }
      })
      .catch(() => setNotFound(true));
  }, [params.slug, guestToken]);

  function handleInvitedChange(val: string) {
    if (isLockedInvited) return;
    const parsed = Math.min(20, Math.max(1, Number(val) || 1));
    setInvitedCount(parsed);
    if (attendingCount > parsed) {
      setAttendingCount(parsed);
      setLimitWarning(`Total attending cannot exceed ${parsed} invited guests.`);
    } else {
      setLimitWarning("");
    }
  }

  function handleAttendingChange(nextVal: number) {
    if (rsvpStatus === "Declined") return;
    if (nextVal > invitedCount) {
      setAttendingCount(invitedCount);
      setLimitWarning(`Maximum ${invitedCount} guest${invitedCount === 1 ? "" : "s"} allowed on this invitation.`);
      return;
    }
    if (nextVal < 1) {
      setAttendingCount(1);
      setLimitWarning("");
      return;
    }
    setLimitWarning("");
    setAttendingCount(nextVal);
  }

  function handleStatusSwitch(nextStatus: "Confirmed" | "Declined") {
    setRsvpStatus(nextStatus);
    setLimitWarning("");
    if (nextStatus === "Declined") {
      setAttendingCount(0);
    } else {
      setAttendingCount((prev) => (prev < 1 ? Math.min(invitedCount, 1) : Math.min(prev, invitedCount)));
    }
  }

  async function submitRsvp(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (rsvpStatus === "Confirmed" && attendingCount > invitedCount) {
      setErr(`Total attending cannot exceed ${invitedCount} invited guests.`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/public-invite/${params.slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guest_token: guestToken,
          full_name: fullName,
          phone,
          rsvp_status: rsvpStatus,
          invited_count: invitedCount,
          attending_count: rsvpStatus === "Declined" ? 0 : attendingCount,
          guest_count: rsvpStatus === "Declined" ? 0 : attendingCount,
          meal_preference: mealPreference,
          arrival_date: arrivalDate,
          departure_date: departureDate,
          allergies,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Could not submit RSVP.");
      } else {
        setSubmitted(true);
      }
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-2 max-w-md bg-[#111111] border border-[#262626] rounded-2xl p-8">
          <h1 className="font-serif text-3xl">Invitation Not Found</h1>
          <p className="text-[#A1A1A1] text-sm">
            Please check the invitation link shared with you by the family.
          </p>
        </div>
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center">
        <p className="font-serif text-xl text-[#A1A1A1] tracking-wide">Loading Invitation...</p>
      </div>
    );
  }

  const { invitation, profile, events } = payload;
  const daysUntil = getDaysUntil(profile.wedding_date);

  return (
    <div className="min-h-screen bg-[#080808] text-white py-6 sm:py-10 px-3 sm:px-5">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Royal Double-Framed Wedding Card */}
        <div className="bg-[#111111] border border-[#2E2E2E] rounded-3xl p-2 sm:p-3 shadow-2xl">
          <div className="border border-[#242424] rounded-2xl px-5 py-8 sm:px-10 sm:py-11 text-center space-y-6">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.35em] text-[#A1A1A1]">
                ॥ श्री गणेशाय नमः ॥
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#171717] border border-[#2A2A2A] text-[11px] uppercase tracking-[0.2em] text-[#D4D4D4]">
                <Sparkles className="w-3 h-3 text-white" />
                <span>{profile.wedding_name}</span>
              </div>
            </div>

            {payload.guestDetails?.full_name && (
              <div className="inline-block bg-[#171717] border border-[#333333] rounded-xl px-4 py-2">
                <p className="text-[11px] uppercase tracking-widest text-[#A1A1A1]">
                  Warmly Inviting
                </p>
                <p className="text-base sm:text-lg font-medium text-white">
                  {payload.guestDetails.full_name} &amp; Family ({invitedCount}{" "}
                  {invitedCount === 1 ? "Guest" : "Guests"})
                </p>
              </div>
            )}

            <div className="space-y-2 py-1">
              <h1 className="font-serif text-3xl sm:text-5xl text-white tracking-tight leading-tight">
                {profile.bride_name}
              </h1>
              <div className="flex items-center justify-center gap-3 text-[#A1A1A1]">
                <span className="h-px w-10 bg-[#2E2E2E]" />
                <span className="font-serif italic text-lg text-white">weds</span>
                <span className="h-px w-10 bg-[#2E2E2E]" />
              </div>
              <h1 className="font-serif text-3xl sm:text-5xl text-white tracking-tight leading-tight">
                {profile.groom_name}
              </h1>
            </div>

            {/* Key Wedding Info Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              <div className="bg-[#171717] border border-[#262626] rounded-xl p-4 flex items-start gap-3">
                <Calendar className="w-5 h-5 text-white shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#A1A1A1]">
                    Wedding Date
                  </p>
                  <p className="text-sm sm:text-base font-medium text-white">
                    {profile.wedding_date}
                  </p>
                  {daysUntil !== null && (
                    <p className="text-xs text-[#A1A1A1] mt-0.5">
                      {daysUntil === 0 ? "Today is the Wedding!" : `${daysUntil} days to go`}
                    </p>
                  )}
                </div>
              </div>
              <div className="bg-[#171717] border border-[#262626] rounded-xl p-4 flex items-start gap-3">
                <MapPin className="w-5 h-5 text-white shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#A1A1A1]">Venue</p>
                  <p className="text-sm sm:text-base font-medium text-white">
                    {profile.wedding_location}
                  </p>
                  <p className="text-xs text-[#A1A1A1] mt-0.5">{profile.city}</p>
                </div>
              </div>
            </div>

            {invitation.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={invitation.image_url}
                alt={invitation.title}
                className="w-full rounded-xl border border-[#262626]"
              />
            )}

            <p className="text-sm sm:text-base text-[#E5E5E5] whitespace-pre-line leading-relaxed max-w-xl mx-auto">
              {invitation.message_template.replace(
                "{guest_name}",
                payload.guestDetails?.full_name || "Dear Family"
              )}
            </p>

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${profile.wedding_location}, ${profile.city}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="min-h-[46px] px-5 bg-[#171717] border border-[#333333] text-white text-sm font-medium rounded-xl inline-flex items-center gap-2 hover:border-white transition-colors"
              >
                <MapPin className="w-4 h-4" />
                <span>Open Venue in Maps</span>
              </a>
              {invitation.patrika_pdf_url && (
                <a
                  href={invitation.patrika_pdf_url}
                  download={`${profile.wedding_name}-Patrika.pdf`}
                  className="min-h-[46px] px-5 bg-white text-[#080808] text-sm font-semibold rounded-xl inline-flex items-center gap-2 hover:bg-[#E5E5E5] transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>Download Patrika (PDF)</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Authorised Room & Transport Info for Unique Guest Links */}
        {(payload.assignedRoom ||
          (payload.assignedTransports && payload.assignedTransports.length > 0)) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {payload.assignedRoom && (
              <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-2">
                <p className="text-xs uppercase tracking-wider text-[#A1A1A1] flex items-center gap-1.5">
                  <BedDouble className="w-4 h-4 text-white" /> Your Room Allocation
                </p>
                <p className="font-serif text-xl text-white">
                  {payload.assignedRoom.hotel_name} — Room {payload.assignedRoom.room_number}
                </p>
                <p className="text-sm text-[#A1A1A1]">
                  {payload.assignedRoom.room_type} • {payload.assignedRoom.floor}
                </p>
                <p className="text-xs text-[#A1A1A1]">
                  Check-in: {payload.assignedRoom.check_in_date} • Check-out:{" "}
                  {payload.assignedRoom.check_out_date}
                </p>
              </div>
            )}
            {payload.assignedTransports && payload.assignedTransports.length > 0 && (
              <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-2">
                <p className="text-xs uppercase tracking-wider text-[#A1A1A1] flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-white" /> Your Assigned Transport
                </p>
                {payload.assignedTransports.map((tr, idx) => (
                  <div key={idx} className="space-y-0.5">
                    <p className="font-serif text-lg text-white">
                      {tr.trip_type}: {tr.vehicle_name} ({tr.vehicle_number})
                    </p>
                    <p className="text-sm text-[#A1A1A1]">
                      {tr.pickup_location} • {tr.pickup_time}
                    </p>
                    <p className="text-xs text-white">
                      Driver: {tr.driver_name} ({tr.driver_phone})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Direct RSVP Form */}
        <div className="bg-[#111111] border border-[#2E2E2E] rounded-2xl p-5 sm:p-8">
          {submitted ? (
            <div className="text-center space-y-3 py-6">
              <CheckCircle2 className="w-12 h-12 text-white mx-auto" />
              <h2 className="font-serif text-2xl sm:text-3xl text-white">
                {rsvpStatus === "Declined" ? "Thank You for Letting Us Know" : "RSVP Confirmed!"}
              </h2>
              <p className="text-sm sm:text-base text-[#A1A1A1]">
                {rsvpStatus === "Declined"
                  ? `We will miss you at ${profile.wedding_name}.`
                  : `Recorded ${attendingCount} of ${invitedCount} invited guest${
                      invitedCount === 1 ? "" : "s"
                    } attending for ${profile.wedding_name}.`}
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-2 min-h-[42px] px-5 bg-[#171717] border border-[#333333] text-white text-sm rounded-xl hover:border-white cursor-pointer"
              >
                Update RSVP
              </button>
            </div>
          ) : (
            <form onSubmit={submitRsvp} className="space-y-5">
              <div className="space-y-1">
                <h2 className="font-serif text-2xl text-white">Confirm Your Attendance (RSVP)</h2>
                <p className="text-xs sm:text-sm text-[#A1A1A1]">
                  Please confirm how many family members will join us.
                </p>
              </div>

              {/* Attending / Declined Toggle */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleStatusSwitch("Confirmed")}
                  className={`min-h-[48px] rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                    rsvpStatus === "Confirmed"
                      ? "bg-white text-[#080808] border-white"
                      : "bg-[#171717] text-[#A1A1A1] border-[#262626] hover:text-white"
                  }`}
                >
                  Joyfully Attending
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusSwitch("Declined")}
                  className={`min-h-[48px] rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                    rsvpStatus === "Declined"
                      ? "bg-white text-[#080808] border-white"
                      : "bg-[#171717] text-[#A1A1A1] border-[#262626] hover:text-white"
                  }`}
                >
                  Unable to Attend
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A1A1A1] mb-1.5">
                    Full Name / Family Name *
                  </label>
                  <input
                    required
                    placeholder="Enter Full Name / Family Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full min-h-[46px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-sm text-white placeholder-[#737373] focus:outline-none focus:border-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A1A1A1] mb-1.5">Mobile Number</label>
                  <input
                    placeholder="Enter 10-digit Mobile Number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[46px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-sm text-white placeholder-[#737373] focus:outline-none focus:border-white"
                  />
                </div>
              </div>

              {/* TWO PLACEHOLDERS: Total Invited (Max Limit) + Total Attending (Restricted) */}
              <div className="bg-[#171717] border border-[#2A2A2A] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#A1A1A1] inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-white" />
                    Guest Count Confirmation
                  </span>
                  {isLockedInvited && (
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#262626] text-[#D4D4D4]">
                      Max {invitedCount} Allowed
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Placeholder 1: Total Invited */}
                  <div>
                    <label className="block text-xs text-[#A1A1A1] mb-1.5">
                      Total Invited (Max Allowed)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      readOnly={isLockedInvited}
                      placeholder="Total Invited (e.g. 5)"
                      value={invitedCount}
                      onChange={(e) => handleInvitedChange(e.target.value)}
                      className={`w-full min-h-[46px] rounded-xl px-4 text-sm border focus:outline-none ${
                        isLockedInvited
                          ? "bg-[#111111] border-[#262626] text-[#A1A1A1] cursor-not-allowed"
                          : "bg-[#111111] border-[#2E2E2E] text-white focus:border-white"
                      }`}
                    />
                  </div>

                  {/* Placeholder 2: Total Attending (Restricted <= Invited) */}
                  <div>
                    <label className="block text-xs text-[#A1A1A1] mb-1.5">
                      Total Attending (Coming)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={rsvpStatus === "Declined" || attendingCount <= 1}
                        onClick={() => handleAttendingChange(attendingCount - 1)}
                        aria-label="Decrease attending count"
                        className="min-h-[46px] w-[46px] shrink-0 rounded-xl bg-[#111111] border border-[#2E2E2E] text-white flex items-center justify-center disabled:opacity-40 hover:border-white cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        type="number"
                        min={rsvpStatus === "Declined" ? 0 : 1}
                        max={invitedCount}
                        disabled={rsvpStatus === "Declined"}
                        placeholder={`Total Attending (Max ${invitedCount})`}
                        value={rsvpStatus === "Declined" ? 0 : attendingCount}
                        onChange={(e) => handleAttendingChange(Number(e.target.value))}
                        className="w-full min-h-[46px] bg-[#111111] border border-[#2E2E2E] rounded-xl px-3 text-center text-base font-semibold text-white placeholder-[#737373] focus:outline-none focus:border-white disabled:opacity-40"
                      />
                      <button
                        type="button"
                        disabled={rsvpStatus === "Declined" || attendingCount >= invitedCount}
                        onClick={() => handleAttendingChange(attendingCount + 1)}
                        aria-label="Increase attending count"
                        className="min-h-[46px] w-[46px] shrink-0 rounded-xl bg-[#111111] border border-[#2E2E2E] text-white flex items-center justify-center disabled:opacity-40 hover:border-white cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {limitWarning && (
                  <p className="text-xs text-white bg-[#262626] rounded-lg px-3 py-2">
                    {limitWarning}
                  </p>
                )}
              </div>

              {rsvpStatus === "Confirmed" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-[#A1A1A1] mb-1.5">
                        Food Preference
                      </label>
                      <select
                        value={mealPreference}
                        onChange={(e) => setMealPreference(e.target.value)}
                        className="w-full min-h-[46px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-sm text-white focus:outline-none focus:border-white"
                      >
                        <option value="Pure Veg">Pure Veg</option>
                        <option value="Jain">Jain</option>
                        <option value="Veg & Non-Veg">Veg &amp; Non-Veg</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#A1A1A1] mb-1.5">Arrival Date</label>
                      <input
                        type="date"
                        value={arrivalDate}
                        onChange={(e) => setArrivalDate(e.target.value)}
                        className="w-full min-h-[46px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-sm text-white focus:outline-none focus:border-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A1A1A1] mb-1.5">Departure Date</label>
                      <input
                        type="date"
                        value={departureDate}
                        onChange={(e) => setDepartureDate(e.target.value)}
                        className="w-full min-h-[46px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-sm text-white focus:outline-none focus:border-white"
                      />
                    </div>
                  </div>
                  <input
                    placeholder="Food Allergies or Special Requests (optional)"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    className="w-full min-h-[46px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-sm text-white placeholder-[#737373] focus:outline-none focus:border-white"
                  />
                </>
              )}

              {err && (
                <p className="text-sm text-white bg-[#262626] border border-[#3F3F3F] rounded-xl px-4 py-2.5">
                  {err}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[52px] bg-white text-[#080808] font-semibold text-base rounded-xl hover:bg-[#E5E5E5] disabled:opacity-60 cursor-pointer transition-colors"
              >
                {submitting ? "Submitting..." : "Submit RSVP"}
              </button>
            </form>
          )}
        </div>

        {/* Event Schedule */}
        {events.length > 0 && (
          <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 sm:p-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl sm:text-2xl text-white">Wedding Ceremonies</h2>
              <span className="text-xs text-[#A1A1A1]">{events.length} Events</span>
            </div>
            <div className="space-y-2.5">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="bg-[#171717] border border-[#262626] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <p className="font-serif text-base sm:text-lg text-white">
                      {ev.title} {ev.hindi_title ? `(${ev.hindi_title})` : ""}
                    </p>
                    <p className="text-xs sm:text-sm text-[#A1A1A1]">
                      {ev.venue || profile.wedding_location}
                    </p>
                    {ev.dress_code && (
                      <p className="text-[11px] text-[#D4D4D4] pt-0.5">
                        Dress Code: {ev.dress_code}
                      </p>
                    )}
                  </div>
                  <div className="text-xs sm:text-sm text-white sm:text-right shrink-0">
                    <p className="font-medium">{ev.event_date}</p>
                    <p className="text-[#A1A1A1] inline-flex items-center gap-1 sm:justify-end">
                      <Clock className="w-3 h-3" />
                      {ev.start_time} – {ev.end_time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PublicInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center">
          <p className="font-serif text-xl text-[#A1A1A1]">Loading Invitation...</p>
        </div>
      }
    >
      <PublicInviteContent />
    </Suspense>
  );
}
