// @ts-nocheck
// Generated from server/unsubscribe.ts by build-functions.mjs. Edit the source, not this file.
// server/_shared/core.ts
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
var env = (k) => Deno.env.get(k) || "";
var admin = () => createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
async function settings(sb = admin()) {
  const { data } = await sb.from("settings").select("*").eq("id", "workspace").single();
  return data || { company_name: "TAVORYN", currency: "GBP" };
}
async function hmac(text) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env("SUPABASE_SERVICE_ROLE_KEY")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}
var unsubToken = (contactId) => hmac("unsub:" + contactId);

// server/unsubscribe.ts
var page = (title, body) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f3efe8;font-family:Helvetica,Arial,sans-serif;color:#1b1712"><div style="max-width:420px;padding:32px;background:#fff;border-radius:16px;text-align:center"><h1 style="font-size:22px">${title}</h1><p style="color:#6b6357;line-height:1.6">${body}</p></div></body>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
Deno.serve(async (req) => {
  const u = new URL(req.url);
  const c = u.searchParams.get("c") || "";
  const t = u.searchParams.get("t") || "";
  if (!c || t !== await unsubToken(c)) return page("Link not valid", "This unsubscribe link is incomplete or has expired.");
  const sb = admin();
  const st = await settings(sb);
  await sb.from("contacts").update({ dnd: true, updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", c);
  await sb.from("activities").insert({ contact_id: c, type: "unsubscribed", summary: "Unsubscribed from emails" });
  return page("You're unsubscribed", `You won't receive marketing emails from ${st.company_name || "us"} any more.`);
});
