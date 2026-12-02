# Rafiki Check

Free scam checker for websites and apps. Paste a website or link and see the warning signs, explained in plain words. Answers are **No** or **Maybe** for now; **Yes** comes once track-record checks exist.

This repository holds the launch website: a landing page with scam warning signs, what to do after a scam (Kenya and Finland).

- Live site: https://rafikicheck.com
- Hosting: Cloudflare Pages
- Deploy steps: see [DEPLOY.md](DEPLOY.md)

## Structure

```
public/            static site (HTML, CSS, JS, security headers)
docs/images/       screenshots
```

## Screenshots

Add screenshots of the hero and the "Been scammed" section to `docs/images/`.

Rafiki Check is independent and not affiliated with Rafiki Microfinance Bank.

## Link checker (early version)

Paste a link on the home page, or open `https://rafikicheck.com/?url=example.com`. The API is `GET /api/check?url=...` or `POST /api/check` with `{"url": "..."}`.

It checks scam blocklists (OpenPhish, URLhaus), domain registration (RDAP), certificate history (crt.sh), brand look-alikes, free hosting platforms and the page itself. For now it answers only No or Maybe. Logic lives in `lib/checks.js` and `functions/api/check.js`.

![Checker result](docs/images/checker-result-desktop.png)

