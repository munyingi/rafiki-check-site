// Rafiki Check: early link checker.
// Facts only. The early version answers No or Maybe, never Yes,
// because a Yes needs track-record evidence we cannot check yet.

const MULTI_SUFFIXES = new Set([
  "co.ke", "or.ke", "ac.ke", "go.ke", "ne.ke", "sc.ke", "me.ke", "info.ke", "mobi.ke",
  "co.uk", "org.uk", "ac.uk", "gov.uk", "me.uk", "com.au", "net.au", "org.au",
  "co.za", "org.za", "com.ng", "co.tz", "co.ug", "com.gh", "co.rw", "com.et",
  "com.br", "co.jp", "co.in", "com.cn", "com.sg", "com.my", "co.nz", "com.mx",
  "com.tr", "com.eg", "co.id", "com.ph", "com.pk", "com.sa", "com.ar",
]);

// Free hosting and site-builder platforms. Domain age belongs to the platform, not the site.
const PLATFORM_DOMAINS = [
  "blogspot.com", "wixsite.com", "weebly.com", "github.io", "pages.dev", "workers.dev",
  "netlify.app", "vercel.app", "firebaseapp.com", "web.app", "glitch.me", "000webhostapp.com",
  "wordpress.com", "square.site", "godaddysites.com", "webflow.io", "framer.website",
  "carrd.co", "mystrikingly.com", "jimdosite.com", "sites.google.com", "forms.gle",
  "typeform.com", "ngrok.io", "ngrok-free.app", "replit.app", "repl.co", "herokuapp.com",
  "azurewebsites.net", "r2.dev", "ipfs.io", "dweb.link", "linktr.ee", "telegra.ph",
];

const SHORTENERS = [
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly",
  "rebrand.ly", "shorturl.at", "rb.gy", "t.ly", "s.id", "tiny.cc", "lnkd.in", "bit.do",
];

// TLDs that show up far more often in abuse reports than in normal business use.
const RISKY_TLDS = new Set([
  "top", "xyz", "icu", "cyou", "buzz", "click", "link", "rest", "shop", "store", "online",
  "site", "live", "vip", "win", "loan", "work", "sbs", "cfd", "lol", "monster", "quest",
  "bond", "tk", "ml", "ga", "cf", "gq", "zip", "mov",
]);

// Brands people get impersonated as, with their real domains.
// Common words that also appear in honest names only count as a whole word.
const EXACT_ONLY = new Set(["booking", "equity", "apple", "outlook", "google", "posti", "meta", "temu"]);

const BRANDS = [
  { name: "Safaricom / M-Pesa", tokens: ["safaricom", "mpesa"], domains: ["safaricom.co.ke", "safaricom.com", "m-pesa.com"] },
  { name: "Kenya Revenue Authority", tokens: ["kra", "itax"], domains: ["kra.go.ke"] },
  { name: "eCitizen Kenya", tokens: ["ecitizen"], domains: ["ecitizen.go.ke"] },
  { name: "Equity Bank", tokens: ["equitybank", "equity"], domains: ["equitybank.co.ke", "equitygroupholdings.com"] },
  { name: "KCB", tokens: ["kcb", "kcbgroup"], domains: ["kcbgroup.com", "ke.kcbgroup.com"] },
  { name: "NCBA", tokens: ["ncba"], domains: ["ncbagroup.com"] },
  { name: "Co-op Bank", tokens: ["coopbank"], domains: ["co-opbank.co.ke"] },
  { name: "Airtel", tokens: ["airtel"], domains: ["airtel.co.ke", "airtelkenya.com", "airtel.com", "airtel.in", "airtel.africa"] },
  { name: "Jumia", tokens: ["jumia"], domains: ["jumia.com", "jumia.co.ke", "jumia.com.ng", "jumia.com.gh"] },
  { name: "HELB", tokens: ["helb"], domains: ["helb.co.ke"] },
  { name: "Posti", tokens: ["posti"], domains: ["posti.fi", "posti.com"] },
  { name: "Nordea", tokens: ["nordea"], domains: ["nordea.fi", "nordea.com", "nordea.se", "nordea.dk", "nordea.no"] },
  { name: "OP", tokens: ["osuuspankki", "op-pohjola"], domains: ["op.fi"] },
  { name: "Danske Bank", tokens: ["danskebank"], domains: ["danskebank.fi", "danskebank.com", "danskebank.dk"] },
  { name: "S-Pankki", tokens: ["spankki", "s-pankki"], domains: ["s-pankki.fi"] },
  { name: "Vero (Finnish Tax)", tokens: ["vero", "omavero"], domains: ["vero.fi"] },
  { name: "Kela", tokens: ["kela"], domains: ["kela.fi"] },
  { name: "Suomi.fi", tokens: ["suomifi"], domains: ["suomi.fi"] },
  { name: "Finnish Police", tokens: ["poliisi"], domains: ["poliisi.fi"] },
  { name: "Traficom", tokens: ["traficom"], domains: ["traficom.fi"] },
  { name: "PayPal", tokens: ["paypal"], domains: ["paypal.com", "paypal.me"] },
  { name: "Amazon", tokens: ["amazon"], domains: ["amazon.com", "amazon.co.uk", "amazon.de", "amazon.se", "amazon.fr", "amazon.it", "amazon.es", "amazon.in", "amazon.co.jp", "amazon.com.au", "amazon.ca", "amazon.nl", "amazon.pl", "amazonaws.com", "amazon.dev"] },
  { name: "Apple", tokens: ["apple", "icloud", "appleid"], domains: ["apple.com", "icloud.com"] },
  { name: "Microsoft", tokens: ["microsoft", "office365", "outlook"], domains: ["microsoft.com", "office.com", "live.com", "outlook.com", "microsoftonline.com", "office365.com"] },
  { name: "Google", tokens: ["google", "gmail"], domains: ["google.com", "gmail.com", "google.fi", "google.co.ke", "youtube.com"] },
  { name: "Facebook / Meta", tokens: ["facebook", "meta", "instagram"], domains: ["facebook.com", "meta.com", "instagram.com", "fb.com"] },
  { name: "WhatsApp", tokens: ["whatsapp"], domains: ["whatsapp.com", "whatsapp.net", "wa.me"] },
  { name: "Netflix", tokens: ["netflix"], domains: ["netflix.com"] },
  { name: "DHL", tokens: ["dhl"], domains: ["dhl.com", "dhl.fi", "dhl.de", "dhl.co.uk"] },
  { name: "FedEx", tokens: ["fedex"], domains: ["fedex.com"] },
  { name: "UPS", tokens: ["ups"], domains: ["ups.com"] },
  { name: "Binance", tokens: ["binance"], domains: ["binance.com"] },
  { name: "Coinbase", tokens: ["coinbase"], domains: ["coinbase.com"] },
  { name: "Booking.com", tokens: ["booking"], domains: ["booking.com"] },
  { name: "Airbnb", tokens: ["airbnb"], domains: ["airbnb.com", "airbnb.fi", "airbnb.co.uk"] },
  { name: "eBay", tokens: ["ebay"], domains: ["ebay.com", "ebay.co.uk", "ebay.de"] },
  { name: "AliExpress", tokens: ["aliexpress", "alibaba"], domains: ["aliexpress.com", "alibaba.com"] },
  { name: "Temu", tokens: ["temu"], domains: ["temu.com"] },
  { name: "Shein", tokens: ["shein"], domains: ["shein.com"] },
];

// Link wrappers used by ads and social apps. The real destination sits in a query parameter.
const WRAPPERS = [
  { host: /^(l|lm|m)\.facebook\.com$/, path: /^\/l\.php/, param: "u", name: "Facebook" },
  { host: /^l\.messenger\.com$/, path: /^\/l\.php/, param: "u", name: "Messenger" },
  { host: /^l\.instagram\.com$/, path: /^\//, param: "u", name: "Instagram" },
  { host: /^(www\.)?google\.[a-z.]+$/, path: /^\/url/, param: ["q", "url"], name: "Google" },
  { host: /^(www\.)?youtube\.com$/, path: /^\/redirect/, param: "q", name: "YouTube" },
  { host: /^(www\.)?linkedin\.com$/, path: /^\/safety\/go/, param: "url", name: "LinkedIn" },
  { host: /^out\.reddit\.com$/, path: /^\//, param: "url", name: "Reddit" },
  { host: /^(www\.)?tiktok\.com$/, path: /^\/link\//, param: "target", name: "TikTok" },
  { host: /^t\.umblr\.com$/, path: /^\/redirect/, param: "z", name: "Tumblr" },
];

// Sites where anyone can publish a page, profile, post or ad. Their own reputation
// says nothing about the person or business behind a page hosted there.
const SOCIAL = new Set([
  "facebook.com", "fb.com", "fb.me", "fb.watch", "instagram.com", "tiktok.com", "x.com", "twitter.com",
  "youtube.com", "youtu.be", "linkedin.com", "t.me", "telegram.me", "wa.me", "whatsapp.com", "threads.net",
  "reddit.com", "pinterest.com", "snapchat.com", "discord.gg", "discord.com", "medium.com", "substack.com",
  "vk.com", "ok.ru", "weibo.com", "line.me", "quora.com",
]);
const SOCIAL_NAMES = { "fb.com": "Facebook", "fb.me": "Facebook", "fb.watch": "Facebook", "x.com": "X", "twitter.com": "X", "youtu.be": "YouTube", "wa.me": "WhatsApp", "t.me": "Telegram", "telegram.me": "Telegram" };

export function socialPage(u) {
  const reg = registrableDomain(u.hostname);
  if (!SOCIAL.has(reg)) return null;
  const path = u.pathname.replace(/\/+$/, "");
  const home = path === "" || /^\/(home|feed|explore|watch)?$/.test(path);
  if (home && reg !== "wa.me" && reg !== "t.me") return null;
  const name = SOCIAL_NAMES[reg] || reg.split(".")[0].replace(/^./, (c) => c.toUpperCase());
  return { reg, name };
}

export function unwrap(u) {
  let via = null;
  for (let i = 0; i < 3; i++) {
    const host = u.hostname.toLowerCase();
    const w = WRAPPERS.find((x) => x.host.test(host) && x.path.test(u.pathname));
    if (!w) break;
    const params = Array.isArray(w.param) ? w.param : [w.param];
    let target = null;
    for (const p of params) { const v = u.searchParams.get(p); if (v) { target = v; break; } }
    if (!target) break;
    try {
      let t = target;
      if (!/^https?:\/\//i.test(t)) t = decodeURIComponent(t);
      const next = new URL(t);
      if (next.protocol !== "http:" && next.protocol !== "https:") break;
      via = via || w.name;
      u = next;
    } catch { break; }
  }
  return { url: u, via };
}

// ---------- helpers ----------

export function normaliseInput(raw) {
  if (typeof raw !== "string") return { error: "Please paste a link." };
  let s = raw.trim();
  if (!s) return { error: "Please paste a link." };
  if (s.length > 2048) return { error: "That link is too long." };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = "https://" + s;
  let u;
  try { u = new URL(s); } catch { return { error: "That doesn't look like a web link." }; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { error: "Only web links (http or https) can be checked." };
  const un = unwrap(u);
  u = un.url;
  if (u.username || u.password) {
    // Never keep credentials; flag it as a trick.
    u.username = ""; u.password = "";
    return { url: u, hadCredentials: true, via: un.via };
  }
  return { url: u, hadCredentials: false, via: un.via };
}

// Strip query strings and fragments before anything leaves our server, so tokens and personal data are not passed on.
export function scrubbed(u) {
  return u.protocol + "//" + u.host + u.pathname;
}

export function isIpHost(host) {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[") || /^[0-9a-f:]+$/i.test(host) && host.includes(":");
}

export function isBlockedHost(host) {
  const h = host.toLowerCase().replace(/\.$/, "");
  if (isIpHost(h)) return true;
  if (h === "localhost" || !h.includes(".")) return true;
  if (/\.(local|localhost|internal|lan|home|corp|test|invalid|onion)$/.test(h)) return true;
  return false;
}

export function registrableDomain(host) {
  const parts = host.toLowerCase().replace(/\.$/, "").split(".");
  if (parts.length <= 2) return parts.join(".");
  const last2 = parts.slice(-2).join(".");
  if (MULTI_SUFFIXES.has(last2)) return parts.slice(-3).join(".");
  return last2;
}

function endsWithDomain(host, d) {
  return host === d || host.endsWith("." + d);
}

export function platformFor(host, path) {
  const h = host.toLowerCase();
  if (h === "sites.google.com" || (h === "docs.google.com" && path.startsWith("/forms"))) return h;
  return PLATFORM_DOMAINS.find((d) => endsWithDomain(h, d)) || null;
}

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

function deconfuse(s) {
  return s.replace(/0/g, "o").replace(/1/g, "l").replace(/3/g, "e").replace(/5/g, "s").replace(/rn/g, "m").replace(/vv/g, "w");
}

export function brandLookalike(host) {
  const h = host.toLowerCase();
  const reg = registrableDomain(h);
  const labels = h.split(".");
  const tokens = labels.flatMap((l) => l.split("-")).filter(Boolean);
  const joined = deconfuse(labels.join(""));
  const regLabel = reg.split(".")[0];
  for (const b of BRANDS) {
    if (b.domains.some((d) => endsWithDomain(h, d) || reg === d)) return null; // the real thing
    for (const t of b.tokens) {
      const tt = t.replace(/-/g, "");
      const hit = tt.length >= 5 && !EXACT_ONLY.has(tt)
        ? joined.includes(tt) || deconfuse(regLabel) === tt || (regLabel.length >= 5 && lev(deconfuse(regLabel), tt) === 1)
        : tokens.some((x) => deconfuse(x) === tt) || deconfuse(regLabel) === tt;
      if (hit) return { ...b, exact: deconfuse(regLabel) === tt && regLabel === tt };
    }
  }
  return null;
}

export function daysBetween(a, b) {
  return Math.floor((b.getTime() - a.getTime()) / 86400000);
}

function humanAge(days) {
  if (days < 1) return "less than a day";
  if (days < 60) return days + (days === 1 ? " day" : " days");
  if (days < 730) return Math.round(days / 30) + " months";
  return Math.floor(days / 365) + " years";
}

// ---------- page analysis ----------

export function analysePage(html, pageHost) {
  const out = { title: null, passwordField: false, cardField: false, externalFormTarget: null, riskyPayments: [], urgency: false };
  const t = html.match(/<title[^>]*>([\s\S]{0,300}?)<\/title>/i);
  if (t) out.title = t[1].replace(/\s+/g, " ").trim().slice(0, 140) || null;
  out.passwordField = /<input[^>]+type\s*=\s*["']?password/i.test(html);
  out.cardField = /autocomplete\s*=\s*["']?cc-number|name\s*=\s*["'][^"']*(card_?number|cardnumber|ccnum|cvv|cvc)/i.test(html);
  const forms = [...html.matchAll(/<form[^>]+action\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
  for (const a of forms) {
    try {
      const u = new URL(a, "https://" + pageHost);
      if (registrableDomain(u.hostname) !== registrableDomain(pageHost)) { out.externalFormTarget = u.hostname; break; }
    } catch { /* ignore */ }
  }
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").toLowerCase();
  const pay = [
    ["crypto", /\b(bitcoin|btc|usdt|tether|ethereum|crypto ?wallet|wallet address)\b/],
    ["gift cards", /\b(gift ?cards?|steam card|itunes card|google play card)\b/],
    ["wire transfer", /\b(western union|moneygram|wire transfer)\b/],
  ];
  for (const [name, re] of pay) if (re.test(text)) out.riskyPayments.push(name);
  out.urgency = /\b(act now|within 24 hours|account (will be )?(suspended|blocked|closed)|verify your account|final notice|you have won|claim your prize|limited time only)\b/.test(text);
  return out;
}

// ---------- verdict ----------

export function decide(facts, trackRecord = false) {
  if (facts.some((f) => f.status === "bad")) return "no";
  // Yes only for a proven track record and nothing that warrants caution.
  if (trackRecord && !facts.some((f) => f.status === "warn")) return "yes";
  return "maybe";
}
