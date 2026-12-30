"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function JoinForm() {
  const params = useSearchParams();
  const router = useRouter();
  const initialCode = params.get("code") || "";

  const [code, setCode] = useState(initialCode);
  const [inviteInfo, setInviteInfo] = useState<{
    wedding_name: string;
    role: string;
    relation: string;
  } | null>(null);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [simpleMode, setSimpleMode] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (initialCode) {
      fetch(`/api/family-invites?code=${encodeURIComponent(initialCode)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d) => setInviteInfo(d.invite))
        .catch(() => setErr("Invite code is invalid or already used."));
    }
  }, [initialCode]);

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const res = await fetch(`/api/family-invites?code=${encodeURIComponent(code)}`);
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Invalid invite code.");
    } else {
      setInviteInfo(data.invite);
    }
  }

  async function completeJoin(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const res = await fetch("/api/family-invites", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        full_name: fullName,
        username,
        password,
        phone,
        simple_mode_default: simpleMode,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not join.");
    } else {
      router.push("/");
    }
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#111111] border border-[#262626] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-[#A1A1A1]">VIVAH</p>
          <h1 className="font-serif text-3xl text-white mt-1">Join Family Portal</h1>
        </div>

        {!inviteInfo ? (
          <form onSubmit={verifyCode} className="space-y-4">
            <input
              required
              placeholder="Enter Family Invite Code (e.g. VIVAH-A1B2C3)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full min-h-[52px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
            />
            {err && <p className="text-sm text-white">{err}</p>}
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Verify Invite Code
            </button>
          </form>
        ) : (
          <form onSubmit={completeJoin} className="space-y-4">
            <div className="bg-[#171717] border border-[#262626] rounded-xl p-4">
              <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">
                Invited To
              </p>
              <p className="font-serif text-xl text-white">{inviteInfo.wedding_name}</p>
              <p className="text-sm text-[#A1A1A1]">
                Role: {inviteInfo.role} {inviteInfo.relation ? `• ${inviteInfo.relation}` : ""}
              </p>
            </div>
            <input
              required
              placeholder="Your Full Name *"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
            />
            <input
              required
              placeholder="Choose Username *"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
            />
            <input
              required
              type="password"
              minLength={6}
              placeholder="Create Password (min 6 chars) *"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
            />
            <input
              placeholder="Mobile Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-white"
            />
            <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={simpleMode}
                onChange={(e) => setSimpleMode(e.target.checked)}
                className="w-5 h-5 accent-white"
              />
              <span className="text-sm text-white">Enable Senior Simple Mode</span>
            </label>
            {err && <p className="text-sm text-white">{err}</p>}
            <button
              type="submit"
              className="w-full min-h-[52px] bg-white text-[#080808] font-semibold rounded-xl hover:bg-[#E5E5E5]"
            >
              Join Wedding Workspace
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center">
          Loading...
        </div>
      }
    >
      <JoinForm />
    </Suspense>
  );
}
