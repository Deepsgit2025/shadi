"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { BedDouble, Calendar, Car, CheckCircle2, FileText, MapPin } from "lucide-react";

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

function PublicInviteContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const guestToken = searchParams.get("guest") || "";
  const [payload, setPayload] = useState<PublicInvitePayload | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [rsvpStatus, setRsvpStatus] = useState<"Confirmed" | "Declined">("Confirmed");
  const [guestCount, setGuestCount] = useState(2);
  const [mealPreference, setMealPreference] = useState("Pure Veg");
  const [arrivalDate, setArrivalDate] = useState("2027-02-12");
  const [departureDate, setDepartureDate] = useState("2027-02-16");
  const [allergies, setAllergies] = useState("");
  const [submitted, setSubmitted] = useState(false);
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
          setGuestCount(data.guestDetails.guest_count || 2);
          setMealPreference(data.guestDetails.meal_preference || "Pure Veg");
          if (data.guestDetails.arrival_date) setArrivalDate(data.guestDetails.arrival_date);
          if (data.guestDetails.departure_date) setDepartureDate(data.guestDetails.departure_date);
          if (data.guestDetails.allergies) setAllergies(data.guestDetails.allergies);
        }
      })
      .catch(() => setNotFound(true));
  }, [params.slug, guestToken]);

  async function submitRsvp(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const res = await fetch(`/api/public-invite/${params.slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guest_token: guestToken,
        full_name: fullName,
        phone,
        rsvp_status: rsvpStatus,
        guest_count: guestCount,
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
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <h1 className="font-serif text-3xl">Invitation Not Found</h1>
          <p className="text-[#A1A1A1]">Please check the invitation link shared with you.</p>
        </div>
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center">
        <p className="font-serif text-xl text-[#A1A1A1]">Loading Invitation...</p>
      </div>
    );
  }

  const { invitation, profile, events } = payload;

  return (
    <div className="min-h-screen bg-[#080808] text-white py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="bg-[#111111] border border-[#2E2E2E] rounded-2xl p-8 sm:p-10 text-center space-y-5">
          <p className="text-xs uppercase tracking-[0.35em] text-[#A1A1A1]">
            ॥ श्री गणेशाय नमः ॥
          </p>
          <p className="text-xs uppercase tracking-[0.25em] text-[#A1A1A1]">
            {profile.wedding_name} • {invitation.style}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-white">
            {profile.bride_name} &amp; {profile.groom_name}
          </h1>
          <div className="flex flex-wrap justify-center gap-4 text-sm sm:text-base text-[#A1A1A1]">
            <span className="inline-flex items-center gap-1.5 text-white">
              <Calendar className="w-4 h-4" />
              {profile.wedding_date}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4" />
              {profile.wedding_location}, {profile.city}
            </span>
          </div>

          {invitation.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={invitation.image_url}
              alt={invitation.title}
              className="w-full rounded-xl border border-[#262626] mt-4"
            />
          )}

          <p className="text-base text-white whitespace-pre-line leading-relaxed pt-2">
            {invitation.message_template.replace(
              "{guest_name}",
              payload.guestDetails?.full_name || "Dear Family"
            )}
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${profile.wedding_location}, ${profile.city}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="min-h-[48px] px-5 bg-[#171717] border border-[#2E2E2E] text-white rounded-xl inline-flex items-center gap-2 hover:border-white"
            >
              <MapPin className="w-4 h-4" />
              <span>Venue Directions</span>
            </a>
            {invitation.patrika_pdf_url && (
              <a
                href={invitation.patrika_pdf_url}
                download={`${profile.wedding_name}-Patrika.pdf`}
                className="min-h-[48px] px-6 bg-white text-[#080808] font-semibold rounded-xl inline-flex items-center gap-2 hover:bg-[#E5E5E5]"
              >
                <FileText className="w-4 h-4" />
                <span>Download Wedding Patrika (PDF)</span>
              </a>
            )}
          </div>
        </div>

        {/* Authorised Room & Transport Info for Unique Guest Links */}
        {(payload.assignedRoom || (payload.assignedTransports && payload.assignedTransports.length > 0)) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {payload.assignedRoom && (
              <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-2">
                <p className="text-xs uppercase tracking-wider text-[#A1A1A1] flex items-center gap-1.5">
                  <BedDouble className="w-4 h-4" /> Your Room Allocation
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
              <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-2">
                <p className="text-xs uppercase tracking-wider text-[#A1A1A1] flex items-center gap-1.5">
                  <Car className="w-4 h-4" /> Your Assigned Transport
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

        {/* Event Schedule */}
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="font-serif text-2xl text-white">Wedding Ceremonies</h2>
          <div className="space-y-3">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="bg-[#171717] border border-[#262626] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="font-serif text-lg text-white">
                    {ev.title} {ev.hindi_title ? `(${ev.hindi_title})` : ""}
                  </p>
                  <p className="text-sm text-[#A1A1A1]">{ev.venue}</p>
                </div>
                <div className="text-sm text-white sm:text-right">
                  <p>{ev.event_date}</p>
                  <p className="text-[#A1A1A1]">
                    {ev.start_time} – {ev.end_time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Direct RSVP Form */}
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 sm:p-8">
          {submitted ? (
            <div className="text-center space-y-3 py-4">
              <CheckCircle2 className="w-10 h-10 text-white mx-auto" />
              <h2 className="font-serif text-2xl text-white">Thank You!</h2>
              <p className="text-[#A1A1A1]">
                Your RSVP has been recorded for {profile.wedding_name}.
              </p>
            </div>
          ) : (
            <form onSubmit={submitRsvp} className="space-y-4">
              <h2 className="font-serif text-2xl text-white">Confirm Your Attendance (RSVP)</h2>
              <input
                required
                placeholder="Your Full Name / Family Name *"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder="Mobile Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                />
                <select
                  value={rsvpStatus}
                  onChange={(e) =>
                    setRsvpStatus(e.target.value as "Confirmed" | "Declined")
                  }
                  className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                >
                  <option value="Confirmed">Joyfully Attending</option>
                  <option value="Declined">Unable to Attend</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={guestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                />
                <select
                  value={mealPreference}
                  onChange={(e) => setMealPreference(e.target.value)}
                  className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                >
                  <option value="Pure Veg">Pure Veg</option>
                  <option value="Jain">Jain</option>
                  <option value="Veg & Non-Veg">Veg &amp; Non-Veg</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A1A1A1] mb-1">Arrival Date</label>
                  <input
                    type="date"
                    value={arrivalDate}
                    onChange={(e) => setArrivalDate(e.target.value)}
                    className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A1A1A1] mb-1">Departure Date</label>
                  <input
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                  />
                </div>
              </div>
              <input
                placeholder="Food Allergies or Special Requests (optional)"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              />
              {err && <p className="text-sm text-white">{err}</p>}
              <button
                type="submit"
                className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] cursor-pointer"
              >
                Submit RSVP
              </button>
            </form>
          )}
        </div>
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
