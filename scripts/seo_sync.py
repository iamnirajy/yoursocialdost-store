#!/usr/bin/env python3
"""Keep the site's search-engine and AI-crawler copies in step with the page data.

The store draws its catalogue, portfolio and FAQ with JavaScript from the PRODUCTS, WORK
and FAQ arrays in index.html. Most search and AI crawlers read only the HTML, so this
script opens the page in a headless browser and writes into index.html:

  - the rendered service cards, portfolio and FAQ (between the seo:* comments),
  - the JSON-LD structured data (business, services and prices, TickDost, founder, FAQ),

and rebuilds llms.txt and sitemap.xml. Run it after changing PRODUCTS, WORK or FAQ:

  pip install playwright && python -m playwright install chromium
  python3 scripts/seo_sync.py
"""
import datetime
import functools
import html
import http.server
import json
import pathlib
import re
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://www.yoursocialdost.in/"
INDEX = ROOT / "index.html"
TODAY = datetime.date.today().isoformat()
PRIVATE_PRICES = {"tickdost"}  # products whose prices stay off structured data and llms.txt (pre-launch)
PAGES = [  # path, change frequency, priority, title, what it is
    ("", "weekly", "1.0", "Your Social Dost: digital marketing packages",
     "Services, prices, TickDost, lead estimator, portfolio and FAQ"),
    ("tickdost", "weekly", "0.9", "TickDost: WhatsApp Business API inbox",
     "TickDost homepage: team inbox, broadcasts, ad-lead tagging and early access"),
    ("book", "monthly", "0.8", "Book a free 15-minute growth call",
     "Pick a day and slot; Niraj WhatsApp-calls you"),
    ("prompts", "monthly", "0.7", "Free explainer video prompt library",
     "Prompts that turn a topic into an animated explainer video with Claude; 4 styles free, 16 in Pro"),
    ("story", "monthly", "0.6", "Field notes",
     "How Your Social Dost turns attention into enquiries for local brands"),
    ("contact", "yearly", "0.5", "Contact Your Social Dost",
     "WhatsApp, email, address and working hours"),
    ("terms", "yearly", "0.3", "Terms of service",
     "How orders, online payments, delivery and revisions work"),
    ("refunds", "yearly", "0.3", "Refund and cancellation policy",
     "When you can cancel, how refunds work and how long they take"),
    ("privacy", "yearly", "0.3", "Privacy policy",
     "How Your Social Dost, its Instagram DM assistant and TickDost handle data"),
]
# The service landing pages built by build_pages.py
import sys as _sys
_sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_pages import PAGES as _LANDING  # noqa: E402
PAGES[1:1] = [(p["slug"], "monthly", "0.9", p["title"].split(" | ")[0], p["desc"]) for p in _LANDING]
# The blog built by build_blog.py
from blog_posts import POSTS as _POSTS  # noqa: E402
PAGES[-4:-4] = [("blog", "weekly", "0.8", "Blog", "Guides on WhatsApp, ads, Google and websites for local businesses in India")] + [
    (f"blog/{p['slug']}", "monthly", "0.8", p["h1"], p["desc"]) for p in _POSTS]


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    handler.log_message = lambda *a, **k: None
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def read_page():
    httpd = serve()
    url = f"http://127.0.0.1:{httpd.server_address[1]}/index.html"
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        # Only the page itself: fonts, Supabase and analytics aren't needed to draw the cards.
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url, wait_until="load")
        page.wait_for_selector("#grid .card")
        data = page.evaluate("""() => ({
            grid: document.querySelector('#grid').innerHTML,
            work: document.querySelector('#workGrid').innerHTML,
        })""")
        # PRODUCTS and FAQ live inside the page script's block, out of reach of the page's globals,
        # so read their literals from the source and evaluate them on their own.
        src = INDEX.read_text(encoding="utf-8")
        for key, name in (("products", "PRODUCTS"), ("faq", "FAQ")):
            m = re.search(rf"\bconst {name} = (\[.*?\n\]);", src, re.S)
            if not m:
                raise SystemExit(f"Couldn't find const {name} in index.html")
            data[key] = page.evaluate(f"() => ({m.group(1)})")
        browser.close()
    httpd.shutdown()
    if errors:
        raise SystemExit("The page threw errors while rendering:\n" + "\n".join(errors))
    return data


def low(p):
    return min(pl[1] for pl in p["plans"])


def rupees(n):
    s = str(n)
    if len(s) > 3:  # Indian grouping: 1,23,456
        head, tail = s[:-3], s[-3:]
        head = re.sub(r"(\d)(?=(\d\d)+$)", r"\1,", head)
        s = head + "," + tail
    return "₹" + s


def plans_text(p):
    return "; ".join(f"{name} {rupees(price)}" for name, price in p["plans"])


def jsonld(products, faq):
    org = SITE + "#org"
    offers = []
    for p in products:
        service = {
            "@type": "Service",
            "name": p["name"],
            "description": p["desc"] + " Includes: " + ", ".join(p["pts"]) + ".",
            "serviceType": p["cat"],
            "provider": {"@id": org},
            "areaServed": {"@type": "Country", "name": "India"},
        }
        prices = sorted(pl[1] for pl in p["plans"])
        if p["id"] in PRIVATE_PRICES:
            offers.append({"@type": "Offer", "itemOffered": service, "url": SITE + "#catalog",
                           "description": "Early access. Ask on WhatsApp for pricing."})
            continue
        if len(prices) > 1:
            offer = {"@type": "AggregateOffer", "lowPrice": prices[0], "highPrice": prices[-1],
                     "offerCount": len(prices), "priceCurrency": "INR"}
        else:
            offer = {"@type": "Offer", "price": prices[0], "priceCurrency": "INR"}
        offer.update({"itemOffered": service, "url": SITE + "#catalog", "description": "Plans: " + plans_text(p)})
        offers.append(offer)
    td = next((p for p in products if p["id"] == "tickdost"), None)
    public = [p for p in products if p["id"] not in PRIVATE_PRICES]
    graph = [
        {
            "@type": "ProfessionalService",
            "@id": org,
            "name": "Your Social Dost",
            "alternateName": ["YSD", "dost."],
            "slogan": "Likes se zyada, leads.",
            "description": "AI + ads digital marketing agency for local businesses in Vasai-Virar and Mumbai: "
                           "Meta and Google Ads, WhatsApp Business API and automation, Instagram DM automation, "
                           "social media design, reels, explainer videos and websites, sold as fixed-price packages.",
            "url": SITE,
            "logo": {"@type": "ImageObject", "url": SITE + "apple-touch-icon.png"},
            "image": SITE + "og.png",
            "telephone": "+91 97672 42478",
            "email": "yoursocialdost@gmail.com",
            "priceRange": f"{rupees(min(low(p) for p in public))} – {rupees(max(max(pl[1] for pl in p['plans']) for p in public))}",
            "currenciesAccepted": "INR",
            "address": {"@type": "PostalAddress", "addressLocality": "Nalasopara East",
                        "addressRegion": "Maharashtra", "postalCode": "401209", "addressCountry": "IN"},
            "areaServed": [
                {"@type": "City", "name": "Vasai-Virar"},
                {"@type": "Place", "name": "Vasai"},
                {"@type": "Place", "name": "Virar"},
                {"@type": "Place", "name": "Nalasopara"},
                {"@type": "Place", "name": "Naigaon"},
                {"@type": "City", "name": "Mumbai"},
                {"@type": "Country", "name": "India"},
            ],
            "knowsAbout": ["Meta Ads", "Facebook Ads", "Instagram Ads", "Google Ads", "WhatsApp Business API",
                           "WhatsApp marketing", "WhatsApp automation", "Instagram comment-to-DM automation",
                           "Lead generation", "Real estate marketing", "Google Tag Manager", "Social media design",
                           "Reel editing", "Explainer videos", "Landing pages", "Website design"],
            "founder": {"@id": SITE + "#niraj"},
            "contactPoint": {"@type": "ContactPoint", "telephone": "+91 97672 42478", "contactType": "sales",
                             "areaServed": "IN", "availableLanguage": ["English", "Hindi"]},
            "sameAs": ["https://instagram.com/yoursocialdost", "https://linkedin.com/in/yoursocialdost"],
            "hasOfferCatalog": {"@type": "OfferCatalog", "name": "Your Social Dost packages",
                                "itemListElement": offers},
        },
        {
            "@type": "Person",
            "@id": SITE + "#niraj",
            "name": "Niraj Yadav",
            "jobTitle": "Founder and performance marketer",
            "image": SITE + "niraj.jpg",
            "url": SITE + "#about",
            "worksFor": {"@id": org},
            "sameAs": ["https://linkedin.com/in/yoursocialdost"],
        },
        {
            "@type": "WebSite",
            "@id": SITE + "#website",
            "url": SITE,
            "name": "Your Social Dost",
            "inLanguage": "en-IN",
            "publisher": {"@id": org},
        },
        {
            "@type": "WebPage",
            "@id": SITE + "#webpage",
            "url": SITE,
            "name": "Digital Marketing Agency in Vasai-Virar & Mumbai | Your Social Dost",
            "isPartOf": {"@id": SITE + "#website"},
            "about": {"@id": org},
            "primaryImageOfPage": SITE + "og.png",
            "inLanguage": "en-IN",
            "dateModified": TODAY,
        },
        {
            "@type": "FAQPage",
            "@id": SITE + "#faq",
            "mainEntity": [{"@type": "Question", "name": q,
                            "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq],
        },
    ]
    if td:
        graph.append({
            "@type": "SoftwareApplication",
            "@id": SITE + "#tickdost-app",
            "name": "TickDost",
            "applicationCategory": "BusinessApplication",
            "operatingSystem": "Web, Chrome",
            "description": "WhatsApp Business API inbox for Indian businesses on Meta's official Cloud API: "
                           "team inbox, broadcasts to opted-in contacts, approved templates and a Chrome side panel "
                           "for WhatsApp Web. Meta message charges are billed by Meta to the customer's own account.",
            "url": SITE + "#tickdost",
            "publisher": {"@id": org},
        })
    body = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    return '<script type="application/ld+json">' + body.replace("</", "<\\/") + "</script>"


def faq_html(faq):
    return "".join(f"<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>" for q, a in faq)


def put(src, name, content):
    pat = re.compile(rf"(<!-- seo:{name}:start[^>]*-->)(.*?)(<!-- seo:{name}:end -->)", re.S)
    if not pat.search(src):
        raise SystemExit(f"Marker seo:{name} not found in index.html")
    return pat.sub(lambda m: m.group(1) + content + m.group(3), src, count=1)


def llms_txt(products, faq):
    lines = [
        "# Your Social Dost",
        "",
        "> Your Social Dost (YSD, brand name \"dost.\") is an AI + ads digital marketing agency for local "
        "businesses, based in Nalasopara East, Vasai-Virar (Mumbai region, Maharashtra, India). It sells "
        "marketing services as fixed-price packages: Meta and Google Ads, WhatsApp Business API and "
        "automation, Instagram comment-to-DM automation, social media design, reels, explainer videos and websites. "
        "Founder: Niraj Yadav, performance marketer. Tagline: \"Likes se zyada, leads.\"",
        "",
        "- Serves: Vasai, Virar, Nalasopara, Naigaon and Mumbai, and businesses anywhere in India over WhatsApp and video calls.",
        "- Typical clients: shops, clinics, real estate agents and builders, coaching classes, restaurants and service brands.",
        "- How ordering works: add packages to the cart on the website and send the order on WhatsApp. "
        "Scope and price are confirmed on WhatsApp before any payment. Ad spend is paid by the client directly to Meta or Google and is not included in package prices.",
        "- Languages: English and Hindi.",
        "",
        "## Services and prices (INR)",
        "",
    ]
    for p in products:
        price = "Early access: ask on WhatsApp for pricing" if p["id"] in PRIVATE_PRICES else "Plans: " + plans_text(p)
        lines.append(f"- **{p['name']}** ({p['cat']}): {p['desc']} Includes: {', '.join(p['pts'])}. {price}.")
    lines += [
        "",
        "Prices are listed on the website as sample prices; final scope and price are confirmed on WhatsApp.",
        "",
        "## TickDost",
        "",
        "TickDost is Your Social Dost's own WhatsApp Business API inbox for Indian businesses. It connects a "
        "business's own WhatsApp number through Meta's official Cloud API, with a team inbox and live 24-hour reply "
        "timer, broadcasts with approved templates to opted-in contacts (cost shown before sending), automatic tagging "
        "of click-to-WhatsApp ad leads, and a Chrome side panel for WhatsApp Web. Meta bills message charges to the "
        "customer's own WhatsApp Business account. TickDost is not affiliated with WhatsApp or Meta.",
        "",
        "## Pages",
        "",
    ]
    for path, _, _, title, what in PAGES:
        lines.append(f"- [{title}]({SITE}{path}): {what}")
    lines += ["", "## Frequently asked questions", ""]
    for q, a in faq:
        lines += [f"### {q}", "", a, ""]
    lines += [
        "## Contact",
        "",
        "- Website: https://www.yoursocialdost.in/",
        "- WhatsApp: +91 97672 42478 (https://wa.me/919767242478)",
        "- Email: yoursocialdost@gmail.com",
        "- Instagram: https://instagram.com/yoursocialdost",
        "- LinkedIn: https://linkedin.com/in/yoursocialdost",
        "- Free 15-minute growth call: https://www.yoursocialdost.in/book",
        "",
    ]
    return "\n".join(lines)


def sitemap():
    rows = "".join(
        f"  <url><loc>{SITE}{path}</loc><lastmod>{TODAY}</lastmod><changefreq>{freq}</changefreq><priority>{prio}</priority></url>\n"
        for path, freq, prio, _, _ in PAGES)
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + rows + "</urlset>\n")


def catalog(products):
    """Prices the payment server charges. Built from PRODUCTS so the store and checkout never
    disagree. Early-access products keep their prices private and can't be paid from the cart."""
    out = []
    for p in products:
        early = bool(p.get("early"))
        out.append({
            "id": p["id"], "name": p["name"], "early": early,
            "plans": [[pl[0], None if early else int(pl[1])] for pl in p["plans"]],
        })
    return json.dumps({"updated": TODAY, "currency": "INR", "products": out}, ensure_ascii=False, indent=1) + "\n"


def main():
    data = read_page()
    products, faq = data["products"], data["faq"]
    src = INDEX.read_text(encoding="utf-8")
    src = put(src, "jsonld", jsonld(products, faq))
    src = put(src, "grid", data["grid"].strip())
    src = put(src, "work", data["work"].strip())
    src = put(src, "faq", faq_html(faq))
    INDEX.write_text(src, encoding="utf-8")
    (ROOT / "llms.txt").write_text(llms_txt(products, faq), encoding="utf-8")
    (ROOT / "sitemap.xml").write_text(sitemap(), encoding="utf-8")
    (ROOT / "catalog.json").write_text(catalog(products), encoding="utf-8")
    print(f"Updated index.html ({len(products)} services, {len(faq)} FAQs), llms.txt, sitemap.xml and catalog.json")


if __name__ == "__main__":
    main()
