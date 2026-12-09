// @ts-nocheck
// Generated from server/create-checkout.ts by build-functions.mjs. Edit the source, not this file.
// server/_shared/core.ts
import { createClient } from "npm:@supabase/supabase-js@2";
var env = (k) => Deno.env.get(k) || "";
var secretKey = () => {
  if (env("SUPABASE_SERVICE_ROLE_KEY")) return env("SUPABASE_SERVICE_ROLE_KEY");
  try {
    const k = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}");
    return k.default || Object.values(k)[0] || "";
  } catch {
    return "";
  }
};
var admin = () => createClient(env("SUPABASE_URL"), secretKey(), { auth: { persistSession: false } });
var CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
var json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });
var fail = (msg, status = 400) => json({ error: msg }, status);
var appUrl = () => env("APP_URL") || "https://app.tavoryn.com";
var docTotals = (d) => {
  const sub = (d.items || []).reduce((a, i) => a + i.qty * i.price, 0);
  const disc = Math.min(d.discount || 0, sub);
  const tax = (sub - disc) * (d.tax_rate || 0) / 100;
  return { sub, disc, tax, total: sub - disc + tax };
};

// server/create-checkout.ts
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!env("STRIPE_SECRET_KEY")) return fail("Card payments are not switched on yet");
  const { token } = await req.json().catch(() => ({}));
  const sb = admin();
  const { data: d } = await sb.from("documents").select("*").eq("token", token || "").eq("kind", "invoice").single();
  if (!d || !["sent", "viewed"].includes(d.status)) return fail("This invoice cannot be paid online", 409);
  const { data: c } = d.contact_id ? await sb.from("contacts").select("email").eq("id", d.contact_id).single() : { data: null };
  const total = Math.round(docTotals(d).total * 100);
  const f = new URLSearchParams({
    mode: "payment",
    success_url: `${appUrl()}/#/doc/${d.token}`,
    cancel_url: `${appUrl()}/#/doc/${d.token}`,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": d.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(total),
    "line_items[0][price_data][product_data][name]": `${d.number} \xB7 ${d.title}`.slice(0, 250),
    "metadata[token]": d.token,
    "payment_intent_data[metadata][token]": d.token,
    ...c?.email ? { customer_email: c.email } : {}
  });
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}`, "Content-Type": "application/x-www-form-urlencoded" }, body: f });
  const out = await r.json();
  return r.ok ? json({ url: out.url }) : fail(out?.error?.message || "Stripe error");
});
