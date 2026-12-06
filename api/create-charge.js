import crypto from "node:crypto";

function cors(res) {
  res.setHeader("Allow", "POST, OPTIONS");
  res.setHeader("Content-Type", "application/json");
}

function formatMsisdn(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (/^2588[245]\d{7}$/.test(digits)) return `+${digits}`;
  if (/^8[245]\d{7}$/.test(digits)) return `+258${digits}`;
  throw new Error("Invalid Mozambique M-Pesa number. Use 84/85 followed by 7 digits.");
}

async function supabaseRequest(path, options = {}) {
  const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  if (!response.ok) {
    throw new Error(`Supabase error (${response.status}): ${await response.text()}`);
  }
  return response;
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const requiredEnv = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "NETSHOP_SECRET_KEY", "NETSHOP_WALLET_ID"];
    const missingEnv = requiredEnv.filter((name) => !process.env[name]);
    if (missingEnv.length) throw new Error(`Missing server configuration: ${missingEnv.join(", ")}`);

    const { slug, phone, draft = {}, pin = "" } = req.body || {};
    const normalizedSlug = String(slug || "")
      .toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

    if (!normalizedSlug) return res.status(400).json({ error: "A valid slug is required." });

    const msisdn = formatMsisdn(phone);
    const reference = `KS-${crypto.randomUUID().replace(/-/g, "").slice(0, 20).toUpperCase()}`;

    const pinHash = /^\d{4}$/.test(String(pin))
      ? crypto.createHash("sha256").update(`keepsake-pin:${pin}`).digest("hex")
      : null;

    const draftRow = {
      ...draft,
      slug: normalizedSlug,
      pin: "",
      pinHash
    };

    await supabaseRequest("drafts?on_conflict=slug", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({
        slug: normalizedSlug,
        draft: draftRow,
        is_paid: false,
        pin: pinHash,
        reference,
        updated_at: new Date().toISOString()
      })
    });

    const chargeResponse = await fetch("https://www.netshop.co.mz/api/v1/charges", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.NETSHOP_SECRET_KEY}`,
        "X-Wallet-ID": process.env.NETSHOP_WALLET_ID,
        "Idempotency-Key": crypto.randomUUID(),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount: 10,
        currency: "MZN",
        method: "mpesa",
        msisdn,
        reference
      })
    });

    if (!chargeResponse.ok) {
      throw new Error(`NetShop charge failed (${chargeResponse.status}): ${await chargeResponse.text()}`);
    }

    return res.status(200).json({ ok: true, reference });
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }
}
