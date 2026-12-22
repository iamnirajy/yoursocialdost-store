#!/usr/bin/env python3
"""Keep the 3D home page (index.html) in step with the store.

Run after changing 3d/data.js, or PRODUCTS in store.html (run seo_sync.py first):
  python3 scripts/home_sync.py
It checks that prices in 3d/data.js match the store, writes the packages, answers and
TickDost list into the HTML so search engines can read them, and copies the store's
structured data, using the questions shown on the home page.
"""
import functools, http.server, json, pathlib, re, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{srv.server_address[1]}"
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    pg.route("**/3d/scene.js", lambda r: r.abort())
    pg.goto(base + "/index.html"); pg.wait_for_function("document.querySelectorAll('#faq details').length")
    got = pg.evaluate("""async()=>{const m=await import('/3d/data.js');return{shelf:document.querySelector('#shelf').innerHTML,faq:document.querySelector('#faq').innerHTML,
      tdl:document.querySelector('#tdl').innerHTML,products:m.PRODUCTS,qa:m.FAQ}}""")
    b.close()
store = (ROOT / "store.html").read_text(encoding="utf-8")
for x in got["products"]:
    if x.get("early"): continue
    line = re.search(r'\{id:"%s",.*?plans:(\[\[.*?\]\])' % x["id"], store)
    if not line or json.loads(line.group(1)) != x["plans"]:
        raise SystemExit(f"Price mismatch for {x['id']}: 3d/data.js has {x['plans']}, store.html has {line and line.group(1)}")
data = json.loads(re.search(r'seo:jsonld:start.*?<script type="application/ld\+json">(.*?)</script>', store, re.S).group(1))
qa = [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in got["qa"]]
for node in data["@graph"]:
    if node.get("@type") == "FAQPage": node["mainEntity"] = qa
got["jsonld"] = '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>"
page = ROOT / "index.html"; s = page.read_text(encoding="utf-8")
for k in ("shelf", "faq", "tdl", "jsonld"):
    s, n = re.subn(rf"(<!-- home:{k}:start -->).*?(<!-- home:{k}:end -->)", lambda m: m.group(1) + got[k] + m.group(2), s, flags=re.S)
    if n != 1: raise SystemExit(f"Marker home:{k} not found")
page.write_text(s, encoding="utf-8")
print(f"index.html updated: {len(got['products'])} packages, {len(qa)} answers, prices match the store")
