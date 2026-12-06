import { reconcileNetShopPayment } from "./payment-utils.js";

function normalizeMsisdn(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (/^2588[45]\d{7}$/.test(digits)) return `+${digits}`;
  if (/^8[45]\d{7}$/.test(digits)) return `+258${digits}`;
  return null;
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { slug, phone } = req.body || {};
  const normalizedSlug = String(slug || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
  const msisdn = normalizeMsisdn(phone);

  if (!normalizedSlug || !msisdn) return res.status(400).json({ paid: false, error: "Page name and valid M-Pesa number are required." });

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return res.status(500).json({ paid: false, error: "Payment recovery is not configured." });

  const response = await fetch(`${supabaseUrl}/rest/v1/drafts?slug=eq.${encodeURIComponent(normalizedSlug)}&select=is_paid,msisdn,reference,draft,pin&limit=1`, {
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json"
    }
  });

  if (!response.ok) return res.status(502).json({ paid: false, error: "Could not check payment status." });

  const rows = await response.json();
  const row = Array.isArray(rows) ? rows[0] : null;
  const matchesNumber = row?.msisdn === msisdn;
  let paid = row?.is_paid === true && matchesNumber;
  if (!paid && matchesNumber && row?.reference) {
    try {
      paid = await reconcileNetShopPayment(row.reference);
    } catch (error) {
      return res.status(502).json({ paid: false, error: error.message || "Could not verify payment status." });
    }
  }

  const savedDraft = row?.draft && Object.keys(row.draft).length ? row.draft : null;
  return res.status(200).json({
    paid,
    reference: paid ? row.reference : null,
    draft: paid ? savedDraft : null,
    pinHash: paid ? row.pin : null,
    error: paid && !savedDraft ? "Payment is confirmed, but the keepsake has not finished saving yet." : undefined
  });
}
