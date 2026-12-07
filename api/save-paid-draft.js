function normalizeMsisdn(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (/^2588[45]\d{7}$/.test(digits)) return `+${digits}`;
  if (/^8[45]\d{7}$/.test(digits)) return `+258${digits}`;
  return null;
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });

  const { slug, phone, draft } = req.body || {};
  const normalizedSlug = String(slug || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
  const msisdn = normalizeMsisdn(phone);
  if (!normalizedSlug || !msisdn || !draft || typeof draft !== "object" || Array.isArray(draft)) {
    return res.status(400).json({ ok: false, error: "A valid page name, M-Pesa number, and keepsake are required." });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ ok: false, error: "Keepsake storage is not configured." });
  }

  const lookup = await fetch(`${supabaseUrl}/rest/v1/drafts?slug=eq.${encodeURIComponent(normalizedSlug)}&select=is_paid,msisdn,reference&limit=1`, {
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`
    }
  });
  if (!lookup.ok) return res.status(502).json({ ok: false, error: "Could not verify keepsake ownership." });

  const rows = await lookup.json();
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row || row.is_paid !== true || row.msisdn !== msisdn) {
    return res.status(403).json({ ok: false, error: "A confirmed payment is required to save this keepsake." });
  }

  const savedDraft = { ...draft, slug: normalizedSlug, pin: "" };
  const update = await fetch(`${supabaseUrl}/rest/v1/drafts?slug=eq.${encodeURIComponent(normalizedSlug)}&select=slug`, {
    method: "PATCH",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    },
    body: JSON.stringify({
      draft: savedDraft,
      pin: typeof draft.pinHash === "string" ? draft.pinHash : null,
      updated_at: new Date().toISOString()
    })
  });
  if (!update.ok) return res.status(502).json({ ok: false, error: "Could not save keepsake data." });
  const updatedRows = await update.json();
  if (!Array.isArray(updatedRows) || !updatedRows.some((updatedRow) => updatedRow.slug === normalizedSlug)) {
    return res.status(502).json({ ok: false, error: "Could not save keepsake data." });
  }

  return res.status(200).json({ ok: true });
}
