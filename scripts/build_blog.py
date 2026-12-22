#!/usr/bin/env python3
"""Build the blog: blog.html (the list, at /blog) and blog/<slug>.html (each post).

Posts live in scripts/blog_posts.py. Package prices come from PRODUCTS in 3d/data.js.
Run after editing a post:  python3 scripts/build_blog.py  then  python3 scripts/seo_sync.py
Each post needs a 1200x630 cover at blog/<slug>.jpg.
"""
import datetime
import json
import re

from blog_posts import POSTS
from build_pages import BY_SLUG, load_products, rupees
from shell import HEAD, ROOT, SITE, e, end, footer, nav, wa_link

BLOG_TITLE = "Digital Marketing Blog for Local Businesses | Your Social Dost"
BLOG_DESC = ("Simple guides on WhatsApp, Meta ads, Google and websites for local businesses in India, "
             "with real prices and numbers.")


def nice_date(iso):
    d = datetime.date.fromisoformat(iso)
    return f"{d.day} {d:%B %Y}"


def minutes(p):
    body = re.sub(r'<p class="msg" data-l="hi".*?</p>', " ", p["body"], flags=re.S)  # one language only
    words = re.sub("<[^>]+>", " ", body + " ".join(q + " " + a for q, a in p["faq"])).split()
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
{HEAD}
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
<a class="skip" href="#main">Skip to content</a>
{nav("blog")}
<main id="main">
<article>
<section class="band hero chalk"><div class="post">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog">Blog</a> / <span>{e(p["crumb"])}</span></nav>
<h1>{e(p["h1"])}</h1>
<p class="lead">{e(p["lead"])}</p>
<div class="by"><img src="/niraj.jpg" alt="" width="46" height="46"><span><b>Niraj Yadav</b>{nice_date(p["date"])}, {minutes(p)} min read</span></div>
<img class="cover" src="/{path}.jpg" alt="{e(p["cover_alt"])}" width="1200" height="630">
</div></section>
<section class="band" style="padding-top:0"><div class="post">{body}
<h2 id="faq">Common questions</h2>
<div class="qa">{faq}</div>
<h2 id="sources">Sources</h2>
<ul class="sources">{sources}</ul>
</div></section>
</article>
<section class="band white"><div class="in"><h2>Related services</h2><div class="related">{related}</div></div></section>
{end(wa)}
</main>
{footer()}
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
        f'<div><div class="meta">{e(p["tag"])}, {minutes(p)} min read</div>'
        f'<h2>{e(p["h1"])}</h2><p>{e(p["card"])}</p></div></a>' for p in POSTS)
    return head(BLOG_TITLE, BLOG_DESC, "blog", SITE + "og.png", graph, og_type="website") + f"""<body>
<a class="skip" href="#main">Skip to content</a>
{nav("blog")}
<main id="main">
<section class="band hero"><div class="in one">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span>Blog</span></nav>
<h1>marketing answers, with real prices.</h1>
<p class="lead">Simple guides on WhatsApp, ads, Google and websites for local businesses in India.</p>
</div></section>
<section class="band"><div class="in posts">{cards}</div></section>
{end(wa_link("Hi Your Social Dost, I have a question about marketing my business."), "ask us anything.", "Send your question on WhatsApp. We’ll reply, and it might become the next post.")}
</main>
{footer()}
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
