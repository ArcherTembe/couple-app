import crypto from "node:crypto";
import { isConfirmedCharge, markDraftAsPaid, reconcileNetShopPayment } from "./payment-utils.js";

function cors(res) {
  res.setHeader("Allow", "POST, OPTIONS");
  res.setHeader("Content-Type", "application/json");
}

function formatMsisdn(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (/^2588[45]\d{7}$/.test(digits)) return `+${digits}`;
  if (/^8[45]\d{7}$/.test(digits)) return `+258${digits}`;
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

    if (!normalizedSlug) return res.status(400).json({ error: "A valid page name is required." });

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

    const existingResponse = await supabaseRequest(`drafts?slug=eq.${encodeURIComponent(normalizedSlug)}&select=is_paid,reference,msisdn,draft,pin&limit=1`, {
      method: "GET"
    });
    const existingRows = await existingResponse.json();
    const existing = Array.isArray(existingRows) ? existingRows[0] : null;

    if (existing?.is_paid === true && existing.msisdn === msisdn) {
      return res.status(200).json({ ok: true, paid: true, reference: existing.reference, draft: existing.draft, pinHash: existing.pin });
    }
    if (existing?.is_paid === true) {
      return res.status(409).json({ ok: false, error: "That keepsake address is already in use." });
    }

    if (existing?.reference && existing.msisdn === msisdn && await reconcileNetShopPayment(existing.reference)) {
      return res.status(200).json({ ok: true, paid: true, reference: existing.reference, draft: existing.draft, pinHash: existing.pin });
    }

    await supabaseRequest("drafts?on_conflict=slug", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({
        slug: normalizedSlug,
        draft: {},
        is_paid: false,
        pin: null,
        msisdn,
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
        amount: 200,
        currency: "MZN",
        method: "mpesa",
        msisdn,
        reference
      })
    });

    if (!chargeResponse.ok) {
      const upstreamBody = await chargeResponse.text();
      const safeBody = upstreamBody.slice(0, 500);
      console.error("NetShop charge failed", { status: chargeResponse.status, body: safeBody, reference });
      throw new Error(`NetShop rejected the charge (${chargeResponse.status}). ${safeBody || "No response body."}`);
    }

    const chargeBody = await chargeResponse.text();
    let chargeResult = null;
    if (chargeBody) {
      try { chargeResult = JSON.parse(chargeBody); }
      catch (_) { throw new Error("NetShop returned an invalid JSON charge response."); }
    }

    if (chargeResult && chargeResult.error) {
      throw new Error(`NetShop charge failed: ${chargeResult.error.message || chargeResult.error}`);
    }

    const paid = isConfirmedCharge(chargeResult, reference);
    if (paid && !(await markDraftAsPaid(reference))) {
      throw new Error("NetShop confirmed the payment, but the draft could not be updated.");
    }
    if (paid) {
      await supabaseRequest(`drafts?reference=eq.${encodeURIComponent(reference)}`, {
        method: "PATCH",
        body: JSON.stringify({ draft: draftRow, pin: pinHash, updated_at: new Date().toISOString() })
      });
    }

    return res.status(200).json({ ok: true, paid, reference, charge: chargeResult, draft: paid ? draftRow : undefined, pinHash: paid ? pinHash : undefined });
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }
}
