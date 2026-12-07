import QRCode from "qrcode";
import { randomBytes } from "node:crypto";
import {
  createSharePasscode,
  createShareToken,
  getSupabaseConfig,
  hashPasscode,
  hashShareToken,
  normalizeMsisdn,
  normalizeSlug,
  supabaseHeaders,
  verifyPaidOwner
} from "./share-utils.js";

function getPublicSiteUrl() {
  const configuredUrl = process.env.PUBLIC_SITE_URL
    || process.env.VERCEL_PROJECT_PRODUCTION_URL
    || process.env.VERCEL_URL
    || "https://nossavez.vercel.app";
  const absoluteUrl = /^[a-z][a-z\d+.-]*:\/\//i.test(configuredUrl)
    ? configuredUrl
    : `https://${configuredUrl}`;
  const url = new URL(absoluteUrl);
  if (url.protocol !== "https:" && url.hostname !== "localhost") {
    throw new Error("The public site URL must use HTTPS.");
  }
  url.search = "";
  url.hash = "";
  return url;
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed." });

  const { slug, phone } = req.body || {};
  const normalizedSlug = normalizeSlug(slug);
  const msisdn = normalizeMsisdn(phone);
  if (!normalizedSlug || !msisdn) {
    return res.status(400).json({ ok: false, error: "A valid page name and M-Pesa number are required." });
  }

  try {
    if (!await verifyPaidOwner(normalizedSlug, msisdn)) {
      return res.status(403).json({ ok: false, error: "A confirmed paid account is required to share this page." });
    }

    const token = createShareToken();
    const passcode = createSharePasscode();
    const salt = randomBytes(16).toString("hex");
    const passcodeHash = await hashPasscode(passcode, salt);
    const url = getPublicSiteUrl();
    url.searchParams.set("s", token);
    const qrCode = await QRCode.toDataURL(url.toString(), {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 320,
      color: { dark: "#252120", light: "#ffffff" }
    });

    const { url: supabaseUrl, serviceRoleKey } = getSupabaseConfig();
    const response = await fetch(`${supabaseUrl}/rest/v1/draft_shares?on_conflict=slug`, {
      method: "POST",
      headers: supabaseHeaders(serviceRoleKey, {
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=representation"
      }),
      body: JSON.stringify({
        slug: normalizedSlug,
        token_hash: hashShareToken(token),
        passcode_salt: salt,
        passcode_hash: passcodeHash,
        updated_at: new Date().toISOString()
      })
    });
    if (!response.ok) throw new Error("Could not save the private share link.");
    const rows = await response.json();
    if (!Array.isArray(rows) || !rows.some((row) => row.slug === normalizedSlug)) {
      throw new Error("Could not confirm the private share link was saved.");
    }

    return res.status(200).json({
      ok: true,
      shareUrl: url.toString(),
      passcode,
      qrCode
    });
  } catch (error) {
    console.error("Could not create private share link:", error);
    return res.status(502).json({ ok: false, error: error.message || "Could not create the private share link." });
  }
}
