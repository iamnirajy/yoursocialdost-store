#!/usr/bin/env python3
"""Build the Terms, Refund policy and Contact pages (same look as privacy.html).

Edit the text in PAGES below, then run:  python3 scripts/build_legal.py
Payment gateways (Cashfree) check that these pages exist and match how the store works.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://www.yoursocialdost.in"
UPDATED = "15 December 2026"
WA = '<a href="https://wa.me/919767242478">+91 97672 42478</a>'
MAIL = '<a href="mailto:yoursocialdost@gmail.com">yoursocialdost@gmail.com</a>'
ADDRESS = "Nalasopara East, Palghar, Maharashtra 401209, India"

PAGES = [
    {
        "slug": "terms",
        "title": "Terms of Service",
        "desc": "How ordering, online payment, delivery, revisions, PingDost and TickDost work at Your Social Dost.",
        "updated": "16 December 2026",
        "body": f"""
<p>These terms apply when you buy a package or digital product, or use PingDost or TickDost, from <strong>Your Social Dost</strong>
({ADDRESS}; "we", "us") on yoursocialdost.in or on WhatsApp. By placing an order or using PingDost or TickDost you agree to them.</p>

<h2>Packages and prices</h2>
<ul>
<li>Every package, what it includes and its price in Indian rupees is listed on <a href="/">our store</a>.</li>
<li>The amount shown at checkout is the amount you pay. If GST applies to your order, it is shown before you pay.</li>
<li><strong>Ad spend is never included.</strong> Your ad budget is paid by you directly to Meta or Google from your own ad account.</li>
<li>For custom work we agree the scope and price with you in writing (WhatsApp or email) before you pay.</li>
</ul>

<h2>Ordering and payment</h2>
<ul>
<li>You can pay online at checkout, or send your cart on WhatsApp and pay after we confirm the scope.</li>
<li>Online payments are processed by Cashfree Payments, an RBI-authorised payment aggregator. You enter your UPI, card or bank details on Cashfree's secure page; we never see or store them.</li>
<li>Your order is confirmed once the payment succeeds. You receive a receipt on screen and can download it any time from the link we show you.</li>
<li>For TickDost and custom quotes we may send you a private payment link. It is for you only; please don't share it.</li>
</ul>

<h2>Delivery</h2>
<ul>
<li>All our services are delivered digitally: there is nothing to ship.</li>
<li>After payment we contact you on WhatsApp within 1 working day to collect what we need (brand details, content, and access to your ad accounts or pages).</li>
<li>Timelines depend on the package and are confirmed on WhatsApp before work starts. The clock starts once we have what we need from you.</li>
<li>Digital products, such as the prompt library, are shared by WhatsApp or email, usually within 24 hours of payment.</li>
</ul>

<h2>What we need from you</h2>
<ul>
<li>Accurate information about your business, timely approvals, and the access needed to do the work.</li>
<li>Content you give us (logos, photos, text) must be yours or licensed to you.</li>
<li>Your ads and messages must follow the law and the policies of Meta, Google and WhatsApp. We may refuse or stop work that doesn't.</li>
</ul>

<h2>Results</h2>
<p>We work to get you more enquiries and sales, but ad platforms, budgets and markets are outside our control,
so we don't guarantee a specific number of leads, sales, followers or rankings.</p>

<h2>Revisions</h2>
<p>Each package lists its revision rounds (for example, social post packs include 2). Extra rounds or new
requests outside the agreed scope are quoted separately.</p>

<h2>PingDost</h2>
<ul>
<li>PingDost replies to comments and messages on the Instagram professional account you connect, using the keywords, replies and links you set up. Connect only accounts you own or are allowed to manage.</li>
<li>You are responsible for what you send. Your replies and links must follow the law and Instagram's and Meta's policies, and must not be spam, misleading or harmful. We may suspend accounts that break these rules.</li>
<li>Instagram sets limits on automated messages and can change or stop access at any time, so we can't promise that every message will be delivered.</li>
<li>You can disconnect your Instagram account at any time in PingDost or in your Meta settings. How we handle data is in our <a href="/privacy">Privacy Policy</a>.</li>
<li>PingDost is made by Your Social Dost and is not affiliated with or endorsed by Instagram or Meta.</li>
</ul>

<h2>TickDost</h2>
<ul>
<li>A TickDost plan gives your business access to the software for the period you paid for. Your access date is shown in TickDost.</li>
<li>WhatsApp message charges are billed by Meta to your own WhatsApp Business account at Meta's rates; they are not part of the TickDost price.</li>
<li>You may message only people who opted in to hear from you. We may suspend accounts used for spam or anything that breaks WhatsApp's policies.</li>
</ul>

<h2>Ownership</h2>
<p>Once your order is paid in full, the final files we make for you are yours to use. We may show the work in our
portfolio unless you ask us not to. Stock assets, fonts and software tools keep their own licences.</p>

<h2>Cancellations and refunds</h2>
<p>See our <a href="/refunds">Refund and Cancellation Policy</a>.</p>

<h2>Liability</h2>
<p>To the extent the law allows, our total liability for any order is limited to the amount you paid for that order.
We are not liable for indirect losses such as lost profit, or for actions taken by Meta, Google or WhatsApp on your accounts.</p>

<h2>Law</h2>
<p>These terms are governed by the laws of India, and the courts of Palghar, Maharashtra have jurisdiction.</p>

<h2>Contact</h2>
<p>Questions about these terms: WhatsApp {WA} or email {MAIL}.</p>
""",
    },
    {
        "slug": "refunds",
        "title": "Refund and Cancellation Policy",
        "desc": "When you can cancel an order from Your Social Dost, how refunds work and how long they take.",
        "body": f"""
<p>We want you to be happy with what you buy. This policy explains when you can cancel and how refunds work.
If we agreed different terms with you in writing for a custom order, those terms apply instead.</p>

<h2>Cancel before work starts: full refund</h2>
<p>Cancel within <strong>48 hours of paying</strong> and before we have started work, and we refund the full amount.</p>

<h2>After work has started</h2>
<ul>
<li><strong>One-time work</strong> (designs, videos, websites, setups): the part already done is not refundable. If you cancel midway, we refund the share of the price for work not yet started.</li>
<li><strong>Monthly plans</strong> (ads management and similar): a month that has started is not refundable. Months paid in advance that haven't started are refunded in full.</li>
<li><strong>Digital products</strong> (such as the prompt library): not refundable once access has been shared, because they can't be returned. If you didn't receive it, we'll send it or refund you.</li>
<li><strong>TickDost plans:</strong> full refund if you cancel within 7 days of paying and haven't connected a WhatsApp number. After that, your plan stays active until its end date and isn't refunded.</li>
<li><strong>Ad spend</strong> is paid by you directly to Meta or Google, so we can't refund it.</li>
</ul>

<h2>Failed or double payments</h2>
<p>If money left your account but the payment failed, or you were charged twice, it is usually returned
automatically by Cashfree and your bank within 5 to 7 working days. If it isn't, contact us with the payment
details and we'll sort it out.</p>

<h2>How to cancel or ask for a refund</h2>
<p>WhatsApp {WA} or email {MAIL} with your name and the receipt number (it starts with <strong>YSD/</strong>).
We reply within 2 working days.</p>

<h2>When you get your money</h2>
<p>Approved refunds are sent within 5 to 7 working days to the same UPI, card or bank account you paid from.
Your bank may take a few more days to show it.</p>
""",
    },
    {
        "slug": "contact",
        "title": "Contact Us",
        "desc": "Contact Your Social Dost in Nalasopara East, Vasai-Virar, Mumbai: WhatsApp, email and address.",
        "body": f"""
<p>Your Social Dost is a digital marketing agency run by Niraj Yadav, working with local businesses in
Vasai-Virar and Mumbai and with clients across India.</p>

<h2>Talk to us</h2>
<ul>
<li><strong>WhatsApp / phone:</strong> {WA}</li>
<li><strong>Email:</strong> {MAIL}</li>
<li><strong>Instagram:</strong> <a href="https://instagram.com/yoursocialdost">@yoursocialdost</a></li>
<li><strong>Free 15-minute call:</strong> <a href="/book">book a slot</a> and we'll WhatsApp-call you.</li>
</ul>

<h2>Hours</h2>
<p>Free 15-minute calls run every day from 9 AM to 12 midnight India time. We speak Hindi and English.</p>

<h2>What we can help with</h2>
<ul>
<li><a href="/digital-marketing-agency-vasai-virar">Digital marketing for businesses in Vasai-Virar</a></li>
<li><a href="/real-estate-digital-marketing">Real estate marketing for agents and builders</a></li>
<li><a href="/whatsapp-marketing-agency">WhatsApp marketing and automation</a></li>
<li><a href="/whatsapp-business-api">WhatsApp Business API with TickDost</a></li>
<li><a href="/instagram-comment-to-dm">Instagram comment-to-DM automation</a></li>
<li><a href="/#catalog">All packages and prices</a></li>
</ul>

<h2>Address</h2>
<p>Your Social Dost<br>{ADDRESS}</p>

<h2>Orders and payments</h2>
<p>For help with an order, a payment or a refund, message us with your receipt number (it starts with
<strong>YSD/</strong>). See also our <a href="/terms">Terms of Service</a>, <a href="/refunds">Refund and Cancellation
Policy</a> and <a href="/privacy">Privacy Policy</a>.</p>
""",
    },
]

TEMPLATE = """<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · Your Social Dost</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Your Social Dost">
<meta property="og:locale" content="en_IN">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{title} · Your Social Dost">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{site}/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{site}/og.png">
<script type="application/ld+json">{jsonld}</script>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<style>
:root{{color-scheme:dark;--bg:#0D0D0B;--ink:#F5F2EA;--mute:#A3A39A;--line:#33332E;--y:#CCFF00;
--fd:"New York",ui-serif,"Source Serif 4",Georgia,serif;--ft:"SF Pro Text",-apple-system,BlinkMacSystemFont,Inter,system-ui,sans-serif}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 var(--ft)}}
main{{max-width:760px;margin:0 auto;padding:48px 22px 80px}}
a{{color:var(--y)}}h1{{font:600 clamp(28px,5vw,36px)/1.18 var(--fd);margin:0 0 6px}}h2{{font:600 22px/1.3 var(--fd);margin:34px 0 8px}}
.mute{{color:var(--mute)}}.logo{{font:700 22px var(--fd);text-decoration:none;color:var(--ink)}}.logo span{{color:var(--y)}}
ul{{padding-left:20px}}li{{margin:4px 0}}hr{{border:0;border-top:1px solid var(--line);margin:36px 0}}
.links a{{margin-right:14px}}
</style>
</head>
<body>
<main>
<a class="logo" href="/">dost<span>.</span></a>
<h1 style="margin-top:28px">{title}</h1>
<p class="mute">Last updated: {updated}</p>
{body}
<hr>
<p class="links"><a href="/">Store</a><a href="/terms">Terms</a><a href="/refunds">Refunds</a><a href="/privacy">Privacy</a><a href="/contact">Contact</a></p>
<p class="mute">likes se zyada, leads.</p>
</main>
</body>
</html>
"""


def build(p):
    url = f"{SITE}/{p['slug']}"
    graph = {"@context": "https://schema.org", "@graph": [
        {"@type": "ContactPage" if p["slug"] == "contact" else "WebPage", "@id": url + "#webpage", "url": url,
         "name": p["title"] + " · Your Social Dost", "description": p["desc"], "inLanguage": "en-IN",
         "isPartOf": {"@id": SITE + "/#website"}, "about": {"@id": SITE + "/#org"}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Your Social Dost", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": p["title"], "item": url}]},
    ]}
    return TEMPLATE.format(title=p["title"], desc=p["desc"], url=url, site=SITE, updated=p.get("updated", UPDATED),
                           body=p["body"].strip(), jsonld=json.dumps(graph, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    for p in PAGES:
        (ROOT / f"{p['slug']}.html").write_text(build(p), encoding="utf-8")
    print("Built", ", ".join(p["slug"] + ".html" for p in PAGES))
