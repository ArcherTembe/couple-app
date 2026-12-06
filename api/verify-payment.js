import { reconcileNetShopPayment } from "./payment-utils.js";

function cors(res) {
  res.setHeader("Allow", "POST, OPTIONS");
  res.setHeader("Content-Type", "application/json");
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { reference, slug } = req.body || {};
  if (!reference && !slug) return res.status(400).json({ error: "A payment reference or page name is required." });

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ error: "Payment verification is not configured" });
  }

  const filter = reference
    ? `reference=eq.${encodeURIComponent(reference)}&select=is_paid,reference&limit=1`
    : `slug=eq.${encodeURIComponent(slug)}&select=is_paid,reference&limit=1`;

  const response = await fetch(`${supabaseUrl}/rest/v1/drafts?${filter}`, {
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json"
    }
  });

  if (!response.ok) {
    return res.status(502).json({ error: `Supabase lookup failed (${response.status})` });
  }

  const rows = await response.json();
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) return res.status(200).json({ paid: false });
  if (row.is_paid === true) return res.status(200).json({ paid: true });

  try {
    const paid = row.reference
      ? await reconcileNetShopPayment(row.reference)
      : false;
    return res.status(200).json({ paid });
  } catch (error) {
    return res.status(502).json({ error: error.message || "Could not verify payment status" });
  }
}
