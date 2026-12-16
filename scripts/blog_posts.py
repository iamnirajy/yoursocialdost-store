"""Blog posts, newest first. Built by scripts/build_blog.py.

Each post has its text in `body` (HTML). Meta's WhatsApp rates live in RATES, so the table,
the examples and the calculator always agree: change them here when Meta updates its rate card.
"""

# Meta's India rate card, per delivered message in INR, before GST. Effective 1 October 2026.
RATES = {"marketing": 0.8631, "utility": 0.115, "authentication": 0.115, "service": 0.115}
FREE_REPLIES = 1000  # service messages per phone number per month
GST = 0.18


def money(n, d=0):
    """1234567.8 -> ₹12,34,568 (Indian grouping)."""
    whole, _, frac = f"{n:.{d}f}".partition(".")
    if len(whole) > 3:
        head, tail = whole[:-3], whole[-3:]
        parts = []
        while len(head) > 2:
            parts.insert(0, head[-2:])
            head = head[:-2]
        whole = ",".join([head] + parts + [tail]) if head else ",".join(parts + [tail])
    return "₹" + whole + ("." + frac if frac else "")


def bill(marketing, utility, replies):
    paid = max(0, replies - FREE_REPLIES)
    net = marketing * RATES["marketing"] + utility * RATES["utility"] + paid * RATES["service"]
    return {"net": net, "gst": net * GST, "total": net * (1 + GST)}


EXAMPLES = [  # who, marketing, utility, replies
    ("Salon or clinic", 500, 800, 900),
    ("Real estate agent", 3000, 500, 2500),
    ("Shop with regular offers", 10000, 2000, 4000),
]


def _examples():
    rows = ""
    for who, m, u, r in EXAMPLES:
        rows += (f'<tr><th scope="row">{who}</th><td class="n"><strong>{money(bill(m, u, r)["total"])}</strong></td>'
                 f'<td class="n">{m:,}</td><td class="n">{u:,}</td><td class="n">{r:,}</td></tr>')
    return rows


WHATSAPP_PRICE = {
    "slug": "whatsapp-business-api-price-india",
    "title": "WhatsApp Business API Price in India (2026 Rates + Calculator)",
    "h1": "WhatsApp Business API price in India: what you'll really pay in 2026",
    "desc": "Meta charges ₹0.8631 per marketing message and ₹0.115 per utility message in India, plus GST. See what's free and work out your monthly cost.",
    "crumb": "WhatsApp API price in India",
    "tag": "WhatsApp",
    "date": "2026-12-16",
    "lead": "Meta changed its WhatsApp charges on 1 October 2026, so many price guides online are now out of date. Here are the current rates, what's still free, and a calculator for your own monthly cost.",
    "card": "Current per-message rates, what's still free, and a calculator for your own monthly cost.",
    "cover_alt": "Bolu, the Your Social Dost mascot, next to price cards: 86 paise for a marketing message and 11.5 paise for a utility message",
    "wa": "Hi Your Social Dost, I read your WhatsApp API price guide. Can you help me work out the cost for my business?",
    "faq": [
        ["Is the WhatsApp Business API free?",
         "Not fully. Meta doesn't charge a monthly fee for the API itself, but it charges for most messages you send. Messages from customers to you are free, your first 1,000 replies a month on each number are free, and so are messages in the free window after someone contacts you from a click-to-WhatsApp ad. Most businesses also pay for software to use it."],
        ["How much does one WhatsApp marketing message cost in India?",
         "Meta charges ₹0.8631 for each marketing message delivered to an Indian number. With 18% GST that's about ₹1.02. Some software providers charge more than Meta's rate, so check before you sign up."],
        ["Are replies to customers still free?",
         "Only the first 1,000 a month on each phone number. Since 1 October 2026, every reply after that costs ₹0.115 plus GST. Unused free replies don't carry over to the next month."],
        ["Do I pay if a message isn't delivered?",
         "No. Meta charges only for messages that are delivered."],
        ["Can I keep using the free WhatsApp Business app instead?",
         "Yes, and for many small businesses that's the right choice. If one person can handle all your chats on one phone, stay on the app. The API makes sense when a team needs to share one number, when you want automatic replies and follow-ups, or when you run ads that bring in a lot of chats."],
    ],
    "related": ["whatsapp-business-api", "whatsapp-marketing-agency", "real-estate-digital-marketing"],
    "body": f"""
<div class="answer"><b>The short answer</b>
<p>In India, Meta charges <strong>₹0.8631 for each marketing message</strong> and <strong>₹0.115 for each utility or login-code message</strong>, plus 18% GST. Your first 1,000 replies to customers each month are free, then they cost ₹0.115 each.</p>
<p>On top of that you pay for the software you use to send and receive messages, and sometimes a one-time setup fee.</p></div>

<h2 id="rates">WhatsApp Business API charges in India</h2>
<p>Meta charges per delivered message. The price depends on what kind of message it is.</p>
<div class="tbl"><table class="rates">
<thead><tr><th scope="col">Type of message</th><th scope="col" class="n">Price each</th><th scope="col" class="n">For 1,000</th></tr></thead>
<tbody>
<tr><th scope="row">Marketing<small>Offers, new launches, festival wishes</small></th><td class="n">₹0.8631</td><td class="n">{money(863.1, 2)}</td></tr>
<tr><th scope="row">Utility<small>Order updates, appointment reminders, receipts</small></th><td class="n">₹0.115</td><td class="n">{money(115, 2)}</td></tr>
<tr><th scope="row">Authentication<small>OTPs and login codes</small></th><td class="n">₹0.115</td><td class="n">{money(115, 2)}</td></tr>
<tr><th scope="row">Service<small>Your normal replies within 24 hours of a customer's message</small></th><td class="n">₹0.115</td><td class="n wrap">First 1,000 free</td></tr>
</tbody></table></div>
<p class="updated">Meta's rates for messages to Indian numbers, from 1 October 2026, before GST. Last checked 16 December 2026.</p>
<p>Meta decides the type, not you. If you put an offer inside an order update, Meta can treat it as marketing and charge the higher rate.</p>

<h2 id="calculator">Work out your monthly cost</h2>
<p>Change the numbers to match your business.</p>
<div class="calc" id="calc">
<div class="fields">
<label for="c-m">Marketing messages<small>Offers and broadcasts you send in a month</small><input id="c-m" type="number" inputmode="numeric" min="0" step="100" value="1000"></label>
<label for="c-u">Utility messages<small>Reminders, order updates, receipts</small><input id="c-u" type="number" inputmode="numeric" min="0" step="100" value="500"></label>
<label for="c-r">Replies to customers<small>On one number. The first 1,000 are free</small><input id="c-r" type="number" inputmode="numeric" min="0" step="100" value="1500"></label>
</div>
<div class="out" aria-live="polite"><span class="big" id="c-total">{money(bill(1000, 500, 1500)["total"])}</span><span class="break" id="c-break">a month: {money(bill(1000, 500, 1500)["net"], 2)} to Meta + {money(bill(1000, 500, 1500)["gst"], 2)} GST</span></div>
<p class="fine">This is Meta's charge only. Your software plan is extra. Chats that start from a click-to-WhatsApp ad can cost less, because messages in that free window aren't charged.</p>
</div>

<h2 id="changed">What changed on 1 October 2026</h2>
<p>If you read a guide that says replies are free, it was probably written before October. Two things changed:</p>
<ul>
<li><strong>Replies are no longer unlimited.</strong> Each phone number gets 1,000 free replies a month. After that, each one costs ₹0.115. Unused replies don't carry over.</li>
<li><strong>Utility messages now cost money even in an open chat.</strong> Before, they were free if the customer had messaged you in the last 24 hours. Now you pay ₹0.115 each time, unless the chat started from your ad.</li>
</ul>
<p>The marketing rate in India stayed at ₹0.8631.</p>

<h2 id="free">What's still free</h2>
<ul>
<li><strong>Messages from customers to you.</strong> You never pay for what they send.</li>
<li><strong>Your first 1,000 replies a month</strong> on each number.</li>
<li><strong>Chats that start from your ads.</strong> When someone taps a click-to-WhatsApp ad on their phone and you reply within 24 hours, your messages to them are free for up to 7 days. It was 72 hours until September 2026.</li>
</ul>
<p>That last one matters if you run Facebook or Instagram ads. Reply quickly, and do your follow-ups in the first few days while they cost nothing. Seven days is the maximum, so send the important ones early.</p>

<h2 id="three-costs">The three costs to plan for</h2>
<h3>1. Meta's message charges</h3>
<p>This is the table above. You pay for what you send, so a quiet month costs less.</p>
<h3>2. The software</h3>
<p>The API has no app of its own. You need software for the inbox, contacts, templates and broadcasts, and most providers charge for it every month. Ask two questions before you choose one:</p>
<ul>
<li><strong>Do you add a margin on messages?</strong> Some do. AiSensy, for example, lists ₹1.09 for a marketing message and ₹0.145 for a utility message on its pricing page, against Meta's ₹0.8631 and ₹0.115.</li>
<li><strong>What costs extra?</strong> Chatbots, more team members and extra numbers are often add-ons.</li>
</ul>
<h3>3. Setup</h3>
<p>You can set it up yourself if you're comfortable with Meta Business settings. If you want someone to build the welcome message, menu, lead questions and follow-ups, our <a href="/whatsapp-marketing-agency">WhatsApp funnel setup</a> starts at {{{{price:wafunnel}}}}, one-time.</p>

<h2 id="examples">What three kinds of businesses would pay</h2>
<p>These are examples, not client bills. They show Meta's charge for one month on one number, with 18% GST included.</p>
<div class="tbl"><table class="five">
<thead><tr><th scope="col">Business</th><th scope="col" class="n">Meta's bill</th><th scope="col" class="n">Marketing</th><th scope="col" class="n">Utility</th><th scope="col" class="n">Replies</th></tr></thead>
<tbody>{_examples()}</tbody></table></div>
<p>Marketing messages make up most of the bill every time. Sending them to fewer, better-chosen people is the quickest way to spend less.</p>

<h2 id="save">How to keep your bill low</h2>
<ol>
<li><strong>Send offers only to people who asked for them.</strong> They're more likely to buy, and fewer people will block you.</li>
<li><strong>Group your contacts.</strong> A 2 BHK offer should go to people who asked about 2 BHKs, not to your whole list.</li>
<li><strong>Keep offers out of utility messages</strong> so they stay at the lower rate.</li>
<li><strong>Answer in one message, not five.</strong> Every message you send after the free 1,000 is counted separately.</li>
<li><strong>Add a payment method in Meta.</strong> Without one, Meta stops delivering your replies after the free 1,000.</li>
</ol>

<h2 id="inr">Check this before 31 December 2026</h2>
<p>Meta is moving eligible Indian businesses to billing in rupees. If your business is eligible and your WhatsApp account still bills in another currency, switch it to INR by 31 December 2026. Meta says it will stop delivering messages from those accounts from 1 January 2027. Look in Meta's Billing Hub, or ask whoever set up your account.</p>

<div class="inline-cta"><p><strong>Want us to work it out for you?</strong> Send us your monthly messages and we'll tell you what you'd pay, and whether you need the API at all.</p><a class="btn wa" href="{{{{wa}}}}" rel="noopener">Ask on WhatsApp</a></div>

<h2 id="tickdost">Where TickDost fits in</h2>
<p><a href="/whatsapp-business-api">TickDost</a> is our own WhatsApp API inbox. Your whole team can reply from one number, and you see the estimated Meta cost before you send a broadcast. Meta bills the messages to your own account at its published rates. TickDost is in early access, so message us for pricing.</p>
""",
    "sources": [
        ["Meta: Pricing on the WhatsApp Business Platform", "https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing", "rules, free replies, ad window and INR billing"],
        ["The Free Press Journal", "https://www.freepressjournal.in/tech/how-much-does-india-have-to-pay-for-whatsapp-messages-from-october-1", "India rates from 1 October 2026"],
        ["AiSensy pricing", "https://aisensy.com/pricing", "its listed message rates"],
    ],
    "script": f"""
(function(){{
  var R={{m:{RATES["marketing"]},u:{RATES["utility"]},s:{RATES["service"]}}},FREE={FREE_REPLIES},GST={GST};
  var $=function(i){{return document.getElementById(i)}};
  var f=function(n){{return "₹"+Math.round(n).toLocaleString("en-IN")}};
  var d=function(n){{return "₹"+n.toLocaleString("en-IN",{{minimumFractionDigits:2,maximumFractionDigits:2}})}};
  var v=function(i){{var n=parseFloat($(i).value);return n>0?Math.floor(n):0}};
  function run(){{
    var net=v("c-m")*R.m+v("c-u")*R.u+Math.max(0,v("c-r")-FREE)*R.s;
    $("c-total").textContent=f(net*(1+GST));
    $("c-break").textContent="a month: "+d(net)+" to Meta + "+d(net*GST)+" GST";
  }}
  ["c-m","c-u","c-r"].forEach(function(i){{$(i).addEventListener("input",run)}});
  run();
}})();""",
}

POSTS = [WHATSAPP_PRICE]
