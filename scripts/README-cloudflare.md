# Hosting on Cloudflare Pages

The site runs on Vercel today and is being moved to Cloudflare Pages. Both work from the same code:

- Vercel uses `vercel.json` and `api/*.js`.
- Cloudflare uses `wrangler.toml`, `functions/api/*.js` and `public/_redirects` + `public/_headers`.

`public/_redirects` and `public/_headers` are generated from `vercel.json`. After changing redirects or headers there, regenerate them (see the migration thread) so both hosts stay the same.

Cloudflare project settings: build command `npm run build`, output `dist`, env secrets `SHEET_WEBHOOK_URL`, `SHEET_WEBHOOK_TOKEN`, `DASHBOARD_PASSWORD`.
