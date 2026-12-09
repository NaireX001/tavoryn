// @ts-nocheck
// Generated from server/automation-runner.ts by build-functions.mjs. Edit the source, not this file.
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

// server/automation-runner.ts
var UNIT_MS = { minutes: 6e4, hours: 36e5, days: 864e5 };
var findStep = (l, id) => {
  for (const s of l || []) {
    if (s.id === id) return s;
    const r = findStep(s.yes, id) || findStep(s.no, id);
    if (r) return r;
  }
  return null;
};
var LABEL = { lead_form: "Website form submitted", contact_created: "Contact created", tag_added: "Tag added", stage_changed: "Opportunity entered a stage", opportunity_won: "Opportunity won", appointment_booked: "Appointment booked", message_received: "Client sent a message", manual: "Added manually" };
async function enrol(sb) {
  const { data: events } = await sb.rpc("claim_events", { max_rows: 200 });
  if (!events?.length) return 0;
  const { data: autos } = await sb.from("automations").select("*");
  for (const ev of events) {
    const p = ev.payload || {};
    for (const a of autos || []) {
      if (a.trigger?.type !== ev.type) continue;
      if (ev.type === "manual" ? a.id !== p.automation_id : !a.active) continue;
      const c = a.trigger.config || {};
      if (ev.type === "tag_added" && c.tag && c.tag !== p.tag) continue;
      if (ev.type === "stage_changed" && c.stage_id && c.stage_id !== p.stage_id) continue;
      if (ev.type === "opportunity_won" && c.pipeline_id && c.pipeline_id !== p.pipeline_id) continue;
      if (ev.type === "appointment_booked" && c.calendar_id && c.calendar_id !== p.calendar_id) continue;
      if (ev.type === "contact_created" && c.source && c.source !== p.source) continue;
      if (p.contact_id) {
        const { count } = await sb.from("automation_runs").select("id", { count: "exact", head: true }).eq("automation_id", a.id).eq("contact_id", p.contact_id).in("status", ["running", "waiting"]);
        if (count) continue;
      }
      await sb.from("automation_runs").insert({ automation_id: a.id, contact_id: p.contact_id || null, opportunity_id: p.opportunity_id || null, status: "running", queue: (a.steps || []).map((s) => s.id), context: { started_at: now(), appointment_id: p.appointment_id || null }, log: [{ at: now(), text: `Enrolled: ${LABEL[ev.type] || ev.type}`, kind: "ok" }] });
    }
  }
  return events.length;
}
async function runAll(sb, force) {
  const { data: runs } = await sb.rpc("claim_runs", { max_rows: 100, force_id: force || null });
  let n = 0;
  for (const r0 of runs || []) {
    n++;
    const { data: a } = await sb.from("automations").select("*").eq("id", r0.automation_id).single();
    const r = { ...r0, queue: [...r0.queue || []], log: [...r0.log || []] };
    const log = (text, kind = "ok") => r.log.push({ at: now(), text, kind });
    if (!a) {
      await sb.from("automation_runs").update({ status: "stopped", locked_until: null }).eq("id", r.id);
      continue;
    }
    try {
      if (r.status === "waiting") {
        const due = !r.wake_at || +new Date(r.wake_at) <= Date.now() || force === r.id;
        if (r.wait_for) {
          const step = findStep(a.steps, r.wait_for);
          const who = step?.config?.who || "contact";
          let q = sb.from("messages").select("id", { count: "exact", head: true }).eq("contact_id", r.contact_id).gt("created_at", r.context?.wait_since || r.created_at);
          q = who === "contact" ? q.eq("direction", "in") : q.eq("direction", "out").is("automation_id", null);
          const { count } = await q;
          const got = (count || 0) > 0;
          if (got || due) {
            log(got ? who === "contact" ? "Reply received \u2192 Yes branch" : "Team replied \u2192 Yes branch" : "No reply in time \u2192 No branch", "branch");
            r.queue = [...((got ? step?.yes : step?.no) || []).map((x) => x.id), ...r.queue];
            r.wait_for = null;
            r.wake_at = null;
            r.status = "running";
          }
        } else if (due) {
          r.status = "running";
          r.wake_at = null;
          log("Wait finished");
        }
      }
      let guard = 0;
      while (r.status === "running" && r.queue.length && guard++ < 60) {
        const step = findStep(a.steps, r.queue.shift());
        if (!step) continue;
        try {
          await runStep(sb, a, r, step, log);
        } catch (e) {
          log(`${step.type} failed: ${e.message}`, "err");
        }
      }
      if (r.status === "running" && !r.queue.length) {
        r.status = "done";
        log("Workflow finished");
      }
    } catch (e) {
      log(`Runner error: ${e.message}`, "err");
      r.status = "failed";
    }
    await sb.from("automation_runs").update({ status: r.status, queue: r.queue, wake_at: r.wake_at, wait_for: r.wait_for, context: r.context, log: r.log, opportunity_id: r.opportunity_id, updated_at: now(), locked_until: null }).eq("id", r.id);
  }
  return n;
}
async function runStep(sb, a, r, step, log) {
  const c = step.config || {};
  const { data: contact } = r.contact_id ? await sb.from("contacts").select("*").eq("id", r.contact_id).single() : { data: null };
  const firstAdmin = async () => (await sb.from("profiles").select("id").eq("role", "admin").eq("active", true).order("created_at").limit(1)).data?.[0]?.id || null;
  const ownerOf = async (who) => who === "owner" ? contact?.owner_id || await firstAdmin() : who;
  const ctx = async () => mergeCtx(sb, contact, r.context);
  switch (step.type) {
    case "send_email":
      if (!contact) throw new Error("No contact");
      await sendTemplate(sb, contact, c.template_id, { automation_id: a.id, extra: r.context });
      log("Email sent");
      break;
    case "wait": {
      const ms = (+c.amount || 1) * (UNIT_MS[c.unit] || 36e5);
      r.status = "waiting";
      r.wake_at = new Date(Date.now() + ms).toISOString();
      log(`Waiting ${c.amount} ${c.unit}`, "wait");
      break;
    }
    case "wait_reply": {
      const ms = (+c.amount || 1) * (UNIT_MS[c.unit] || 36e5);
      r.status = "waiting";
      r.wait_for = step.id;
      r.wake_at = new Date(Date.now() + ms).toISOString();
      r.context = { ...r.context, wait_since: now() };
      log(`Waiting up to ${c.amount} ${c.unit} for ${c.who === "team" ? "a team reply" : "a reply"}`, "wait");
      break;
    }
    case "if": {
      let ok = false;
      if (contact) switch (c.cond) {
        case "has_tag":
          ok = (contact.tags || []).includes(String(c.tag || "").toLowerCase());
          break;
        case "replied":
          ok = ((await sb.from("messages").select("id", { count: "exact", head: true }).eq("contact_id", contact.id).eq("direction", "in").gt("created_at", r.created_at)).count || 0) > 0;
          break;
        case "has_appointment":
          ok = ((await sb.from("appointments").select("id", { count: "exact", head: true }).eq("contact_id", contact.id).neq("status", "cancelled").gt("start_at", now())).count || 0) > 0;
          break;
        case "stage_is":
          ok = ((await sb.from("opportunities").select("id", { count: "exact", head: true }).eq("contact_id", contact.id).eq("stage_id", c.stage_id)).count || 0) > 0;
          break;
        case "field_equals":
          ok = String(contact[c.key] ?? contact.custom?.[c.key] ?? "").toLowerCase() === String(c.value || "").toLowerCase();
          break;
        case "has_email":
          ok = !!contact.email;
          break;
      }
      log(`Condition is ${ok ? "true \u2192 Yes" : "false \u2192 No"}`, "branch");
      r.queue = [...((ok ? step.yes : step.no) || []).map((x) => x.id), ...r.queue];
      break;
    }
    case "add_tag":
    case "remove_tag": {
      if (!contact) throw new Error("No contact");
      const t = String(c.tag || "").trim().toLowerCase();
      if (!t) break;
      const tags = step.type === "add_tag" ? [.../* @__PURE__ */ new Set([...contact.tags || [], t])] : (contact.tags || []).filter((x) => x !== t);
      await sb.from("contacts").update({ tags, updated_at: now() }).eq("id", contact.id);
      log(`${step.type === "add_tag" ? "Added" : "Removed"} tag \u201C${t}\u201D`);
      break;
    }
    case "update_field": {
      if (!contact || !c.key) break;
      const v = fill(c.value || "", await ctx());
      const std = ["first_name", "last_name", "email", "phone", "company", "service", "source"];
      await sb.from("contacts").update(std.includes(c.key) ? { [c.key]: v, updated_at: now() } : { custom: { ...contact.custom, [c.key]: v }, updated_at: now() }).eq("id", contact.id);
      log(`Set ${c.key}`);
      break;
    }
    case "assign_owner": {
      if (!contact) break;
      let u = c.user_id;
      if (u === "round_robin") {
        const { data: team } = await sb.from("profiles").select("id").eq("active", true).order("created_at");
        const { count } = await sb.from("automation_runs").select("id", { count: "exact", head: true }).eq("automation_id", a.id);
        u = team?.[(count || 0) % Math.max(team.length, 1)]?.id;
      }
      await sb.from("contacts").update({ owner_id: u || null, updated_at: now() }).eq("id", contact.id);
      log("Owner assigned");
      break;
    }
    case "create_task": {
      const assignee = await ownerOf(c.assignee || "owner");
      await sb.from("tasks").insert({ title: fill(c.title || "Follow up", await ctx()), description: `Created by automation \u201C${a.name}\u201D`, due_at: new Date(Date.now() + (+c.due_hours || 1) * 36e5).toISOString(), priority: c.priority || "high", status: "todo", assignee_id: assignee, contact_id: contact?.id || null, opportunity_id: r.opportunity_id, recurrence: "none", checklist: [] });
      log("Task created");
      break;
    }
    case "notify": {
      const ids = c.user === "admins" ? ((await sb.from("profiles").select("id").eq("role", "admin").eq("active", true)).data || []).map((p) => p.id) : [await ownerOf(c.user || "owner")].filter(Boolean);
      const text = fill(c.text || "Heads up about {{contact.full_name}}", await ctx());
      if (ids.length) await sb.from("notifications").insert(ids.map((u) => ({ user_id: u, text, link: contact ? `/contacts/${contact.id}` : "/dashboard" })));
      log(`Alerted ${ids.length} team member${ids.length === 1 ? "" : "s"}`);
      break;
    }
    case "move_opp": {
      if (!c.pipeline_id || !c.stage_id) throw new Error("Pick a pipeline and stage");
      let opp = r.opportunity_id ? (await sb.from("opportunities").select("*").eq("id", r.opportunity_id).single()).data : null;
      if (!opp && contact) opp = (await sb.from("opportunities").select("*").eq("contact_id", contact.id).eq("status", "open").order("updated_at", { ascending: false }).limit(1)).data?.[0];
      if (opp) {
        if (opp.stage_id !== c.stage_id) await sb.from("opportunities").update({ pipeline_id: c.pipeline_id, stage_id: c.stage_id, updated_at: now(), stage_changed_at: now() }).eq("id", opp.id);
      } else if (contact) {
        const id = uid();
        await sb.from("opportunities").insert({ id, title: `${contact.company || `${contact.first_name} ${contact.last_name}`.trim()}${contact.service ? " \xB7 " + contact.service : ""}`, contact_id: contact.id, pipeline_id: c.pipeline_id, stage_id: c.stage_id, value: 0, status: "open", owner_id: contact.owner_id, service: contact.service, position: -1 });
        r.opportunity_id = id;
      }
      log("Opportunity moved");
      break;
    }
    default:
      log(`Unknown step ${step.type}`, "err");
  }
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = admin();
  let force;
  try {
    const b = await req.json();
    force = b?.force_run_id;
  } catch {
  }
  const enrolled = await enrol(sb);
  const ran = await runAll(sb, force);
  return json({ ok: true, events: enrolled, runs: ran });
});
