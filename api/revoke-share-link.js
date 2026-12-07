import {
  getSupabaseConfig,
  normalizeMsisdn,
  normalizeSlug,
  supabaseHeaders,
  verifyPaidOwner
} from "./share-utils.js";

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
      return res.status(403).json({ ok: false, error: "A confirmed paid account is required to manage sharing." });
    }
    const { url, serviceRoleKey } = getSupabaseConfig();
    const response = await fetch(
      `${url}/rest/v1/draft_shares?slug=eq.${encodeURIComponent(normalizedSlug)}`,
      {
        method: "DELETE",
        headers: supabaseHeaders(serviceRoleKey, { Prefer: "return=minimal" })
      }
    );
    if (!response.ok) throw new Error("Could not revoke the private share link.");
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Could not revoke private share link:", error);
    return res.status(502).json({ ok: false, error: error.message || "Could not revoke the private share link." });
  }
}
