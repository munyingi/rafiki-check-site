import {
  normaliseInput, scrubbed, socialPage, isBlockedHost, registrableDomain, platformFor, brandLookalike,
  analysePage, decide, daysBetween, isIpHost,
} from "../../lib/checks.js";

const UA = "RafikiCheckBot/0.1 (+https://rafikicheck.com)";
const OPENPHISH = "https://openphish.com/feed.txt";
const URLHAUS_HOSTS = "https://urlhaus.abuse.ch/downloads/hostfile/";
const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly", "rebrand.ly", "shorturl.at", "rb.gy", "t.ly", "s.id", "tiny.cc", "lnkd.in", "bit.do"];
const RISKY_TLDS = new Set(["top", "xyz", "icu", "cyou", "buzz", "click", "link", "rest", "shop", "store", "online", "site", "live", "vip", "win", "loan", "work", "sbs", "cfd", "lol", "monster", "quest", "bond", "tk", "ml", "ga", "cf", "gq", "zip", "mov"]);

// The world's 10,000 most-visited domains (Tranco list), refreshed monthly by a GitHub Action.
let topSites = null, topLoadedAt = 0;
async function loadTopSites(env, request) {
  if (topSites && Date.now() - topLoadedAt < 6 * 3600 * 1000) return topSites;
  try {
    const res = await env.ASSETS.fetch(new URL("/data/top-sites.txt", request.url));
    if (res.ok) {
      const m = new Map();
      (await res.text()).split("\n").forEach((d, i) => { d = d.trim().toLowerCase(); if (d && !m.has(d)) m.set(d, i + 1); });
      if (m.size > 1000) { topSites = m; topLoadedAt = Date.now(); }
    }
  } catch { /* fall back to no list */ }
  return topSites || new Map();
}

// Simple per-isolate limiter: enough to stop casual abuse.
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > 15;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function timed(promise, ms) {
  let t;
  const timeout = new Promise((_, rej) => { t = setTimeout(() => rej(new Error("timeout")), ms); });
  try { return await Promise.race([promise, timeout]); } finally { clearTimeout(t); }
}

async function readCapped(res, maxBytes) {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks = []; let size = 0;
  while (size < maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); size += value.length;
  }
  try { reader.cancel(); } catch { /* ignore */ }
  const buf = new Uint8Array(Math.min(size, maxBytes));
  let off = 0;
  for (const c of chunks) { const n = Math.min(c.length, buf.length - off); buf.set(c.subarray(0, n), off); off += n; if (off >= buf.length) break; }
  return new TextDecoder("utf-8", { fatal: false }).decode(buf);
}

async function cachedText(url, ttl) {
  const res = await fetch(url, { headers: { "user-agent": UA }, cf: { cacheTtl: ttl, cacheEverything: true } });
  if (!res.ok) throw new Error("feed " + res.status);
  return res.text();
}

async function blocklists(urlNoQuery, hosts) {
  const out = { openphish: null, urlhaus: null };
  const [op, uh] = await Promise.allSettled([
    timed(cachedText(OPENPHISH, 3600), 6000),
    timed(cachedText(URLHAUS_HOSTS, 3600), 6000),
  ]);
  if (op.status === "fulfilled") {
    const lines = op.value.split("\n");
    const target = urlNoQuery.replace(/\/$/, "");
    out.openphish = lines.some((l) => l.trim().split("?")[0].replace(/\/$/, "") === target);
    // A reported URL on the same host is a strong sign too, unless the host is a shared platform.
    out.openphishHost = lines.some((l) => { try { return hosts.includes(new URL(l.trim()).hostname.toLowerCase()); } catch { return false; } });
  }
  if (uh.status === "fulfilled") {
    const set = new Set(uh.value.split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.trim().split(/\s+/).pop().toLowerCase()));
    out.urlhaus = hosts.some((h) => set.has(h));
  }
  return out;
}

let bootstrap = null;
async function rdapServer(domain) {
  if (!bootstrap) {
    const r = await fetch("https://data.iana.org/rdap/dns.json", { cf: { cacheTtl: 86400, cacheEverything: true } });
    const j = await r.json();
    bootstrap = new Map();
    for (const [tlds, urls] of j.services) for (const t of tlds) bootstrap.set(t.toLowerCase(), urls.find((u) => u.startsWith("https")) || urls[0]);
  }
  const parts = domain.split(".");
  for (let i = 1; i < parts.length; i++) {
    const s = bootstrap.get(parts.slice(i).join("."));
    if (s) return s.endsWith("/") ? s : s + "/";
  }
  return null;
}

async function rdap(domain) {
  const server = await rdapServer(domain);
  if (!server) throw new Error("no rdap server");
  const res = await fetch(server + "domain/" + encodeURIComponent(domain), {
    headers: { accept: "application/rdap+json, application/json", "user-agent": UA },
    cf: { cacheTtl: 21600, cacheEverything: true },
  });
  if (res.status === 404) return { notFound: true };
  if (!res.ok) throw new Error("rdap " + res.status);
  const d = await res.json();
  const ev = {};
  for (const e of d.events || []) if (e.eventAction && e.eventDate) ev[e.eventAction] = e.eventDate;
  let registrar = null;
  for (const ent of d.entities || []) {
    if ((ent.roles || []).includes("registrar")) {
      const fn = (ent.vcardArray?.[1] || []).find((x) => x[0] === "fn");
      registrar = fn ? fn[3] : ent.handle || null;
    }
  }
  return {
    registered: ev.registration ? new Date(ev.registration) : null,
    changed: ev["last changed"] ? new Date(ev["last changed"]) : null,
    transferred: ev.transfer ? new Date(ev.transfer) : null,
    expires: ev.expiration ? new Date(ev.expiration) : null,
    registrar,
    status: d.status || [],
  };
}

async function certHistory(domain) {
  const res = await fetch("https://crt.sh/?q=" + encodeURIComponent(domain) + "&output=json&deduplicate=Y", {
    headers: { "user-agent": UA }, cf: { cacheTtl: 21600, cacheEverything: true },
  });
  if (!res.ok) throw new Error("crt " + res.status);
  const text = await readCapped(res, 4_000_000);
  let rows; try { rows = JSON.parse(text); } catch { return null; }
  if (!Array.isArray(rows) || !rows.length) return { first: null, count: 0 };
  let first = null;
  for (const r of rows) { const nb = String(r.not_before || ""); const d = new Date(/Z$|[+-]\d\d:?\d\d$/.test(nb) ? nb : nb + "Z"); if (!isNaN(d) && (!first || d < first)) first = d; }
  return { first, count: rows.length };
}

async function fetchPage(startUrl) {
  let url = new URL(startUrl);
  const chain = [url.hostname.toLowerCase()];
  for (let hop = 0; hop < 6; hop++) {
    if (isBlockedHost(url.hostname) || (url.port && url.port !== "80" && url.port !== "443")) {
      return { blocked: true, finalUrl: url, chain };
    }
    const res = await fetch(url.toString(), {
      redirect: "manual",
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", "accept-language": "en" },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location"), url);
      chain.push(url.hostname.toLowerCase());
      try { res.body?.cancel(); } catch { /* ignore */ }
      continue;
    }
    const type = res.headers.get("content-type") || "";
    const html = type.includes("html") ? await readCapped(res, 600_000) : "";
    return { status: res.status, finalUrl: url, chain, html, type };
  }
  return { tooManyRedirects: true, finalUrl: url, chain };
}

function ageText(days) {
  if (days < 60) return days + (days === 1 ? " day" : " days");
  if (days < 730) return Math.round(days / 30) + " months";
  return Math.floor(days / 365) + " years";
}

const fmt = (d) => d.toISOString().slice(0, 10);

async function runCheck(input, top = new Map()) {
  const n = normaliseInput(input);
  if (n.error) return { error: n.error };
  const u = n.url;
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (isBlockedHost(host)) {
    if (isIpHost(host)) {
      return finish(u, host, null, [{ status: "bad", text: "This link uses a bare number address (an IP) instead of a name. Real shops and banks don't do this." }], null);
    }
    return { error: "That address can't be checked from the internet." };
  }

  const facts = [];
  const add = (status, text) => facts.push({ status, text });
  if (n.via) add("info", `This was a ${n.via} link. ${n.via} hides the real address inside its own link, so we checked where it actually goes.`);
  const social = socialPage(u);
  if (social) add("warn", `This is a page, profile or post on ${social.name}. Anyone can create one in minutes, so ${social.name}'s own good reputation says nothing about who is behind this page. Check how old the page is, its followers and reviews, and never pay through a chat or a link from an ad alone.`);
  if (n.hadCredentials) add("bad", "The link hides a fake name before an @ sign. This is a common trick to make a link look like it goes somewhere else.");

  const tld = host.split(".").pop();
  if (host.split(".").some((l) => l.startsWith("xn--"))) add("bad", "The address uses look-alike letters from other alphabets (punycode). It may be pretending to be a known name.");
  if (SHORTENERS.some((s) => host === s || host.endsWith("." + s))) add("info", "This is a shortened link. We followed it to see where it really goes.");

  const now = new Date();
  const page = await timed(fetchPage(scrubbed(u)), 8000).catch((e) => ({ error: String(e.message || e) }));

  const finalHost = page.finalUrl ? page.finalUrl.hostname.toLowerCase() : host;
  const hosts = [...new Set([host, finalHost])];
  const subject = SHORTENERS.some((s) => host === s || host.endsWith("." + s)) ? finalHost : host;
  const reg = registrableDomain(subject);
  const platform = platformFor(subject, (page.finalUrl || u).pathname);

  const [bl, rd, ct] = await Promise.allSettled([
    blocklists(scrubbed(u), hosts),
    platform ? Promise.resolve(null) : timed(rdap(reg), 6000),
    platform ? Promise.resolve(null) : timed(certHistory(reg), 7000),
  ]);

  // Blocklists
  if (bl.status === "fulfilled") {
    const b = bl.value;
    if (b.openphish || (b.openphishHost && !platform)) add("bad", "Listed by OpenPhish, a public blocklist of fake login and payment pages.");
    else if (b.openphishHost && platform) add("warn", "Other fake pages were reported on this same hosting address.");
    if (b.urlhaus) add("bad", "Listed by URLhaus for spreading malware.");
    if (b.openphish === false && !b.urlhaus && !b.openphishHost) add("good", "Not on the public blocklists we check (OpenPhish, URLhaus). Brand-new fake sites often aren't listed yet.");
  } else {
    add("info", "We couldn't reach the public blocklists just now.");
  }

  // Brand look-alikes
  const brand = brandLookalike(subject);
  if (brand && brand.exact) add("warn", `This uses the ${brand.name} name with a different ending. Brands often own these too, but their main website is ${brand.domains[0]}. Check you are on the address the company itself gives.`);
  else if (brand) add("bad", `The address looks like ${brand.name}, but it isn't their real website (${brand.domains[0]}).`);

  // Platform hosting
  if (platform) add("warn", `This page is hosted on ${platform}, a free site-building or hosting service. Anyone can make a page there in minutes, so its age and reputation tell you nothing about who runs it.`);

  // Domain registration
  let reregistered = false;
  let regDays = null, certDays = null;
  if (!platform) {
    if (rd.status === "fulfilled" && rd.value) {
      const r = rd.value;
      if (r.notFound) add("bad", `The domain ${reg} doesn't seem to be registered at all.`);
      else {
        if (r.registered) {
          const d = daysBetween(r.registered, now);
          regDays = d;
          if (d < 30) add("bad", `The domain ${reg} was registered only ${ageText(d)} ago (${fmt(r.registered)}). Most fake shops are this new.`);
          else if (d < 180) add("warn", `The domain ${reg} is young: registered ${ageText(d)} ago (${fmt(r.registered)}).`);
          else add("good", `The domain ${reg} was registered ${ageText(d)} ago (${fmt(r.registered)}).`);
        }
        if (r.transferred && daysBetween(r.transferred, now) < 90) add("warn", `The domain moved to a new registrar on ${fmt(r.transferred)}. A recent move can mean a new owner.`);
        if (r.status.some((s) => /hold|serverhold|clienthold/i.test(s))) add("bad", "The domain registry has put this domain on hold, which often happens after abuse reports.");
        if (r.registrar) add("info", `Registrar: ${String(r.registrar).replace(/\.+$/, "")}.`);
        if (ct.status === "fulfilled" && ct.value && ct.value.first && r.registered) {
          const gap = daysBetween(ct.value.first, r.registered);
          if (gap > 60) reregistered = true;
          if (gap > 60) add("warn", `This domain had security certificates back in ${ct.value.first.getFullYear()}, before its current registration in ${fmt(r.registered)}. It probably expired and was bought again, maybe by someone new. Old reputation may not belong to the current owner.`);
        }
      }
    } else {
      add("info", `We couldn't read the registration record for ${reg}. Some country domains don't publish it.`);
    }
    if (ct.status === "fulfilled" && ct.value) {
      const c = ct.value;
      if (c.first) {
        const d = daysBetween(c.first, now);
        certDays = d;
        if (d < 30) add("warn", `Its first security certificate was issued only ${ageText(d)} ago.`);
        else if (!reregistered) add("good", `Security certificates go back ${ageText(d)} (since ${fmt(c.first)}).`);
      } else if (c.count === 0) add("warn", "No security certificate history found for this domain.");
    }
  }

  if (RISKY_TLDS.has(tld) && !platform) add("warn", `The ending .${tld} is cheap and shows up often in abuse reports. Many honest sites use it too, so treat this as a small sign only.`);

  // The page itself
  if (page.error) add("warn", "The site didn't respond in time. Fake sites often go offline quickly, and some block checkers.");
  else if (page.blocked) add("bad", "The link redirects to a private or unusual address.");
  else if (page.tooManyRedirects) add("warn", "The link bounces through many redirects before landing anywhere.");
  else {
    if (registrableDomain(finalHost) !== registrableDomain(host) && !SHORTENERS.some((s) => host === s || host.endsWith("." + s))) {
      add("warn", `The link sends you on to a different site: ${finalHost}.`);
    }
    if (page.finalUrl.protocol !== "https:") add("warn", "The page is not on a secure connection (no https). Never type passwords or card details there.");
    if (page.status >= 400) add("info", `The site answered with an error (${page.status}). It may be down, removed, or blocking checkers.`);
    if (page.html) {
      const a = analysePage(page.html, finalHost);
      if (a.passwordField && (platform || brand)) add("bad", "The page asks for a password, on an address that isn't the real service. Don't log in here.");
      else if (a.passwordField) add("info", "The page has a login form. Only log in if you typed the address yourself.");
      if (a.cardField && platform) add("bad", "The page asks for card details on a free hosting platform.");
      if (a.externalFormTarget) add("warn", `A form on the page sends what you type to another site: ${a.externalFormTarget}.`);
      if (a.riskyPayments.length) add("warn", `The page mentions ${a.riskyPayments.join(", ")}. Payments like these are very hard to get back if something goes wrong.`);
      if (a.urgency) add("warn", "The page uses pressure words like 'account suspended' or 'act now'. Pressure like this is meant to stop you from checking.");
      return finish(u, host, finalHost, facts, a.title, !social && trackRecord(facts, top, reg, platform, brand, reregistered, regDays, certDays));
    }
  }
  return finish(u, host, finalHost, facts, null, !social && trackRecord(facts, top, reg, platform, brand, reregistered, regDays, certDays));
}

// Track record: a top-10,000 site, at least 2 years old with the same owner, not on a hosting platform.
function trackRecord(facts, top, reg, platform, brand, reregistered, regDays, certDays) {
  if (platform || (brand && !brand.exact) || reregistered) return false;
  const rank = top.get(reg);
  if (!rank) return false;
  const age = regDays ?? certDays;
  if (age == null || age < 730) return false;
  facts.push({ status: "good", text: `One of the world's most-visited websites (about #${rank.toLocaleString("en")} on the Tranco top sites list), with ${Math.floor(age / 365)}+ years of history.` });
  return true;
}

function finish(u, host, finalHost, facts, title, proven = false) {
  const order = { bad: 0, warn: 1, good: 2, info: 3 };
  facts.sort((a, b) => order[a.status] - order[b.status]);
  return {
    checked: scrubbed(u),
    host,
    finalHost: finalHost && finalHost !== host ? finalHost : null,
    title,
    verdict: decide(facts, proven),
    facts,
    checkedAt: new Date().toISOString(),
    note: "An automated opinion based on public information, not a guarantee. Always check the address yourself before you pay or log in.",
  };
}

async function handle(request, raw, env) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  if (limited(ip)) return json({ error: "Too many checks in a minute. Please wait a moment and try again." }, 429);

  const n = normaliseInput(raw);
  if (n.error) return json({ error: n.error }, 400);

  const cache = caches.default;
  const key = new Request("https://rafikicheck.com/__check-cache-v6?u=" + encodeURIComponent(scrubbed(n.url)));
  const hit = await cache.match(key);
  if (hit) return new Response(hit.body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-cache": "hit" } });

  let result;
  try { result = await timed(runCheck(raw, await loadTopSites(env, request)), 25000); }
  catch { return json({ error: "The check took too long. Please try again." }, 504); }
  if (result.error) return json(result, 400);
  result.via = n.via || null;

  const body = JSON.stringify(result);
  await cache.put(key, new Response(body, { headers: { "content-type": "application/json", "cache-control": "public, max-age=1800" } }));
  return new Response(body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url).searchParams.get("url");
  return handle(request, url || "", env);
}

export async function onRequestPost({ request, env }) {
  let raw = "";
  try { raw = (await request.json()).url; } catch { return json({ error: "Please paste a link." }, 400); }
  return handle(request, raw, env);
}

export { timed, cachedText, rdap, ageText, limited, json, loadTopSites, OPENPHISH, URLHAUS_HOSTS, UA };
