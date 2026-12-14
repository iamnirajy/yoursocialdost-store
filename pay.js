/* Your Social Dost: start a Cashfree checkout.
   Used by the store cart (index.html) and the private pay-link page (pay.html).
   The server (Supabase function "pay") prices the order and creates it with Cashfree;
   this file only opens Cashfree's secure payment page. */
(function () {
  var FN = "https://kicfxjxauadhbeqaiqpx.supabase.co/functions/v1/pay";
  var KEY = "sb_publishable_ZjIxvMuRnUQVftAm0HppWw_fNaFWsXi";
  var sdk = null;

  function loadSdk() {
    if (window.Cashfree) return Promise.resolve();
    if (sdk) return sdk;
    sdk = new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
      s.onload = function () { ok(); };
      s.onerror = function () { sdk = null; bad(new Error("Couldn't load the payment page. Check your internet and try again.")); };
      document.head.appendChild(s);
    });
    return sdk;
  }

  async function call(route, body, token) {
    var res;
    try {
      res = await fetch(FN + "/" + route, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + (token || KEY) },
        body: JSON.stringify(body || {})
      });
    } catch (e) {
      throw new Error("Couldn't reach the payment server. Check your internet and try again.");
    }
    var data = {};
    try { data = await res.json(); } catch (e) { /* keep {} */ }
    if (!res.ok || !data.ok) throw new Error(data.error || "Payment couldn't start. Please try again, or order on WhatsApp.");
    return data;
  }

  // route: "store" or "link". Resolves only if something goes wrong before Cashfree opens.
  async function start(route, body, token) {
    loadSdk().catch(function () {});           // start downloading while the server works
    var d = await call(route, body, token);
    await loadSdk();
    var cf = window.Cashfree({ mode: d.mode === "production" ? "production" : "sandbox" });
    try { sessionStorage.setItem("ysd-last-pay", d.order); } catch (e) { /* private mode */ }
    var r = await cf.checkout({ paymentSessionId: d.session, redirectTarget: "_self" });
    if (r && r.error) throw new Error(r.error.message || "Payment was not completed.");
    return d;
  }

  window.ysdPay = { start: start, status: function (order) { return call("status", { order: order }); } };
})();
