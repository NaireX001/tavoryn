// @ts-nocheck
// Generated from server/send-email.ts by build-functions.mjs. Edit the source, not this file.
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
async function caller(req) {
  const sb = admin();
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data } = await sb.auth.getUser(jwt);
  if (!data?.user) return null;
  const { data: p } = await sb.from("profiles").select("*").eq("id", data.user.id).single();
  return p && p.active ? p : null;
}
async function settings(sb = admin()) {
  const { data } = await sb.from("settings").select("*").eq("id", "workspace").single();
  return data || { company_name: "TAVORYN", currency: "GBP" };
}
var fnUrl = (name) => `${env("SUPABASE_URL")}/functions/v1/${name}`;
async function hmac(text) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secretKey()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}
var unsubToken = (contactId) => hmac("unsub:" + contactId);
async function unsubLink(contactId) {
  return `${fnUrl("unsubscribe")}?c=${contactId}&t=${await unsubToken(contactId)}`;
}
async function deliver(sb, messageId) {
  const { data: m } = await sb.from("messages").select("*").eq("id", messageId).single();
  if (!m) throw new Error("Message not found");
  if (m.direction !== "out" || m.channel !== "email") return m;
  if (["sent", "delivered", "opened"].includes(m.status)) return m;
  const { data: c } = await sb.from("contacts").select("*").eq("id", m.contact_id).single();
  if (!c?.email) {
    await sb.from("messages").update({ status: "failed" }).eq("id", m.id);
    throw new Error("Contact has no email");
  }
  if (c.dnd) {
    await sb.from("messages").update({ status: "failed" }).eq("id", m.id);
    throw new Error("Contact is marked Do not contact");
  }
  const st = await settings(sb);
  if (!env("RESEND_API_KEY")) throw new Error("RESEND_API_KEY is not set in Supabase secrets");
  if (!st.sender_email) throw new Error("Set the From address in Settings \u2192 Workspace");
  const unsub = await unsubLink(c.id);
  const html = (m.html || `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;white-space:pre-wrap">${m.body.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</div>`).replace(/\{\{unsubscribe_link\}\}/g, unsub);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: `${st.sender_name || st.company_name} <${st.sender_email}>`, to: [c.email], subject: m.subject || `Message from ${st.company_name}`, html, text: m.body, reply_to: env("REPLY_TO_EMAIL") || st.sender_email, headers: { "List-Unsubscribe": `<${unsub}>` }, tags: [{ name: "message_id", value: m.id }] })
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) {
    await sb.from("messages").update({ status: "failed" }).eq("id", m.id);
    throw new Error(out.message || `Resend error ${r.status}`);
  }
  await sb.from("messages").update({ status: "sent", provider_id: out.id || null }).eq("id", m.id);
  return m;
}

// server/send-email.ts
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const me = await caller(req);
  if (!me) return fail("Not signed in", 401);
  const { message_id } = await req.json().catch(() => ({}));
  if (!message_id) return fail("message_id is required");
  try {
    await deliver(admin(), message_id);
    return json({ ok: true });
  } catch (e) {
    return fail(e.message, 400);
  }
});
