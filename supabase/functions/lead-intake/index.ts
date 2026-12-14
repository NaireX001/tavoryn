// @ts-nocheck
// Generated from server/lead-intake.ts by build-functions.mjs. Edit the source, not this file.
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

// server/lead-intake.ts
var clean = (v, max = 500) => typeof v === "string" ? v.trim().slice(0, max) : "";
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return fail("Method not allowed", 405);
  const b = await req.json().catch(() => null);
  if (!b) return fail("Bad request");
  if (clean(b.company_website_hp)) return json({ ok: true });
  const email = clean(b.email, 200).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("A valid email is required", 422);
  const full = clean(b.name, 200);
  const [f0, ...rest] = (clean(b.first_name) || full).split(" ");
  const first_name = f0 || email.split("@")[0];
  const last_name = clean(b.last_name) || rest.join(" ");
  const service = clean(b.service, 120);
  const message = clean(b.message, 5e3);
  const custom = {};
  for (const k of ["budget", "timeline", "website", "country", "industry"]) if (clean(b[k])) custom[k] = clean(b[k]);
  const sb = admin();
  const { data: st } = await sb.from("settings").select("*").eq("id", "workspace").single();
  const owner = (await sb.from("profiles").select("id").eq("role", "admin").eq("active", true).order("created_at").limit(1)).data?.[0]?.id ?? null;
  let { data: c } = await sb.from("contacts").select("*").ilike("email", email).limit(1).maybeSingle();
  if (c) await sb.from("contacts").update({ phone: c.phone || clean(b.phone, 60), company: c.company || clean(b.company, 200), service: service || c.service, custom: { ...c.custom, ...custom }, updated_at: now() }).eq("id", c.id);
  else {
    const r = await sb.from("contacts").insert({ first_name, last_name, email, phone: clean(b.phone, 60), company: clean(b.company, 200), source: clean(b.source, 60) || "Website form", service, tags: ["website-lead"], owner_id: owner, custom }).select().single();
    if (r.error) return fail(r.error.message, 500);
    c = r.data;
    await sb.from("activities").insert({ contact_id: c.id, type: "contact_created", summary: "Contact created from the website form" });
  }
  let oppId = null;
  if (st?.intake_pipeline_id) {
    const { data: stage } = await sb.from("stages").select("id,name").eq("pipeline_id", st.intake_pipeline_id).order("position").limit(1).single();
    if (stage) {
      const o = await sb.from("opportunities").insert({ title: `${c.company || `${c.first_name} ${c.last_name}`.trim()} \xB7 ${service || "New enquiry"}`, contact_id: c.id, pipeline_id: st.intake_pipeline_id, stage_id: stage.id, value: 0, status: "open", owner_id: c.owner_id ?? owner, service, position: -1 }).select().single();
      oppId = o.data?.id ?? null;
      if (oppId) await sb.from("activities").insert({ contact_id: c.id, opportunity_id: oppId, type: "opportunity_created", summary: `New opportunity in ${stage.name}` });
    }
  }
  if (message) await sb.from("notes").insert({ contact_id: c.id, body: `Website enquiry:
${message}` });
  await sb.from("tasks").insert({ title: `Reply to ${first_name}'s enquiry`, description: message.slice(0, 500), due_at: new Date(Date.now() + 36e5).toISOString(), priority: "high", status: "todo", assignee_id: c.owner_id ?? owner, contact_id: c.id, opportunity_id: oppId, recurrence: "none", checklist: [] });
  if (c.owner_id ?? owner) await sb.from("notifications").insert({ user_id: c.owner_id ?? owner, text: `New website lead: ${first_name} ${last_name}${service ? ` (${service})` : ""}`, link: `/contacts/${c.id}` });
  await sb.from("events").insert({ type: "lead_form", payload: { contact_id: c.id, opportunity_id: oppId } });
  return json({ ok: true });
});
