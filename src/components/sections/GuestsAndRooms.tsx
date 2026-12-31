"use client";

import React, { useState } from "react";
import {
  BedDouble,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  Upload,
  UserCheck,
  Users,
} from "lucide-react";
import type { Guest, WorkspaceData } from "@/types/wedding";
import { canContribute, canManageOperations } from "@/lib/roles";
import { ModalFrame } from "@/components/Modals";

export function GuestsSection({
  data,
  simpleMode,
  onAddGuest,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  simpleMode: boolean;
  onAddGuest: () => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [sideFilter, setSideFilter] = useState("All");
  const [groupFilter, setGroupFilter] = useState("All");
  const [expandedGuestId, setExpandedGuestId] = useState<number | null>(null);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [familyOpen, setFamilyOpen] = useState(false);
  const [familyGroupName, setFamilyGroupName] = useState("");
  const [familySide, setFamilySide] = useState<"Bride" | "Groom" | "Both">("Bride");
  const [familyNamesText, setFamilyNamesText] = useState("");

  const canEdit = canContribute(data.user.role);
  const canDelete = canManageOperations(data.user.role);

  const filtered = data.guests.filter((g) => {
    const q = search.toLowerCase();
    const matchesSearch =
      g.full_name.toLowerCase().includes(q) ||
      g.family_group.toLowerCase().includes(q) ||
      g.side.toLowerCase().includes(q) ||
      g.category.toLowerCase().includes(q) ||
      g.phone.includes(search);
    const matchesSide = sideFilter === "All" || g.side === sideFilter;
    const matchesGroup =
      groupFilter === "All" ||
      (groupFilter === "FamilyOnly"
        ? g.family_group !== "Friends" && g.category !== "Friend"
        : g.family_group === groupFilter || g.category === groupFilter);
    return matchesSearch && matchesSide && matchesGroup;
  });

  async function updateGuestField(guest: Guest, patch: Partial<Guest>, msg: string) {
    const res = await fetch("/api/guests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: guest.id, ...patch }),
    });
    if (res.ok) {
      onToast(msg);
      onRefresh();
    }
  }

  async function deleteGuest(guest: Guest) {
    if (!window.confirm(`Remove ${guest.full_name} from the guest list?`)) return;
    const res = await fetch(`/api/guests?id=${guest.id}`, { method: "DELETE" });
    if (res.ok) {
      onToast(`${guest.full_name} removed.`);
      onRefresh();
    }
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      onToast("CSV file appears empty.");
      return;
    }
    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const parsed = lines.slice(1).map((line) => {
      const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
      const getCol = (key: string) => {
        const idx = headers.findIndex((h) => h.includes(key));
        return idx >= 0 ? cols[idx] || "" : "";
      };
      return {
        full_name: getCol("name") || cols[0],
        phone: getCol("phone") || getCol("mobile"),
        side: getCol("side") || "Bride",
        category: getCol("category") || "Family",
        guest_count: Number(getCol("count") || getCol("people") || 1),
        city: getCol("city"),
        meal_preference: getCol("meal") || getCol("food") || "Pure Veg",
        rsvp_status: getCol("rsvp") || "Pending",
      };
    });

    const res = await fetch("/api/guests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "batch_import", guests: parsed }),
    });
    const out = await res.json();
    if (res.ok) {
      setImportOpen(false);
      onToast(
        `Imported ${out.imported} guests (${out.skippedDuplicates} duplicates skipped).`
      );
      onRefresh();
    }
  }

  async function submitFamilyBatch(e: React.FormEvent) {
    e.preventDefault();
    const names = familyNamesText
      .split(/\r?\n/)
      .map((n) => n.trim())
      .filter(Boolean);
    if (names.length === 0) return;

    const res = await fetch("/api/guests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "batch_import",
        guests: names.map((full_name) => ({
          full_name,
          family_group: familyGroupName,
          side: familySide,
          category: "Family",
          guest_count: 1,
        })),
      }),
    });
    const out = await res.json();
    if (res.ok) {
      setFamilyOpen(false);
      setFamilyNamesText("");
      onToast(`Added ${out.imported} family members.`);
      onRefresh();
    }
  }

  async function saveEditGuest(e: React.FormEvent) {
    e.preventDefault();
    if (!editingGuest) return;
    const res = await fetch("/api/guests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingGuest),
    });
    if (res.ok) {
      setEditingGuest(null);
      onToast("Guest details updated.");
      onRefresh();
    }
  }

  return (
    <div className="space-y-3">
      {/* Compact Single-Line Header + Add Guest */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="font-serif text-xl sm:text-2xl text-white truncate">Guests</h2>
          <span className="text-xs sm:text-sm text-[#A1A1A1] shrink-0">
            ({data.summary.guestSummary.total_headcount})
          </span>
        </div>
        {canEdit && (
          <div className="flex items-center gap-1.5 shrink-0">
            {!simpleMode && (
              <>
                <button
                  type="button"
                  onClick={() => setFamilyOpen(true)}
                  className="min-h-[40px] px-2.5 bg-[#171717] text-white border border-[#2E2E2E] rounded-xl hover:bg-[#222222] inline-flex items-center gap-1 text-xs cursor-pointer"
                  title="Add Family Group"
                >
                  <Users className="w-4 h-4" />
                  <span className="hidden sm:inline">Family</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className="min-h-[40px] px-2.5 bg-[#171717] text-white border border-[#2E2E2E] rounded-xl hover:bg-[#222222] inline-flex items-center gap-1 text-xs cursor-pointer"
                  title="Import CSV"
                >
                  <Upload className="w-4 h-4" />
                  <span className="hidden sm:inline">CSV</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onAddGuest}
              className="min-h-[40px] px-3.5 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-1.5 text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Guest</span>
            </button>
          </div>
        )}
      </div>

      {/* Search Bar + Separate Filter Dropdowns */}
      <div className="space-y-2">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-[#A1A1A1] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guest by name or phone..."
            className="w-full min-h-[42px] bg-[#111111] border border-[#262626] rounded-xl pl-9 pr-3 text-sm text-white placeholder-[#737373] focus:outline-none focus:border-white"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Filter by side"
            value={sideFilter}
            onChange={(e) => setSideFilter(e.target.value)}
            className="w-full min-h-[42px] bg-[#111111] border border-[#262626] rounded-xl px-3 text-xs sm:text-sm text-white focus:outline-none focus:border-white"
          >
            <option value="All">All Sides</option>
            <option value="Bride">Bride (Shubhangi)</option>
            <option value="Groom">Groom (Archit)</option>
            <option value="Both">Both Sides</option>
          </select>
          <select
            aria-label="Filter by family or friends"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="w-full min-h-[42px] bg-[#111111] border border-[#262626] rounded-xl px-3 text-xs sm:text-sm text-white focus:outline-none focus:border-white"
          >
            <option value="All">Filter: All (Family &amp; Friends)</option>
            <option value="FamilyOnly">Family (All Pariwar)</option>
            <option value="Friends">Friends</option>
            <option value="Mama Pariwar">Mama Pariwar</option>
            <option value="Bua Pariwar">Bua Pariwar</option>
            <option value="Chacha Pariwar">Chacha Pariwar</option>
            <option value="Tau Pariwar">Tau Pariwar</option>
            <option value="Mausi Pariwar">Mausi Pariwar</option>
            <option value="Nana-Nani Pariwar">Nana-Nani Pariwar</option>
            <option value="Dada-Dadi Pariwar">Dada-Dadi Pariwar</option>
            <option value="Jija-Didi Pariwar">Jija-Didi Pariwar</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      {/* Compact 1-Line Expandable Guest Rows (Phone-First) */}
      {filtered.length === 0 ? (
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm text-[#A1A1A1]">No guests added yet.</p>
          {canEdit && (
            <button
              type="button"
              onClick={onAddGuest}
              className="min-h-[44px] px-4 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Guest</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-1.5">
          {filtered.map((guest) => {
            const cleanPhone = guest.phone.replace(/[^0-9+]/g, "");
            const isExpanded = expandedGuestId === guest.id;
            return (
              <div
                key={guest.id}
                className="bg-[#111111] border border-[#262626] rounded-xl overflow-hidden"
              >
                {/* Single-line compact row */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedGuestId(isExpanded ? null : guest.id)
                  }
                  className="w-full min-h-[46px] px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#171717] transition-colors cursor-pointer"
                >
                  <span className="font-medium text-sm sm:text-base text-white truncate flex-1 min-w-0">
                    {guest.full_name}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                        guest.rsvp_status === "Confirmed"
                          ? "bg-white text-[#080808] border-white"
                          : "bg-[#171717] text-[#A1A1A1] border-[#2E2E2E]"
                      }`}
                    >
                      {guest.guest_count} • {guest.rsvp_status}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[#A1A1A1]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#A1A1A1]" />
                    )}
                  </div>
                </button>

                {/* Expanded details on tap */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-[#262626] space-y-3 bg-[#141414]">
                    <p className="text-sm text-[#A1A1A1]">
                      {guest.side} Side{guest.family_group ? ` • ${guest.family_group}` : ""} • {guest.guest_count} Guests
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {guest.elder_care_needed === 1 && (
                        <span className="text-xs px-2.5 py-1 rounded-lg bg-[#171717] border border-white/40 text-white">
                          Elder Care
                        </span>
                      )}
                      {guest.room_number && (
                        <span className="text-xs px-2.5 py-1 rounded-lg bg-[#171717] border border-[#262626] text-white">
                          {guest.hotel_name} #{guest.room_number}
                        </span>
                      )}
                    </div>

                    {(guest.special_requirements || guest.notes) && (
                      <p className="text-sm text-[#A1A1A1]">
                        {guest.special_requirements || guest.notes}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#262626]">
                      <div className="flex flex-wrap items-center gap-2">
                        {cleanPhone && (
                          <>
                            <a
                              href={`tel:${cleanPhone}`}
                              className="min-h-[42px] px-3 bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-1.5"
                            >
                              <Phone className="w-4 h-4" />
                              <span>Call</span>
                            </a>
                            <a
                              href={`https://wa.me/${cleanPhone.replace("+", "")}`}
                              target="_blank"
                              rel="noreferrer"
                              className="min-h-[42px] px-3 bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-4 h-4" />
                              <span>WhatsApp</span>
                            </a>
                          </>
                        )}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() =>
                              updateGuestField(
                                guest,
                                { attended: guest.attended ? 0 : 1 },
                                guest.attended
                                  ? `${guest.full_name} unmarked`
                                  : `${guest.full_name} checked in`
                              )
                            }
                            className={`min-h-[42px] px-3 rounded-xl text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                              guest.attended
                                ? "bg-white text-[#080808]"
                                : "bg-[#171717] text-white border border-[#2E2E2E]"
                            }`}
                          >
                            <Check className="w-4 h-4" />
                            <span>{guest.attended ? "Checked In" : "Check In"}</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => setEditingGuest(guest)}
                            className="min-h-[42px] px-3 text-sm text-[#A1A1A1] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                            <span>Edit</span>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => deleteGuest(guest)}
                            className="min-h-[42px] px-3 text-sm text-[#A1A1A1] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                            aria-label="Remove guest"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Guest Modal (Only Name, Total Guests, Phone, Side, Pariwar) */}
      {editingGuest && (
        <ModalFrame title={`Edit ${editingGuest.full_name}`} onClose={() => setEditingGuest(null)}>
          <form onSubmit={saveEditGuest} className="space-y-4">
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1">Guest / Family Name</label>
              <input
                required
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={editingGuest.full_name}
                onChange={(e) => setEditingGuest({ ...editingGuest, full_name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-[#A1A1A1] mb-1">Total Guests</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingGuest({
                        ...editingGuest,
                        guest_count: Math.max(1, editingGuest.guest_count - 1),
                      })
                    }
                    className="min-h-[48px] min-w-[44px] bg-[#171717] border border-[#2E2E2E] rounded-xl text-lg text-white"
                  >
                    -
                  </button>
                  <span className="flex-1 text-center text-lg font-semibold text-white">
                    {editingGuest.guest_count}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingGuest({
                        ...editingGuest,
                        guest_count: editingGuest.guest_count + 1,
                      })
                    }
                    className="min-h-[48px] min-w-[44px] bg-[#171717] border border-[#2E2E2E] rounded-xl text-lg text-white"
                  >
                    +
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm text-[#A1A1A1] mb-1">Phone Number</label>
                <input
                  type="tel"
                  placeholder="+91 98..."
                  className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                  value={editingGuest.phone || ""}
                  onChange={(e) => setEditingGuest({ ...editingGuest, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-[#A1A1A1] mb-1">From Which Side</label>
                <select
                  className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                  value={editingGuest.side}
                  onChange={(e) =>
                    setEditingGuest({
                      ...editingGuest,
                      side: e.target.value as Guest["side"],
                    })
                  }
                >
                  <option value="Bride">Bride Side (Shubhangi)</option>
                  <option value="Groom">Groom Side (Archit)</option>
                  <option value="Both">Both Sides</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-[#A1A1A1] mb-1">Pariwar / Family</label>
                <select
                  className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                  value={editingGuest.family_group || ""}
                  onChange={(e) =>
                    setEditingGuest({ ...editingGuest, family_group: e.target.value })
                  }
                >
                  <option value="">Select Pariwar</option>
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
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] cursor-pointer"
            >
              Save Changes
            </button>
          </form>
        </ModalFrame>
      )}

      {/* Batch Family Add Modal */}
      {familyOpen && (
        <ModalFrame title="Add Multiple Family Members" onClose={() => setFamilyOpen(false)}>
          <form onSubmit={submitFamilyBatch} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Family Name (e.g. Sharma Family)"
                value={familyGroupName}
                onChange={(e) => setFamilyGroupName(e.target.value)}
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              />
              <select
                value={familySide}
                onChange={(e) => setFamilySide(e.target.value as "Bride" | "Groom" | "Both")}
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              >
                <option value="Bride">Bride Side</option>
                <option value="Groom">Groom Side</option>
                <option value="Both">Both</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-[#A1A1A1] mb-1.5">
                Enter one guest name per line:
              </label>
              <textarea
                rows={5}
                required
                placeholder={"Anil Sharma\nSunita Sharma\nRohan Sharma"}
                value={familyNamesText}
                onChange={(e) => setFamilyNamesText(e.target.value)}
                className="w-full bg-[#171717] border border-[#2E2E2E] rounded-xl p-4 text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Add Family Members
            </button>
          </form>
        </ModalFrame>
      )}

      {/* CSV Import Modal */}
      {importOpen && (
        <ModalFrame title="Import Guests from Excel / CSV" onClose={() => setImportOpen(false)}>
          <div className="space-y-4">
            <p className="text-sm text-[#A1A1A1]">
              Upload a <code>.csv</code> file with columns:{" "}
              <code>name, phone, side, category, count, city, meal, rsvp</code>.
              Duplicates are automatically detected and skipped.
            </p>
            <label className="min-h-[56px] bg-[#171717] border border-dashed border-[#2E2E2E] rounded-xl px-4 flex items-center justify-center gap-2 cursor-pointer hover:border-white">
              <Upload className="w-5 h-5" />
              <span>Choose CSV File</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                className="hidden"
              />
            </label>
          </div>
        </ModalFrame>
      )}
    </div>
  );
}

export function RoomsSection({
  data,
  onAssignRoom,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  onAssignRoom: (roomId?: number) => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [expandedRoomId, setExpandedRoomId] = useState<number | null>(null);
  const [moveGuest, setMoveGuest] = useState<Guest | null>(null);
  const [targetRoomId, setTargetRoomId] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [hotelName, setHotelName] = useState("Taj Lake Palace");
  const [roomNumber, setRoomNumber] = useState("");
  const [roomType, setRoomType] = useState("Deluxe");
  const [floor, setFloor] = useState("Ground Floor");
  const [bedsCount, setBedsCount] = useState(2);
  const [elderAccessible, setElderAccessible] = useState(true);
  const [capacity, setCapacity] = useState(2);
  const [paymentStatus, setPaymentStatus] = useState("Pending");

  const canEdit = canContribute(data.user.role);
  const canDelete = canManageOperations(data.user.role);

  const availableRooms = data.rooms.filter((r) => r.status === "Available").length;
  const occupiedRooms = data.rooms.filter((r) => r.status === "Occupied").length;
  const reservedRooms = data.rooms.filter((r) => r.status === "Reserved").length;

  const hotels = Array.from(new Set(data.rooms.map((r) => r.hotel_name)));

  async function handleAddRoom(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hotel_name: hotelName,
        room_number: roomNumber,
        room_type: roomType,
        floor,
        beds_count: bedsCount,
        elder_accessible: elderAccessible,
        capacity,
        payment_status: paymentStatus,
      }),
    });
    const out = await res.json();
    if (res.ok) {
      setAddOpen(false);
      setRoomNumber("");
      onToast("Room added to inventory.");
      onRefresh();
    } else {
      onToast(out.error || "Could not add room.");
    }
  }

  async function handleMoveGuest(e: React.FormEvent) {
    e.preventDefault();
    if (!moveGuest || !targetRoomId) return;
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "move",
        guest_id: moveGuest.id,
        room_id: Number(targetRoomId),
        force: true,
      }),
    });
    if (res.ok) {
      setMoveGuest(null);
      onToast(`${moveGuest.full_name} moved to new room.`);
      onRefresh();
    }
  }

  return (
    <div className="space-y-2.5">
      {/* Single-Line Toolbar: Filter Dropdown + Assign Room + Add Room */}
      <div className="flex items-center gap-2">
        <select
          aria-label="Filter rooms"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="flex-1 min-w-0 min-h-[42px] bg-[#111111] border border-[#262626] rounded-xl px-3 text-xs sm:text-sm text-white"
        >
          <option value="All">All Rooms ({data.rooms.length})</option>
          <option value="Available">Vacant ({availableRooms})</option>
          <option value="Reserved">Reserved ({reservedRooms})</option>
          <option value="Occupied">Occupied ({occupiedRooms})</option>
        </select>
        {canEdit && (
          <>
            <button
              type="button"
              onClick={() => onAssignRoom()}
              className="min-h-[42px] px-3 bg-[#171717] text-white border border-[#2E2E2E] rounded-xl hover:bg-[#222222] inline-flex items-center gap-1 text-xs sm:text-sm shrink-0 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>Assign Room</span>
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="min-h-[42px] px-3 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-1 text-xs sm:text-sm shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Room</span>
            </button>
          </>
        )}
      </div>

      {data.rooms.length === 0 ? (
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm text-[#A1A1A1]">No rooms added yet.</p>
          {canEdit && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="min-h-[44px] px-4 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Room</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-1.5">
          {hotels.map((hotel) => {
            const hotelRooms = data.rooms.filter(
              (r) =>
                r.hotel_name === hotel &&
                (statusFilter === "All" || r.status === statusFilter)
            );
            if (hotelRooms.length === 0) return null;
            return (
              <div key={hotel} className="space-y-1.5">
                <p className="text-xs uppercase tracking-wider text-[#A1A1A1] pt-1 px-1">
                  {hotel}
                </p>
                {hotelRooms.map((room) => {
                  const occupants = data.guests.filter((g) => g.room_id === room.id);
                  const totalPax = occupants.reduce((s, o) => s + o.guest_count, 0);
                  const overbooked = totalPax > room.capacity;
                  const isExpanded = expandedRoomId === room.id;
                  return (
                    <div
                      key={room.id}
                      className={`bg-[#111111] border rounded-xl overflow-hidden ${
                        overbooked ? "border-white" : "border-[#262626]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedRoomId(isExpanded ? null : room.id)}
                        className="w-full min-h-[46px] px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#171717] transition-colors cursor-pointer"
                      >
                        <span className="font-medium text-sm sm:text-base text-white truncate flex-1 min-w-0 flex items-center gap-2">
                          <BedDouble className="w-4 h-4 text-[#A1A1A1] shrink-0" />
                          <span>Room {room.room_number}</span>
                          {occupants.length > 0 && (
                            <span className="text-xs text-[#A1A1A1] truncate">
                              • {occupants.map((o) => o.full_name).join(", ")} ({totalPax}/{room.capacity})
                            </span>
                          )}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                              room.status === "Available"
                                ? "bg-white text-[#080808] border-white"
                                : "bg-[#171717] text-[#A1A1A1] border-[#2E2E2E]"
                            }`}
                          >
                            {room.status}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-[#A1A1A1]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#A1A1A1]" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-2 border-t border-[#262626] space-y-2.5 bg-[#141414]">
                          <p className="text-xs sm:text-sm text-[#A1A1A1]">
                            {room.room_type} • {room.beds_count} Beds • Max {room.capacity} • {room.floor}
                          </p>
                          <p className="text-xs text-[#A1A1A1]">
                            {room.check_in_date} → {room.check_out_date} • Payment:{" "}
                            <span className="text-white">{room.payment_status}</span>
                          </p>

                          {overbooked && (
                            <p className="text-xs px-2.5 py-1 rounded-lg bg-white text-[#080808] font-semibold">
                              Double-Booking Alert: {totalPax}/{room.capacity} guests
                            </p>
                          )}

                          {occupants.length > 0 && (
                            <div className="pt-2 border-t border-[#262626] space-y-1">
                              {occupants.map((occ) => (
                                <div
                                  key={occ.id}
                                  className="flex items-center justify-between text-sm text-white"
                                >
                                  <span>
                                    {occ.full_name} ({occ.guest_count})
                                  </span>
                                  {canEdit && (
                                    <div className="flex items-center gap-3 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setMoveGuest(occ);
                                          setTargetRoomId(
                                            data.rooms.find((r) => r.id !== room.id)?.id?.toString() ||
                                              ""
                                          );
                                        }}
                                        className="text-xs text-[#A1A1A1] hover:text-white underline cursor-pointer"
                                      >
                                        Move
                                      </button>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          const res = await fetch("/api/rooms", {
                                            method: "POST",
                                            headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({
                                              action: "unassign",
                                              guest_id: occ.id,
                                            }),
                                          });
                                          if (res.ok) {
                                            onToast(`${occ.full_name} removed from room.`);
                                            onRefresh();
                                          }
                                        }}
                                        className="text-xs text-[#A1A1A1] hover:text-white underline cursor-pointer"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#262626]">
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => onAssignRoom(room.id)}
                                className="min-h-[40px] px-3.5 bg-[#171717] hover:bg-[#222222] border border-[#2E2E2E] rounded-xl text-xs sm:text-sm text-white cursor-pointer"
                              >
                                Assign Guest
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!window.confirm(`Remove Room ${room.room_number}?`)) return;
                                  const res = await fetch(`/api/rooms?id=${room.id}`, {
                                    method: "DELETE",
                                  });
                                  if (res.ok) {
                                    onToast("Room removed.");
                                    onRefresh();
                                  }
                                }}
                                className="min-h-[40px] px-3 text-xs sm:text-sm text-[#A1A1A1] hover:text-white cursor-pointer"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {moveGuest && (
        <ModalFrame title={`Move ${moveGuest.full_name}`} onClose={() => setMoveGuest(null)}>
          <form onSubmit={handleMoveGuest} className="space-y-4">
            <select
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={targetRoomId}
              onChange={(e) => setTargetRoomId(e.target.value)}
              required
            >
              {data.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.hotel_name} — Room {r.room_number} ({r.status}, Max {r.capacity})
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Confirm Room Transfer
            </button>
          </form>
        </ModalFrame>
      )}

      {addOpen && (
        <ModalFrame title="Add Hotel Room" onClose={() => setAddOpen(false)}>
          <form onSubmit={handleAddRoom} className="space-y-4">
            <input
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              placeholder="Hotel Name *"
              value={hotelName}
              onChange={(e) => setHotelName(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                placeholder="Room Number *"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                required
              />
              <select
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
              >
                <option value="Suite">Suite</option>
                <option value="Deluxe">Deluxe</option>
                <option value="Family Room">Family Room</option>
                <option value="Standard">Standard</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
              >
                <option value="Ground Floor">Ground Floor</option>
                <option value="First Floor">First Floor</option>
                <option value="Second Floor">Second Floor</option>
              </select>
              <input
                type="number"
                min={1}
                placeholder="Beds"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                value={bedsCount}
                onChange={(e) => setBedsCount(Number(e.target.value))}
              />
              <input
                type="number"
                min={1}
                placeholder="Max Pax"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-white"
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
              />
            </div>
            <select
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
            >
              <option value="Pending">Payment Pending</option>
              <option value="Advance Paid">Advance Paid</option>
              <option value="Paid">Fully Paid</option>
            </select>
            <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={elderAccessible}
                onChange={(e) => setElderAccessible(e.target.checked)}
                className="w-5 h-5 accent-white"
              />
              <span className="text-base text-white">Elder-Accessible / Lift Nearby</span>
            </label>
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Save Room
            </button>
          </form>
        </ModalFrame>
      )}
    </div>
  );
}
