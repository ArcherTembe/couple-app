export function isConfirmedCharge(charge, reference) {
  return charge?.status === "paid"
    && Number(charge.amount) === 200
    && String(charge.currency || "").toUpperCase() === "MZN"
    && (!charge.reference || charge.reference === reference)
    && (!charge.method || String(charge.method).toLowerCase() === "mpesa");
}

export async function markDraftAsPaid(reference) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Payment verification is not configured");
  }

  const response = await fetch(
    `${supabaseUrl}/rest/v1/drafts?reference=eq.${encodeURIComponent(reference)}&select=reference`,
    {
      method: "PATCH",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify({ is_paid: true, updated_at: new Date().toISOString() })
    }
  );

  if (!response.ok) {
    throw new Error(`Could not save payment confirmation (${response.status})`);
  }

  const rows = await response.json();
  return Array.isArray(rows) && rows.some((row) => row.reference === reference);
}

export async function reconcileNetShopPayment(reference) {
  const secretKey = process.env.NETSHOP_SECRET_KEY;
  const walletId = process.env.NETSHOP_WALLET_ID;
  if (!secretKey || !walletId) {
    throw new Error("NetShop payment verification is not configured");
  }

  const response = await fetch(
    `https://www.netshop.co.mz/api/v1/charges/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "X-Wallet-ID": walletId
      }
    }
  );

  if (response.status === 404) return false;
  if (!response.ok) {
    throw new Error(`NetShop payment lookup failed (${response.status})`);
  }

  let charge;
  try {
    charge = await response.json();
  } catch (_) {
    throw new Error("NetShop returned an invalid payment status response");
  }

  if (!isConfirmedCharge(charge, reference)) return false;
  return markDraftAsPaid(reference);
}
