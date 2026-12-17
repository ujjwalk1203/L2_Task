/**
 * Local Authentication & User Store
 * ---------------------------------
 * Manages local user accounts in `.local-uploads/users-index.json`,
 * password hashing (`scrypt`), signed session tokens (HMAC-SHA256),
 * and two-step password reset codes for non-admin accounts.
 */
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { getStorageRoot } from "./storage-root.js";

const SESSION_COOKIE_NAME = "cra_dms_session";
const USERS_FILE = getStorageRoot("users-index.json");

// Temporary in-memory map storing 6-digit password reset codes (valid for 15 minutes)
const resetCodes = /* @__PURE__ */ new Map();

// Hash a plain password with a random 16-byte salt using Node scrypt
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}
// Compare a typed password against a stored "salt:hash" string safely
function verifyPassword(password, storedHash) {
  if (!storedHash.includes(":")) {
    return storedHash === password;
  }
  const [salt, expectedHex] = storedHash.split(":", 2);
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(expectedHex, "hex");
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}
// Build default starter accounts (Admin, Ooredoo, Reviewer, Ashghal) on first run
function buildSeedUsers() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    {
      username: "admin",
      passwordHash: hashPassword("Admin@1234"),
      user: {
        id: "00000000-0000-0000-0000-000000000001",
        email: "admin@cra.gov.qa",
        displayName: "CRA System Admin",
        displayNameAr: "\u0645\u0633\u0624\u0648\u0644 \u0646\u0638\u0627\u0645 \u0627\u0644\u0647\u064A\u0626\u0629",
        role: "cra_admin",
        organizationId: "org-cra",
        organizationName: "Communications Regulatory Authority (CRA)",
        permissions: ["gis:view", "drawings:manage", "employees:manage"],
        avatarInitials: "CA",
        lastLoginAt: now
      }
    },
    {
      username: "ooredoo",
      passwordHash: hashPassword("Ooredoo@1234"),
      user: {
        id: "00000000-0000-0000-0000-000000000002",
        email: "engineer@ooredoo.qa",
        displayName: "Ooredoo GIS Engineer",
        displayNameAr: "\u0645\u0647\u0646\u062F\u0633 \u0646\u0638\u0645 \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0627\u0644\u062C\u063A\u0631\u0627\u0641\u064A\u0629 - \u0623\u0648\u0631\u064A\u062F\u0648",
        role: "operator_admin",
        organizationId: "org-ooredoo",
        organizationName: "Ooredoo Qatar",
        operatorCode: "O",
        permissions: ["gis:view", "drawings:manage"],
        avatarInitials: "OG",
        lastLoginAt: now
      }
    },
    {
      username: "reviewer",
      passwordHash: hashPassword("Reviewer@1234"),
      user: {
        id: "00000000-0000-0000-0000-000000000003",
        email: "reviewer@cra.gov.qa",
        displayName: "CRA GIS Reviewer",
        displayNameAr: "\u0645\u0631\u0627\u062C\u0639 \u0646\u0638\u0645 \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0627\u0644\u062C\u063A\u0631\u0627\u0641\u064A\u0629",
        role: "cra_reviewer",
        organizationId: "org-cra",
        organizationName: "Communications Regulatory Authority (CRA)",
        permissions: ["gis:view", "drawings:manage"],
        avatarInitials: "CR",
        lastLoginAt: now
      }
    },
    {
      username: "ashghal",
      passwordHash: hashPassword("Ashghal@1234"),
      user: {
        id: "00000000-0000-0000-0000-000000000004",
        email: "consultant@ashghal.gov.qa",
        displayName: "Ashghal CAD Consultant",
        displayNameAr: "\u0627\u0633\u062A\u0634\u0627\u0631\u064A \u0623\u0634\u063A\u0627\u0644",
        role: "ashghal_consultant",
        organizationId: "org-ashghal",
        organizationName: "Public Works Authority (Ashghal)",
        permissions: ["gis:view", "drawings:manage"],
        avatarInitials: "AC",
        lastLoginAt: now
      }
    }
  ];
}
async function loadUsers() {
  try {
    const raw = await fs.readFile(USERS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
  }
  const seeded = buildSeedUsers();
  await saveUsers(seeded);
  return seeded;
}
async function saveUsers(users) {
  await fs.mkdir(path.dirname(USERS_FILE), { recursive: true });
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
}
function getLocalSecret() {
  return process.env.DMS_JWT_SECRET || "cra-dms-local-dev-secret-key-2026-qnd95";
}
function signPayload(payloadB64) {
  return crypto.createHmac("sha256", getLocalSecret()).update(payloadB64).digest("base64url");
}
// Create a signed session token valid for 7 days
function createLocalToken(user, ttlSeconds = 7 * 24 * 3600) {
  const payload = {
    sub: user.id,
    exp: Math.floor(Date.now() / 1e3) + ttlSeconds
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}
// Verify a session token's signature and expiration, then return the user
async function verifyLocalToken(token) {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sig] = token.split(".", 2);
  if (!payloadB64 || !sig) return null;
  const expected = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (!parsed.sub || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1e3)) {
      return null;
    }
    const users = await loadUsers();
    const found = users.find((u) => u.user.id === parsed.sub);
    return found ? { ...found.user, lastLoginAt: (/* @__PURE__ */ new Date()).toISOString() } : null;
  } catch {
    return null;
  }
}
// Look up a user by username or email and check their password
async function findLocalUser(identifier, password) {
  const normalized = identifier.trim().toLowerCase();
  const users = await loadUsers();
  const record = users.find(
    (entry) => entry.username.toLowerCase() === normalized || entry.user.email.toLowerCase() === normalized
  );
  if (!record || !verifyPassword(password, record.passwordHash)) return null;
  return { ...record.user, lastLoginAt: (/* @__PURE__ */ new Date()).toISOString() };
}
// Register a new portal user account (checking for duplicate username/email)
async function registerLocalUser(input) {
  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const users = await loadUsers();
  if (users.some((u) => u.username.toLowerCase() === username)) {
    throw Object.assign(new Error("This username is already taken."), { status: 409 });
  }
  if (users.some((u) => u.user.email.toLowerCase() === email)) {
    throw Object.assign(new Error("An account with this email already exists."), { status: 409 });
  }
  const parts = fullName.split(/\s+/).filter(Boolean);
  const initials = parts.length >= 2 ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase() : fullName.slice(0, 2).toUpperCase() || "US";
  const newUser = {
    id: crypto.randomUUID(),
    email,
    displayName: fullName,
    role: "operator_user",
    organizationId: "org-external",
    organizationName: input.organizationName?.trim() || "Registered Portal User",
    permissions: ["gis:view", "drawings:manage"],
    avatarInitials: initials,
    lastLoginAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  users.push({
    username,
    passwordHash: hashPassword(input.password),
    user: newUser
  });
  await saveUsers(users);
  return newUser;
}
// Generate a 6-digit password reset code (blocked for cra_admin accounts)
async function requestUserPasswordReset(identifier) {
  const normalized = identifier.trim().toLowerCase();
  const users = await loadUsers();
  const record = users.find(
    (entry) => entry.username.toLowerCase() === normalized || entry.user.email.toLowerCase() === normalized
  );
  if (!record) {
    throw Object.assign(new Error("No user account found with that username or email."), {
      status: 404
    });
  }
  if (record.user.role === "cra_admin") {
    throw Object.assign(
      new Error("Administrator password reset is restricted. Contact CRA IT Administration."),
      { status: 403 }
    );
  }
  const code = String(crypto.randomInt(1e5, 999999));
  resetCodes.set(record.username.toLowerCase(), {
    username: record.username,
    code,
    expiresAt: Date.now() + 15 * 60 * 1e3
  });
  return {
    username: record.username,
    email: record.user.email,
    resetCode: code
  };
}
// Validate the reset code and update the user's password hash
async function resetUserPassword(input) {
  const normalized = input.identifier.trim().toLowerCase();
  const users = await loadUsers();
  const idx = users.findIndex(
    (entry) => entry.username.toLowerCase() === normalized || entry.user.email.toLowerCase() === normalized
  );
  if (idx < 0) {
    throw Object.assign(new Error("Account not found."), { status: 404 });
  }
  if (users[idx].user.role === "cra_admin") {
    throw Object.assign(
      new Error("Administrator password reset is restricted. Contact CRA IT Administration."),
      { status: 403 }
    );
  }
  const key = users[idx].username.toLowerCase();
  const pending = resetCodes.get(key);
  if (!pending || pending.code !== input.code.trim() || pending.expiresAt < Date.now()) {
    throw Object.assign(new Error("Invalid or expired reset code."), { status: 400 });
  }
  users[idx] = {
    ...users[idx],
    passwordHash: hashPassword(input.newPassword)
  };
  await saveUsers(users);
  resetCodes.delete(key);
}
async function getAuthenticatedLocalUser(req) {
  const authHeader = req.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (bearer) {
    const user = await verifyLocalToken(bearer);
    if (user) return user;
  }
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookieToken) {
    return verifyLocalToken(cookieToken);
  }
  return null;
}
function attachSessionCookie(res, token, rememberMe = false) {
  const maxAge = (rememberMe ? 14 : 7) * 24 * 60 * 60;
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge
  });
}
function clearSessionCookie(res) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0
  });
}
export {
  SESSION_COOKIE_NAME,
  attachSessionCookie,
  clearSessionCookie,
  createLocalToken,
  findLocalUser,
  getAuthenticatedLocalUser,
  registerLocalUser,
  requestUserPasswordReset,
  resetUserPassword,
  verifyLocalToken
};
