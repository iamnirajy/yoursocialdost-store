#!/usr/bin/env python3
"""Write the packages, answers and TickDost list from 3d/data.js into index.html,
so search engines can read them without running the page.

  python3 scripts/home_sync.py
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
page = ROOT / "index.html"; s = page.read_text(encoding="utf-8")
for k in ("shelf", "faq", "tdl"):
    s, n = re.subn(rf"(<!-- home:{k}:start -->).*?(<!-- home:{k}:end -->)", lambda m: m.group(1) + got[k] + m.group(2), s, flags=re.S)
    if n != 1: raise SystemExit(f"Marker home:{k} not found")
page.write_text(s, encoding="utf-8")
print(f"index.html updated: {len(got['products'])} packages, {len(got['qa'])} answers")
