# Frontend backlog

Small items noted while working on something else, so they aren't lost. Each says where it
came from. Larger work and anything the backend must do first lives in BACKEND_REQUESTS.md.

## Phase 1 follow-ups

- **Wholesale buyers list + edit** (needs a placement decision; depends on the buyer-archive BR,
  BR-039). The backend has `GET`/`PATCH /api/buyers/<id>` (B1); `financeApi.getBuyer` reads one.
  No screen lists `/api/buyers` yet: the Buyers page lists customers.
- **Demo banner "Create your free farm" joins the trial-wording change.** Reword it together
  with the other trial wording.

## Subscriptions (Phase 2b follow-up)

- **Gate all write forms by subscription view-only state app-wide.** Today only the actions in
  `capabilities` hide while the farm is `NOT_STARTED` or `READ_ONLY` (the backend drops them).
  Other write forms (milk log, add cow, expenses, …) stay visible and are refused with the
  subscription message; read `getSubscriptionState(user).viewOnly` (`lib/subscription.js`) to
  hide or disable them in one place.
  - Example: Record Milk shows on READ_ONLY farms (402 on press). Seen on the Production Log
    in the frontend Phase 2 full-stack run (2026-12-04).

## Public site

- **New farmer stories need consent first.** The landing page's farmer stories section is back
  (`site-stories-restore`, 2026-11-30): the farmers' permission for its two quotes ("Kamau’s
  Farm", "Unaitas Farm") and its photo was confirmed by Mau on 2026-11-30, as the comment above
  the stories in `src/site/copy/landing.*.js` records. Add a new story only once that farm's
  written consent is on file, and record it there the same way.

## Infrastructure

- **Staging API (Render + separate seeded database, never production data).** Until it exists,
  Vercel preview builds have no API: their public pages work and every app route shows "No API
  in preview builds". Once it runs, set `ENVIRONMENTS.preview.apiOrigin` in
  `src/site/config.js` to its address and run `npm run vercel-config`, so previews use it and
  the preview Content-Security-Policy allows it. A preview build stops if this address is the
  production API. (From `seo-foundations`, 2026-11-26.)

## Cow photos

- **Herd list/card photos — needs backend thumbnails first (e.g. photo_thumb_url) so lists don't
  download full 1280 px photos.** (From `cow-photo-viewer`, 2026-12-07.)

## Dialogs

- **Dialogs: Android back closes the top dialog.** App-wide change via useModalDialog; also move
  BottomSheet and Confirmation onto the hook; consider routing, nested dialogs and unsaved forms.
  (From `cow-photo-viewer`, 2026-12-07.)

## Animal record

- **Animal timeline footer shows 'page undefined' when the response has no page.** Check the real
  /events response; the backend should always send page, and the frontend never renders
  undefined. (From `cow-photo-viewer`, 2026-12-07.)
