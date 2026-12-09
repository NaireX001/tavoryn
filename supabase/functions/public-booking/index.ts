// @ts-nocheck
// Generated from server/public-booking.ts by build-functions.mjs. Edit the source, not this file.
// server/_shared/core.ts
import { createClient } from "npm:@supabase/supabase-js@2";

// src/email/render.ts
var esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function richText(s, linkColor) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>").replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, l, u) => `<a href="${u}" style="color:${linkColor};text-decoration:underline">${l}</a>`).replace(/\n/g, "<br>");
}
function fill(s, ctx) {
  return String(s ?? "").replace(/\{\{\s*([\w.]+)\s*(?:\|\s*([^}]*))?\}\}/g, (_, k, fb) => (ctx[k] ?? "") || (fb ?? "").trim());
}
var FONTS = {
  modern: "'Poppins','Helvetica Neue',Helvetica,Arial,sans-serif",
  clean: "'Open Sans','Helvetica Neue',Helvetica,Arial,sans-serif",
  classic: "Georgia,'Times New Roman',serif"
};
function block(b, d, ctx) {
  const p = b.props;
  const f = FONTS[d.font] || FONTS.modern;
  const t = (s) => fill(s, ctx);
  const pad = (inner, py = 12) => `<tr><td style="padding:${py}px 32px">${inner}</td></tr>`;
  switch (b.type) {
    case "logo":
      return pad(`<div style="text-align:${p.align || "left"};font-family:${f};font-size:22px;font-weight:700;letter-spacing:6px;color:${p.color || d.text}">${esc(t(p.text || "TAVORYN"))}<span style="color:${d.accent}">.</span></div>`, 22);
    case "image": {
      if (!p.src) return pad(`<div style="border:2px dashed #ccc;padding:30px;text-align:center;font-family:${f};color:#999;font-size:13px">Image: upload or paste a link</div>`);
      const img = `<img src="${esc(p.src)}" alt="${esc(t(p.alt || ""))}" width="${Math.round(d.width * (p.width || 100) / 100) - (p.full ? 0 : 64)}" style="display:block;width:${p.full ? "100%" : (p.width || 100) + "%"};max-width:100%;height:auto;border:0;border-radius:${p.radius || 0}px;margin:0 auto">`;
      const inner = p.href ? `<a href="${esc(t(p.href))}" target="_blank">${img}</a>` : img;
      return p.full ? `<tr><td style="padding:0;line-height:0">${inner}</td></tr>` : pad(inner);
    }
    case "heading":
      return pad(`<h1 style="margin:0;font-family:${f};font-size:${p.size || 28}px;line-height:1.2;font-weight:700;color:${p.color || d.text};text-align:${p.align || "left"}">${richText(t(p.text || ""), d.accent)}</h1>`, 10);
    case "text":
      return pad(`<div style="font-family:${f};font-size:${p.size || 16}px;line-height:1.65;color:${p.color || d.text};text-align:${p.align || "left"}">${richText(t(p.text || ""), d.accent)}</div>`, 8);
    case "button": {
      const bg = p.bg || d.accent, fg = p.color || "#16120d";
      return pad(`<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${p.full ? 'width="100%"' : ""} align="${p.align || "left"}" style="margin:${p.align === "center" ? "0 auto" : "0"}"><tr><td align="center" bgcolor="${bg}" style="border-radius:${p.radius ?? 10}px;background:${bg}"><a href="${esc(t(p.href || "#"))}" target="_blank" style="display:inline-block;padding:14px 26px;font-family:${f};font-size:15px;font-weight:600;color:${fg};text-decoration:none;border-radius:${p.radius ?? 10}px">${esc(t(p.label || "Click here"))}</a></td></tr></table>`, 16);
    }
    case "divider":
      return pad(`<div style="border-top:1px solid ${p.color || "#e6e0d6"};font-size:0;line-height:0">&nbsp;</div>`, p.space || 16);
    case "spacer":
      return `<tr><td style="height:${p.height || 24}px;line-height:${p.height || 24}px;font-size:0">&nbsp;</td></tr>`;
    case "columns": {
      const cell = (c) => `<td class="ecol" valign="top" width="50%" style="padding:0 8px">${c?.src ? `<img src="${esc(c.src)}" width="100%" style="display:block;width:100%;height:auto;border-radius:8px;margin-bottom:10px">` : ""}<div style="font-family:${f};font-size:17px;font-weight:700;color:${d.text};margin-bottom:6px">${esc(t(c?.title || ""))}</div><div style="font-family:${f};font-size:14px;line-height:1.6;color:${d.text};opacity:.8">${richText(t(c?.text || ""), d.accent)}</div></td>`;
      return `<tr><td style="padding:12px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cell(p.left)}${cell(p.right)}</tr></table></td></tr>`;
    }
    case "social": {
      const L = [["website", "Website"], ["instagram", "Instagram"], ["linkedin", "LinkedIn"], ["facebook", "Facebook"], ["x", "X"], ["whatsapp", "WhatsApp"]].filter(([k]) => p[k]);
      return pad(`<div style="text-align:${p.align || "center"};font-family:${f};font-size:13px">${L.map(([k, l]) => `<a href="${esc(p[k])}" style="color:${d.accent};text-decoration:none;margin:0 8px;font-weight:600">${l}</a>`).join('<span style="color:#ccc">\xB7</span>')}</div>`);
    }
    case "footer":
      return `<tr><td style="padding:22px 32px 30px;font-family:${f};font-size:12px;line-height:1.6;color:#8a8378;text-align:${p.align || "center"}">${richText(t(p.text || ""), "#8a8378")}${p.unsubscribe !== false ? `<br><a href="{{unsubscribe_link}}" style="color:#8a8378;text-decoration:underline">Unsubscribe</a>` : ""}</td></tr>`;
    default:
      return "";
  }
}
function renderEmail(design, ctx, opts = {}) {
  const rows = design.blocks.map((b) => block(b, design, ctx)).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><title>${esc(fill(opts.subject || "", ctx))}</title>
<style>body{margin:0;padding:0}img{border:0;outline:none}a{text-decoration:none}@media (max-width:620px){.wrap{width:100%!important}.ecol{display:block!important;width:100%!important;padding:0 0 18px!important}}</style></head>
<body style="margin:0;padding:0;background:${design.bg}"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(fill(opts.preheader || "", ctx))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${design.bg}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="wrap" width="${design.width}" cellpadding="0" cellspacing="0" border="0" style="width:${design.width}px;max-width:100%;background:${design.content_bg};border-radius:14px;overflow:hidden">${rows}</table>
</td></tr></table></body></html>`;
}
function toText(design, ctx) {
  return design.blocks.map((b) => {
    const p = b.props;
    if (b.type === "heading" || b.type === "text") return fill(p.text || "", ctx).replace(/\*\*|\*/g, "").replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)");
    if (b.type === "button") return `${fill(p.label, ctx)}: ${fill(p.href, ctx)}`;
    if (b.type === "footer") return fill(p.text || "", ctx);
    return "";
  }).filter(Boolean).join("\n\n");
}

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
var uid = () => crypto.randomUUID();
async function settings(sb = admin()) {
  const { data } = await sb.from("settings").select("*").eq("id", "workspace").single();
  return data || { company_name: "TAVORYN", currency: "GBP" };
}
var appUrl = () => env("APP_URL") || "https://app.tavoryn.com";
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
async function mergeCtx(sb, contact, extra = {}) {
  const st = await settings(sb);
  const { data: owner } = contact?.owner_id ? await sb.from("profiles").select("full_name,title").eq("id", contact.owner_id).single() : { data: null };
  const { data: cal } = await sb.from("calendars").select("slug").eq("active", true).order("created_at").limit(1);
  const ctx = {
    "contact.first_name": contact?.first_name || "",
    "contact.last_name": contact?.last_name || "",
    "contact.full_name": `${contact?.first_name || ""} ${contact?.last_name || ""}`.trim(),
    "contact.email": contact?.email || "",
    "contact.phone": contact?.phone || "",
    "contact.company": contact?.company || "",
    "contact.service": contact?.service || "",
    "user.full_name": owner?.full_name || st.sender_name || "TAVORYN",
    "user.title": owner?.title || "",
    "company.name": st.company_name || "TAVORYN",
    "booking.link": cal?.[0] ? `${appUrl()}/#/book/${cal[0].slug}` : ""
  };
  for (const [k, v] of Object.entries(contact?.custom || {})) ctx["contact." + k] = String(v ?? "");
  let appt = null;
  if (extra.appointment_id) appt = (await sb.from("appointments").select("*").eq("id", extra.appointment_id).single()).data;
  else if (contact) appt = (await sb.from("appointments").select("*").eq("contact_id", contact.id).neq("status", "cancelled").gte("start_at", new Date(Date.now() - 864e5).toISOString()).order("start_at").limit(1)).data?.[0];
  if (appt) {
    const { data: c } = await sb.from("calendars").select("timezone").eq("id", appt.calendar_id).single();
    const tz = c?.timezone || "Europe/London";
    ctx["appointment.date"] = new Date(appt.start_at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: tz });
    ctx["appointment.time"] = new Date(appt.start_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz }) + ` (${tz.split("/").pop().replace("_", " ")} time)`;
    ctx["appointment.link"] = appt.location || "";
  }
  let doc = null;
  if (extra.document_id) doc = (await sb.from("documents").select("*").eq("id", extra.document_id).single()).data;
  else if (contact) doc = (await sb.from("documents").select("*").eq("contact_id", contact.id).neq("status", "void").order("created_at", { ascending: false }).limit(1)).data?.[0];
  if (doc) {
    ctx["document.link"] = `${appUrl()}/#/doc/${doc.token}`;
    ctx["document.total"] = fmtMoney(docTotals(doc).total, doc.currency);
  }
  return ctx;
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
async function sendTemplate(sb, contact, templateId, opts = {}) {
  const { data: t } = await sb.from("email_templates").select("*").eq("id", templateId).single();
  if (!t) throw new Error("Email template not found");
  if (contact.dnd) throw new Error("Contact is marked Do not contact");
  if (!contact.email) throw new Error("Contact has no email address");
  const ctx = await mergeCtx(sb, contact, opts.extra);
  const subject = fill(t.subject, ctx);
  const html = renderEmail(t.design, ctx, { subject, preheader: t.preheader });
  const id = uid();
  await sb.from("messages").insert({ id, contact_id: contact.id, direction: "out", channel: "email", subject, body: toText(t.design, ctx), html, status: "queued", template_id: t.id, automation_id: opts.automation_id || null, sent_by: opts.sent_by || null, read: true });
  await deliver(sb, id);
  await sb.from("activities").insert({ contact_id: contact.id, type: "email_sent", summary: `Email sent: \u201C${subject}\u201D` });
  return id;
}

// src/lib/time.ts
function tzOffset(t, tz) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const p = {};
  f.formatToParts(new Date(t)).forEach((x) => p[x.type] = x.value);
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((asUtc - t) / 6e4);
}
function zoned(y, m, d, hh, mm, tz) {
  const guess = Date.UTC(y, m, d, hh, mm);
  let t = guess - tzOffset(guess, tz) * 6e4;
  t = guess - tzOffset(t, tz) * 6e4;
  return t;
}
function partsIn(t, tz) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "numeric", day: "numeric", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" });
  const p = {};
  f.formatToParts(new Date(t)).forEach((x) => p[x.type] = x.value);
  return { y: +p.year, m: +p.month - 1, d: +p.day, wd: p.weekday.toLowerCase().slice(0, 3), hh: +p.hour % 24, mm: +p.minute };
}
function slotsForDay(cal, y, m, d, appts, now2 = Date.now()) {
  const wd = partsIn(zoned(y, m, d, 12, 0, cal.timezone), cal.timezone).wd;
  const ranges = cal.availability[wd] || [];
  const busy = appts.filter((a) => a.status !== "cancelled" && (a.calendar_id === cal.id || cal.owner_id && a.assignee_id === cal.owner_id)).map((a) => [+new Date(a.start_at) - cal.buffer * 6e4, +new Date(a.end_at) + cal.buffer * 6e4]);
  const earliest = now2 + cal.min_notice_hours * 36e5, latest = now2 + cal.max_days_ahead * 864e5;
  const out = [];
  for (const r of ranges) {
    const [sh, sm] = r.start.split(":").map(Number), [eh, em] = r.end.split(":").map(Number);
    const start = zoned(y, m, d, sh, sm, cal.timezone), end = zoned(y, m, d, eh, em, cal.timezone);
    for (let t = start; t + cal.duration * 6e4 <= end; t += (cal.slot_step || cal.duration) * 6e4) {
      const te = t + cal.duration * 6e4;
      if (t < earliest || t > latest) continue;
      if (busy.some(([a, b]) => t < b && te > a)) continue;
      out.push(t);
    }
  }
  return out;
}

// server/public-booking.ts
var PUBLIC = "id,name,slug,description,owner_id,color,duration,buffer,min_notice_hours,max_days_ahead,slot_step,availability,timezone,location_type,questions,active";
async function load(sb, slug) {
  const { data: cal } = await sb.from("calendars").select(PUBLIC + ",location_value,pipeline_id,stage_id,confirmation_template_id").eq("slug", slug).eq("active", true).single();
  if (!cal) return null;
  const until = new Date(Date.now() + (cal.max_days_ahead + 2) * 864e5).toISOString();
  let q = sb.from("appointments").select("id,calendar_id,assignee_id,start_at,end_at,status").neq("status", "cancelled").gte("end_at", new Date(Date.now() - 864e5).toISOString()).lte("start_at", until);
  q = cal.owner_id ? q.or(`calendar_id.eq.${cal.id},assignee_id.eq.${cal.owner_id}`) : q.eq("calendar_id", cal.id);
  const { data: busy } = await q;
  const { data: host } = cal.owner_id ? await sb.from("profiles").select("full_name").eq("id", cal.owner_id).single() : { data: null };
  return { cal, busy: busy || [], host: host?.full_name || "TAVORYN" };
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = admin();
  if (req.method === "GET") {
    const slug = new URL(req.url).searchParams.get("slug") || "";
    const d2 = await load(sb, slug);
    if (!d2) return fail("Not found", 404);
    const { location_value, pipeline_id, stage_id, confirmation_template_id, ...pub } = d2.cal;
    return json({ calendar: pub, busy: d2.busy.map((b2) => ({ calendar_id: b2.calendar_id, assignee_id: b2.assignee_id, start_at: b2.start_at, end_at: b2.end_at, status: b2.status })), host: d2.host });
  }
  const b = await req.json().catch(() => ({}));
  const d = await load(sb, b.slug || "");
  if (!d) return fail("This booking page is not active", 404);
  const cal = d.cal;
  const start = +new Date(b.start);
  const email = String(b.email || "").trim().toLowerCase();
  if (!String(b.first || "").trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Please add your name and a valid email.");
  for (const q of cal.questions || []) if (q.required && !String(b.answers?.[q.label] || "").trim()) return fail(`Please answer: ${q.label}`);
  const p = partsIn(start, cal.timezone);
  if (!slotsForDay(cal, p.y, p.m, p.d, d.busy).includes(start)) return fail("Sorry, that time was just taken. Please pick another.", 409);
  const first = String(b.first).trim().slice(0, 80), last = String(b.last || "").trim().slice(0, 80), phone = String(b.phone || "").trim().slice(0, 40);
  let { data: c } = await sb.from("contacts").select("*").ilike("email", email).limit(1).maybeSingle();
  if (!c) {
    const r2 = await sb.from("contacts").insert({ first_name: first, last_name: last, email, phone, source: "Booking page", tags: ["booked-call"], owner_id: cal.owner_id }).select().single();
    if (r2.error) return fail(r2.error.message, 500);
    c = r2.data;
    await sb.from("activities").insert({ contact_id: c.id, type: "contact_created", summary: `Contact created from the ${cal.name} booking page` });
  } else if (!c.phone && phone) await sb.from("contacts").update({ phone, updated_at: now() }).eq("id", c.id);
  const apptId = uid();
  const answers = Object.fromEntries((cal.questions || []).map((q) => [q.label, String(b.answers?.[q.label] || "").slice(0, 2e3)]));
  const r = await sb.from("appointments").insert({ id: apptId, calendar_id: cal.id, contact_id: c.id, assignee_id: cal.owner_id, title: `${cal.name} \xB7 ${first} ${last}`.trim(), start_at: new Date(start).toISOString(), end_at: new Date(start + cal.duration * 6e4).toISOString(), status: "booked", location: cal.location_type === "phone" ? `Phone: ${phone}` : cal.location_value, answers, source: "booking_page" });
  if (r.error) return fail(r.error.message, 500);
  const when = new Date(start).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: cal.timezone });
  await sb.from("activities").insert({ contact_id: c.id, type: "appointment", summary: `Booked ${cal.name} for ${when}` });
  if (cal.pipeline_id && cal.stage_id) {
    const { count } = await sb.from("opportunities").select("id", { count: "exact", head: true }).eq("contact_id", c.id).eq("pipeline_id", cal.pipeline_id).eq("status", "open");
    if (!count) await sb.from("opportunities").insert({ title: `${first} ${last}`.trim() + " \xB7 " + cal.name, contact_id: c.id, pipeline_id: cal.pipeline_id, stage_id: cal.stage_id, value: 0, status: "open", owner_id: cal.owner_id, position: -1 });
  }
  if (cal.owner_id) await sb.from("notifications").insert({ user_id: cal.owner_id, text: `${first} ${last} booked a ${cal.name} for ${when}`, link: `/calendars?a=${apptId}` });
  if (cal.confirmation_template_id) {
    try {
      await sendTemplate(sb, c, cal.confirmation_template_id, { extra: { appointment_id: apptId } });
    } catch {
    }
  }
  return json({ ok: true, start: new Date(start).toISOString(), location: cal.location_type === "phone" ? "" : cal.location_value });
});
