import crypto from "node:crypto";

export const config = { api: { bodyParser: false } };

function timingSafeEqualHex(received, expected) {
  const normalized = String(received || "").replace(/^sha256=/i, "").trim().toLowerCase();
  const receivedBuffer = Buffer.from(normalized, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  return receivedBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
}

function readRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === "string") return Buffer.from(req.body);
  if (req.rawBody) return Buffer.from(req.rawBody);
  return Buffer.from(JSON.stringify(req.body || {}));
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const rawBody = readRawBody(req);
  const signature = req.headers["x-netshop-signature"];
  const secret = process.env.NETSHOP_WEBHOOK_SECRET;

  if (!signature || !secret) return res.status(401).json({ error: "Unauthorized webhook" });

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  if (!timingSafeEqualHex(signature, expected)) return res.status(401).json({ error: "Invalid signature" });

  let payload;
  try {
    payload = JSON.parse(rawBody.toString("utf8"));
  } catch (_) {
    return res.status(400).json({ error: "Invalid JSON" });
  }

  const eventType = payload.event || payload.type || payload.status || "";
  const charge = payload.charge || payload.data?.charge || payload.data || {};
  const paid = eventType === "charge.paid" || charge.status === "paid" || payload.status === "paid";
  if (!paid) return res.status(200).json({ ok: true });

  const reference = charge.reference || payload.reference || payload.data?.reference;
  if (!reference) return res.status(400).json({ error: "Missing charge reference" });

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return res.status(500).json({ error: "Supabase is not configured" });

  const response = await fetch(`${supabaseUrl}/rest/v1/drafts?reference=eq.${encodeURIComponent(reference)}`, {
    method: "PATCH",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal"
    },
    body: JSON.stringify({ is_paid: true, updated_at: new Date().toISOString() })
  });

  if (!response.ok) {
    return res.status(502).json({ error: `Supabase update failed (${response.status})` });
  }

  return res.status(200).json({ ok: true });
}
