#!/usr/bin/env python3
"""Build the blog: blog.html (the list, at /blog) and blog/<slug>.html (each post).

Posts live in scripts/blog_posts.py. Package prices come from PRODUCTS in index.html.
Run after editing a post:  python3 scripts/build_blog.py  then  python3 scripts/seo_sync.py
Each post needs a 1200x630 cover at blog/<slug>.jpg.
"""
import datetime
import json
import re

from blog_posts import POSTS
from build_pages import BY_SLUG, ROOT, SITE, e, footer_html, header_html, load_products, rupees, wa_link

BLOG_TITLE = "Marketing Blog for Local Businesses | Your Social Dost"
BLOG_DESC = ("Simple guides on WhatsApp, Meta ads, Google and websites for local businesses in India, "
             "with real prices and numbers.")


def nice_date(iso):
    d = datetime.date.fromisoformat(iso)
    return f"{d.day} {d:%B %Y}"


def minutes(p):
    words = re.sub("<[^>]+>", " ", p["body"] + " ".join(q + " " + a for q, a in p["faq"])).split()
    return max(1, round(len(words) / 220))


def head(title, desc, path, image, graph, og_type="article", extra=""):
    url = SITE + path
    ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False,
                    separators=(",", ":")).replace("</", "<\\/")
    return f"""<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="Your Social Dost">
<meta property="og:locale" content="en_IN">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e(title.split(" | ")[0])}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
{extra}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{image}">
<meta name="theme-color" content="#0D0D0B">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,600..800;1,8..60,500..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/pages.css">
<link rel="stylesheet" href="/blog.css">
<script type="application/ld+json">{ld}</script>
</head>
"""


def crumbs_ld(*items):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": n, "item": SITE + p} for i, (n, p) in enumerate(items, 1)]}


def render_post(p, products):
    path = f"blog/{p['slug']}"
    url, img, org = SITE + path, f"{SITE}{path}.jpg", SITE + "#org"
    wa = wa_link(p["wa"])
    body = p["body"].replace("{{wa}}", wa)
    body = re.sub(r"\{\{price:(\w+)\}\}", lambda m: rupees(min(pl[1] for pl in products[m[1]]["plans"])), body)
    graph = [
        {"@type": "BlogPosting", "@id": url + "#post", "headline": p["h1"], "description": p["desc"],
         "image": img, "datePublished": p["date"], "dateModified": p.get("updated", p["date"]),
         "inLanguage": "en-IN", "mainEntityOfPage": url, "isPartOf": {"@id": SITE + "blog#blog"},
         "author": {"@type": "Person", "@id": SITE + "#niraj", "name": "Niraj Yadav", "url": SITE + "#about"},
         "publisher": {"@type": "Organization", "@id": org, "name": "Your Social Dost",
                       "logo": {"@type": "ImageObject", "url": SITE + "apple-touch-icon.png"}}},
        crumbs_ld(("Home", ""), ("Blog", "blog"), (p["crumb"], path)),
        {"@type": "FAQPage", "@id": url + "#faq", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in p["faq"]]},
    ]
    faq = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in p["faq"])
    sources = "".join(f'<li><a href="{u}" rel="noopener">{e(t)}</a>: {e(w)}</li>' for t, u, w in p["sources"])
    related = "".join(
        f'<a href="/{r}"><b>{e(BY_SLUG[r]["crumb"])}</b><span>{e(BY_SLUG[r]["desc"][:110].rsplit(" ", 1)[0])}…</span></a>'
        for r in p["related"])
    script = f"<script>{p['script']}</script>\n" if p.get("script") else ""
    extra = f'<meta property="article:published_time" content="{p["date"]}">\n'
    return head(p["title"], p["desc"], path, img, graph, extra=extra) + f"""<body>
{header_html("blog")}
<main>
<article>
<section class="band post-hero"><div class="post">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog">Blog</a> / <span>{e(p["crumb"])}</span></nav>
<h1>{e(p["h1"])}</h1>
<p class="lead">{e(p["lead"])}</p>
<div class="by"><img src="/niraj.jpg" alt="" width="42" height="42"><span><b>Niraj Yadav</b>{nice_date(p["date"])} · {minutes(p)} min read</span></div>
<img class="cover" src="/{path}.jpg" alt="{e(p["cover_alt"])}" width="1200" height="630">
</div></section>
<section class="band" style="padding-top:0"><div class="post">{body}
<h2 id="faq">Common questions</h2>
<div class="faq">{faq}</div>
<h2 id="sources">Sources</h2>
<ul class="sources">{sources}</ul>
</div></section>
</article>
<section class="band"><div class="wrap final"><div><h2>Let's get you more enquiries.</h2><p>Message us on WhatsApp or book a free 15-minute call. We'll tell you honestly where to start.</p></div><div class="cta"><a class="btn" href="{wa}" rel="noopener">Chat on WhatsApp</a><a class="btn" href="/book">Book a call</a></div></div></section>
<section class="band"><div class="wrap"><h2>Related services</h2><div class="related">{related}</div></div></section>
</main>
{footer_html()}
{script}</body>
</html>
"""


def render_index():
    url = SITE + "blog"
    graph = [
        {"@type": "Blog", "@id": url + "#blog", "url": url, "name": "Your Social Dost blog", "description": BLOG_DESC,
         "inLanguage": "en-IN", "publisher": {"@id": SITE + "#org"},
         "blogPost": [{"@type": "BlogPosting", "@id": f"{SITE}blog/{p['slug']}#post", "headline": p["h1"],
                       "url": f"{SITE}blog/{p['slug']}", "datePublished": p["date"]} for p in POSTS]},
        crumbs_ld(("Home", ""), ("Blog", "blog")),
    ]
    cards = "".join(
        f'<a class="pcard" href="/blog/{p["slug"]}"><img src="/blog/{p["slug"]}.jpg" alt="" width="1200" height="630">'
        f'<div><div class="meta">{e(p["tag"])} · {nice_date(p["date"])} · {minutes(p)} min read</div>'
        f'<h2>{e(p["h1"])}</h2><p>{e(p["card"])}</p></div></a>' for p in POSTS)
    return head(BLOG_TITLE, BLOG_DESC, "blog", SITE + "og.png", graph, og_type="website") + f"""<body>
{header_html("blog")}
<main>
<section class="band hero blog-hero"><div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span>Blog</span></nav>
<h1>Marketing answers, <em>with real prices.</em></h1>
<p class="lead">Simple guides on WhatsApp, ads, Google and websites for local businesses in India.</p>
</div></section>
<section class="band" style="padding-top:0"><div class="wrap posts">{cards}</div></section>
<section class="band" style="padding-top:0"><div class="wrap" style="max-width:760px">
<h2>What you'll find here</h2>
<p>Your Social Dost is a digital marketing agency in Nalasopara, Vasai-Virar. This blog answers the questions local business owners ask us most, with real prices and real numbers instead of theory: what WhatsApp Business API messages cost, how much to spend on Meta and Google ads, how to get leads for real estate projects, and how to turn Instagram comments and DMs into enquiries.</p>
<p>Every guide is written for shops, clinics, salons, coaching classes, restaurants, real estate agents and service brands in India. Prices are checked against the platforms' own rate cards and updated when they change.</p>
<p>Need help putting a guide into practice? See <a href="/digital-marketing-agency-vasai-virar">our services in Vasai-Virar</a>, <a href="/whatsapp-marketing-agency">WhatsApp marketing</a> or <a href="/real-estate-digital-marketing">real estate marketing</a>, or <a href="/book">book a free 15-minute call</a>.</p>
</div></section>
<section class="band"><div class="wrap final"><div><h2>Have a question we should answer?</h2><p>Send it on WhatsApp. We'll reply, and it might become the next post.</p></div><div class="cta"><a class="btn" href="{wa_link("Hi Your Social Dost, I have a question for your blog: ")}" rel="noopener">Ask on WhatsApp</a></div></div></section>
</main>
{footer_html()}
</body>
</html>
"""


def main():
    products = load_products()
    (ROOT / "blog").mkdir(exist_ok=True)
    (ROOT / "blog.html").write_text(render_index(), encoding="utf-8")
    for p in POSTS:
        if not (ROOT / "blog" / f"{p['slug']}.jpg").exists():
            raise SystemExit(f"Missing cover image blog/{p['slug']}.jpg")
        (ROOT / "blog" / f"{p['slug']}.html").write_text(render_post(p, products), encoding="utf-8")
    print("Built /blog and", ", ".join(p["slug"] for p in POSTS))


if __name__ == "__main__":
    main()
