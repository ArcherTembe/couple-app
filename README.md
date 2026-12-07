# Couples & Friends Keepsake App

## Trial and paid access

- A fresh visit shows only the demo template, with no saved personal data. Trial edits and compressed photos are temporary and are not written to browser storage or the database.
- Paid keepsakes require login with the page name and the M-Pesa number used for payment. The server returns content only after confirming the payment and matching that number.
- Paid login is session-only. Refreshing or reopening the site requires logging in again; the toolbar provides logout and appears again when scrolling back to the top. Logout waits for the latest draft to save, and the next login restores the saved draft.
- Owners can create a separate partner preview link from the paid-session toolbar. The link uses a random token and a separately generated passcode; only someone with both can view the page. It is read-only, does not expose the payer phone, and does not grant print or editing access. Creating a replacement link invalidates the previous one; owners can also revoke it.
- The partner preview is intended for private sharing. Anyone with both the link and passcode can view the page, and content shown in a browser can still be screenshotted or copied.
- Printing is enabled only for the currently logged-in paid session.
- Paid owners can create 1080×1920 Story images from memory and favorite photos. Mobile browsers can share the image through the system share sheet; other browsers download it.
- Spotify links use Spotify's official embedded player, which displays its artwork. The Spotify Code button copies the track URI and opens Spotify's official code generator; keep Spotify Codes separate from Spotify artwork and other Spotify service content.

## Payment and persistence

- The publish flow creates a 200 MZN M-Pesa charge through `/api/create-charge`.
- Before payment, the database stores only the page name, payment reference, and payer number; draft content and PIN hashes are not stored.
- `/api/verify-payment` checks NetShop's authenticated charge-status API. After confirmation, `/api/save-paid-draft` persists the draft only when the matching database record is paid and the M-Pesa number matches.
- `/api/recover-payment` is the login check and returns the paid draft only for the matching page name and M-Pesa number.
- If payment completes while the page is open, keep it open until the save finishes. Trial content is deliberately not persisted, so closing the page before payment confirmation loses those edits.
- The signed NetShop webhook is an additional payment confirmation path. Secret keys must remain server-side.

## Vercel environment variables

Configure these in the Vercel project settings:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NETSHOP_SECRET_KEY`
- `NETSHOP_WALLET_ID`
- `NETSHOP_WEBHOOK_SECRET`
- `PUBLIC_SITE_URL` (optional; set this if using a custom domain for partner links and QR codes)

Set the NetShop webhook URL to `/api/netshop-webhook` on the deployed domain.

## Supabase setup

1. Apply [supabase-setup.sql](supabase-setup.sql) to enable row-level security, remove public draft/image reads, and create the private `draft_shares` table.
2. The browser does not read or write Supabase directly; all paid draft access uses server endpoints and the service-role key.
3. Keep the service-role key out of every browser file.
4. Existing deployments must re-apply the SQL so any former public read policies and public bucket access are removed.
5. Set `PUBLIC_SITE_URL` in Vercel if the app uses a custom domain; the QR code for partner links uses this public URL.
