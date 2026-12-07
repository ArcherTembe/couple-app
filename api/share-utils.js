import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

export function normalizeSlug(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

export function normalizeMsisdn(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (/^2588[45]\d{7}$/.test(digits)) return `+${digits}`;
  if (/^8[45]\d{7}$/.test(digits)) return `+258${digits}`;
  return null;
}

export function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) throw new Error("Share storage is not configured.");
  return { url: url.replace(/\/+$/, ""), serviceRoleKey };
}

export function supabaseHeaders(serviceRoleKey, extra = {}) {
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    ...extra
  };
}

export async function verifyPaidOwner(slug, msisdn) {
  const { url, serviceRoleKey } = getSupabaseConfig();
  const response = await fetch(
    `${url}/rest/v1/drafts?slug=eq.${encodeURIComponent(slug)}&select=is_paid,msisdn&limit=1`,
    { headers: supabaseHeaders(serviceRoleKey) }
  );
  if (!response.ok) throw new Error("Could not verify paid account ownership.");
  const rows = await response.json();
  const row = Array.isArray(rows) ? rows[0] : null;
  return row?.is_paid === true && row.msisdn === msisdn;
}

export function createShareToken() {
  return randomBytes(32).toString("base64url");
}

export function hashShareToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function createSharePasscode() {
  return randomBytes(9).toString("base64url");
}

export async function hashPasscode(passcode, salt) {
  const result = await scryptAsync(passcode, salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024
  });
  return result.toString("hex");
}

export async function verifyPasscode(passcode, salt, expectedHash) {
  if (!/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(expectedHash)) return false;
  const actualHash = await hashPasscode(passcode, salt);
  return timingSafeEqual(Buffer.from(actualHash, "hex"), Buffer.from(expectedHash, "hex"));
}
