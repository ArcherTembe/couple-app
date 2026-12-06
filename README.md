# Couples & Friends Keepsake App

## Local draft behavior

- The app stores draft text, photos, settings, and publish choices in `localStorage` under `draft_page`.
- Photos are compressed and previewed as Base64 data URLs.
- No login or payment is required to edit or preview the draft.
- Print / PDF is enabled after payment or after a published shared keepsake loads; PIN-protected links enable it only after the PIN is accepted. The editable start-date picker is omitted from print output.

## NetShop publishing

- The publish action opens `https://www.netshop.co.mz/p/y4w6982p`.
- The client listens for `?payment=success` and then stores a published copy under `published_page` and sets `isPaid=true`.
- The public share link is displayed as `?p=<slug>&protected=1` for this static implementation.

## Automatic unlock

The app polls `/api/verify-payment` after a charge is created. That endpoint checks NetShop's authenticated charge-status API and confirms the amount, currency, method, and reference before marking the matching draft as paid. The charge response and the manual recovery flow use the same checks; the webhook remains an additional confirmation path.

NetShop's status endpoint is queried by the charge reference when a webhook is delayed or missed. It returns `paid: true` only after a matching 10 MZN M-Pesa charge is confirmed and the corresponding `drafts` row is updated.

## Required secure backend

A static site cannot verify payment securely or publish a real `/<slug>` route. Production publishing requires a backend endpoint that:

1. Receives NetShop payment/webhook confirmation.
2. Verifies the transaction and amount (10 MZN).
3. Stores approved draft data in a database.
4. Serves `/p/<slug>` and enforces the optional PIN server-side.
5. Returns the approved draft only after payment verification.

The NetShop API or webhook fields must be supplied by the merchant/provider integration documentation. Secret keys must stay server-side and never be placed in this JavaScript file.

## Vercel environment variables

Configure these in the Vercel project settings:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NETSHOP_SECRET_KEY`
- `NETSHOP_WALLET_ID`
- `NETSHOP_WEBHOOK_SECRET`

Set the NetShop webhook URL to `/api/netshop-webhook` on the deployed domain.

## Supabase setup

1. Create the `drafts` table using [supabase-setup.sql](supabase-setup.sql).
2. Paste the public project URL and anon/publishable key into [supabase-config.js](supabase-config.js).
3. Create a public bucket named `keepsakes`, or let the SQL setup create it.
4. Keep the service-role key out of every browser file.
5. Draft and publish writes must use secure server endpoints, not direct public table policies.
6. Issue Supabase signed upload URLs from the backend and restrict uploaded file types and size server-side.

## Picture storage

Memory photos are stored in the Supabase Storage bucket `keepsakes`, under `drafts/<unique-name>`. The public URL is saved in the keepsake draft, and paid drafts remain accessible through the server-side slug lookup. For stronger production security, replace direct anonymous uploads with signed upload URLs issued by the backend.
