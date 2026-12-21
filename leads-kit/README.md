# Leads kit (from the Habarzelia dashboard)

Reusable copy of the leads system: Google Sheet + Apps Script web app, `/dashboard/` PWA with web push, `/api/dash` + `/api/contact`.
Driven by the `leads-dashboard-kit` skill. Fill `config.json` (fields documented at the top of `apply.mjs`) and run:

    npm i sharp && node apply.mjs config.json

Templates use `{{TOKENS}}`; `apply.mjs` fills them, generates the icons and badge from the logo,
and writes the filled `apps-script.gs` + the sheet token OUTSIDE the repo (`outDir`).
