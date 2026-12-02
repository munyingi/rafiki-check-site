<img src="public/brand/rafiki-check-logo-512.png" width="96" alt="Rafiki Check logo">

# Rafiki Check

Free website and link checker, for anyone, anywhere. Paste a website or link and see the warning signs, explained in plain words. Answers are **No**, **Maybe** or **Yes**.

This repository holds the launch website: a landing page with the link checker, warning signs and what to do after losing money.

- Live site: https://rafikicheck.com
- Hosting: Cloudflare Pages
- Deploy steps: see [DEPLOY.md](DEPLOY.md)

## Structure

```
public/            static site (HTML, CSS, JS, security headers)
docs/images/       screenshots
```

## Screenshots

Add screenshots of the hero and the "If something went wrong" section to `docs/images/`.

Rafiki Check is independent and not affiliated with any bank or business with a similar name.

## Link checker

Paste a link on the home page, or open `https://rafikicheck.com/?url=example.com`. The API is `GET /api/check?url=...` or `POST /api/check` with `{"url": "..."}`.

It checks public blocklists (OpenPhish, URLhaus), domain registration (RDAP), certificate history (crt.sh), brand look-alikes, free hosting platforms and the page itself. It answers No, Maybe or Yes. Yes needs a track record: a top-10,000 site (Tranco list, refreshed monthly by `.github/workflows/top-sites.yml`), 2+ years old, same owner, no warning signs. Logic lives in `lib/checks.js` and `functions/api/check.js`.

![Checker result](docs/images/checker-result-desktop.png)

### Name search

Type just a name, like `rafikicheck`, and the site lists every matching address across 24 common endings (with age and warning flags) plus App Store apps with that name, and links to a Google Play search. API: `GET /api/lookup?q=name`. Shareable: `https://rafikicheck.com/?q=name`.

![Name search](docs/images/name-lookup.png)

## Brand files

Logo (SVG and PNG) in `public/brand/`, LinkedIn logo and banner in `docs/brand/`, link preview image at `public/og-image.png`.
