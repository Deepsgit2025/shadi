"use client";

import React, { useState } from "react";
import {
  Download,
  Image as ImageIcon,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { GalleryItem, WorkspaceData } from "@/types/wedding";
import { canContribute, canManageOperations, isOwner } from "@/lib/roles";
import { ModalFrame } from "@/components/Modals";
import type { Lang } from "@/lib/i18n";

export function GallerySection({
  data,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [albumFilter, setAlbumFilter] = useState("All");
  const [addOpen, setAddOpen] = useState(false);
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);
  const [title, setTitle] = useState("");
  const [album, setAlbum] = useState("Family Portraits");
  const [imageUrl, setImageUrl] = useState("");
  const [caption, setCaption] = useState("");

  const canEdit = canContribute(data.user.role) || data.user.role === "Vendor";
  const canDelete = canManageOperations(data.user.role);

  const albums = ["All", "Roka", "Haldi", "Mehendi", "Sangeet", "Wedding", "Venue", "Family Portraits"];
  const filtered =
    albumFilter === "All"
      ? data.gallery
      : data.gallery.filter((g) => g.album === albumFilter);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageUrl(reader.result);
        if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    };
    reader.readAsDataURL(file);
  }

  async function savePhoto(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/gallery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, album, image_url: imageUrl, caption }),
    });
    if (res.ok) {
      setAddOpen(false);
      setTitle("");
      setImageUrl("");
      setCaption("");
      onToast("Photo added to family gallery.");
      onRefresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white">Family Gallery</h2>
          <p className="text-sm sm:text-base text-[#A1A1A1]">
            Curated wedding memories &amp; venue previews
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="min-h-[52px] px-5 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>Add Photo</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {albums.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAlbumFilter(a)}
              className={`min-h-[42px] px-4 rounded-xl text-sm font-medium border cursor-pointer ${
                albumFilter === a
                  ? "bg-white text-[#080808] border-white"
                  : "bg-[#111111] text-[#A1A1A1] border-[#262626] hover:text-white"
              }`}
            >
              {a}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(window.location.href);
            onToast(`Album "${albumFilter}" link copied for sharing.`);
          }}
          className="min-h-[42px] px-4 rounded-xl text-sm bg-[#171717] border border-[#2E2E2E] text-white cursor-pointer"
        >
          Share Album
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-[#111111] border border-[#262626] rounded-2xl overflow-hidden flex flex-col"
          >
            <button
              type="button"
              onClick={() => setLightbox(item)}
              className="aspect-[16/10] bg-[#171717] overflow-hidden cursor-pointer block w-full"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image_url}
                alt={item.title}
                className="w-full h-full object-cover"
              />
            </button>
            <div className="p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">
                  {item.album}
                </p>
                <h3 className="font-serif text-lg text-white">{item.title}</h3>
                {item.caption && (
                  <p className="text-sm text-[#A1A1A1] mt-1">{item.caption}</p>
                )}
              </div>
              <div className="flex items-center gap-1">
                <a
                  href={item.image_url}
                  download={`${item.title}.png`}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#A1A1A1] hover:text-white"
                  aria-label="Download photo"
                >
                  <Download className="w-4 h-4" />
                </a>
                {canDelete && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Remove "${item.title}"?`)) return;
                      const res = await fetch(`/api/gallery?id=${item.id}`, {
                        method: "DELETE",
                      });
                      if (res.ok) {
                        onToast("Photo removed.");
                        onRefresh();
                      }
                    }}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#A1A1A1] hover:text-white cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {addOpen && (
        <ModalFrame title="Add Photo to Gallery" onClose={() => setAddOpen(false)}>
          <form onSubmit={savePhoto} className="space-y-4">
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1.5">
                Upload Image File
              </label>
              <label className="min-h-[52px] bg-[#171717] border border-dashed border-[#2E2E2E] rounded-xl px-4 flex items-center justify-center gap-2 cursor-pointer hover:border-white">
                <ImageIcon className="w-5 h-5 text-[#A1A1A1]" />
                <span className="text-sm text-white">Choose photo from device</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            <input
              required
              placeholder="Photo Title *"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <select
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={album}
              onChange={(e) => setAlbum(e.target.value)}
            >
              {albums
                .filter((a) => a !== "All")
                .map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
            </select>
            <input
              required
              placeholder="Or paste Image URL"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
            <input
              placeholder="Caption (optional)"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Upload Photo
            </button>
          </form>
        </ModalFrame>
      )}

      {lightbox && (
        <ModalFrame title={lightbox.title} onClose={() => setLightbox(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightbox.image_url}
            alt={lightbox.title}
            className="w-full rounded-xl border border-[#262626]"
          />
          {lightbox.caption && (
            <p className="text-base text-[#A1A1A1]">{lightbox.caption}</p>
          )}
        </ModalFrame>
      )}
    </div>
  );
}

export function ReportsSection({
  data,
  onToast,
}: {
  data: WorkspaceData;
  onToast: (msg: string) => void;
}) {
  function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
    const csv = [
      headers.join(","),
      ...rows.map((r) =>
        r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onToast(`Downloaded ${filename}`);
  }

  const elderGuests = data.guests.filter(
    (g) => g.elder_care_needed === 1 || g.wheelchair_access === 1
  );
  const totalBudget = Number(data.profile.total_budget || 0);
  const totalSpent = data.expenses.reduce((s, e) => s + Number(e.amount), 0);
  const roomOccPct =
    data.summary.roomSummary.total_rooms > 0
      ? Math.round(
          (data.summary.roomSummary.booked_rooms / data.summary.roomSummary.total_rooms) * 100
        )
      : 0;
  const completedTasks = data.tasks.filter((t) => t.status === "Completed").length;
  const taskPct =
    data.tasks.length > 0 ? Math.round((completedTasks / data.tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white">
            Wedding Analytics &amp; Reports
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1A1]">
            Live attendance, occupancy, budget &amp; task completion with PDF/Excel export
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[52px] px-5 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-5 h-5" />
          <span>Export PDF / Print</span>
        </button>
      </div>

      {/* Analytics Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 print-only-light">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Expected Attendance</p>
          <p className="font-serif text-3xl text-white mt-1">
            {data.summary.guestSummary.confirmed_headcount} /{" "}
            {data.summary.guestSummary.total_headcount}
          </p>
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 print-only-light">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Room Occupancy</p>
          <p className="font-serif text-3xl text-white mt-1">{roomOccPct}%</p>
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 print-only-light">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Budget Remaining</p>
          <p className="font-serif text-2xl text-white mt-1">
            ₹{(totalBudget - totalSpent).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 print-only-light">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Task Completion</p>
          <p className="font-serif text-3xl text-white mt-1">{taskPct}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4 print-only-light">
          <h3 className="font-serif text-xl text-white">Guest &amp; RSVP Report</h3>
          <p className="text-sm text-[#A1A1A1]">
            {data.summary.guestSummary.total_headcount} total guests (
            {data.summary.guestSummary.confirmed_headcount} confirmed)
          </p>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                "wedding-guests.csv",
                ["Name", "Side", "Category", "Guests", "RSVP", "Meal", "Phone", "Room"],
                data.guests.map((g) => [
                  g.full_name,
                  g.side,
                  g.category,
                  g.guest_count,
                  g.rsvp_status,
                  g.meal_preference,
                  g.phone,
                  g.room_number ? `${g.hotel_name} #${g.room_number}` : "Unassigned",
                ])
              )
            }
            className="min-h-[48px] px-4 bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-2 cursor-pointer no-print"
          >
            <Download className="w-4 h-4" />
            <span>Export Guest CSV</span>
          </button>
        </div>

        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4 print-only-light">
          <h3 className="font-serif text-xl text-white">Elder Care &amp; Comfort Sheet</h3>
          <p className="text-sm text-[#A1A1A1]">
            {elderGuests.length} senior families flagged for ground-floor / wheelchair care
          </p>
          <ul className="space-y-1 text-sm text-white">
            {elderGuests.map((eg) => (
              <li key={eg.id}>
                • {eg.full_name} ({eg.room_number ? `Room ${eg.room_number}` : "Needs Room"})
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4 print-only-light">
          <h3 className="font-serif text-xl text-white">Room Allocation Sheet</h3>
          <p className="text-sm text-[#A1A1A1]">
            {data.summary.roomSummary.booked_rooms} of {data.summary.roomSummary.total_rooms} rooms booked
          </p>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                "wedding-rooms.csv",
                ["Hotel", "Room", "Type", "Floor", "Elder Accessible", "Status"],
                data.rooms.map((r) => [
                  r.hotel_name,
                  r.room_number,
                  r.room_type,
                  r.floor,
                  r.elder_accessible ? "Yes" : "No",
                  r.status,
                ])
              )
            }
            className="min-h-[48px] px-4 bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-2 cursor-pointer no-print"
          >
            <Download className="w-4 h-4" />
            <span>Export Rooms CSV</span>
          </button>
        </div>

        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4 print-only-light">
          <h3 className="font-serif text-xl text-white">Expenses &amp; Vendor Ledger</h3>
          <p className="text-sm text-[#A1A1A1]">
            {data.expenses.length} recorded transactions totaling ₹
            {data.expenses
              .reduce((s, e) => s + Number(e.amount), 0)
              .toLocaleString("en-IN")}
          </p>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                "wedding-expenses.csv",
                ["Title", "Category", "Amount", "Method", "Paid By", "Date"],
                data.expenses.map((e) => [
                  e.title,
                  e.category,
                  e.amount,
                  e.payment_method,
                  e.paid_by,
                  e.expense_date,
                ])
              )
            }
            className="min-h-[48px] px-4 bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-2 cursor-pointer no-print"
          >
            <Download className="w-4 h-4" />
            <span>Export Expenses CSV</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function SettingsSection({
  data,
  simpleMode,
  lang,
  onToggleSimpleMode,
  onChangeLang,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  simpleMode: boolean;
  lang: Lang;
  onToggleSimpleMode: (val: boolean) => void;
  onChangeLang: (val: Lang) => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [weddingName, setWeddingName] = useState(data.profile.wedding_name);
  const [brideName, setBrideName] = useState(data.profile.bride_name);
  const [groomName, setGroomName] = useState(data.profile.groom_name);
  const [brideParents, setBrideParents] = useState(data.profile.bride_parents || "");
  const [groomParents, setGroomParents] = useState(data.profile.groom_parents || "");
  const [weddingDate, setWeddingDate] = useState(data.profile.wedding_date);
  const [location, setLocation] = useState(data.profile.wedding_location);
  const [city, setCity] = useState(data.profile.city);
  const [budget, setBudget] = useState(String(data.profile.total_budget));
  const [myFullName, setMyFullName] = useState(data.user.fullName);
  const [saving, setSaving] = useState(false);

  const canEdit = canManageOperations(data.user.role);
  const owner = isOwner(data.user.role);

  async function saveMyProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: myFullName }),
    });
    if (res.ok) {
      onToast("Your profile name updated.");
      onRefresh();
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wedding_name: weddingName,
        bride_name: brideName,
        groom_name: groomName,
        bride_parents: brideParents,
        groom_parents: groomParents,
        wedding_date: weddingDate,
        wedding_location: location,
        city,
        total_budget: Number(budget),
      }),
    });
    setSaving(false);
    if (res.ok) {
      onToast("Wedding details updated.");
      onRefresh();
    }
  }

  async function handleDemoAction(action: "clear_demo" | "restore_demo") {
    if (
      action === "clear_demo" &&
      !window.confirm(
        "Remove all demo records? Your own added guests, rooms, and events will be kept."
      )
    ) {
      return;
    }
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const out = await res.json();
    if (res.ok) {
      onToast(out.message);
      onRefresh();
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="font-serif text-2xl sm:text-3xl text-white">Settings</h2>
        <p className="text-sm sm:text-base text-[#A1A1A1]">
          Accessibility preferences, wedding profile, and demo data controls
        </p>
      </div>

      {/* Cross-Device Database Sync Status */}
      <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-2">
        <h3 className="font-serif text-xl text-white">Cloud Database Sync</h3>
        <p className="text-sm text-[#A1A1A1]">
          Storage Mode:{" "}
          <strong className="text-white">
            {data.dbMode === "d1"
              ? "Cloudflare D1 (Synced across all phones & devices)"
              : data.dbMode === "sqlite"
              ? "Local SQLite (Single server)"
              : "Temporary Memory (Bind Cloudflare D1 as 'DB' for cross-phone sync)"}
          </strong>
        </p>
      </div>

      {/* Accessibility & Language */}
      <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4">
        <h3 className="font-serif text-xl text-white">Senior-Friendly Preferences</h3>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-base font-medium text-white">Simple Mode for Elders</p>
            <p className="text-sm text-[#A1A1A1]">
              Larger text, large buttons, hides complex financial tables
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleSimpleMode(!simpleMode)}
            className={`min-h-[48px] px-5 rounded-xl font-semibold cursor-pointer ${
              simpleMode
                ? "bg-white text-[#080808]"
                : "bg-[#171717] text-white border border-[#2E2E2E]"
            }`}
          >
            {simpleMode ? "Simple Mode: ON" : "Simple Mode: OFF"}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#262626]">
          <div>
            <p className="text-base font-medium text-white">Display Language</p>
            <p className="text-sm text-[#A1A1A1]">
              Switch between English and Simple Hindi (हिंदी)
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onChangeLang("en")}
              className={`min-h-[48px] px-5 rounded-xl font-medium cursor-pointer ${
                lang === "en"
                  ? "bg-white text-[#080808]"
                  : "bg-[#171717] text-white border border-[#2E2E2E]"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang("hi")}
              className={`min-h-[48px] px-5 rounded-xl font-medium cursor-pointer ${
                lang === "hi"
                  ? "bg-white text-[#080808]"
                  : "bg-[#171717] text-white border border-[#2E2E2E]"
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>
      </div>

      {/* Your Personal Profile */}
      <form
        onSubmit={saveMyProfile}
        className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4"
      >
        <h3 className="font-serif text-xl text-white">Your Profile</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            required
            className="flex-1 min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
            value={myFullName}
            onChange={(e) => setMyFullName(e.target.value)}
            placeholder="Your Full Name"
          />
          <button
            type="submit"
            className="min-h-[48px] px-6 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] cursor-pointer"
          >
            Update Name
          </button>
        </div>
      </form>

      {/* Wedding Profile */}
      {canEdit && (
        <form
          onSubmit={saveProfile}
          className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4"
        >
          <h3 className="font-serif text-xl text-white">Wedding Profile</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1">Wedding Name</label>
              <input
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={weddingName}
                onChange={(e) => setWeddingName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1">Wedding Date</label>
              <input
                type="date"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={weddingDate}
                onChange={(e) => setWeddingDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1">Bride Name</label>
              <input
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={brideName}
                onChange={(e) => setBrideName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1">Groom Name</label>
              <input
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={groomName}
                onChange={(e) => setGroomName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1">
                Bride&apos;s Parents (Add Later)
              </label>
              <input
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                placeholder="Father & Mother names"
                value={brideParents}
                onChange={(e) => setBrideParents(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1">
                Groom&apos;s Parents
              </label>
              <input
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                placeholder="Father & Mother names"
                value={groomParents}
                onChange={(e) => setGroomParents(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1">Venue / Location</label>
              <input
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1">City</label>
              <input
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1">Total Budget (₹)</label>
              <input
                type="number"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[52px] px-6 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] cursor-pointer"
          >
            {saving ? "Saving..." : "Save Wedding Profile"}
          </button>
        </form>
      )}

      {/* Demo Data vs Live User Data */}
      {owner && (
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 space-y-4">
          <h3 className="font-serif text-xl text-white">
            Demo Data vs. Live Family Data
          </h3>
          <p className="text-sm text-[#A1A1A1]">
            Currently storing{" "}
            <strong className="text-white">{data.demoCounts.demo_records}</strong> demo
            sample records and{" "}
            <strong className="text-white">{data.demoCounts.live_records}</strong>{" "}
            family-created live records.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleDemoAction("clear_demo")}
              className="min-h-[48px] px-5 bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear Demo Data &amp; Start Fresh</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemoAction("restore_demo")}
              className="min-h-[48px] px-5 bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Restore Demo Data</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
