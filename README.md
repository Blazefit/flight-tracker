# Spain Trip 2026 — Flight Tracker

A small static page that shows live status for two Iberia flights, powered by the
AviationStack API.

## Security model

The AviationStack access key is **never** exposed to the browser. The static page
(`index.html`) calls a same-origin proxy endpoint, `/api/flights`, and the proxy
injects the secret key server-side from an environment variable.

- Client: `index.html` → `fetch("/api/flights?flight_iata=IB334")` (no key)
- Server: `functions/api/flights.js` reads `AVIATIONSTACK_API_KEY` and calls
  AviationStack with the key. Fails closed (HTTP 500, no upstream call) if the
  env var is unset — there is no hardcoded fallback key.

> Plain GitHub Pages serves static files only and cannot run the proxy, so the
> `/api/flights` route will 404 there. Deploy on a host that runs serverless
> functions (Cloudflare Pages, Vercel, or Netlify) and set the env var below.

## Deployment

Set the following environment variable / secret in your host's dashboard:

| Variable                 | Value                              |
| ------------------------ | ---------------------------------- |
| `AVIATIONSTACK_API_KEY`  | Your (rotated) AviationStack access key |

### Cloudflare Pages (matches `functions/api/flights.js` as-is)

The `functions/` directory is auto-detected. Map the project root as the build
output (no build step needed). Add `AVIATIONSTACK_API_KEY` under
Settings → Environment variables.

### Vercel

Move/rename the proxy to `api/flights.js` and adapt the handler signature
(`export default function handler(req, res)`), reading
`process.env.AVIATIONSTACK_API_KEY`. Add the env var in Project Settings.

### Netlify

Place the function under `netlify/functions/flights.js` and add a redirect from
`/api/flights` to the function. Add the env var under Site settings.

## Local development

Copy `.env.example` to `.env` (or `.dev.vars` for Wrangler) and fill in your key.
`.env*` files are gitignored.
