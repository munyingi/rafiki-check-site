# Rafiki Check website: deploy on Cloudflare Pages

Free hosting on Cloudflare Pages.

```
rafiki-check-site/
├── public/            the website (index.html, privacy.html, styles.css, script.js, favicon.svg, _headers)
```

## 1. Put it on GitHub

Create a repo (for example `munyingi/rafiki-check-site`) and push this folder to it.

## 2. Create the Pages project

1. **Compute → Workers & Pages → Create → Pages → Connect to Git**, pick the repo.
2. Build settings:
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Build output directory: **public**
3. Deploy. You get a `*.pages.dev` address.

## 3. Add your domain

Pages project → **Custom domains → Set up a domain** → `rafikicheck.com`, then add `www.rafikicheck.com` too. Because the domain is registered with Cloudflare, DNS is set up automatically.

## 4. Make hello@rafikicheck.com work (free)

Domain `rafikicheck.com` → **Email → Email Routing** → create `hello@rafikicheck.com` and forward it to your Gmail.

## Before you share the link

- Check the footer email works.
- Take screenshots of the hero, and the "If something went wrong" section for the repo's `docs/images/` folder and your LinkedIn post.
