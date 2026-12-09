// @ts-nocheck
// Generated from server/stripe-webhook.ts by build-functions.mjs. Edit the source, not this file.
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
var now = () => (/* @__PURE__ */ new Date()).toISOString();
var docTotals = (d) => {
  const sub = (d.items || []).reduce((a, i) => a + i.qty * i.price, 0);
  const disc = Math.min(d.discount || 0, sub);
  const tax = (sub - disc) * (d.tax_rate || 0) / 100;
  return { sub, disc, tax, total: sub - disc + tax };
};
var fmtMoney = (n, c = "GBP") => {
  try {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: c }).format(n);
  } catch {
    return `${c} ${n.toFixed(2)}`;
  }
};

// server/stripe-webhook.ts
async function valid(payload, header, secret) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  if (!parts.t || !parts.v1 || Math.abs(Date.now() / 1e3 - +parts.t) > 600) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${parts.t}.${payload}`));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return header.split(",").some((p) => p === `v1=${hex}`);
}
Deno.serve(async (req) => {
  const raw = await req.text();
  if (!env("STRIPE_WEBHOOK_SECRET") || !await valid(raw, req.headers.get("stripe-signature") || "", env("STRIPE_WEBHOOK_SECRET"))) return new Response("bad signature", { status: 400 });
  const ev = JSON.parse(raw);
  if (ev.type === "checkout.session.completed" && ev.data?.object?.payment_status === "paid") {
    const token = ev.data.object.metadata?.token;
    const sb = admin();
    const { data: d } = await sb.from("documents").select("*").eq("token", token).single();
    if (d && d.status !== "paid") {
      await sb.from("documents").update({ status: "paid", paid_at: now(), updated_at: now() }).eq("id", d.id);
      await sb.from("activities").insert({ contact_id: d.contact_id, opportunity_id: d.opportunity_id, type: "invoice_paid", summary: `Invoice ${d.number} paid by card \xB7 ${fmtMoney(docTotals(d).total, d.currency)}` });
      if (d.created_by) await sb.from("notifications").insert({ user_id: d.created_by, text: `Invoice ${d.number} was paid (${fmtMoney(docTotals(d).total, d.currency)})`, link: `/documents/${d.id}` });
    }
  }
  return new Response("ok");
});
