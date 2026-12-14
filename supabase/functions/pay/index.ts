// Your Social Dost payments: Cashfree checkout for the store cart and for private pay links.
//
//   GET  /pay            health check: is Cashfree configured, which mode
//   POST /pay/store      { cart:[{id,plan,qty}], name, phone, email, note }  -> checkout session
//   POST /pay/link       { link, name, phone }                               -> checkout session
//   POST /pay/status     { order }                                           -> paid / failed / waiting
//   POST /pay/webhook    Cashfree server-to-server notification
//
// Nothing is marked paid on the word of the browser or the webhook body: every check asks
// Cashfree's API for the order, and the database function pay_mark_paid compares the amount.
//
// Secrets (Supabase -> Edge Functions -> Secrets): CASHFREE_APP_ID, CASHFREE_SECRET_KEY,
// CASHFREE_ENV = sandbox | production. Deploy with JWT verification off (the webhook has no JWT).
import { createClient } from "npm:@supabase/supabase-js@2";

type Plan = [string, number | null];
type Product = { id: string; name: string; early: boolean; plans: Plan[] };
type PayRow = Record<string, unknown> & { id: string; status: string; amount: number; kind: string };

const SITE = "https://www.yoursocialdost.in";
const env = (k: string) => (Deno.env.get(k) ?? "").trim();
const MODE = env("CASHFREE_ENV").toLowerCase() === "production" ? "production" : "sandbox";
const CF_BASE = MODE === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";
const CF_VERSION = env("CASHFREE_API_VERSION") || "2025-01-01";
const CONFIGURED = Boolean(env("CASHFREE_APP_ID") && env("CASHFREE_SECRET_KEY"));

function serviceKey(): string {
  const many = env("SUPABASE_SECRET_KEYS");
  if (many) {
    try {
      const o = JSON.parse(many) as Record<string, string>;
      const k = o.default ?? Object.values(o)[0];
      if (k) return k;
    } catch { /* fall through */ }
  }
  return env("SUPABASE_SERVICE_ROLE_KEY");
}
const db = createClient(env("SUPABASE_URL"), serviceKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const fail = (error: string, status = 400) => json({ ok: false, error }, status);

// ---------- small helpers ----------
const clean = (s: unknown, max: number) =>
  String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
function phone10(s: unknown): string | null {
  let d = String(s ?? "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}
const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 100;
const mask = (e: unknown) => String(e ?? "").replace(/^(.)[^@]*(@.*)$/, "$1•••$2");
function newOrderId(): string {
  const day = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const r = crypto.getRandomValues(new Uint8Array(12));
  return "YSD" + day + Array.from(r, (b) => abc[b % 32]).join("");
}

async function cf(path: string, init: RequestInit = {}) {
  const res = await fetch(CF_BASE + path, {
    ...init,
    headers: {
      "x-client-id": env("CASHFREE_APP_ID"),
      "x-client-secret": env("CASHFREE_SECRET_KEY"),
      "x-api-version": CF_VERSION,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(init.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("cashfree", path, res.status, JSON.stringify(data).slice(0, 500));
    throw new Error(String((data as { message?: string }).message ?? `Cashfree error ${res.status}`));
  }
  return data;
}

let catalogCache: { at: number; map: Map<string, Product> } | null = null;
async function catalog(): Promise<Map<string, Product>> {
  if (catalogCache && Date.now() - catalogCache.at < 5 * 60_000) return catalogCache.map;
  const res = await fetch(`${SITE}/catalog.json?t=${Date.now()}`);
  if (!res.ok) throw new Error(`catalog ${res.status}`);
  const data = (await res.json()) as { products: Product[] };
  const map = new Map(data.products.map((p) => [p.id, p] as const));
  catalogCache = { at: Date.now(), map };
  return map;
}

async function userFrom(req: Request) {
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!tok || tok.startsWith("sb_") || tok.split(".").length !== 3) return null;
  const { data } = await db.auth.getUser(tok);
  return data?.user ?? null;
}

// ---------- checkout ----------
async function startCheckout(row: {
  id: string; kind: "store" | "link"; user_id?: string | null; link_id?: string | null;
  name: string | null; email: string; phone: string; items: unknown[]; amount: number; note?: string | null;
}) {
  const { error } = await db.from("pay_orders").insert(row);
  if (error) throw new Error("db insert: " + error.message);
  const customer: Record<string, string> = {
    customer_id: row.user_id ? "u" + row.user_id.replace(/-/g, "").slice(0, 30) : "p" + row.phone,
    customer_phone: row.phone,
    customer_email: row.email,
  };
  if (row.name && row.name.length >= 3) customer.customer_name = row.name.slice(0, 100);
  const order = await cf("/orders", {
    method: "POST",
    headers: { "x-idempotency-key": crypto.randomUUID() },
    body: JSON.stringify({
      order_id: row.id,
      order_amount: row.amount,
      order_currency: "INR",
      customer_details: customer,
      order_meta: {
        return_url: `${SITE}/paid?o=${row.id}`,
        notify_url: `${env("SUPABASE_URL")}/functions/v1/pay/webhook`,
      },
      order_note: clean((row.items as { name?: string }[]).map((i) => i.name).join(", "), 200) || "Your Social Dost",
    }),
  }) as { cf_order_id?: unknown; payment_session_id?: string };
  await db.from("pay_orders").update({ cf_order_id: String(order.cf_order_id ?? "") }).eq("id", row.id);
  if (!order.payment_session_id) throw new Error("no payment session");
  return json({ ok: true, order: row.id, session: order.payment_session_id, mode: MODE });
}

async function storeCheckout(req: Request, body: Record<string, unknown>) {
  const map = await catalog();
  const cart = Array.isArray(body.cart) ? body.cart.slice(0, 30) : [];
  const items: { id: string; name: string; plan: string; qty: number; price: number }[] = [];
  let amount = 0;
  for (const raw of cart as Record<string, unknown>[]) {
    const p = map.get(String(raw?.id ?? ""));
    const pi = Number(raw?.plan);
    const qty = Math.floor(Number(raw?.qty));
    if (!p || !Number.isInteger(pi) || !p.plans[pi] || !(qty >= 1 && qty <= 20)) {
      return fail("Your cart has an item we couldn't match. Refresh the page and try again.");
    }
    const [label, price] = p.plans[pi];
    if (p.early || price == null) return fail(`${p.name} can't be paid online yet. Remove it, or order it on WhatsApp.`);
    items.push({ id: p.id, name: p.name, plan: label, qty, price });
    amount += price * qty;
  }
  if (!items.length) return fail("Your cart is empty.");
  if (amount > 500000) return fail("For orders above ₹5,00,000, please order on WhatsApp.");

  const user = await userFrom(req);
  const email = clean(user?.email ?? body.email, 100).toLowerCase();
  const phone = phone10(body.phone);
  const name = clean(body.name, 80) || null;
  if (!emailOk(email)) return fail("Enter your email so we can send the receipt.");
  if (!phone) return fail("Enter a 10-digit Indian mobile number.");
  return await startCheckout({
    id: newOrderId(), kind: "store", user_id: user?.id ?? null, name, email, phone, items, amount,
    note: clean(body.note, 500) || null,
  });
}

async function linkCheckout(body: Record<string, unknown>) {
  const id = String(body.link ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return fail("This payment link isn't valid.");
  const { data: link } = await db.from("pay_links").select("*").eq("id", id).maybeSingle();
  if (!link) return fail("This payment link isn't valid.", 404);
  if (link.status === "paid") return fail("This link has already been paid. Thank you!", 409);
  if (link.status !== "open") return fail("This payment link was cancelled. Message us on WhatsApp for a new one.", 410);
  const phone = phone10(body.phone ?? link.phone);
  if (!phone) return fail("Enter a 10-digit Indian mobile number.");
  const name = clean(body.name, 80) || link.name || null;
  const months = link.td_months as number | null;
  return await startCheckout({
    id: newOrderId(), kind: "link", link_id: link.id, name, email: String(link.email).toLowerCase(), phone,
    items: [{
      id: months ? "tickdost" : "custom", name: link.title,
      plan: months ? `${months} month${months === 1 ? "" : "s"}` : "", qty: 1, price: link.amount,
    }],
    amount: link.amount, note: link.note ?? null,
  });
}

// Ask Cashfree about the order; mark it paid in the database if Cashfree says so.
async function sync(id: string): Promise<PayRow | null> {
  const { data: row } = await db.from("pay_orders").select("*").eq("id", id).maybeSingle();
  if (!row) return null;
  if (row.status === "paid" || row.status === "expired") return row as PayRow;
  const order = await cf(`/orders/${encodeURIComponent(id)}`) as { order_status?: string; order_amount?: number; order_currency?: string };
  const st = String(order.order_status ?? "");
  if (st === "PAID") {
    if ((order.order_currency ?? "INR") !== "INR") throw new Error("unexpected currency");
    const pays = await cf(`/orders/${encodeURIComponent(id)}/payments`).catch(() => []) as Record<string, unknown>[];
    const ok = (Array.isArray(pays) ? pays : []).find((p) => p.payment_status === "SUCCESS");
    const { error } = await db.rpc("pay_mark_paid", {
      p_id: id,
      p_cf_payment_id: ok?.cf_payment_id != null ? String(ok.cf_payment_id) : null,
      p_method: ok?.payment_group != null ? String(ok.payment_group) : null,
      p_amount: Number(order.order_amount),
    });
    if (error) throw new Error("mark paid: " + error.message);
    const { data: fresh } = await db.from("pay_orders").select("*").eq("id", id).single();
    return fresh as PayRow;
  }
  if (st === "EXPIRED" || st === "TERMINATED") {
    await db.from("pay_orders").update({ status: "expired" }).eq("id", id).eq("status", "created");
    return { ...(row as PayRow), status: "expired" };
  }
  const pays = await cf(`/orders/${encodeURIComponent(id)}/payments`).catch(() => []) as Record<string, unknown>[];
  const tried = Array.isArray(pays) && pays.length > 0;
  const allFailed = tried && pays.every((p) => ["FAILED", "USER_DROPPED", "CANCELLED", "VOID"].includes(String(p.payment_status)));
  return { ...(row as PayRow), status: allFailed ? "failed" : "created" };
}

async function status(body: Record<string, unknown>) {
  const id = String(body.order ?? "");
  if (!/^[A-Za-z0-9_-]{3,45}$/.test(id)) return fail("Payment not found.", 404);
  const row = await sync(id);
  if (!row) return fail("Payment not found.", 404);
  const items = (row.items as { id?: string }[]) ?? [];
  let link: string | null = null;
  if (row.kind === "link" && row.status !== "paid" && row.link_id) link = String(row.link_id);
  return json({
    ok: true, status: row.status, amount: row.amount, receipt: row.receipt_no ?? null, kind: row.kind,
    email: mask(row.email), tickdost: items.some((i) => i.id === "tickdost"), link,
  });
}

// ---------- webhook ----------
async function hmac(secret: string, msg: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}
async function webhook(req: Request) {
  const raw = await req.text();
  const ts = req.headers.get("x-webhook-timestamp") ?? "";
  const sig = req.headers.get("x-webhook-signature") ?? "";
  const secret = env("CASHFREE_SECRET_KEY");
  // Cashfree signs timestamp + raw body; accept the dotted form too, which some docs show.
  const good = Boolean(sig && ts && secret) &&
    (same(await hmac(secret, ts + raw), sig) || same(await hmac(secret, ts + "." + raw), sig));
  if (!good) return fail("bad signature", 401);
  let id = "";
  try { id = String(JSON.parse(raw)?.data?.order?.order_id ?? ""); } catch { /* ignore */ }
  if (/^[A-Za-z0-9_-]{3,45}$/.test(id)) {
    try { await sync(id); } catch (e) { console.error("webhook sync", id, e); return fail("retry later", 500); }
  }
  return json({ ok: true });
}

// ---------- router ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const route = new URL(req.url).pathname.replace(/\/+$/, "").split("/").pop();
  try {
    if (req.method === "GET") return json({ ok: true, configured: CONFIGURED, mode: MODE });
    if (req.method !== "POST") return fail("method not allowed", 405);
    if (route === "webhook") return await webhook(req);
    if (!CONFIGURED) return fail("Online payment isn't switched on yet. Please order on WhatsApp for now.", 503);
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    if (route === "store") return await storeCheckout(req, body);
    if (route === "link") return await linkCheckout(body);
    if (route === "status") return await status(body);
    return fail("not found", 404);
  } catch (e) {
    console.error(route, e);
    return fail("Payment couldn't start. Please try again in a minute, or order on WhatsApp.", 502);
  }
});
