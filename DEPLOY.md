# Rafiki Check website: deploy on Cloudflare Pages

Free hosting on Cloudflare Pages, with a waitlist stored in Workers KV.

```
rafiki-check-site/
├── public/            the website (index.html, privacy.html, styles.css, script.js, favicon.svg, _headers)
└── functions/api/     waitlist.js  (handles POST /api/waitlist)
```

## 1. Put it on GitHub

Create a repo (for example `munyingi/rafiki-check-site`) and push this folder to it.

## 2. Create the waitlist storage

Cloudflare dashboard → **Storage & databases → Workers KV → Create** → name it `rafiki-waitlist`.

## 3. Create the Pages project

1. **Compute → Workers & Pages → Create → Pages → Connect to Git**, pick the repo.
2. Build settings:
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Build output directory: **public**
3. Deploy. You get a `*.pages.dev` address.

## 4. Connect the waitlist

Pages project → **Settings → Bindings → Add → KV namespace**
- Variable name: **WAITLIST**
- Namespace: **rafiki-waitlist**

Then **Deployments → Retry deployment** so the binding takes effect. Test the form on the `pages.dev` address.

## 5. Add your domain

Pages project → **Custom domains → Set up a domain** → `rafikicheck.com`, then add `www.rafikicheck.com` too. Because the domain is registered with Cloudflare, DNS is set up automatically.

## 6. Make hello@rafikicheck.com work (free)

Domain `rafikicheck.com` → **Email → Email Routing** → create `hello@rafikicheck.com` and forward it to your Gmail.

## See who joined

Workers KV → `rafiki-waitlist` → **KV pairs**. Each key is an email; the value holds country and consent time.

## Before you share the link

- Open the site on your phone and submit the form once.
- Check the footer email works.
- Take screenshots of the hero, the "Been scammed" section and the form for the repo's `docs/images/` folder and your LinkedIn post.
