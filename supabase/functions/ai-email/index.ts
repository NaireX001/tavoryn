// @ts-nocheck
// Generated from server/ai-email.ts by build-functions.mjs. Edit the source, not this file.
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

// server/ai-email.ts
var BLOCKS = `Allowed block types and their props:
logo {text, align}; heading {text, size 22-34, align}; text {text (use \\n for new lines, **bold**, [label](url)), size 15-17, align};
button {label, href, align}; divider {}; spacer {height}; columns {left:{title,text}, right:{title,text}};
footer {text, unsubscribe:true|false}`;
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const me = await caller(req);
  if (!me) return fail("Not signed in", 401);
  if (!env("ANTHROPIC_API_KEY")) return fail("ANTHROPIC_API_KEY is not set in Supabase secrets");
  const { brief, tone, merge_tags = [], brand = {} } = await req.json().catch(() => ({}));
  if (!brief) return fail("Describe the email");
  const system = `You write marketing and client emails for ${brand.name || "TAVORYN"}, a digital agency (websites & SEO, mobile & web apps, CRM systems, AI & automation, social media). Write in British English, ${tone || "warm and professional"}, short paragraphs, one clear call to action. Personalise with merge fields in double braces, using only: ${merge_tags.join(", ")}. Add a fallback like {{contact.first_name|there}} for names.
Return ONLY a JSON object: {"subject": string, "preheader": string, "blocks": [{"type": string, "props": object}]}. Start with a logo block (text "${brand.name || "TAVORYN"}") and end with a footer block. ${BLOCKS}`;
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": env("ANTHROPIC_API_KEY"), "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: env("ANTHROPIC_MODEL") || "claude-sonnet-5-5", max_tokens: 2e3, system, messages: [{ role: "user", content: brief }] })
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) return fail(out?.error?.message || `Claude API error ${r.status}`);
  const text = (out.content || []).map((c) => c.text || "").join("");
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return fail("The AI reply was not in the expected format. Try again.");
  try {
    const j = JSON.parse(m[0]);
    return json({ subject: j.subject, preheader: j.preheader, blocks: (j.blocks || []).filter((b) => ["logo", "heading", "text", "button", "divider", "spacer", "columns", "footer", "image", "social"].includes(b.type)) });
  } catch {
    return fail("The AI reply could not be read. Try again.");
  }
});
