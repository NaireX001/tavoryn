// @ts-nocheck
// Generated from server/inbound-email.ts by build-functions.mjs. Edit the source, not this file.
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
var now = () => (/* @__PURE__ */ new Date()).toISOString();

// server/inbound-email.ts
Deno.serve(async (req) => {
  const u = new URL(req.url);
  if (env("INBOUND_SECRET") && u.searchParams.get("key") !== env("INBOUND_SECRET")) return new Response("forbidden", { status: 403 });
  const ev = await req.json().catch(() => ({}));
  const m = ev.data || ev;
  const fromRaw = (typeof m.from === "string" ? m.from : m.from?.email || m.from?.address || "") || "";
  const email = (fromRaw.match(/<([^>]+)>/)?.[1] || fromRaw).trim().toLowerCase();
  if (!email) return json({ ok: false, reason: "no sender" });
  const sb = admin();
  let { data: c } = await sb.from("contacts").select("*").ilike("email", email).limit(1).maybeSingle();
  if (!c) {
    const name = fromRaw.replace(/<[^>]+>/, "").replace(/"/g, "").trim();
    const [first, ...rest] = (name && !name.includes("@") ? name : email.split("@")[0]).split(" ");
    c = (await sb.from("contacts").insert({ first_name: first, last_name: rest.join(" "), email, source: "Email", tags: ["inbound-email"] }).select().single()).data;
  }
  let text = String(m.text || m.text_body || "").trim();
  if (!text && m.html) text = String(m.html).replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
  text = text.split(/\n(?:On .+wrote:|-{2,}\s*Original Message|From: )/)[0].trim();
  await sb.from("messages").insert({ contact_id: c.id, direction: "in", channel: "email", subject: String(m.subject || "").slice(0, 300), body: text.slice(0, 2e4), status: "received", read: false, created_at: now() });
  if (c.owner_id) await sb.from("notifications").insert({ user_id: c.owner_id, text: `${c.first_name || email} replied: \u201C${(m.subject || text).slice(0, 80)}\u201D`, link: `/conversations?c=${c.id}` });
  return json({ ok: true });
});
