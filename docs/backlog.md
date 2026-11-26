# Frontend backlog

Work that is agreed but not started. Newest at the bottom.

## Staging API

A staging API (Render + separate seeded database, never production data).

Until it exists, Vercel preview builds have no API: their public pages work and every app
route shows "No API in preview builds". Once it is running, set `ENVIRONMENTS.preview.apiOrigin`
in [src/site/config.js](../src/site/config.js) to its address and run `npm run vercel-config`, so
previews use it and the preview Content-Security-Policy allows it. A preview build stops if this
address is the production API.
