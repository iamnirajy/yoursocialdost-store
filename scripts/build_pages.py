#!/usr/bin/env python3
"""Build the service landing pages (one per search topic) from the content below.

Prices come from PRODUCTS in index.html, so the pages always match the store.
Run after editing this file or PRODUCTS:  python3 scripts/build_pages.py
Then run scripts/seo_sync.py to refresh the sitemap and llms.txt.
"""
import html
import json
import pathlib
import re
import subprocess
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://www.yoursocialdost.in/"
WA = "919767242478"
PRIVATE_PRICES = {"tickdost"}  # pre-launch: no public price


def load_products():
    src = (ROOT / "index.html").read_text(encoding="utf-8")
    lit = re.search(r"\bconst PRODUCTS = (\[.*?\n\]);", src, re.S).group(1)
    out = subprocess.run(["node", "-e", f"process.stdout.write(JSON.stringify({lit}))"],
                         capture_output=True, text=True, check=True).stdout
    return {p["id"]: p for p in json.loads(out)}


def rupees(n):
    s = str(n)
    if len(s) > 3:
        head, tail = s[:-3], s[-3:]
        s = re.sub(r"(\d)(?=(\d\d)+$)", r"\1,", head) + "," + tail
    return "₹" + s


def wa_link(text):
    return f"https://wa.me/{WA}?text=" + urllib.parse.quote(text)


e = html.escape

# ---------------------------------------------------------------- page content
PAGES = [
  {
    "slug": "whatsapp-business-api",
    "nav": "WhatsApp API",
    "title": "WhatsApp Business API Provider in India | TickDost by Your Social Dost",
    "desc": "TickDost is a WhatsApp Business API inbox for Indian businesses on Meta's official Cloud API: team inbox, broadcasts to opted-in customers, templates and a Chrome side panel.",
    "crumb": "WhatsApp Business API",
    "eyebrow": "WhatsApp Business API · India",
    "h1": "WhatsApp Business API for Indian businesses, <em>on your own number.</em>",
    "lead": "TickDost is our WhatsApp Business API inbox. It connects your WhatsApp Business number to Meta's official Cloud API, so your whole team can reply from one inbox, send broadcasts to customers who opted in, and see every tick, without a third-party sender in the middle.",
    "chips": ["Meta's official Cloud API", "Your own number", "Team inbox", "Broadcasts to opted-in contacts", "Made in India"],
    "wa": "Hi Your Social Dost, I want the WhatsApp Business API (TickDost) for my business.",
    "schema": {"type": "app", "name": "TickDost",
               "description": "WhatsApp Business API inbox for Indian businesses on Meta's official Cloud API: team inbox with a 24-hour reply timer, broadcasts with approved templates to opted-in contacts, click-to-WhatsApp ad lead tagging and a Chrome side panel for WhatsApp Web."},
    "blocks": [
      {"type": "prose", "h2": "What is the WhatsApp Business API?", "paras": [
        "The WhatsApp Business app on your phone works for one person and a few chats. The WhatsApp Business API is Meta's platform for businesses that get more messages than one phone can handle. It lets a team share one number, send approved template messages to many customers at once, connect WhatsApp to ads and software, and keep a record of every conversation.",
        "Meta runs the API itself through its Cloud API. Businesses use it through software like TickDost, which gives you the inbox, contacts, templates and broadcasts on top of Meta's platform. Meta charges for some messages directly to your own WhatsApp Business account, at Meta's published rates.",
      ]},
      {"type": "cards", "h2": "What you get with TickDost", "intro": "Everything a small team needs to run sales and support on WhatsApp.", "items": [
        ["Team inbox", "Every chat in one place, shared by your team, with a live timer for WhatsApp's 24-hour reply window so no customer waits too long."],
        ["Broadcasts that follow the rules", "Send approved templates to customers who opted in. TickDost shows the estimated Meta cost before you send, and handles STOP replies for you."],
        ["Click-to-WhatsApp ad leads", "Leads from your Facebook and Instagram click-to-WhatsApp ads are tagged automatically, so you know which ad brought which customer."],
        ["Templates", "Create and sync WhatsApp message templates, and track Meta's approval status in one place."],
        ["Contacts and opt-ins", "Import contacts from a spreadsheet, tag them, and keep track of who opted in and who opted out."],
        ["Chrome side panel", "Reply from a side panel next to WhatsApp Web, so your team keeps working where it already does."],
      ]},
      {"type": "steps", "h2": "How to get started", "items": [
        ["Message us on WhatsApp", "Tell us your business and how many chats you handle. We'll check your number and your Meta business account."],
        ["Connect your number", "We connect your WhatsApp Business number to Meta's Cloud API and set up your display name and first templates."],
        ["Start replying", "Your team logs in to TickDost and replies from one inbox. Broadcasts and ad leads work from day one."],
      ]},
      {"type": "pricing", "h2": "Plans and setup help", "intro": "TickDost is in early access. Message us for early-access pricing. If you want us to build your full WhatsApp lead funnel too, these packages help:", "ids": ["tickdost", "wafunnel", "meta"],
       "note": "WhatsApp message charges are billed by Meta to your own WhatsApp Business account. TickDost is not affiliated with WhatsApp or Meta."},
    ],
    "faq": [
      ["Is TickDost an official WhatsApp Business API provider?", "TickDost connects to Meta's official WhatsApp Cloud API, the same platform every legitimate provider uses. It doesn't use unofficial tools or WhatsApp Web automation that can get numbers banned. TickDost is our own software and is not affiliated with WhatsApp or Meta."],
      ["What is the difference between the WhatsApp Business app and the API?", "The app is for one phone and a handful of chats. The API lets a team share one number, send template broadcasts to opted-in customers, connect ads and software, and keep a full history. It runs on Meta's platform rather than on your phone."],
      ["Can I use my existing WhatsApp number?", "Usually yes. A number already on the WhatsApp Business app has to be moved to the API, or connected through Meta's coexistence option where Meta supports it. We check your number and help with the move during setup."],
      ["How much does the WhatsApp Business API cost in India?", "There are two parts: the TickDost plan for the software, and Meta's charges for certain messages, billed by Meta to your own account at its published rates. TickDost is in early access, so message us on WhatsApp for early-access pricing."],
      ["Can I send bulk WhatsApp messages?", "You can send broadcasts with Meta-approved templates to customers who opted in to hear from you. TickDost shows the estimated cost before you send and handles opt-outs. It doesn't send spam or messages to people who haven't agreed to receive them."],
      ["Does TickDost work with click-to-WhatsApp ads?", "Yes. When someone messages you from a Facebook or Instagram click-to-WhatsApp ad, TickDost tags the lead with the ad automatically, so you can see which ads bring real conversations."],
    ],
    "posts": [["whatsapp-business-api-price-india", "API price in India", "What Meta charges per message in 2026, with a calculator for your monthly cost."]],
    "related": ["whatsapp-marketing-agency", "real-estate-digital-marketing", "digital-marketing-agency-vasai-virar"],
  },
  {
    "slug": "whatsapp-marketing-agency",
    "nav": "WhatsApp marketing",
    "title": "WhatsApp Marketing Agency in Mumbai | WhatsApp Automation for Business",
    "desc": "Your Social Dost is a WhatsApp marketing agency in Mumbai. We set up click-to-WhatsApp ads, auto-replies, lead capture and follow-ups so every enquiry gets an answer.",
    "crumb": "WhatsApp marketing",
    "eyebrow": "WhatsApp marketing · Mumbai",
    "h1": "WhatsApp marketing that <em>replies to every lead.</em>",
    "lead": "Most local businesses lose enquiries on WhatsApp: a late reply, a missed message, no follow-up. We build WhatsApp funnels that answer instantly, ask the right questions, and follow up until the customer is ready, together with the ads that bring them in.",
    "chips": ["Click-to-WhatsApp ads", "Instant auto-replies", "Lead capture", "Follow-up sequences", "Fixed prices"],
    "wa": "Hi Your Social Dost, I want a WhatsApp marketing funnel for my business.",
    "schema": {"type": "service", "name": "WhatsApp marketing and automation", "serviceType": "WhatsApp marketing",
               "description": "WhatsApp marketing and automation for local businesses: click-to-WhatsApp ads, welcome and menu flows, lead capture, follow-up sequences and broadcasts to opted-in customers."},
    "blocks": [
      {"type": "cards", "h2": "What a WhatsApp funnel does for you", "intro": "One system, from the ad to the booked customer.", "items": [
        ["Answers in seconds", "A welcome message and menu reply the moment someone messages you, even at night or when your team is busy."],
        ["Qualifies the lead", "Simple questions (budget, area, product, time) sort serious buyers from casual browsers before you spend time on them."],
        ["Captures the details", "Name, number and answers are saved, so no lead lives only in someone's phone."],
        ["Follows up for you", "A follow-up sequence reminds people who went quiet, so fewer enquiries go cold."],
        ["Brings the traffic", "Click-to-WhatsApp ads on Facebook and Instagram send new customers straight into your chat."],
        ["Comment-to-DM", "On Instagram, people who comment a keyword get your link in their DMs instantly."],
      ]},
      {"type": "prose", "h2": "WhatsApp automation for business, done properly", "paras": [
        "Good WhatsApp marketing stays on the right side of WhatsApp's rules. We use Meta's official platform, message only people who messaged you or opted in, and use approved templates for broadcasts. That keeps your number safe and your messages delivered.",
        "We work mostly with local businesses in Mumbai and Vasai-Virar: shops, clinics, real estate agents, coaching classes, restaurants and service brands. If your customers already message you on WhatsApp, a funnel turns those chats into bookings and sales.",
      ]},
      {"type": "steps", "h2": "How it works", "items": [
        ["Tell us about your enquiries", "Send a message on WhatsApp: what you sell, where your leads come from, and what you ask them today."],
        ["We build your funnel", "Welcome and menu flow, lead questions, follow-ups, and ads if you need them. You approve every message."],
        ["Go live and improve", "We switch it on, watch the first leads, and adjust the questions and follow-ups so more chats turn into customers."],
      ]},
      {"type": "pricing", "h2": "WhatsApp marketing packages", "intro": "Clear prices. Final scope is confirmed on WhatsApp before you pay.", "ids": ["wafunnel", "meta", "igdm"],
       "note": "Ad spend is paid by you directly to Meta and isn't included. WhatsApp message charges, where they apply, are billed by Meta."},
    ],
    "faq": [
      ["What does a WhatsApp marketing agency do?", "We set up the ads that bring people to your WhatsApp, the automatic replies and questions that handle them, and the follow-ups that turn them into customers. You get a working system, not just a few broadcast messages."],
      ["How much does WhatsApp funnel automation cost?", "A starter flow is ₹9,999 and a full funnel is ₹17,999, one-time. Meta Ads management, if you want us to run the ads too, is ₹7,999 a month. Ad spend is separate."],
      ["Is WhatsApp automation allowed?", "Yes, when it's done on Meta's official platform and you only message people who contacted you or opted in. We don't use unofficial bulk senders, which can get numbers banned."],
      ["Will my customers know it's automated?", "The welcome and menu messages are written in your brand's voice, and your team takes over the chat whenever a real conversation starts. Most customers simply see a quick, helpful reply."],
      ["Do you work outside Mumbai?", "Yes. We're based in Vasai-Virar, Mumbai, and work with businesses anywhere in India over WhatsApp and video calls."],
    ],
    "posts": [["whatsapp-marketing-message-examples", "27 messages to copy", "Ready-to-send WhatsApp offers, reminders and follow-ups, in English and Hinglish."]],
    "related": ["whatsapp-business-api", "instagram-comment-to-dm", "real-estate-digital-marketing"],
  },
  {
    "slug": "digital-marketing-agency-vasai-virar",
    "nav": "Vasai-Virar",
    "title": "Digital Marketing Agency in Vasai-Virar | Your Social Dost, Nalasopara",
    "desc": "Your Social Dost is a digital marketing agency in Vasai-Virar, based in Nalasopara East. Meta and Google Ads, WhatsApp funnels, posts, reels and websites for local businesses.",
    "crumb": "Vasai-Virar",
    "eyebrow": "Digital marketing · Vasai · Virar · Nalasopara · Naigaon",
    "h1": "Digital marketing agency in <em>Vasai-Virar.</em>",
    "lead": "Your Social Dost is based in Nalasopara East. We help businesses across Vasai, Virar, Nalasopara and Naigaon get more enquiries: ads that reach people nearby, WhatsApp funnels that answer every lead, and posts, reels and websites that make you look as good as you are.",
    "chips": ["Based in Nalasopara East", "Fixed prices", "Hindi and English", "Updates on WhatsApp", "Free 15-min call"],
    "wa": "Hi Your Social Dost, I run a business in Vasai-Virar and want more customers.",
    "schema": {"type": "service", "name": "Digital marketing in Vasai-Virar", "serviceType": "Digital marketing",
               "description": "Digital marketing for local businesses in Vasai, Virar, Nalasopara and Naigaon: Meta and Google Ads, WhatsApp funnels, social media posts, reels and websites."},
    "areas": ["Vasai", "Vasai West", "Vasai East", "Virar", "Nalasopara", "Naigaon", "Mumbai"],
    "blocks": [
      {"type": "cards", "h2": "What works for local businesses here", "intro": "Every business in Vasai-Virar is different. Here's where we usually start.", "items": [
        ["Shops and showrooms", "Festival posts and offer creatives, plus Meta ads shown to people within a few kilometres of your shop."],
        ["Clinics and salons", "Google search ads for people looking for you right now, and WhatsApp replies that book the appointment."],
        ["Real estate", "Lead ads for projects and listings, with every enquiry sent to WhatsApp and followed up automatically."],
        ["Coaching classes", "Admission-season campaigns, reels that show your results, and a WhatsApp flow that answers parents' questions."],
        ["Restaurants and cafés", "Reels, posts and local offers that bring people in on slow days."],
        ["New businesses", "A brand identity kit, a simple website and your first campaigns, so you launch looking established."],
      ]},
      {"type": "prose", "h2": "Why work with a local digital marketing agency", "paras": [
        "We know the area because we live and work here. That means ads targeted to the right parts of Vasai-Virar, offers that fit local festivals and seasons, and messages written the way your customers actually talk, in English, Hindi or both.",
        "Everything runs on WhatsApp: you send your order, we confirm the scope and price, and you get updates in the same chat. No long contracts, and prices are listed upfront.",
      ]},
      {"type": "pricing", "h2": "Popular packages in Vasai-Virar", "intro": "Clear prices. Final scope is confirmed on WhatsApp before you pay.", "ids": ["meta", "google", "wafunnel", "festival", "posts", "reels", "site"],
       "note": "Ad spend is paid by you directly to Meta or Google and isn't included in package prices."},
    ],
    "faq": [
      ["Where is Your Social Dost located?", "We're based in Nalasopara East, Vasai-Virar (Palghar district, PIN 401209). We work with businesses across Vasai, Virar, Nalasopara, Naigaon and Mumbai, and with clients anywhere in India over WhatsApp and video calls."],
      ["How much does digital marketing cost in Vasai-Virar?", "With us, packages start at ₹1,499 a month for festival posts. Meta Ads management is ₹7,999 a month, Google Ads ₹6,999 a month, and a business website ₹14,999. Ad spend is separate and paid to Meta or Google."],
      ["Which businesses do you work with in Vasai-Virar?", "Mostly local businesses that want more enquiries: shops, clinics, real estate agents and builders, coaching classes, restaurants and service brands."],
      ["Can I talk to you before I order?", "Yes. Book a free 15-minute growth call, or send a message on WhatsApp, and we'll suggest where to start."],
      ["Do you only do ads?", "No. We handle the whole funnel: ads, WhatsApp automation, posts and reels, brand identity, landing pages and websites."],
    ],
    "related": ["real-estate-digital-marketing", "whatsapp-marketing-agency", "instagram-comment-to-dm"],
  },
  {
    "slug": "real-estate-digital-marketing",
    "nav": "Real estate",
    "title": "Digital Marketing for Real Estate Agents & Builders | Your Social Dost",
    "desc": "Digital marketing for real estate agents and builders in Mumbai and Vasai-Virar: Meta lead ads for projects, WhatsApp follow-ups, landing pages, creatives and reels.",
    "crumb": "Real estate marketing",
    "eyebrow": "Real estate marketing · Mumbai · Vasai-Virar",
    "h1": "Digital marketing for <em>real estate agents and builders.</em>",
    "lead": "Real estate leads go cold fast. We run lead ads for your projects and listings, send every enquiry straight to WhatsApp, and follow up automatically, so your team spends its time on site visits instead of chasing numbers.",
    "chips": ["Meta lead ads", "Leads on WhatsApp", "Auto follow-ups", "Project landing pages", "Creatives and reels"],
    "wa": "Hi Your Social Dost, I want more real estate leads for my project or listings.",
    "schema": {"type": "service", "name": "Digital marketing for real estate", "serviceType": "Real estate marketing",
               "description": "Digital marketing for real estate agents and builders: Meta lead ads for projects and listings, WhatsApp lead follow-ups, project landing pages, creatives and reels."},
    "blocks": [
      {"type": "cards", "h2": "A real estate lead system, end to end", "intro": "From the first ad to the site visit.", "items": [
        ["Lead ads for projects and listings", "Facebook and Instagram campaigns aimed at buyers in the right areas and budgets, with creatives for each project."],
        ["Every lead on WhatsApp", "Enquiries land in WhatsApp with an instant reply, the brochure and a few questions about budget and timeline."],
        ["Automatic follow-ups", "People who go quiet get timely reminders, so fewer leads go cold before your team calls."],
        ["Project landing pages", "One fast page per project, built for mobile, with WhatsApp and form enquiries and tracking."],
        ["Creatives and reels", "Walkthrough reels, listing posts and carousels that make your projects stand out in the feed."],
        ["Tracking that tells the truth", "Pixel and conversion tracking, so you know which ads bring real site visits, not just clicks."],
      ]},
      {"type": "prose", "h2": "Our real estate work", "paras": [
        "We've built a brand identity for KD Realtors, a real estate brand, and made creatives for SOUL Prakriti, a real estate lifestyle project. Real estate is one of the main areas we focus on in Vasai-Virar and Mumbai.",
      ]},
      {"type": "steps", "h2": "How we start", "items": [
        ["Share your project", "Location, configurations, price range and who your buyers are. A brochure helps."],
        ["We set up the system", "Ads, creatives, a landing page if you need one, and the WhatsApp reply and follow-up flow."],
        ["Leads every week", "Leads arrive on WhatsApp. You get a weekly report, and we keep improving the ads and questions."],
      ]},
      {"type": "pricing", "h2": "Real estate marketing packages", "intro": "Clear prices. Final scope is confirmed on WhatsApp before you pay.", "ids": ["meta", "landing", "wafunnel", "reels"],
       "note": "Ad spend is paid by you directly to Meta and isn't included. Results depend on your project, location, price and offer."},
    ],
    "faq": [
      ["How do real estate agents get leads online?", "The most reliable way for most agents and builders is Meta lead ads for specific projects or listings, with every enquiry sent to WhatsApp and followed up quickly. Speed matters: a lead answered in minutes is much easier to convert than one called the next day."],
      ["How much does real estate digital marketing cost?", "Meta Ads management is ₹7,999 a month (₹21,999 for 3 months), a project landing page is ₹5,999, and WhatsApp funnel automation starts at ₹9,999. Ad spend is separate and paid to Meta."],
      ["How quickly will I get leads?", "Lead ads can start bringing enquiries soon after they go live. How many, and how good they are, depends on the project, area, price and offer, so we review and adjust the campaign every week."],
      ["Do you make creatives for projects?", "Yes. Ad creatives are included in Meta Ads management, and we also make reels, listing posts and brand identity kits for real estate brands."],
      ["Do you work only in Vasai-Virar?", "No. We're based in Vasai-Virar and work with agents and builders across Mumbai and the rest of India."],
    ],
    "related": ["whatsapp-marketing-agency", "digital-marketing-agency-vasai-virar", "whatsapp-business-api"],
  },
  {
    "slug": "instagram-comment-to-dm",
    "nav": "Comment-to-DM",
    "title": "Instagram Comment to DM Automation in India | Your Social Dost",
    "desc": "Instagram comment-to-DM automation: when someone comments your keyword on a reel or post, they get your link in their DMs instantly. Done-for-you setup by Your Social Dost.",
    "crumb": "Instagram comment-to-DM",
    "eyebrow": "Instagram automation",
    "h1": "Instagram comment-to-DM, <em>set up for you.</em>",
    "lead": "Ask people to comment a keyword on your reel. Everyone who does gets your link, offer or freebie in their DMs within seconds, and a friendly public reply under their comment. More comments, more reach, and every interested person ends up in your inbox.",
    "chips": ["Keyword triggers", "Instant DMs", "Public comment replies", "Works on reels and posts", "One-time setup"],
    "wa": "Hi Your Social Dost, I want Instagram comment-to-DM automation.",
    "schema": {"type": "service", "name": "Instagram comment-to-DM automation", "serviceType": "Instagram automation",
               "description": "Done-for-you Instagram comment-to-DM automation: keyword triggers on reels and posts, instant DMs with your link, and varied public comment replies."},
    "blocks": [
      {"type": "steps", "h2": "How comment-to-DM works", "items": [
        ["You post a reel", "With a call to action like \"Comment GROW and I'll send you the guide\"."],
        ["People comment the keyword", "The automation spots the keyword on that reel or post."],
        ["They get your DM instantly", "A DM with your link, plus a short public reply under the comment so others join in."],
      ]},
      {"type": "cards", "h2": "What you can send", "intro": "Anything you'd normally paste into a DM by hand.", "items": [
        ["Your WhatsApp or booking link", "Turn a comment into a conversation or a booked call."],
        ["A freebie or guide", "Give away a checklist, ebook or template in exchange for the comment."],
        ["An offer or price list", "Share today's offer with everyone who asks, without typing it 200 times."],
        ["Product links", "Send the exact product someone asked about in the comments."],
      ]},
      {"type": "prose", "h2": "Built on Instagram's official tools", "paras": [
        "Our comment-to-DM bot runs on Meta's official Instagram messaging API, not on password-sharing tools. We use it on our own account, where people comment a keyword like GROW to get a free growth call, and we set the same system up for your reels and posts.",
        "Each post can have its own keyword and DM, and the public replies vary so they don't look robotic.",
      ]},
      {"type": "pricing", "h2": "Price", "intro": "One-time setup, no monthly lock-in.", "ids": ["igdm", "reels", "posts"],
       "note": "Your Instagram account must be a professional (business or creator) account."},
    ],
    "faq": [
      ["What is Instagram comment-to-DM automation?", "It's an automation that sends a direct message to anyone who comments a chosen keyword on your reel or post. It's how creators and brands deliver a link or freebie to hundreds of people without typing every DM."],
      ["Is comment-to-DM automation safe for my account?", "Ours uses Meta's official Instagram messaging API, which is built for this. It doesn't need your password or use unofficial tools, and it sends DMs only to people who commented."],
      ["How much does it cost?", "Setup on one reel or post is ₹3,999, one-time."],
      ["Is there a free Instagram comment-to-DM tool?", "Some apps have free plans with limits and do-it-yourself setup. Our package is done for you: we write the DM and replies, set the keyword and test it, so it works the first time."],
      ["Does comment-to-DM increase reach?", "Asking for a keyword comment usually brings more comments, and comments are one of the signals Instagram uses when deciding who sees a post. Results vary by account and content."],
    ],
    "related": ["whatsapp-marketing-agency", "digital-marketing-agency-vasai-virar", "whatsapp-business-api"],
  },
]
BY_SLUG = {p["slug"]: p for p in PAGES}
NAV = [(p["slug"], p["nav"]) for p in PAGES]


# ---------------------------------------------------------------- rendering
def price_card(p, wa_text):
    pts = "".join(f"<li>{e(x)}</li>" for x in p["pts"])
    if p["id"] in PRIVATE_PRICES:
        amt = '<div class="amt">Early access</div><div class="plans">Ask on WhatsApp for early-access pricing</div>'
        btn = f'<a class="btn wa" href="{wa_link("Hi Your Social Dost, I want early access to TickDost.")}" rel="noopener">Ask on WhatsApp</a>'
    else:
        low = min(pl[1] for pl in p["plans"])
        unit = f"<small>{e(p['unit'])}</small>" if p.get("unit") else ""
        mrp = f"<s>{rupees(p['mrp'])}</s>" if p.get("mrp") else ""
        plans = " · ".join(f"{e(n)} {rupees(v)}" for n, v in p["plans"])
        amt = f'<div class="amt"><small>from </small>{rupees(low)}{unit}{mrp}</div><div class="plans">{plans}</div>'
        btn = f'<a class="btn pri" href="/#p-{e(p["id"])}">See it in the store →</a>'
    return (f'<article class="price"><span class="cat">{e(p["cat"])}</span><h3>{e(p["name"])}</h3>'
            f'<p>{e(p["desc"])}</p><ul>{pts}</ul>{amt}{btn}</article>')


def block_html(b, products, page):
    h2 = f'<h2>{e(b["h2"])}</h2>'
    intro = f'<p class="intro">{e(b["intro"])}</p>' if b.get("intro") else ""
    t = b["type"]
    if t == "prose":
        body = "".join(f"<p>{e(x)}</p>" for x in b["paras"])
        return f'<div class="prose">{h2}{body}</div>'
    if t == "cards":
        items = "".join(f'<div class="card"><h3>{e(a)}</h3><p>{e(c)}</p></div>' for a, c in b["items"])
        return f'{h2}{intro}<div class="cards">{items}</div>'
    if t == "steps":
        items = "".join(f"<li><b>{e(a)}</b><span>{e(c)}</span></li>" for a, c in b["items"])
        return f'{h2}{intro}<ol class="steps">{items}</ol>'
    if t == "pricing":
        cards = "".join(price_card(products[i], page["wa"]) for i in b["ids"] if i in products)
        note = f'<p class="note">{e(b["note"])}</p>' if b.get("note") else ""
        return f'{h2}{intro}<div class="prices">{cards}</div>{note}'
    raise ValueError(t)


def jsonld(page, products):
    url = SITE + page["slug"]
    org = SITE + "#org"
    s = page["schema"]
    graph = [
        {"@type": "WebPage", "@id": url + "#webpage", "url": url, "name": page["title"], "description": page["desc"],
         "inLanguage": "en-IN", "isPartOf": {"@id": SITE + "#website"}, "about": {"@id": url + "#main"},
         "publisher": {"@id": org}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE},
            {"@type": "ListItem", "position": 2, "name": page["crumb"], "item": url}]},
        {"@type": "FAQPage", "@id": url + "#faq", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in page["faq"]]},
    ]
    if s["type"] == "app":
        graph.append({"@type": "SoftwareApplication", "@id": url + "#main", "name": s["name"],
                      "applicationCategory": "BusinessApplication", "operatingSystem": "Web, Chrome",
                      "description": s["description"], "url": url, "publisher": {"@id": org}})
    else:
        offers = []
        for b in page["blocks"]:
            if b["type"] == "pricing":
                for i in b["ids"]:
                    p = products.get(i)
                    if not p or i in PRIVATE_PRICES:
                        continue
                    offers.append({"@type": "Offer", "name": p["name"], "price": min(pl[1] for pl in p["plans"]),
                                   "priceCurrency": "INR", "url": url})
        svc = {"@type": "Service", "@id": url + "#main", "name": s["name"], "serviceType": s["serviceType"],
               "description": s["description"], "url": url, "provider": {"@id": org},
               "areaServed": [{"@type": "Place", "name": a} for a in page.get("areas", [])] + [{"@type": "Country", "name": "India"}]}
        if offers:
            svc["offers"] = offers
        graph.append(svc)
    body = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    return '<script type="application/ld+json">' + body.replace("</", "<\\/") + "</script>"


def header_html(current=""):
    """Top bar. `current` is the path of the page being built, e.g. "blog"."""
    nav = "".join(f'<a href="/{s}"{" aria-current=\'page\'" if s == current else ""}>{e(n)}</a>'
                  for s, n in NAV + [("blog", "Blog")])
    return (f'<header><div class="bar"><a class="logo ysd" href="/" aria-label="Your Social Dost home"><span class="ysd1">your social</span><span class="ysd2">dost</span></a>'
            f'<nav aria-label="Services">{nav}</nav>'
            f'<a class="btn pri" href="/book">Free 15-min call</a></div></header>')


def footer_html():
    services = "".join(f'<p><a href="/{s}">{e(BY_SLUG[s]["crumb"])}</a></p>' for s, _ in NAV)
    return f"""<footer class="band"><div class="wrap">
<div class="fgrid">
<div><a class="logo ysd" href="/" aria-label="Your Social Dost home"><span class="ysd1">your social</span><span class="ysd2">dost</span></a><p style="margin-top:14px;max-width:30em">AI + ads digital marketing agency for local businesses in Vasai, Virar, Nalasopara, Naigaon and Mumbai.</p></div>
<div><h3>Contact</h3><p>WhatsApp: <a href="https://wa.me/{WA}">+91 97672 42478</a></p><p>Email: <a href="mailto:yoursocialdost@gmail.com">yoursocialdost@gmail.com</a></p><p>Instagram: <a href="https://instagram.com/yoursocialdost">@yoursocialdost</a></p><p>Nalasopara East, Palghar, Maharashtra 401209 · working across India</p></div>
<div><h3>Services</h3>{services}<p><a href="/blog">Blog</a></p><p><a href="/#catalog">All packages and prices</a></p></div>
</div>
<div class="legal">© <span id="yr">2026</span> Your Social Dost. Prices exclude ad spend and taxes where applicable. · <a href="/privacy">Privacy policy</a> · <a href="/terms">Terms</a> · <a href="/refunds">Refunds</a> · <a href="/contact">Contact</a></div>
</div></footer>
<script>document.getElementById("yr").textContent=new Date().getFullYear()</script>"""


def render(page, products):
    url = SITE + page["slug"]
    chips = "".join(f"<li>{e(c)}</li>" for c in page["chips"])
    blocks = ""
    for i, b in enumerate(page["blocks"]):
        cls = "band soft" if i % 2 == 0 else "band"
        blocks += f'<section class="{cls}"><div class="wrap">{block_html(b, products, page)}</div></section>\n'
    faq = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in page["faq"])
    related = "".join(
        f'<a href="/{r}"><b>{e(BY_SLUG[r]["crumb"])}</b><span>{e(BY_SLUG[r]["desc"][:110].rsplit(" ", 1)[0])}…</span></a>'
        for r in page["related"])
    related = "".join(f'<a href="/blog/{slug}"><b>{e(t)}</b><span>{e(d)}</span></a>'
                      for slug, t, d in page.get("posts", [])) + related
    wa = wa_link(page["wa"])
    h1_text = re.sub("<[^>]+>", "", page["h1"])
    return f"""<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(page["title"])}</title>
<meta name="description" content="{e(page["desc"])}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Your Social Dost">
<meta property="og:locale" content="en_IN">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e(h1_text)}">
<meta property="og:description" content="{e(page["desc"])}">
<meta property="og:image" content="{SITE}og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{SITE}og.png">
<meta name="theme-color" content="#0D0D0B">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,600..800;1,8..60,500..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/pages.css">
{jsonld(page, products)}
</head>
<body>
{header_html(page["slug"])}
<main>
<section class="band hero"><div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span>{e(page["crumb"])}</span></nav>
<div class="eyebrow">{e(page["eyebrow"])}</div>
<h1>{page["h1"]}</h1>
<p class="lead">{e(page["lead"])}</p>
<div class="cta"><a class="btn wa" href="{wa}" rel="noopener">Chat on WhatsApp</a><a class="btn" href="/book">Book a free 15-min call</a></div>
<ul class="chips">{chips}</ul>
</div></section>
{blocks}<section class="band" id="faq"><div class="wrap faq"><h2>Frequently asked questions</h2>{faq}</div></section>
<section class="band"><div class="wrap final"><div><h2>Let's get you more enquiries.</h2><p>Message us on WhatsApp or book a free 15-minute call. We'll tell you honestly where to start.</p></div><div class="cta"><a class="btn" href="{wa}" rel="noopener">Chat on WhatsApp</a><a class="btn" href="/book">Book a call</a></div></div></section>
<section class="band"><div class="wrap"><h2>{"Read next" if page.get("posts") else "Related services"}</h2><div class="related">{related}</div></div></section>
</main>
{footer_html()}
</body>
</html>
"""


def main():
    products = load_products()
    for page in PAGES:
        (ROOT / f"{page['slug']}.html").write_text(render(page, products), encoding="utf-8")
    print("Built", ", ".join(p["slug"] for p in PAGES))


if __name__ == "__main__":
    main()
