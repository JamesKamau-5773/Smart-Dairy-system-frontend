# Frontend production checklist

The backend repo has its own docs/production-checklist.md. Complete both before any production deploy.

## Content-Security-Policy

- [ ] Set cspReportUri (`CSP_REPORT_URI` in [src/site/config.js](../src/site/config.js)), watch production reports for 1–2 weeks with real Google/Cloudinary traffic, then enforce.
  Enforcing means changing `CSP_HEADER` in [src/site/securityHeaders.js](../src/site/securityHeaders.js) to `Content-Security-Policy` and running `npm run vercel-config`.

## Public site

- [ ] Fill in the business email (`SITE.email`) and the other placeholders `npm run build` warns about.
- [ ] In Vercel's project settings, remove any `VITE_API_BASE_URL` variable: Vercel builds take the API address from `ENVIRONMENTS` in src/site/config.js and ignore it.
- [ ] In Vercel's project settings, turn on Web Analytics and Speed Insights. The site already loads both (src/lib/webAnalytics.js); until they are on, their requests get a 404 and nothing is recorded.
- [ ] After a production deploy that changes public pages, run `npm run indexnow`.
- [ ] Set SUBSCRIPTIONS_LIVE=true only when subscriptions launch (backend SUBSCRIPTION_LAUNCH_DATE set and payments working); then run npm run indexnow.
  The flag is `SUBSCRIPTIONS_LIVE` in [src/site/config.js](../src/site/config.js).
- [ ] At launch, set `PRICING.founding.endsOn` in [src/site/config.js](../src/site/config.js) to the backend's launch day + 60 days, so the pricing page shows the founding offer until then.
- [ ] Redeploy the site after the founding offer end date so the offer disappears.

## Phase 1 (frontend-phase-1)

- [ ] Deploy the backend's Phase 1 and 1b first (branch `phase-1b-cleanup`), then this frontend.
  The frontend shows every protected action (release milk, ledger corrections, receipt photos,
  milk holds and tests, inventory archive/restore, verifying milk, staff logins, member
  onboarding, unit helpers) only when `/api/auth/me` lists it in `capabilities`; against an
  older backend those buttons and links all disappear.
- [ ] Check that the production API exposes `Retry-After` and `X-Request-ID` to the app's origin
  (backend B6), so a 429 shows its countdown and a 500 shows its reference.

## Phase 2 (frontend-phase-2)

- [ ] Before `SUBSCRIPTION_LAUNCH_DATE` is set on the server: fill in the M-Pesa payment
  instructions in `src/lib/manualPayment.js` (`TODO(Mau)`), English and Kiswahili, with a
  confirmed number, till or paybill. Until then the subscription page says the details are coming.
- [ ] Review the new Kiswahili subscription strings (marked `REVIEW`).

## Phase 4 (frontend-phase-4)

- [ ] Before `SUBSCRIPTIONS_LIVE=true`: one end-to-end M-Pesa sandbox payment on staging (Daraja
  configured on the backend), seeing the prompt, the waiting state and the result on a phone.
  Locally Daraja is not configured, so only the manual fallback (`MPESA_NOT_CONFIGURED`) has been
  run against a backend.
- [ ] Keep the manual instructions in `src/lib/manualPayment.js` filled in: they show whenever the
  backend answers `MPESA_NOT_CONFIGURED`.
- [ ] Review the new Kiswahili payment strings (subscription `mpesa`, errors for the M-Pesa codes,
  marked `REVIEW`).

## Git history purge list

Content that must be removed from the whole git history (not only the current tree) before the
repository is shared or made public. Rewriting history needs a coordinated force push.

- The personal Gmail address that was the public contact email until the commit "fix(landing):
  remove the personal Gmail from the page and design reference". It is still in earlier
  versions of `src/landing/content.js` and `design-reference/landing-reference.dc.html`.
