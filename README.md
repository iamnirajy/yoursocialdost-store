# Your Social Dost — growth store

Live site: https://yoursocialdost.vercel.app

- `index.html`: the whole website (one file). Edit it and commit to `main`; Vercel publishes it automatically in under a minute.
- `supabase-setup.sql`: the database setup for customer login and orders (already run on the Supabase project `your-social-dost`).

Prices, plans and the WhatsApp number are set at the top of the script in `index.html` (`PRODUCTS` and `WHATSAPP`).

## TickDost (WhatsApp API inbox)

- TickDost is sold as a product (category **Apps**, id `tickdost`) and runs at **/tickdost**. `vercel.json`
  forwards `/tickdost` to the separate TickDost Vercel project at https://tickdost.vercel.app.
- It uses this same Supabase project and login. Its tables all start with `td_` (setup SQL lives in the TickDost repo).
- Marking a TickDost order **Delivered** in /admin switches the customer's plan on for the months they bought.

## SEO and AI search

Search engines and AI crawlers mostly read raw HTML, but the catalogue, portfolio and FAQ are drawn by JavaScript. `scripts/seo_sync.py` writes HTML copies of them into `index.html` (between the `seo:*` comments), rebuilds the JSON-LD structured data, `llms.txt` and `sitemap.xml`.

After changing `PRODUCTS`, `WORK` or `FAQ` in `index.html`, run:

    pip install playwright && python -m playwright install chromium
    python3 scripts/seo_sync.py

`robots.txt` welcomes search and AI crawlers and keeps `/admin` and `/tickdost` out. Every page has a canonical URL on https://www.yoursocialdost.in.

### Service landing pages

`scripts/build_pages.py` holds the content of the five service pages (WhatsApp Business API, WhatsApp marketing, Vasai-Virar, real estate, Instagram comment-to-DM) and builds them as static HTML with `pages.css`. Prices come from `PRODUCTS`. After editing it or `PRODUCTS`, run `python3 scripts/build_pages.py` and then `python3 scripts/seo_sync.py`. TickDost prices stay off these pages, the structured data and `llms.txt` while it's in early access (`PRIVATE_PRICES`).
