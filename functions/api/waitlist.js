// Cloudflare Pages Function: POST /api/waitlist
// Stores waitlist sign-ups in a Workers KV namespace bound as WAITLIST.
// Key: email (lowercased). Value: { country, consentAt }.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COUNTRIES = new Set(["KE", "FI", "OTHER"]);

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function onRequestPost({ request, env }) {
  if (!env.WAITLIST) {
    return json({ message: "Waitlist is not set up yet. Please try again later." }, 503);
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return json({ message: "Invalid request." }, 400);
  }

  // Honeypot: real people never fill this hidden field.
  if (data.website) return json({ message: "You're on the list. We'll email your invite." });

  const email = String(data.email || "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return json({ message: "Please enter a valid email address." }, 400);
  }
  if (data.consent !== true) {
    return json({ message: "Please agree to the early access email first." }, 400);
  }
  const country = COUNTRIES.has(data.country) ? data.country : "OTHER";

  const existing = await env.WAITLIST.get(email);
  if (existing) {
    return json({ message: "You're already on the list. We'll email your invite." });
  }

  await env.WAITLIST.put(email, JSON.stringify({ country, consentAt: new Date().toISOString() }));
  return json({ message: "You're on the list. We'll email your invite." });
}

export function onRequestGet() {
  return json({ message: "Method not allowed." }, 405);
}
