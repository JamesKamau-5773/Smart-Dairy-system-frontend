# Frontend production checklist

The backend repo has its own docs/production-checklist.md. Complete both before any production deploy.

## Content-Security-Policy

- [ ] Set cspReportUri (`CSP_REPORT_URI` in [src/site/config.js](../src/site/config.js)), watch production reports for 1–2 weeks with real Google/Cloudinary traffic, then enforce.
  Enforcing means changing `CSP_HEADER` in [src/site/securityHeaders.js](../src/site/securityHeaders.js) to `Content-Security-Policy` and running `npm run vercel-config`.

## Public site

- [ ] Fill in the business email (`SITE.email`) and the other placeholders `npm run build` warns about.
- [ ] In Vercel's project settings, remove any `VITE_API_BASE_URL` variable: Vercel builds take the API address from `ENVIRONMENTS` in src/site/config.js and ignore it.
- [ ] After a production deploy that changes public pages, run `npm run indexnow`.

## Git history purge list

Content that must be removed from the whole git history (not only the current tree) before the
repository is shared or made public. Rewriting history needs a coordinated force push.

- The personal Gmail address that was the public contact email until the commit "fix(landing):
  remove the personal Gmail from the page and design reference". It is still in earlier
  versions of `src/landing/content.js` and `design-reference/landing-reference.dc.html`.
