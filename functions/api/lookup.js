// Name lookup: type a name without an ending (e.g. "rafikicheck") and see
// which domains with that name exist and how old they are. App Store matches are
// fetched by the visitor's browser, because Apple rate-limits shared server addresses.
import { timed, cachedText, rdap, ageText, limited, json, loadTopSites, OPENPHISH, URLHAUS_HOSTS } from "./check.js";
import { brandLookalike, daysBetween } from "../../lib/checks.js";

// Kept to 24 so one lookup stays within Cloudflare's free-plan request limit.
const ENDINGS = [
  "com", "net", "org", "co", "io", "app", "info", "biz", "online", "shop", "store", "site",
  "xyz", "top", "me", "eu", "co.uk", "de", "ca", "com.au", "in", "co.za", "ng",
];

export function cleanName(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\s+/g, "");
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s)) return null;
  return s;
}

async function dns(name, type) {
  const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`, {
    headers: { accept: "application/dns-json" },
  });
  if (!res.ok) throw new Error("dns " + res.status);
  return res.json();
}

// One DNS query per name. NXDOMAIN means nobody owns it (or it isn't in use).
async function probe(domain) {
  try {
    const a = await timed(dns(domain, "A"), 4000);
    if (a.Status === 3) return null;
    if (a.Status !== 0) return { domain, registered: "unknown" };
    return { domain, registered: true, site: Array.isArray(a.Answer) && a.Answer.length > 0 };
  } catch {
    return { domain, registered: "unknown" };
  }
}

export async function onRequestGet({ request, env }) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  if (limited(ip)) return json({ error: "Too many checks in a minute. Please wait a moment and try again." }, 429);
  const name = cleanName(new URL(request.url).searchParams.get("q") || "");
  if (!name) return json({ error: "Type a name using letters, numbers or hyphens, like rafikicheck." }, 400);

  const cache = caches.default;
  const key = new Request("https://rafikicheck.com/__lookup-cache-v4?q=" + name);
  const hit = await cache.match(key);
  if (hit) return new Response(hit.body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

  const [found, feeds] = await Promise.all([
    Promise.all(ENDINGS.map((e) => probe(`${name}.${e}`))),
    Promise.allSettled([timed(cachedText(OPENPHISH, 3600), 6000), timed(cachedText(URLHAUS_HOSTS, 3600), 6000)]),
  ]);

  const listedHosts = new Set();
  if (feeds[0].status === "fulfilled") for (const l of feeds[0].value.split("\n")) { try { listedHosts.add(new URL(l.trim()).hostname.toLowerCase().replace(/^www\./, "")); } catch { /* ignore */ } }
  if (feeds[1].status === "fulfilled") for (const l of feeds[1].value.split("\n")) { if (l && !l.startsWith("#")) listedHosts.add(l.trim().split(/\s+/).pop().toLowerCase().replace(/^www\./, "")); }

  const domains = found.filter(Boolean);
  const top = await loadTopSites(env, request);
  const now = new Date();
  // Registration dates for the first few registered domains (keeps us within request limits).
  await Promise.all(domains.filter((d) => d.registered === true).slice(0, 6).map(async (d) => {
    try {
      const r = await timed(rdap(d.domain), 5000);
      if (r && r.registered) { d.since = r.registered.toISOString().slice(0, 10); d.age = ageText(daysBetween(r.registered, now)); d.ageDays = daysBetween(r.registered, now); }
    } catch { /* some registries have no public lookup */ }
  }));

  for (const d of domains) {
    d.flags = [];
    const rank = top.get(d.domain);
    if (rank) d.flags.push({ status: "good", text: `Top ${rank <= 1000 ? "1,000" : "10,000"} website worldwide` });
    if (listedHosts.has(d.domain)) d.flags.push({ status: "bad", text: "On a public blocklist" });
    const b = brandLookalike(d.domain);
    if (b && b.exact) d.flags.push({ status: "info", text: `Uses the ${b.name} name. Main site: ${b.domains[0]}` });
    else if (b) d.flags.push({ status: "bad", text: `Looks like ${b.name}` });
    if (d.ageDays != null && d.ageDays < 180) d.flags.push({ status: "warn", text: d.ageDays < 30 ? "Registered under a month ago" : "Less than 6 months old" });
    if (d.registered === true && !d.site) d.flags.push({ status: "info", text: "No website at this address" });
    if (d.registered === "unknown") d.flags.push({ status: "info", text: "Couldn't confirm" });
    delete d.ageDays;
  }
  domains.sort((a, b) => (b.flags.some((f) => f.status === "bad") - a.flags.some((f) => f.status === "bad")) || ENDINGS.indexOf(a.domain.slice(name.length + 1)) - ENDINGS.indexOf(b.domain.slice(name.length + 1)));

  const body = JSON.stringify({
    name,
    checkedEndings: ENDINGS.length,
    domains,
    playSearch: `https://play.google.com/store/search?c=apps&q=${encodeURIComponent(name)}`,
    note: "A quick look only. Choose Check on any address for the full check.",
  });
  await cache.put(key, new Response(body, { headers: { "content-type": "application/json", "cache-control": "public, max-age=1800" } }));
  return new Response(body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
