# Frontend backlog

Small items noted while working on something else, so they aren't lost. Each says where it
came from. Larger work and anything the backend must do first lives in BACKEND_REQUESTS.md.

## Production Log

- **Remove the phone-number masking when BR-033 lands.** `personNameText` in `src/lib/phone.js`
  masks a person's name that is a phone number (`•••• 584`) on the Production Log (Milker,
  Recorded by) and its record sheet. Once the backend sends display names only (BR-033 items 1
  and 4), drop the masking: show the backend's name as sent, with "—" when there is none.
  (From `ui/production-log-fit`, 2026-11-25.)

## App shell

- **Demo banner button cut off at 390 px.** On phones the demo banner's "Create your free farm"
  button runs past the right edge of the screen. (Seen in the Production Log screenshots,
  `ui/production-log-fit`, 2026-11-25.)

## Phase 1 follow-ups

- **Register form must require a real name (BR-033 follow-up).** `src/lib/authValidation.js`
  requires `full_name` only for the super-admin owner setup; every farm sign-up should require
  it, and show the backend's reason codes for a missing name or a name that is a phone number
  once BR-033 item 2 lands.
- **Wholesale buyers list + edit** (needs a placement decision; depends on the buyer-archive BR,
  BR-039). The backend has `GET`/`PATCH /api/buyers/<id>` (B1); `financeApi.getBuyer` reads one.
  No screen lists `/api/buyers` yet: the Buyers page lists customers.
- **Demo banner "Create your free farm" joins the trial-wording change.** Reword it together
  with the other trial wording, and fix its width on phones at the same time (see App shell).

## Infrastructure

- **Staging API (Render + separate seeded database, never production data).** Until it exists,
  Vercel preview builds have no API: their public pages work and every app route shows "No API
  in preview builds". Once it runs, set `ENVIRONMENTS.preview.apiOrigin` in
  `src/site/config.js` to its address and run `npm run vercel-config`, so previews use it and
  the preview Content-Security-Policy allows it. A preview build stops if this address is the
  production API. (From `seo-foundations`, 2026-11-26.)
