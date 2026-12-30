"use client";

import React, { useState } from "react";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, User } from "lucide-react";

interface LoginViewProps {
  onSuccess: () => void;
}

const DEMO_ACCOUNTS = [
  { label: "Wedding Owner (Rajesh Mehta)", username: "owner", pass: "Wedding@2027" },
  { label: "Family Admin (Vikram Kapoor)", username: "admin", pass: "Family@2027" },
  { label: "Elder Simple Mode (Dadaji • हिंदी)", username: "dada", pass: "Elder@2027" },
  { label: "Guest View (Dr. Sharma)", username: "guest", pass: "Guest@2027" },
  { label: "Vendor View (Royal Marigold)", username: "vendor", pass: "Vendor@2027" },
];

export default function LoginView({ onSuccess }: LoginViewProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Forgot password state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetUsername, setResetUsername] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
      } else {
        onSuccess();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLookupQuestion(e: React.FormEvent) {
    e.preventDefault();
    setResetError("");
    setResetMessage("");
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "lookup", username: resetUsername }),
    });
    const data = await res.json();
    if (!res.ok) {
      setResetError(data.error || "Account not found.");
    } else {
      setSecurityQuestion(data.securityQuestion);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setResetError("");
    setResetMessage("");
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reset",
        username: resetUsername,
        securityAnswer,
        newPassword,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setResetError(data.error || "Reset failed.");
    } else {
      setResetMessage(data.message);
      setSecurityQuestion("");
      setSecurityAnswer("");
      setNewPassword("");
    }
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Luxury Brand Header */}
        <div className="text-center mb-8">
          <p className="text-xs uppercase tracking-[0.35em] text-[#A1A1A1] mb-3">
            Family Wedding Operations
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
            VIVAH
          </h1>
          <p className="text-base text-[#A1A1A1] mt-2">
            Private Family &amp; Coordinator Portal
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-[#111111] border border-[#262626] rounded-2xl p-6 sm:p-8 shadow-2xl">
          {!forgotOpen ? (
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-base font-medium text-white mb-2"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="w-5 h-5 text-[#A1A1A1] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username (e.g. owner)"
                    required
                    autoComplete="username"
                    className="w-full min-h-[52px] bg-[#171717] border border-[#2E2E2E] rounded-xl pl-12 pr-4 text-base text-white placeholder-[#737373] focus:outline-none focus:border-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-base font-medium text-white mb-2"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-5 h-5 text-[#A1A1A1] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className="w-full min-h-[52px] bg-[#171717] border border-[#2E2E2E] rounded-xl pl-12 pr-24 text-base text-white placeholder-[#737373] focus:outline-none focus:border-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-2 rounded-lg text-sm font-medium text-[#A1A1A1] hover:text-white hover:bg-[#262626] flex items-center gap-1.5"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <>
                        <EyeOff className="w-4 h-4" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" />
                        <span>Show</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="flex items-center gap-3 cursor-pointer select-none min-h-[44px]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-5 h-5 accent-white rounded cursor-pointer"
                  />
                  <span className="text-sm sm:text-base text-[#A1A1A1]">
                    Keep me signed in
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen(true);
                    setError("");
                  }}
                  className="text-sm sm:text-base text-white underline underline-offset-4 hover:text-[#A1A1A1] min-h-[44px] px-2"
                >
                  Forgot password?
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="bg-[#1A1A1A] border border-white/40 text-white px-4 py-3 rounded-xl text-sm sm:text-base"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[56px] bg-white text-[#080808] font-semibold text-lg rounded-xl hover:bg-[#E5E5E5] active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl text-white flex items-center gap-2">
                  <KeyRound className="w-5 h-5" />
                  Reset Password
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen(false);
                    setSecurityQuestion("");
                    setResetError("");
                    setResetMessage("");
                  }}
                  className="text-sm text-[#A1A1A1] hover:text-white underline min-h-[44px] px-2"
                >
                  Back to Sign In
                </button>
              </div>

              {!securityQuestion ? (
                <form onSubmit={handleLookupQuestion} className="space-y-4">
                  <p className="text-sm text-[#A1A1A1]">
                    Enter your username to answer your family security question.
                  </p>
                  <input
                    type="text"
                    value={resetUsername}
                    onChange={(e) => setResetUsername(e.target.value)}
                    placeholder="Username (e.g. owner, admin, dada)"
                    required
                    className="w-full min-h-[52px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-base text-white placeholder-[#737373] focus:outline-none focus:border-white"
                  />
                  {resetError && (
                    <p className="text-sm text-white bg-[#171717] border border-white/40 rounded-xl p-3">
                      {resetError}
                    </p>
                  )}
                  {resetMessage && (
                    <p className="text-sm text-white bg-[#171717] border border-white rounded-xl p-3">
                      {resetMessage}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full min-h-[52px] bg-white text-[#080808] font-semibold text-base rounded-xl hover:bg-[#E5E5E5]"
                  >
                    Continue
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div className="bg-[#171717] border border-[#2E2E2E] rounded-xl p-4">
                    <p className="text-xs uppercase tracking-wider text-[#A1A1A1]">
                      Security Question
                    </p>
                    <p className="text-base text-white mt-1">{securityQuestion}</p>
                    <p className="text-xs text-[#737373] mt-1">
                      Demo hint: udaipur
                    </p>
                  </div>
                  <input
                    type="text"
                    value={securityAnswer}
                    onChange={(e) => setSecurityAnswer(e.target.value)}
                    placeholder="Your answer"
                    required
                    className="w-full min-h-[52px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-base text-white placeholder-[#737373] focus:outline-none focus:border-white"
                  />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6 characters)"
                    required
                    minLength={6}
                    className="w-full min-h-[52px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-base text-white placeholder-[#737373] focus:outline-none focus:border-white"
                  />
                  {resetError && (
                    <p className="text-sm text-white bg-[#171717] border border-white/40 rounded-xl p-3">
                      {resetError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full min-h-[52px] bg-white text-[#080808] font-semibold text-base rounded-xl hover:bg-[#E5E5E5]"
                  >
                    Update Password
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Demo Role Quick Fill */}
          <div className="mt-7 pt-6 border-t border-[#262626]">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#A1A1A1] mb-3">
              <ShieldCheck className="w-4 h-4" />
              <span>Demo Family Accounts (1-Click Fill)</span>
            </div>
            <select
              aria-label="Choose a demo role to fill credentials"
              defaultValue=""
              onChange={(e) => {
                const chosen = DEMO_ACCOUNTS.find((a) => a.username === e.target.value);
                if (chosen) {
                  setUsername(chosen.username);
                  setPassword(chosen.pass);
                  setForgotOpen(false);
                  setError("");
                }
              }}
              className="w-full min-h-[48px] bg-[#171717] border border-[#2E2E2E] rounded-xl px-4 text-sm sm:text-base text-white focus:outline-none focus:border-white cursor-pointer"
            >
              <option value="" disabled>
                Select a role to test...
              </option>
              {DEMO_ACCOUNTS.map((acc) => (
                <option key={acc.username} value={acc.username}>
                  {acc.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
