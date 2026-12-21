"""Post: WhatsApp marketing message examples. Imported by blog_posts.py.

Each message has an English and a Hinglish version. Placeholders go in [square brackets]; the page's
"API template" switch turns them into Meta's {{1}}, {{2}} variables in the order they first appear.
"""
from html import escape as e

# category: M = marketing, U = utility, R = a normal reply inside the 24-hour window
TAGS = {"M": ("Marketing", "m"), "U": ("Utility", "u"), "R": ("Reply", "r")}
STOP_EN = "Reply STOP to stop offers."
STOP_HI = "Offers nahi chahiye? STOP likh dijiye."

GROUPS = [
    ("shops", "For shops and retail", [
        ("new-stock", "New stock has arrived", "Send to regular customers when fresh stock lands.", "M",
         "Hi [Name], new [category] stock just arrived at [Shop name]! 🛍️\nFresh designs from [price] onwards, and the best pieces go first. Visit us at [area] before [day], or reply here and we'll send you photos.\n\n" + STOP_EN,
         "Hi [Name], naya [category] stock [Shop name] mein aa gaya hai! 🛍️\nNaye designs [price] se shuru, aur best pieces sabse pehle nikal jaate hain. [Day] se pehle [area] aaiye, ya yahin reply kijiye, hum photos bhej denge.\n\n" + STOP_HI),
        ("weekend-sale", "Weekend sale with a deadline", "A short window gives people a reason to come now.", "M",
         "Hi [Name], our weekend sale is on! 🎉\nGet [discount] off on [products] this Saturday and Sunday only. Show this message at the counter to claim it.\n📍 [Shop name] in [area]\n\n" + STOP_EN,
         "Hi [Name] ji, weekend sale shuru! 🎉\nSirf is Saturday aur Sunday, [products] par [discount] off. Counter par yeh message dikhaiye aur offer le jaiye.\n📍 [area] mein [Shop name]\n\n" + STOP_HI),
        ("back-in-stock", "Back in stock, for someone who asked", "Only to people who asked about that product.", "M",
         "Good news, [Name]! The [product] you asked about is back in stock in [size/colour]. We've kept one aside for you until [day]. Reply YES and it's yours.\n\n" + STOP_EN,
         "Good news, [Name]! Aapne jo [product] poocha tha, woh [size/colour] mein wapas aa gaya hai. [Day] tak ek piece aapke liye rakha hai. Chahiye toh YES reply kijiye.\n\n" + STOP_HI),
        ("review", "Thank you and a review request", "Send after a purchase, and ask about that one order.", "U",
         "Hi [Name], thank you for shopping at [Shop name] today! How is your [product]? If you're happy with it, a quick Google review would really help us: [review link]\nIf anything isn't right, just reply here and we'll sort it out.",
         "Hi [Name], aaj [Shop name] se shopping karne ke liye thank you! Aapko [product] kaisa laga? Pasand aaya ho toh ek chhota sa Google review humari bahut madad karega: [review link]\nKuch theek na ho toh yahin reply kijiye, hum sambhal lenge."),
    ]),
    ("food", "For restaurants and cafés", [
        ("todays-special", "Today's special", "Send late morning, before people decide on lunch.", "M",
         "Hungry, [Name]? 🍛 Today's special at [Restaurant] is [dish] for just [price].\nOrder before [time] and we'll deliver in [area]. Reply ORDER to place yours.\n\n" + STOP_EN,
         "Bhook lagi hai, [Name]? 🍛 Aaj [Restaurant] ka special hai [dish], sirf [price] mein.\n[Time] se pehle order kijiye, [area] mein deliver kar denge. Order ke liye ORDER reply kijiye.\n\n" + STOP_HI),
        ("family-combo", "Weekend family combo", "Send on Thursday or Friday, when weekend plans are made.", "M",
         "Plans this weekend, [Name]? Bring the family to [Restaurant]! 🍽️\nOur family combo for 4 is [price], with [items]. Saturday and Sunday, dine-in only. Reply with your time and we'll keep a table ready.\n\n" + STOP_EN,
         "Is weekend ka plan, [Name]? Family ke saath [Restaurant] aaiye! 🍽️\n4 logon ka family combo sirf [price], saath mein [items]. Sirf Saturday-Sunday, dine-in. Apna time reply kijiye, table ready rakhenge.\n\n" + STOP_HI),
        ("order-on-its-way", "Order on its way", "An update about their own order.", "U",
         "Hi [Name], your order #[order no.] from [Restaurant] is on its way! 🛵 It should reach you by [time]. Our rider, [rider name], will call you when they arrive.",
         "Hi [Name], aapka [Restaurant] wala order #[order no.] nikal chuka hai! 🛵 [Time] tak pahunch jayega. Pahunchne par rider [rider name] aapko call karenge."),
        ("we-miss-you", "We miss you", "For customers who haven't visited in a month or two.", "M",
         "Hi [Name], it's been a while! Since your last visit we've added [new dishes] to the menu. Come back this week and get [offer] on your bill. Just show this message.\n\n" + STOP_EN,
         "Hi [Name], kaafi time ho gaya! Aapke last visit ke baad humne menu mein [new dishes] add kiye hain. Is hafte aaiye aur bill par [offer] paaiye, bas yeh message dikhaiye.\n\n" + STOP_HI),
    ]),
    ("salons", "For salons, spas and gyms", [
        ("appointment", "Appointment reminder", "Send the day before.", "U",
         "Hi [Name], a reminder that your [service] appointment at [Salon] is tomorrow, [date], at [time] sharp. Reply 1 to confirm or 2 to change the time.",
         "Hi [Name], yaad dila dein: kal [date] ko [time] baje [Salon] mein aapka [service] appointment hai. Confirm karne ke liye 1 reply kijiye, time badalna ho toh 2."),
        ("wedding-season", "Wedding season packages", "Send a few weeks before the season starts.", "M",
         "Wedding season is here, [Name]! 💍 Our bridal and party makeup packages start at [price]. Weekend slots fill up fast, so reply with your date and we'll check what's free.\n\n" + STOP_EN,
         "Shaadi ka season aa gaya, [Name]! 💍 Bridal aur party makeup packages [price] se shuru. Weekend slots jaldi bhar jaate hain, apni date reply kijiye, hum check karke batate hain.\n\n" + STOP_HI),
        ("next-visit", "Time for your next visit", "Send when a regular is due again.", "M",
         "Hi [Name], it's been [weeks] weeks since your last [service] at [Salon]. Want the same slot again? Reply with a day that suits you and we'll book it.\n\nReply STOP to stop these reminders.",
         "Hi [Name], aapke last [service] ko [weeks] hafte ho gaye hain. [Salon] mein phir se wahi slot chahiye? Jo din suit kare woh reply kijiye, hum book kar denge.\n\nAise reminders nahi chahiye? STOP likh dijiye."),
        ("membership-ending", "Membership ending (no offer)", "Facts about their account only. Add an offer and it becomes marketing.", "U",
         "Hi [Name], your [plan] membership at [Gym] ends on [date]. Locker [number] will be cleared on [date 2]. If you have any questions about your account, just reply here.",
         "Hi [Name], aapki [plan] membership [date] ko [Gym] mein khatam ho rahi hai. Locker [number] bhi [date 2] ko khaali kar diya jayega. Account ke baare mein kuch poochna ho toh yahin reply kijiye."),
        ("renewal-offer", "Renewal offer", "The same moment, with an offer. This one is marketing.", "M",
         "Hi [Name], renew your [Gym] membership before [date] and get [offer]. 💪 Same timing, same trainer, no joining fee. Reply RENEW and we'll send you the payment link.\n\n" + STOP_EN,
         "Hi [Name], apni [Gym] membership [date] se pehle renew kijiye aur paaiye [offer]. 💪 Wahi timing, wahi trainer, koi joining fee nahi. RENEW reply kijiye, payment link bhej denge.\n\n" + STOP_HI),
    ]),
    ("real-estate", "For real estate", [
        ("project-launch", "New project launch", "Send it with the project image that carries the MahaRERA QR code.", "M",
         "Hi [Name], our new project [Project name] launches this week in [location]! 🏡\nWe have [1/2 BHK] homes from [price] onwards, [distance] from [station]. Site visits open from [date].\nMahaRERA No. [number] · maharera.maharashtra.gov.in\n\nReply VISIT to book a slot. Reply STOP to stop updates.",
         "Hi [Name], humara naya project [Project name] is hafte [location] mein launch ho raha hai! 🏡\n[1/2 BHK] ghar [price] se shuru, [station] se sirf [distance]. Site visits [date] se shuru.\nMahaRERA No. [number] · maharera.maharashtra.gov.in\n\nSlot book karne ke liye VISIT reply kijiye. Updates nahi chahiye? STOP likh dijiye."),
        ("weekend-site-visit", "Weekend site visit invite", "Send on Thursday to people who enquired.", "M",
         "Free this weekend, [Name]? Come see the sample flat at [Project name] on Saturday or Sunday, between [time range]. Need a pickup from [station]? We'll arrange it. Reply with your day and time.\nMahaRERA No. [number] · maharera.maharashtra.gov.in\n\nReply STOP to stop updates.",
         "Is weekend free hain, [Name]? Saturday ya Sunday [time range] ke beech [Project name] ka sample flat dekhne aaiye. [Station] se pickup chahiye toh hum arrange kar denge. Apna din aur time reply kijiye.\nMahaRERA No. [number] · maharera.maharashtra.gov.in\n\nUpdates nahi chahiye? STOP likh dijiye."),
        ("enquiry-reply", "Reply to a new enquiry", "A normal reply within 24 hours of their message. No template needed.", "R",
         "Hi [Name], this is [Your name] from [Company]. Thanks for asking about [Project name]! I've attached the [1/2 BHK] floor plan and price sheet you asked for. Would you like to see the sample flat? I'm free on [day] at [time 1] or [time 2], whichever suits you.",
         "Hi [Name], main [Company] se [Your name] bol raha hoon. [Project name] ke baare mein poochne ke liye thank you! Aapne jo maanga tha, [1/2 BHK] ka floor plan aur price sheet attach kar di hai. Sample flat dekhna chahenge? Main [day] ko [time 1] ya [time 2] baje free hoon, jo aapko suit kare."),
        ("visit-confirmed", "Site visit confirmed", "Details of a visit they booked.", "U",
         "Hi [Name], your site visit to [Project name] is confirmed for [date] at [time]. 📍 Location: [map link]\nYour advisor, [Agent name], will meet you at the sales office. Running late? Call them on [phone] so they know.",
         "Hi [Name], aapka [Project name] site visit [date] ko [time] baje confirm hai. 📍 Location: [map link]\nSales office par [Agent name] aapse milenge. Late ho rahe hain toh unhe [phone] par call kar dijiye."),
    ]),
    ("classes", "For coaching and classes", [
        ("admissions-open", "Admissions open", "Send to parents who enquired before.", "M",
         "Hi [Name], admissions are open! 📚 Our new [course] batch for [class/level] starts on [date] at [Institute] in [area]. We keep batches small, with [seats] seats in each. Reply DEMO to book a free demo class.\n\nReply STOP to stop updates.",
         "Hi [Name], admissions shuru ho gaye hain! 📚 [Class/level] ke liye humara naya [course] batch [date] se [area] mein [Institute] par shuru ho raha hai. Har batch mein sirf [seats] seats hain. Free demo class ke liye DEMO reply kijiye.\n\nUpdates nahi chahiye? STOP likh dijiye."),
        ("fee-reminder", "Fee reminder", "About a payment that is due.", "U",
         "Hi [Name], this is a reminder that [student name]'s fee of [amount] for [month] is due on [date]. You can pay at the office or by UPI to [UPI ID]. Please ignore this if you've already paid. Thank you!",
         "Hi [Name], yaad dila dein ki [student name] ki [month] ki fee [date] tak jama karni hai. Amount: [amount]. Aap office mein ya UPI [UPI ID] par pay kar sakte hain. Agar pay kar diya hai toh yeh message ignore kijiye. Thank you!"),
    ]),
    ("festivals", "For festivals", [
        ("christmas-new-year", "Christmas and New Year", "Send in the week before Christmas.", "M",
         "Hi [Name], Merry Christmas and a happy New Year from all of us at [Business]! 🎄\nTo say thank you for this year, get [offer] on [products] until [date]. Reply here to claim it.\n\n" + STOP_EN,
         "Hi [Name], Merry Christmas aur Happy New Year! [Business] ki poori team ki taraf se dher saari shubhkamnayein. 🎄\nIs saal saath dene ke liye thank you. [Date] tak [products] par [offer] paaiye, claim karne ke liye yahin reply kijiye.\n\n" + STOP_HI),
        ("makar-sankranti", "Makar Sankranti", "Send on 13 or 14 January. Swap in Lohri or Pongal if that's what your customers celebrate.", "M",
         "Hi [Name], happy Makar Sankranti! 🪁 Wishing you and your family a sweet and happy season. Celebrate with [offer] at [Business], valid until [date].\n\n" + STOP_EN,
         "Hi [Name], Makar Sankranti ki hardik shubhkamnayein! 🪁 Tilgul ghya, god god bola! Is tyohaar par [Business] mein paaiye [offer], jo [date] tak valid hai.\n\n" + STOP_HI),
        ("republic-day", "Republic Day sale", "Run it in the days before 26 January.", "M",
         "Hi [Name], this Republic Day enjoy [offer] on [products] at [Business], from [date] to 26 January. 🇮🇳 Visit us at [area] or reply here to order.\n\n" + STOP_EN,
         "Hi [Name], is Republic Day par [Business] mein [products] par [offer] milega, [date] se 26 January tak. 🇮🇳 [Area] aaiye ya order ke liye yahin reply kijiye.\n\n" + STOP_HI),
        ("any-festival", "Any festival", "Swap in Diwali, Eid, Navratri, Ganpati or any festival your customers celebrate.", "M",
         "Hi [Name], wishing you and your family a very happy [festival]! ✨ Thank you for being part of the [Business] family. Our festive offer, [offer], is on until [date].\n\n" + STOP_EN,
         "Hi [Name], aapko aur aapke parivaar ko [festival] ki dher saari shubhkamnayein! ✨ [Business] parivaar ka hissa banne ke liye thank you. Humara festive offer [offer] hai, jo [date] tak chalega.\n\n" + STOP_HI),
    ]),
    ("any-business", "Follow-ups for any business", [
        ("quiet-enquiry", "Follow up an enquiry that went quiet", "A week after someone asked and stopped replying. Send it once.", "M",
         "Hi [Name], you asked us about [service] last week. Do you still need it? Reply 1 and we'll call you, or 2 if you've already sorted it. Either way, thanks from all of us at [Business] for getting in touch.",
         "Hi [Name], aapne pichhle hafte humse [service] ke baare mein poocha tha. Kya abhi bhi zaroorat hai? 1 reply kijiye, hum call karenge. Ho gaya ho toh 2. Dono haalat mein, [Business] ko yaad karne ke liye thank you!"),
        ("referral", "Ask for a referral", "Send to happy customers after a good result.", "M",
         "Hi [Name], thank you for choosing [Business]! Know someone who needs [service]? Share our number with them. When they [buy/join], you both get [reward].\n\n" + STOP_EN,
         "Hi [Name], humein yaani [Business] ko chunne ke liye thank you! Kisi ko [service] ki zaroorat hai? Unhe humara number share kijiye. Jab woh [buy/join] karenge, aap dono ko milega [reward].\n\n" + STOP_HI),
        ("still-want-offers", "Ask who still wants your offers", "Clean your list once or twice a year.", "M",
         "Hi [Name], we send a few offers a month from [Business]. Would you like to keep getting them? Reply YES to stay on the list, or STOP and we'll remove you. No hard feelings!",
         "Hi [Name], hum [Business] se mahine mein kuch offers bhejte hain. Kya aap yeh aage bhi paana chahenge? List mein rehne ke liye YES reply kijiye, ya STOP likhiye, hum aapko hata denge. Koi baat nahi!"),
        ("payment-reminder", "Payment reminder", "About an invoice they owe. No offer.", "U",
         "Hi [Name], a gentle reminder that invoice [number] for [amount] is due on [date]. You can pay by UPI to [UPI ID], or reply here if you need the details again. Thank you!",
         "Hi [Name], yaad dila dein ki invoice [number] ke [amount] ki payment [date] tak due hai. UPI [UPI ID] par pay kar sakte hain, ya details dobara chahiye toh yahin reply kijiye. Thank you!"),
    ]),
]

COUNT = sum(len(m) for _, _, m in GROUPS)
JUMP = {"shops": "Shops", "food": "Restaurants", "salons": "Salons and gyms", "real-estate": "Real estate",
        "classes": "Classes", "festivals": "Festivals", "any-business": "Follow-ups"}


def _card(mid, title, when, cat, en, hi):
    label, cls = TAGS[cat]
    return (f'<article class="mc" id="m-{mid}"><div class="mh"><h3>{e(title)}</h3><span class="tag {cls}">{label}</span></div>'
            f'<p class="when">{e(when)}</p>'
            f'<p class="msg" data-l="en" lang="en-IN">{e(en)}</p>'
            f'<p class="msg" data-l="hi" lang="hi-Latn" hidden>{e(hi)}</p>'
            f'<div class="mf"><span class="cc">{len(en):,} characters</span>'
            f'<button type="button" class="copy" aria-label="Copy the message: {e(title)}">Copy</button></div></article>')


def messages_html():
    jump = "".join(f'<a href="#{gid}">{e(JUMP[gid])}</a>' for gid, _, _ in GROUPS)
    out = [f'<nav class="jump scroll" aria-label="Message types">{jump}</nav>',
           '<div class="ctrls">'
           '<div class="seg" role="group" aria-label="Language"><span>Language</span>'
           '<button type="button" data-lang="en" aria-pressed="true">English</button>'
           '<button type="button" data-lang="hi" aria-pressed="false">Hinglish</button></div>'
           '<div class="seg" role="group" aria-label="Format"><span>Format</span>'
           '<button type="button" data-fmt="app" aria-pressed="true">WhatsApp app</button>'
           '<button type="button" data-fmt="api" aria-pressed="false">API template</button></div></div>']
    for gid, name, msgs in GROUPS:
        out.append(f'<section class="mgroup" id="{gid}"><h2>{e(name)}</h2><div class="mcards">'
                   + "".join(_card(*m) for m in msgs) + "</div></section>")
    return '<div id="msgs">' + "".join(out) + "</div>"


SCRIPT = r"""
(function(){
  var root=document.getElementById("msgs"); if(!root) return;
  var lang="en", fmt="app";
  function api(t){var seen={},n=0;return t.replace(/\[([^\]]+)\]/g,function(_,k){k=k.toLowerCase();if(!seen[k])seen[k]=++n;return "{{"+seen[k]+"}}"})}
  function draw(){
    root.querySelectorAll(".mc").forEach(function(c){
      var shown;
      c.querySelectorAll(".msg").forEach(function(p){
        if(!p.dataset.raw) p.dataset.raw=p.textContent;
        p.hidden=p.dataset.l!==lang;
        p.textContent=fmt==="api"?api(p.dataset.raw):p.dataset.raw;
        if(!p.hidden) shown=p;
      });
      var n=shown.textContent.length.toLocaleString("en-IN");
      c.querySelector(".cc").textContent=fmt==="api"?n+" of 1,024 characters":n+" characters";
    });
    root.querySelectorAll("[data-lang]").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.lang===lang)});
    root.querySelectorAll("[data-fmt]").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.fmt===fmt)});
  }
  function done(b){b.textContent="Copied ✓";b.classList.add("ok");setTimeout(function(){b.textContent="Copy";b.classList.remove("ok")},1800)}
  function fallback(t,b){var a=document.createElement("textarea");a.value=t;a.setAttribute("readonly","");a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();try{document.execCommand("copy");done(b)}catch(x){b.textContent="Select and copy"}a.remove()}
  root.addEventListener("click",function(ev){
    var b=ev.target.closest("button"); if(!b) return;
    if(b.dataset.lang){lang=b.dataset.lang;draw();return}
    if(b.dataset.fmt){fmt=b.dataset.fmt;draw();return}
    if(b.classList.contains("copy")){
      var t=b.closest(".mc").querySelector(".msg:not([hidden])").textContent;
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){done(b)},function(){fallback(t,b)})}else{fallback(t,b)}
    }
  });
  draw();
})();"""
