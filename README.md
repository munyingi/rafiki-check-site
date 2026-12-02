# Rafiki Check

Free scam checker for websites and apps. Paste a link and get **Yes**, **Maybe** or **No**, with the reasons.

This repository holds the launch website: a landing page with scam warning signs, what to do after a scam (Kenya and Finland), and a waitlist.

- Live site: https://rafiki-check-site.pages.dev (rafikicheck.com coming soon)
- Hosting: Cloudflare Pages, with the waitlist stored in Workers KV
- Deploy steps: see [DEPLOY.md](DEPLOY.md)

## Structure

```
public/            static site (HTML, CSS, JS, security headers)
functions/api/     waitlist endpoint (POST /api/waitlist)
docs/images/       screenshots
```

## Screenshots

Add screenshots of the hero, the "Been scammed" section and the waitlist form to `docs/images/`.

Rafiki Check is independent and not affiliated with Rafiki Microfinance Bank.
