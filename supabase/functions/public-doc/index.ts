// @ts-nocheck
// Generated from server/public-doc.ts by build-functions.mjs. Edit the source, not this file.
// server/_shared/core.ts
import { createClient } from "npm:@supabase/supabase-js@2";

// src/email/render.ts
var FONTS = {
  modern: { label: "Poppins", stack: "'Poppins','Helvetica Neue',Helvetica,Arial,sans-serif", google: "Poppins:wght@400;600;700" },
  clean: { label: "Open Sans", stack: "'Open Sans','Helvetica Neue',Helvetica,Arial,sans-serif", google: "Open+Sans:wght@400;600;700" },
  montserrat: { label: "Montserrat", stack: "'Montserrat','Helvetica Neue',Helvetica,Arial,sans-serif", google: "Montserrat:wght@400;600;700;800" },
  lato: { label: "Lato", stack: "'Lato','Helvetica Neue',Helvetica,Arial,sans-serif", google: "Lato:wght@400;700;900" },
  roboto: { label: "Roboto", stack: "'Roboto','Helvetica Neue',Helvetica,Arial,sans-serif", google: "Roboto:wght@400;500;700" },
  playfair: { label: "Playfair Display", stack: "'Playfair Display',Georgia,'Times New Roman',serif", google: "Playfair+Display:wght@500;700" },
  arial: { label: "Arial", stack: "Arial,Helvetica,sans-serif" },
  helvetica: { label: "Helvetica", stack: "'Helvetica Neue',Helvetica,Arial,sans-serif" },
  verdana: { label: "Verdana", stack: "Verdana,Geneva,sans-serif" },
  trebuchet: { label: "Trebuchet MS", stack: "'Trebuchet MS',Tahoma,sans-serif" },
  classic: { label: "Georgia", stack: "Georgia,'Times New Roman',serif" },
  times: { label: "Times New Roman", stack: "'Times New Roman',Times,serif" },
  courier: { label: "Courier New", stack: "'Courier New',Courier,monospace" }
};
var FONT_LABELS = Object.fromEntries(Object.entries(FONTS).map(([k, v]) => [k, v.label]));

// server/_shared/core.ts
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
var now = () => (/* @__PURE__ */ new Date()).toISOString();
async function settings(sb = admin()) {
  const { data } = await sb.from("settings").select("*").eq("id", "workspace").single();
  return data || { company_name: "TAVORYN", currency: "GBP" };
}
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

// server/public-doc.ts
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = admin();
  const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  const token = req.method === "GET" ? new URL(req.url).searchParams.get("token") : body.token;
  if (!token || String(token).length < 16) return fail("Not found", 404);
  const { data: d } = await sb.from("documents").select("*").eq("token", token).neq("status", "draft").single();
  if (!d) return fail("Not found", 404);
  if (req.method === "GET") {
    const { data: c } = d.contact_id ? await sb.from("contacts").select("first_name,last_name,company,email").eq("id", d.contact_id).single() : { data: null };
    const st = await settings(sb);
    const { id, created_by, opportunity_id, contact_id, ...pub } = d;
    return json({ document: pub, contact: c, settings: { company_name: st.company_name, address: st.address, payment_details: st.payment_details }, can_pay: !!Deno.env.get("STRIPE_SECRET_KEY") });
  }
  const notify = async (text) => {
    if (d.created_by) await sb.from("notifications").insert({ user_id: d.created_by, text, link: `/documents/${d.id}` });
  };
  if (body.action === "view") {
    if (d.status === "sent") await sb.from("documents").update({ status: "viewed" }).eq("id", d.id);
    return json({ ok: true });
  }
  if (d.kind !== "proposal" || !["sent", "viewed"].includes(d.status)) return fail("This proposal can no longer be changed", 409);
  if (body.action === "accept") {
    const name = String(body.name || "").trim().slice(0, 120);
    if (!name) return fail("Type your full name to accept");
    await sb.from("documents").update({ status: "accepted", accepted_name: name, accepted_at: now(), updated_at: now() }).eq("id", d.id);
    await sb.from("activities").insert({ contact_id: d.contact_id, opportunity_id: d.opportunity_id, type: "proposal_accepted", summary: `Proposal ${d.number} accepted by ${name}` });
    await notify(`${name} accepted proposal ${d.number} (${fmtMoney(docTotals(d).total, d.currency)})`);
    return json({ ok: true, accepted_at: now() });
  }
  if (body.action === "decline") {
    await sb.from("documents").update({ status: "declined", updated_at: now() }).eq("id", d.id);
    await notify(`Proposal ${d.number} was declined`);
    return json({ ok: true });
  }
  return fail("Unknown action");
});
