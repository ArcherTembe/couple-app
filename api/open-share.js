import {
  getSupabaseConfig,
  hashShareToken,
  supabaseHeaders,
  verifyPasscode
} from "./share-utils.js";

function publicDraft(draft) {
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) return null;
  return Object.fromEntries(
    Object.entries(draft).filter(([key]) => !/(?:phone|pin|payment|reminder.*email)/i.test(key))
  );
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed." });

  const { token, passcode } = req.body || {};
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)
    || typeof passcode !== "string" || passcode.length > 128) {
    return res.status(400).json({ ok: false, error: "Enter the partner passcode from the page owner." });
  }

  try {
    const { url, serviceRoleKey } = getSupabaseConfig();
    const shareResponse = await fetch(
      `${url}/rest/v1/draft_shares?token_hash=eq.${hashShareToken(token)}&select=slug,passcode_salt,passcode_hash&limit=1`,
      { headers: supabaseHeaders(serviceRoleKey) }
    );
    if (!shareResponse.ok) throw new Error("Could not check the private share link.");
    const shares = await shareResponse.json();
    const share = Array.isArray(shares) ? shares[0] : null;
    if (!share || !await verifyPasscode(passcode, share.passcode_salt, share.passcode_hash)) {
      return res.status(403).json({ ok: false, error: "That link or passcode is not valid." });
    }

    const draftResponse = await fetch(
      `${url}/rest/v1/drafts?slug=eq.${encodeURIComponent(share.slug)}&select=is_paid,draft&limit=1`,
      { headers: supabaseHeaders(serviceRoleKey) }
    );
    if (!draftResponse.ok) throw new Error("Could not load the shared memories.");
    const drafts = await draftResponse.json();
    const row = Array.isArray(drafts) ? drafts[0] : null;
    const draft = row?.is_paid === true ? publicDraft(row.draft) : null;
    if (!draft) return res.status(403).json({ ok: false, error: "This private preview is no longer available." });

    return res.status(200).json({ ok: true, draft });
  } catch (error) {
    console.error("Could not open private share link:", error);
    return res.status(502).json({ ok: false, error: error.message || "Could not open the private preview." });
  }
}
