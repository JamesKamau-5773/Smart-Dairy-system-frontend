# Frontend backlog

Small items noted while working on something else, so they aren't lost. Each says where it
came from. Larger work and anything the backend must do first lives in BACKEND_REQUESTS.md.

## Phase 1 follow-ups

- **Wholesale buyers list + edit** (needs a placement decision; depends on the buyer-archive BR,
  BR-039). The backend has `GET`/`PATCH /api/buyers/<id>` (B1); `financeApi.getBuyer` reads one.
  No screen lists `/api/buyers` yet: the Buyers page lists customers.
- **Demo banner "Create your free farm" joins the trial-wording change.** Reword it together
  with the other trial wording.

## Public site

- **Real farmer stories (with consent).** The landing page's farmer stories section was removed
  because nothing recorded that its two quotes ("Kamau’s Farm", "Unaitas Farm") came from real
  farms that agreed to be quoted; they arrived with the design mock. Bring the section back
  from git history (`src/site/sections/testimonials.js`, `parts/testimonialCard.js`) with
  real quotes, each with the farm's written consent kept on file. (From `site-outcome-copy`,
  2026-11-30.)

## Infrastructure

- **Staging API (Render + separate seeded database, never production data).** Until it exists,
  Vercel preview builds have no API: their public pages work and every app route shows "No API
  in preview builds". Once it runs, set `ENVIRONMENTS.preview.apiOrigin` in
  `src/site/config.js` to its address and run `npm run vercel-config`, so previews use it and
  the preview Content-Security-Policy allows it. A preview build stops if this address is the
  production API. (From `seo-foundations`, 2026-11-26.)
