import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { cookies } from "next/headers";

export type UserRole =
  | "Wedding Owner"
  | "Family Administrator"
  | "Family Member"
  | "Guest"
  | "Vendor";

export interface SessionUser {
  id: number;
  weddingId: number;
  username: string;
  fullName: string;
  role: UserRole;
  simpleModeDefault: boolean;
  preferredLang: "en" | "hi";
}

interface SessionPayload extends SessionUser {
  exp: number;
}

const SESSION_COOKIE = "shadi_session";

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  const primaryDir = path.join(process.cwd(), "data");
  const dataDir = process.env.NETLIFY ? path.join(os.tmpdir(), "shadi-data") : primaryDir;
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const secretPath = path.join(dataDir, ".auth_secret");
    if (fs.existsSync(secretPath)) {
      return fs.readFileSync(secretPath, "utf8").trim();
    }
    const generated = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    return generated;
  } catch {
    return "vivah-shadi-setu-default-hmac-secret-2027";
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function signSessionToken(user: SessionUser, rememberMe: boolean): string {
  const ttlSeconds = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
  const payload: SessionPayload = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      id: payload.id,
      weddingId: payload.weddingId || 1,
      username: payload.username,
      fullName: payload.fullName,
      role: payload.role,
      simpleModeDefault: Boolean(payload.simpleModeDefault),
      preferredLang: payload.preferredLang === "hi" ? "hi" : "en",
    };
  } catch {
    return null;
  }
}

export async function getCurrentSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export async function setSessionCookie(user: SessionUser, rememberMe: boolean, isHttps = false) {
  const cookieStore = await cookies();
  const token = signSessionToken(user, rememberMe);
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export function canManageOperations(role: UserRole): boolean {
  return role === "Wedding Owner" || role === "Family Administrator";
}

export function canContribute(role: UserRole): boolean {
  return (
    role === "Wedding Owner" ||
    role === "Family Administrator" ||
    role === "Family Member"
  );
}

export function isOwner(role: UserRole): boolean {
  return role === "Wedding Owner";
}
