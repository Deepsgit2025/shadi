"use client";

import React, { useState } from "react";
import {
  Bell,
  CheckCircle2,
  Circle,
  Copy,
  Link2,
  Megaphone,
  Phone,
  Plus,
  Shield,
  Trash2,
} from "lucide-react";
import type { TaskItem, Vendor, WorkspaceData } from "@/types/wedding";
import { canContribute, canManageOperations, canViewFinances, isOwner } from "@/lib/roles";
import { ModalFrame } from "@/components/Modals";

const VENDOR_CATEGORIES = [
  "All",
  "Caterers",
  "Decorators",
  "Photographers",
  "Videographers",
  "Makeup artists",
  "DJs",
  "Mehendi artists",
  "Pandits",
  "Transport providers",
  "Hotels",
  "Lighting and sound",
  "Invitation printers",
];

const BUDGET_CATEGORIES = [
  "Venue",
  "Food",
  "Decoration",
  "Clothing",
  "Jewellery",
  "Photography",
  "Accommodation",
  "Transportation",
  "Gifts",
  "Miscellaneous",
];

export function VendorsSection({
  data,
  onAddVendor,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  onAddVendor: () => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [compareMode, setCompareMode] = useState(false);
  const canEdit = canContribute(data.user.role);
  const canDelete = canManageOperations(data.user.role);
  const showFinances = canViewFinances(data.user.role);

  const filtered = data.vendors.filter(
    (v) => categoryFilter === "All" || v.category === categoryFilter
  );

  const pendingVendors = data.vendors.filter(
    (v) => Number(v.contract_amount) - Number(v.amount_paid) > 0
  );

  async function markPaid(v: Vendor) {
    const res = await fetch("/api/vendors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: v.id,
        amount_paid: v.contract_amount,
        status: "Fully Paid",
      }),
    });
    if (res.ok) {
      onToast(`${v.name} marked Fully Paid.`);
      onRefresh();
    }
  }

  async function removeVendor(v: Vendor) {
    if (!window.confirm(`Remove vendor ${v.name}?`)) return;
    const res = await fetch(`/api/vendors?id=${v.id}`, { method: "DELETE" });
    if (res.ok) {
      onToast(`${v.name} removed.`);
      onRefresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white">Vendors</h2>
          <p className="text-sm sm:text-base text-[#A1A1A1]">
            {data.vendors.length} trusted wedding partners
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {showFinances && (
            <button
              type="button"
              onClick={() => setCompareMode((v) => !v)}
              className="min-h-[48px] px-4 bg-[#171717] text-white border border-[#2E2E2E] rounded-xl hover:bg-[#222222] text-sm cursor-pointer"
            >
              {compareMode ? "Card View" : "Vendor Comparison"}
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={onAddVendor}
              className="min-h-[48px] px-5 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <span>Add Vendor</span>
            </button>
          )}
        </div>
      </div>

      {/* Payment Reminders */}
      {showFinances && pendingVendors.length > 0 && (
        <div className="bg-[#111111] border border-white/30 rounded-2xl p-4 flex items-start gap-3">
          <Bell className="w-5 h-5 text-white shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-white">Vendor Payment Reminders</p>
            <p className="text-[#A1A1A1]">
              {pendingVendors.length} vendor(s) have remaining balances totaling ₹
              {pendingVendors
                .reduce(
                  (s, v) => s + Math.max(0, Number(v.contract_amount) - Number(v.amount_paid)),
                  0
                )
                .toLocaleString("en-IN")}
              .
            </p>
          </div>
        </div>
      )}

      {/* Category Filter */}
      <select
        aria-label="Filter vendor category"
        value={categoryFilter}
        onChange={(e) => setCategoryFilter(e.target.value)}
        className="w-full sm:w-72 min-h-[48px] bg-[#111111] border border-[#262626] rounded-xl px-4 text-base text-white"
      >
        {VENDOR_CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c === "All" ? "All 12 Vendor Categories" : c}
          </option>
        ))}
      </select>

      {compareMode && showFinances ? (
        <>
          <div className="md:hidden space-y-3">
            {filtered.map((v) => {
              const bal = Math.max(0, Number(v.contract_amount) - Number(v.amount_paid));
              return (
                <div
                  key={v.id}
                  className="bg-[#111111] border border-[#262626] rounded-2xl p-4 space-y-2 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{v.name}</span>
                    <span className="text-xs text-[#A1A1A1]">{v.status}</span>
                  </div>
                  <p className="text-xs text-[#A1A1A1]">{v.category}</p>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#262626] text-xs">
                    <div>
                      <span className="text-[#A1A1A1]">Quoted: </span>
                      <span className="text-white">
                        ₹{Number(v.quoted_price || v.contract_amount).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A1A1A1]">Final: </span>
                      <span className="text-white">
                        ₹{Number(v.contract_amount).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A1A1A1]">Paid: </span>
                      <span className="text-white">
                        ₹{Number(v.amount_paid).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A1A1A1]">Due: </span>
                      <span className="text-white font-semibold">
                        ₹{bal.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="hidden md:block bg-[#111111] border border-[#262626] rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#262626] text-[#A1A1A1]">
                <tr>
                  <th className="p-4">Vendor</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Quoted</th>
                  <th className="p-4">Final Price</th>
                  <th className="p-4">Advance Paid</th>
                  <th className="p-4">Remaining</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262626]">
                {filtered.map((v) => {
                  const bal = Math.max(0, Number(v.contract_amount) - Number(v.amount_paid));
                  return (
                    <tr key={v.id}>
                      <td className="p-4 font-medium text-white">{v.name}</td>
                      <td className="p-4 text-[#A1A1A1]">{v.category}</td>
                      <td className="p-4 text-[#A1A1A1]">
                        ₹{Number(v.quoted_price || v.contract_amount).toLocaleString("en-IN")}
                      </td>
                      <td className="p-4 text-white">
                        ₹{Number(v.contract_amount).toLocaleString("en-IN")}
                      </td>
                      <td className="p-4 text-white">
                        ₹{Number(v.amount_paid).toLocaleString("en-IN")}
                      </td>
                      <td className="p-4 font-semibold text-white">
                        ₹{bal.toLocaleString("en-IN")}
                      </td>
                      <td className="p-4 text-[#A1A1A1]">{v.status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((v) => {
            const balance = Math.max(0, Number(v.contract_amount) - Number(v.amount_paid));
            return (
              <div
                key={v.id}
                className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">
                      {v.category} • {v.assigned_event}
                    </p>
                    <h3 className="font-serif text-xl text-white mt-0.5">{v.name}</h3>
                    <p className="text-sm text-[#A1A1A1]">
                      Contact: {v.contact_person || "—"}
                      {v.booking_date ? ` • Booked: ${v.booking_date}` : ""}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs border border-[#2E2E2E] bg-[#171717] text-white shrink-0">
                    {v.status}
                  </span>
                </div>

                {showFinances && (
                  <div className="grid grid-cols-3 gap-2 bg-[#171717] border border-[#262626] rounded-xl p-3 text-sm">
                    <div>
                      <p className="text-xs text-[#A1A1A1]">Final (Quoted)</p>
                      <p className="text-white font-medium">
                        ₹{Number(v.contract_amount).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A1A1A1]">Paid</p>
                      <p className="text-white font-medium">
                        ₹{Number(v.amount_paid).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A1A1A1]">Remaining</p>
                      <p className="text-white font-semibold">
                        ₹{balance.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                )}

                {v.contract_notes && (
                  <p className="text-xs text-[#A1A1A1]">Contract: {v.contract_notes}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-2">
                    {v.phone && (
                      <a
                        href={`tel:${v.phone}`}
                        className="min-h-[42px] px-3 bg-[#171717] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-1.5"
                      >
                        <Phone className="w-4 h-4" />
                        <span>Call</span>
                      </a>
                    )}
                    {canEdit && showFinances && v.status !== "Fully Paid" && (
                      <button
                        type="button"
                        onClick={() => markPaid(v)}
                        className="min-h-[42px] px-3 bg-white text-[#080808] rounded-xl text-sm font-medium cursor-pointer"
                      >
                        Mark Fully Paid
                      </button>
                    )}
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => removeVendor(v)}
                      className="min-h-[42px] px-3 text-sm text-[#A1A1A1] hover:text-white cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ExpensesSection({
  data,
  onAddExpense,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  onAddExpense: () => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const totalBudget = Number(data.profile.total_budget || 0);
  const totalSpent = data.expenses.reduce((s, e) => s + Number(e.amount), 0);
  const advancePaid = data.expenses
    .filter((e) => e.payment_status === "Advance")
    .reduce((s, e) => s + Number(e.amount), 0);
  const pendingExpenses = data.expenses
    .filter((e) => e.payment_status === "Pending")
    .reduce((s, e) => s + Number(e.amount), 0);
  const vendorPending = data.vendors.reduce(
    (s, v) => s + Math.max(0, Number(v.contract_amount) - Number(v.amount_paid)),
    0
  );
  const totalPending = pendingExpenses + vendorPending;
  const remaining = totalBudget - totalSpent;

  const canEdit = canContribute(data.user.role);
  const canDelete = canManageOperations(data.user.role);

  async function removeExpense(id: number, title: string) {
    if (!window.confirm(`Remove expense "${title}"?`)) return;
    const res = await fetch(`/api/expenses?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      onToast("Expense removed.");
      onRefresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white">
            Expenses &amp; Budget
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1A1]">
            Estimated vs. Actual costs across 10 wedding categories
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={onAddExpense}
            className="min-h-[52px] px-5 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>Add Expense</span>
          </button>
        )}
      </div>

      {/* Top Financial Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Total Budget</p>
          <p className="font-serif text-2xl text-white mt-2">
            ₹{totalBudget.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Total Spent</p>
          <p className="font-serif text-2xl text-white mt-2">
            ₹{totalSpent.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-[#A1A1A1] mt-1">
            ₹{advancePaid.toLocaleString("en-IN")} in advances
          </p>
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Remaining Budget</p>
          <p className="font-serif text-2xl text-white mt-2">
            ₹{remaining.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">Pending Payments</p>
          <p className="font-serif text-2xl text-white mt-2">
            ₹{totalPending.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-[#A1A1A1] mt-1">Includes vendor balances</p>
        </div>
      </div>

      {/* Category-Wise Breakdown */}
      <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-3">
        <h3 className="font-serif text-xl text-white">Category-Wise Breakdown</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {BUDGET_CATEGORIES.map((cat) => {
            const est =
              data.budgetCategories.find((b) => b.category === cat)?.estimated_amount || 0;
            const actual = data.expenses
              .filter((e) => e.category === cat)
              .reduce((s, e) => s + Number(e.amount), 0);
            return (
              <div
                key={cat}
                className="bg-[#171717] border border-[#262626] rounded-xl p-3 space-y-1"
              >
                <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">{cat}</p>
                <p className="text-base font-semibold text-white">
                  ₹{actual.toLocaleString("en-IN")}
                </p>
                <p className="text-xs text-[#737373]">
                  Est: ₹{Number(est).toLocaleString("en-IN")}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Expense Ledger */}
      <div className="space-y-3">
        {data.expenses.map((exp) => (
          <div
            key={exp.id}
            className="bg-[#111111] border border-[#262626] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <p className="text-base font-medium text-white">{exp.title}</p>
              <p className="text-sm text-[#A1A1A1]">
                {exp.category} • {exp.payment_status} • {exp.payment_method} • Paid by{" "}
                {exp.paid_by} • {exp.expense_date}
              </p>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-4">
              <p className="text-lg font-semibold text-white">
                ₹{Number(exp.amount).toLocaleString("en-IN")}
              </p>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => removeExpense(exp.id, exp.title)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#A1A1A1] hover:text-white cursor-pointer"
                  aria-label="Delete expense"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FamilySection({
  data,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [annOpen, setAnnOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Family Member");
  const [relation, setRelation] = useState("");
  const [phone, setPhone] = useState("");
  const [simpleDefault, setSimpleDefault] = useState(false);

  const [inviteRole, setInviteRole] = useState("Family Member");
  const [inviteRelation, setInviteRelation] = useState("");

  const [annTitle, setAnnTitle] = useState("");
  const [annMessage, setAnnMessage] = useState("");
  const [annPriority, setAnnPriority] = useState<"Normal" | "Urgent">("Normal");

  const canAdd = canManageOperations(data.user.role);
  const canPost = canContribute(data.user.role);
  const owner = isOwner(data.user.role);

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/family", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: fullName,
        username,
        password,
        role,
        relation,
        phone,
        simple_mode_default: simpleDefault,
      }),
    });
    const out = await res.json();
    if (res.ok) {
      setAddOpen(false);
      setFullName("");
      setUsername("");
      setPassword("");
      onToast(`${fullName} added to family directory.`);
      onRefresh();
    } else {
      onToast(out.error || "Could not add member.");
    }
  }

  async function createInvite(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/family-invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: inviteRole, relation: inviteRelation }),
    });
    const out = await res.json();
    if (res.ok) {
      setInviteOpen(false);
      setInviteRelation("");
      const link = `${window.location.origin}/join?code=${out.code}`;
      await navigator.clipboard.writeText(link);
      onToast(`Invite code ${out.code} created & link copied!`);
      onRefresh();
    }
  }

  async function postAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: annTitle, message: annMessage, priority: annPriority }),
    });
    if (res.ok) {
      setAnnOpen(false);
      setAnnTitle("");
      setAnnMessage("");
      onToast("Announcement shared with family.");
      onRefresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white">
            Family Coordination &amp; Updates
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1A1]">
            Announcements, secure invite links, and family role permissions
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canPost && (
            <button
              type="button"
              onClick={() => setAnnOpen(true)}
              className="min-h-[48px] px-4 bg-[#171717] text-white border border-[#2E2E2E] rounded-xl hover:bg-[#222222] inline-flex items-center gap-2 cursor-pointer"
            >
              <Megaphone className="w-4 h-4" />
              <span>Post Update</span>
            </button>
          )}
          {canAdd && (
            <>
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="min-h-[48px] px-4 bg-[#171717] text-white border border-[#2E2E2E] rounded-xl hover:bg-[#222222] inline-flex items-center gap-2 cursor-pointer"
              >
                <Link2 className="w-4 h-4" />
                <span>Invite Link</span>
              </button>
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="min-h-[48px] px-4 bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-5 h-5" />
                <span>Add Member</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Family Announcements */}
      {data.announcements.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-serif text-xl text-white">Family Announcements</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.announcements.map((a) => (
              <div
                key={a.id}
                className={`bg-[#111111] border rounded-2xl p-5 space-y-1.5 ${
                  a.priority === "Urgent" ? "border-white/50" : "border-[#262626]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-serif text-lg text-white">{a.title}</p>
                  {a.priority === "Urgent" && (
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-white text-[#080808] font-semibold">
                      Urgent
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#A1A1A1]">{a.message}</p>
                <p className="text-xs text-[#737373]">Posted by {a.author_name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Invite Codes */}
      {canAdd && data.familyInvites.length > 0 && (
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-5 space-y-3">
          <h3 className="font-serif text-lg text-white">Pending Family Invite Links</h3>
          <div className="flex flex-wrap gap-2">
            {data.familyInvites.map((inv) => (
              <button
                key={inv.id}
                type="button"
                onClick={async () => {
                  const link = `${window.location.origin}/join?code=${inv.code}`;
                  await navigator.clipboard.writeText(link);
                  onToast(`Copied join link for ${inv.code}`);
                }}
                className="min-h-[42px] px-3 bg-[#171717] border border-[#2E2E2E] rounded-xl text-xs text-white inline-flex items-center gap-2 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>
                  {inv.code} ({inv.role}) {inv.used_by ? `• Joined: ${inv.used_by}` : "• Copy Link"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Family Directory */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.family.map((m) => (
          <div
            key={m.id}
            className="bg-[#111111] border border-[#262626] rounded-2xl p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-serif text-xl text-white">{m.full_name}</h3>
                  <p className="text-sm text-[#A1A1A1]">
                    {m.relation || m.side} • @{m.username}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs border border-[#2E2E2E] bg-[#171717] text-white inline-flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" />
                  {m.role}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#262626]">
              {m.phone ? (
                <a
                  href={`tel:${m.phone}`}
                  className="min-h-[44px] px-4 bg-[#171717] border border-[#2E2E2E] rounded-xl text-sm text-white inline-flex items-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  <span>{m.phone}</span>
                </a>
              ) : (
                <span className="text-sm text-[#737373]">No phone listed</span>
              )}
              {owner && m.id !== data.user.id && (
                <select
                  aria-label={`Role for ${m.full_name}`}
                  value={m.role}
                  onChange={async (e) => {
                    const res = await fetch("/api/family", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: m.id, role: e.target.value }),
                    });
                    if (res.ok) {
                      onToast(`Role updated for ${m.full_name}.`);
                      onRefresh();
                    }
                  }}
                  className="min-h-[44px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-sm text-white"
                >
                  <option value="Wedding Owner">Wedding Owner</option>
                  <option value="Family Administrator">Family Administrator</option>
                  <option value="Family Member">Family Member</option>
                  <option value="Guest">Guest</option>
                  <option value="Vendor">Vendor</option>
                </select>
              )}
            </div>
          </div>
        ))}
      </div>

      {inviteOpen && (
        <ModalFrame title="Create Secure Family Invite" onClose={() => setInviteOpen(false)}>
          <form onSubmit={createInvite} className="space-y-4">
            <select
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
            >
              <option value="Family Administrator">Family Administrator</option>
              <option value="Family Member">Family Member</option>
              <option value="Guest">Guest</option>
            </select>
            <input
              placeholder="Relation (e.g. Mama Ji, Cousin)"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={inviteRelation}
              onChange={(e) => setInviteRelation(e.target.value)}
            />
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Generate &amp; Copy Join Link
            </button>
          </form>
        </ModalFrame>
      )}

      {annOpen && (
        <ModalFrame title="Post Family Announcement" onClose={() => setAnnOpen(false)}>
          <form onSubmit={postAnnouncement} className="space-y-4">
            <input
              required
              placeholder="Announcement Title *"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
            />
            <select
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={annPriority}
              onChange={(e) => setAnnPriority(e.target.value as "Normal" | "Urgent")}
            >
              <option value="Normal">Normal Update</option>
              <option value="Urgent">Urgent</option>
            </select>
            <textarea
              rows={4}
              required
              placeholder="Message for the family..."
              className="w-full bg-[#171717] border border-[#2E2E2E] rounded-xl p-4 text-white"
              value={annMessage}
              onChange={(e) => setAnnMessage(e.target.value)}
            />
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Share Update
            </button>
          </form>
        </ModalFrame>
      )}

      {addOpen && (
        <ModalFrame title="Add Family Account" onClose={() => setAddOpen(false)}>
          <form onSubmit={addMember} className="space-y-4">
            <input
              required
              placeholder="Full Name *"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Username *"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <input
                required
                type="password"
                minLength={6}
                placeholder="Password (min 6) *"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="Family Administrator">Family Administrator</option>
                <option value="Family Member">Family Member</option>
                <option value="Guest">Guest</option>
                <option value="Vendor">Vendor</option>
              </select>
              <input
                placeholder="Relation (e.g. Chacha Ji)"
                className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
              />
            </div>
            <input
              placeholder="Phone Number"
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={simpleDefault}
                onChange={(e) => setSimpleDefault(e.target.checked)}
                className="w-5 h-5 accent-white"
              />
              <span className="text-base text-white">
                Start in Senior Simple Mode by default
              </span>
            </label>
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Create Account
            </button>
          </form>
        </ModalFrame>
      )}
    </div>
  );
}

export function TasksSection({
  data,
  onRefresh,
  onToast,
}: {
  data: WorkspaceData;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [assignedTo, setAssignedTo] = useState(data.user.fullName);
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<"High" | "Medium" | "Low">("Medium");
  const [statusFilter, setStatusFilter] = useState("All");
  const canEdit = canContribute(data.user.role);

  const todayStr = new Date().toISOString().slice(0, 10);

  const tasksWithOverdue = data.tasks.map((t) => ({
    ...t,
    effectiveStatus:
      t.status !== "Completed" && t.due_date && t.due_date < todayStr ? "Overdue" : t.status,
  }));

  const filtered = tasksWithOverdue.filter(
    (t) => statusFilter === "All" || t.effectiveStatus === statusFilter
  );

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, assigned_to: assignedTo, due_date: dueDate, priority }),
    });
    if (res.ok) {
      setTitle("");
      onToast("Task added.");
      onRefresh();
    }
  }

  async function updateTaskStatus(task: TaskItem, nextStatus: TaskItem["status"]) {
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: task.id, status: nextStatus }),
    });
    if (res.ok) {
      onToast(`Task marked ${nextStatus}.`);
      onRefresh();
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl sm:text-3xl text-white">
          Wedding Checklist &amp; Tasks
        </h2>
        <p className="text-sm sm:text-base text-[#A1A1A1]">
          Track Pending, In Progress, Completed, and Overdue responsibilities
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {["All", "Pending", "In Progress", "Completed", "Overdue"].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`min-h-[42px] px-4 rounded-xl text-sm border cursor-pointer ${
              statusFilter === s
                ? "bg-white text-[#080808] border-white font-semibold"
                : "bg-[#111111] text-[#A1A1A1] border-[#262626]"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {canEdit && (
        <form
          onSubmit={addTask}
          className="bg-[#111111] border border-[#262626] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-5 gap-3"
        >
          <input
            placeholder="Add a responsibility..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="sm:col-span-2 min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-base text-white"
          />
          <select
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            className="min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-base text-white"
          >
            {data.family.map((f) => (
              <option key={f.id} value={f.full_name}>
                {f.full_name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-base text-white"
          />
          <button
            type="submit"
            onClick={() => setPriority("Medium")}
            className="min-h-[48px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5] cursor-pointer"
          >
            Add Task
          </button>
        </form>
      )}

      <div className="space-y-3">
        {filtered.map((task) => {
          const done = task.effectiveStatus === "Completed";
          return (
            <div
              key={task.id}
              className="bg-[#111111] border border-[#262626] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => updateTaskStatus(task, done ? "Pending" : "Completed")}
                className="flex items-start gap-3 text-left cursor-pointer"
              >
                {done ? (
                  <CheckCircle2 className="w-6 h-6 text-white shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-6 h-6 text-[#A1A1A1] shrink-0 mt-0.5" />
                )}
                <div>
                  <p
                    className={`text-base font-medium ${
                      done ? "line-through text-[#737373]" : "text-white"
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-sm text-[#A1A1A1]">
                    {task.event_title} • Assigned to {task.assigned_to}
                    {task.due_date ? ` • Due ${task.due_date}` : ""}
                  </p>
                </div>
              </button>
              <select
                aria-label={`Status for ${task.title}`}
                value={task.effectiveStatus}
                onChange={(e) =>
                  updateTaskStatus(task, e.target.value as TaskItem["status"])
                }
                className="min-h-[42px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-3 text-xs text-white shrink-0"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
