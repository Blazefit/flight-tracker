/**
 * Serverless proxy for the AviationStack flights API.
 *
 * Why this exists: the AviationStack access key must NEVER ship to the browser.
 * The static page (index.html) calls this same-origin endpoint, and this function
 * injects the secret key server-side from an environment variable.
 *
 * This is a Cloudflare Pages Function (file path `functions/api/flights.js`
 * maps to the route `/api/flights`). The same logic ports trivially to a Vercel
 * serverless function or a Netlify function — see README for notes.
 *
 * Required environment variable (set in your hosting provider's dashboard):
 *   AVIATIONSTACK_API_KEY  — the AviationStack access key (server-side only)
 *
 * Fails closed: if the env var is missing, returns HTTP 500 and makes no
 * upstream call. There is intentionally NO hardcoded fallback key.
 */

const UPSTREAM_BASE = "https://api.aviationstack.com/v1";

export async function onRequestGet(context) {
  const { request, env } = context;

  const apiKey = env.AVIATIONSTACK_API_KEY;
  if (!apiKey) {
    return json(
      { error: { message: "Server misconfigured: AVIATIONSTACK_API_KEY is not set." } },
      500
    );
  }

  const reqUrl = new URL(request.url);
  const flightIata = reqUrl.searchParams.get("flight_iata");

  // Only allow a single, validated query param through to the upstream API.
  // IATA flight numbers are short alphanumerics (e.g. IB334). Reject anything else.
  if (!flightIata || !/^[A-Za-z0-9]{2,8}$/.test(flightIata)) {
    return json(
      { error: { message: "Missing or invalid 'flight_iata' query parameter." } },
      400
    );
  }

  const upstream = new URL(`${UPSTREAM_BASE}/flights`);
  upstream.searchParams.set("access_key", apiKey);
  upstream.searchParams.set("flight_iata", flightIata);

  let upstreamRes;
  try {
    upstreamRes = await fetch(upstream.toString(), {
      headers: { Accept: "application/json" },
    });
  } catch (err) {
    return json({ error: { message: "Upstream request failed." } }, 502);
  }

  const body = await upstreamRes.text();
  return new Response(body, {
    status: upstreamRes.status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
