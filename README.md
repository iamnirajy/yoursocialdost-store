# Your Social Dost — growth store

Live site: https://www.yoursocialdost.in (yoursocialdost.vercel.app redirects there, except `/tickdost/api/*`)

- `index.html`: the whole website (one file). Edit it and commit to `main`; Vercel publishes it automatically in under a minute.
- `supabase-setup.sql`: the database setup for customer login and orders (already run on the Supabase project `your-social-dost`).

Prices, plans and the WhatsApp number are set at the top of the script in `index.html` (`PRODUCTS` and `WHATSAPP`).

## TickDost (WhatsApp API inbox)

- TickDost is sold as a product (category **Apps**, id `tickdost`) and runs at **/tickdost**. `vercel.json`
  forwards `/tickdost` to the separate TickDost Vercel project at https://tickdost.vercel.app.
- It uses this same Supabase project and login. Its tables all start with `td_` (setup SQL lives in the TickDost repo).
- TickDost is sold by **private payment link** from /admin → TickDost → Payment link. It switches on by itself
  for the link's email the moment they pay. You can also give, extend or stop access there by email.
- Marking a TickDost store order **Delivered** in /admin still switches the plan on (older WhatsApp orders).

## SEO and AI search

Search engines and AI crawlers mostly read raw HTML, but the catalogue, portfolio and FAQ are drawn by JavaScript. `scripts/seo_sync.py` writes HTML copies of them into `index.html` (between the `seo:*` comments), rebuilds the JSON-LD structured data, `llms.txt` and `sitemap.xml`.

After changing `PRODUCTS`, `WORK` or `FAQ` in `index.html`, run:

    pip install playwright && python -m playwright install chromium
    python3 scripts/seo_sync.py

`robots.txt` welcomes search and AI crawlers and keeps `/admin` and `/tickdost` out. Every page has a canonical URL on https://www.yoursocialdost.in.

### Service landing pages

`scripts/build_pages.py` holds the content of the five service pages (WhatsApp Business API, WhatsApp marketing, Vasai-Virar, real estate, Instagram comment-to-DM) and builds them as static HTML with `pages.css`. Prices come from `PRODUCTS`. After editing it or `PRODUCTS`, run `python3 scripts/build_pages.py` and then `python3 scripts/seo_sync.py`. TickDost prices stay off these pages, the structured data and `llms.txt` while it's in early access (`PRIVATE_PRICES`).

### Blog

`/blog` is `blog.html` and each post is `blog/<slug>.html`. The text lives in `scripts/blog_posts.py` (newest first) and
`scripts/build_blog.py` builds the pages with `pages.css` + `blog.css`. To add a post: add it to `POSTS`, save a 1200x630
cover as `blog/<slug>.jpg`, then run `python3 scripts/build_blog.py` and `python3 scripts/seo_sync.py`. Meta's WhatsApp
rates are in `RATES` at the top of `blog_posts.py`; the table, examples and calculator all read from there, except the
rates written in sentences, so search for the old number too.

## Online payments (Cashfree)

- **Server:** Supabase edge function `pay` (`supabase/functions/pay/index.ts`, deployed with JWT verification off).
  It prices the cart from `catalog.json` (built from `PRODUCTS` by `seo_sync.py`), creates the Cashfree order,
  and marks a payment paid only after asking Cashfree's API; `pay_mark_paid` also checks the amount.
- **Database:** `supabase-payments.sql` (tables `pay_orders`, `pay_links`, `biz_settings`, admin functions).
- **Pages:** the cart's **Pay** button (`index.html` + `pay.js`), `/pay?l=…` for private links, `/paid` after
  paying, `/receipt?o=…` printable receipt. `terms`, `refunds`, `contact` come from `scripts/build_legal.py`.
- **Secrets** (Supabase → Edge Functions → Secrets): `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`,
  `CASHFREE_ENV` = `sandbox` or `production`.
- The store's Pay button appears only when the function is configured **and** in `production`.
  To test in sandbox, open the store with `?paytest` in the address.
- **Webhook** for Cashfree's dashboard: `https://kicfxjxauadhbeqaiqpx.supabase.co/functions/v1/pay/webhook`.
- Owner emails for payments come from `email-alerts.gs` (paste the new version into Apps Script and redeploy).

## 3D home page

- `index.html` is the 3D home page; its scripts, 3D library, fonts and pictures are in `3d/`.
- `store.html` (`/store`) is the previous home page. It still runs login, the cart and online payment.
  `/store#cart` opens the cart. Both pages share the same saved cart.
- `login.html` (`/login`) is the customer login and account page. Email links return to `/`, which passes them
  on to `/login`, so the redirect address allowed in Supabase doesn't change. `/login?next=cart` returns to the cart.
- Prices live in `PRODUCTS` in `store.html` and in `3d/data.js`. After changing them, run
  `python3 scripts/seo_sync.py`, then `python3 scripts/home_sync.py`, which stops if they don't match.
