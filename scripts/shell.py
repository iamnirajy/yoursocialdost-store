#!/usr/bin/env python3
"""The parts every page shares: package data, head links, top bar, footer, package boxes.

Packages, prices and answers live in ONE place: 3d/data.js. Every script reads them from there.
Run this file to refresh the top bar and footer in the pages that are edited by hand:
  python3 scripts/shell.py
"""
import base64, html, json, pathlib, re, subprocess, urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://www.yoursocialdost.in/"
WA = "919767242478"
e = html.escape


def load_data():
    src = base64.b64encode((ROOT / "3d" / "data.js").read_bytes()).decode()
    code = f"import('data:text/javascript;base64,{src}').then(m=>process.stdout.write(JSON.stringify([m.PRODUCTS,m.FAQ])))"
    out = subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout
    return json.loads(out.replace("\u2011", "-"))  # non-breaking hyphens are only for the home page's boxes


def wa_link(text):
    return f"https://wa.me/{WA}?text=" + urllib.parse.quote(text)


HEAD = """<meta name="theme-color" content="#CCFF00">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/3d/fonts/source-serif-4-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/3d/site.css">
<script src="/3d/site.js" defer></script>"""

MENU = [("/#packages", "Packages"), ("/whatsapp-business-api", "WhatsApp API"), ("/blog", "Blog"), ("/book", "Book a call"), ("/login", "Log in")]


def nav(current=""):
    links = "".join(f'<a href="{h}"' + (" data-acct" if h == "/login" else "") + (' aria-current="page"' if h == "/" + current else "") + f">{t}</a>" for h, t in MENU)
    return ('<header class="nav"><a class="mark" href="/" aria-label="yoursocialdost, home">yoursocialdost<i></i></a>'
            f'<nav id="nav" aria-label="Main">{links}</nav>'
            '<button id="menu" type="button" aria-label="Menu" aria-expanded="false" aria-controls="nav"><svg viewBox="0 0 20 20"><path d="M2 6h16M2 14h16"/></svg></button>'
            '<a class="mine" href="/cart">My list <b id="count">0</b></a></header>')


def footer():
    return """<footer><div class="in">
  <div><a class="mark" href="/">yoursocialdost<i></i></a><p>AI and ads marketing for local businesses in Vasai, Virar, Nalasopara, Naigaon and Mumbai. Nalasopara East, Palghar, Maharashtra 401209.</p></div>
  <div><h3>Talk to us</h3><a href="https://wa.me/919767242478">+91 97672 42478</a><a href="mailto:yoursocialdost@gmail.com">yoursocialdost@gmail.com</a><a href="https://instagram.com/yoursocialdost">@yoursocialdost</a><a href="/book">Book a call</a></div>
  <div><h3>Services</h3><a href="/whatsapp-business-api">WhatsApp Business API</a><a href="/whatsapp-marketing-agency">WhatsApp marketing</a><a href="/instagram-comment-to-dm">Comment to DM</a><a href="/real-estate-digital-marketing">For real estate</a><a href="/digital-marketing-agency-vasai-virar">Vasai-Virar</a></div>
  <div><h3>More</h3><a href="/login" data-acct>Log in</a><a href="/#packages">All packages</a><a href="/tickdost">TickDost</a><a href="/prompts">Free prompts</a><a href="/blog">Blog</a><a href="/story">Field notes</a></div>
  <div><h3>Policies</h3><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/refunds">Refunds</a><a href="/contact">Contact</a></div>
</div></footer>"""


SKIN = {"Ads": ("#CCFF00", "#0D0D0B"), "WhatsApp and DMs": ("#FF3D9A", "#0D0D0B"), "Design": ("#0D0D0B", "#F5F2EA"),
        "Video": ("#CCFF00", "#0D0D0B"), "Websites": ("#FF3D9A", "#0D0D0B"), "Digital": ("#0D0D0B", "#CCFF00")}


def box(p):
    bg, on = SKIN[p["cat"]]
    return (f'<a class="box" href="/#p-{p["id"]}" aria-label="{e(p["name"])}: see the package" style="--bg:{bg};--on:{on}"><span class="f"><img src="/3d/img/box/{p["id"]}-s.webp" alt=""><strong>{e(p["name"])}</strong></span>'
            f'<span class="l"></span><span class="r"></span><span class="t"></span><span class="o"><img src="/3d/img/box/{p["id"]}.webp" width="660" height="660" alt=""></span></a>')


def stand(products, ids):
    return '<div class="stand">' + "".join(box(products[i]) for i in ids) + "</div>"


def end(wa, title="chalo, baat karte hain.", text="Fifteen minutes on WhatsApp, free. Tell us about your business and what you’ve tried so far."):
    return (f'<section class="band end"><div class="in"><div><h2>{e(title)}</h2><p>{e(text)}</p><div class="row"><a class="btn" href="{wa}" rel="noopener">Chat on WhatsApp</a>'
            '<a class="btn line" href="/book">Book a free call</a></div></div><img src="/3d/img/bolu-wave.webp" width="612" height="641" alt="" loading="lazy"></div></section>')


def sync():
    """Pages edited by hand carry <!-- nav:start current --> and <!-- footer:start --> markers."""
    done = []
    for f in sorted(ROOT.glob("*.html")):
        s = f.read_text(encoding="utf-8")
        t = re.sub(r"(<!-- nav:start ?([\w-]*) ?-->).*?(<!-- nav:end -->)", lambda m: m[1] + nav(m[2]) + m[3], s, flags=re.S)
        t = re.sub(r"(<!-- footer:start -->).*?(<!-- footer:end -->)", lambda m: m[1] + footer() + m[2], t, flags=re.S)
        t = re.sub(r"(<!-- head:start -->).*?(<!-- head:end -->)", lambda m: m[1] + "\n" + HEAD + "\n" + m[2], t, flags=re.S)
        if "nav:start" in s: done.append(f.name)
        if t != s: f.write_text(t, encoding="utf-8")
    print("Top bar and footer refreshed in", ", ".join(done))


if __name__ == "__main__":
    sync()
