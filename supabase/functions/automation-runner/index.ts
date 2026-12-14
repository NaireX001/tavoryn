// @ts-nocheck
// Generated from server/automation-runner.ts by build-functions.mjs. Edit the source, not this file.
// server/_shared/core.ts
import { createClient } from "npm:@supabase/supabase-js@2";

// src/email/model.ts
var id = () => crypto.randomUUID();
var el = (type, props = {}) => ({ id: id(), type, props: { ...ELEMENT_PROPS[type]?.(), ...props } });
var row = (cells, opts = {}) => ({ id: id(), cols: cells.map(() => 1), py: 8, px: 24, gap: 16, stack: true, ...opts, cells });
var ELEMENT_PROPS = {
  heading: () => ({ html: "Your headline here", tag: "h1", size: 28, weight: 700, lh: 1.2, ls: 0, align: "left", pt: 10, pb: 10, pl: 8, pr: 8 }),
  text: () => ({ html: "Hi {{contact.first_name|there}},<br><br>Write your message here.", size: 16, lh: 1.65, align: "left", pt: 8, pb: 8, pl: 8, pr: 8 }),
  button: () => ({ label: "Book a call", href: "{{booking.link}}", align: "left", radius: 10, fs: 15, weight: 600, bx: 26, by: 14, full: false, bw: 0, bc: "#16120d", pt: 14, pb: 14, pl: 8, pr: 8 }),
  image: () => ({ src: "", alt: "", href: "", width: 100, align: "center", radius: 10, pt: 8, pb: 8, pl: 8, pr: 8 }),
  logo: () => ({ src: "", text: "TAVORYN", dot: true, size: 22, ls: 6, imgw: 150, align: "left", pt: 20, pb: 14, pl: 8, pr: 8 }),
  divider: () => ({ color: "#e6e0d6", thick: 1, style: "solid", width: 100, align: "center", pt: 14, pb: 14, pl: 8, pr: 8 }),
  spacer: () => ({ height: 24 }),
  social: () => ({ items: [{ net: "website", url: "https://tavoryn.com" }, { net: "instagram", url: "" }, { net: "linkedin", url: "" }, { net: "facebook", url: "" }], look: "dark", size: 32, gap: 10, align: "center", pt: 12, pb: 12, pl: 8, pr: 8 }),
  video: () => ({ src: "", href: "", alt: "Watch the video", width: 100, align: "center", radius: 12, pt: 8, pb: 8, pl: 8, pr: 8 }),
  list: () => ({ items: ["First benefit", "Second benefit", "Third benefit"], marker: "check", size: 16, lh: 1.6, pt: 6, pb: 6, pl: 8, pr: 8 }),
  html: () => ({ code: '<p style="margin:0;font-family:Arial,sans-serif">Your own HTML</p>', pt: 8, pb: 8, pl: 8, pr: 8 }),
  footer: () => ({ html: "TAVORYN \xB7 We Build Digital Possibilities.<br>You are receiving this because you contacted TAVORYN.", unsubscribe: true, size: 12, color: "#8a8378", align: "center", pt: 20, pb: 26, pl: 8, pr: 8 })
};
var SOCIAL_NETS = [
  { net: "website", label: "Website" },
  { net: "facebook", label: "Facebook" },
  { net: "instagram", label: "Instagram" },
  { net: "linkedin", label: "LinkedIn" },
  { net: "x", label: "X (Twitter)" },
  { net: "youtube", label: "YouTube" },
  { net: "tiktok", label: "TikTok" },
  { net: "whatsapp", label: "WhatsApp" },
  { net: "pinterest", label: "Pinterest" },
  { net: "threads", label: "Threads" },
  { net: "email", label: "Email" }
];
function fromBlock(b) {
  const p = b.props || {};
  const mk = (type, props) => ({ id: b.id, type, props: { ...ELEMENT_PROPS[type](), ...props } });
  switch (b.type) {
    case "logo":
      return row([[mk("logo", { text: p.text || "TAVORYN", align: p.align || "left", color: p.color })]]);
    case "heading":
      return row([[mk("heading", { html: richText(p.text || ""), size: p.size || 28, align: p.align || "left", color: p.color })]]);
    case "text":
      return row([[mk("text", { html: richText(p.text || ""), size: p.size || 16, align: p.align || "left", color: p.color })]]);
    case "button":
      return row([[mk("button", { label: p.label, href: p.href, align: p.align || "left", bg: p.bg, color: p.color, radius: p.radius ?? 10, full: !!p.full })]]);
    case "image":
      return p.full ? row([[mk("image", { src: p.src, alt: p.alt, href: p.href, width: 100, radius: 0, pt: 0, pb: 0, pl: 0, pr: 0 })]], { px: 0, py: 0 }) : row([[mk("image", { src: p.src, alt: p.alt, href: p.href, width: p.width || 100, radius: p.radius || 0 })]]);
    case "divider":
      return row([[mk("divider", { color: p.color || "#e6e0d6", pt: p.space || 16, pb: p.space || 16 })]]);
    case "spacer":
      return row([[mk("spacer", { height: p.height || 24 })]], { py: 0 });
    case "social":
      return row([[mk("social", { items: SOCIAL_NETS.map((n) => ({ net: n.net, url: p[n.net] || "" })).filter((i) => i.url), align: p.align || "center" })]]);
    case "footer":
      return row([[mk("footer", { html: richText(p.text || ""), unsubscribe: p.unsubscribe !== false })]]);
    case "columns": {
      const cell = (c) => [
        ...c?.src ? [el("image", { src: c.src, radius: 8, pl: 0, pr: 0 })] : [],
        el("heading", { html: richText(c?.title || ""), tag: "h3", size: 17, pl: 0, pr: 0, pt: 4, pb: 4 }),
        el("text", { html: richText(c?.text || ""), size: 14, pl: 0, pr: 0, pt: 0 })
      ];
      return row([cell(p.left), cell(p.right)]);
    }
    default:
      return row([[mk(b.type, p)]]);
  }
}
function normalize(d) {
  const rows = d.rows && d.rows.length ? d.rows : (d.blocks || []).map(fromBlock);
  return { link: d.accent, radius: 14, heading_font: d.font, ...d, rows };
}

// src/email/render.ts
var esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function richText(s, _linkColor) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>").replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, l, u) => `<a href="${u}">${l}</a>`).replace(/\n/g, "<br>");
}
var TAG = /\{\{\s*([\w.]+)\s*(?:\|\s*([^}]*))?\}\}/g;
function fill(s, ctx) {
  return String(s ?? "").replace(TAG, (_, k, fb) => (ctx[k] ?? "") || (fb ?? "").trim());
}
function fillHtml(s, ctx) {
  return String(s ?? "").replace(TAG, (m, k, fb) => k === "unsubscribe_link" && !(k in ctx) ? m : esc((ctx[k] ?? "") || (fb ?? "").trim()));
}
function clean(html) {
  return String(html ?? "").replace(/<\s*(script|style|iframe|object|embed|form|textarea|select|noscript|template)\b[\s\S]*?<\/\s*\1\s*>/gi, "").replace(/<\/?\s*(script|style|iframe|object|embed|form|input|textarea|select|meta|link|base|noscript|template)\b[^>]*>/gi, "").replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "").replace(/(href|src)\s*=\s*(["'])\s*(javascript|vbscript|data:text):[^"']*\2/gi, '$1="#"').replace(/\s(class|id|contenteditable|data-[\w-]+)\s*=\s*("[^"]*"|'[^']*')/gi, "");
}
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
var font = (k) => (FONTS[k || ""] || FONTS.modern).stack;
var ICON_BASE = "https://tavoryn-crm.pages.dev/email-icons";
var SOCIAL_LABEL = { website: "Website", facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", x: "X", youtube: "YouTube", tiktok: "TikTok", whatsapp: "WhatsApp", pinterest: "Pinterest", threads: "Threads", email: "Email" };
var px = (n, d = 0) => `${Number.isFinite(+n) ? +n : d}px`;
var padOf = (p) => `${px(p.pt)} ${px(p.pr)} ${px(p.pb)} ${px(p.pl)}`;
var linkify = (html, color) => html.replace(/<a\b(?![^>]*\bstyle=)/gi, `<a style="color:${color};text-decoration:underline" target="_blank"`);
var lists = (html) => html.replace(/<(ul|ol)\b(?![^>]*\bstyle=)/gi, '<$1 style="margin:0 0 10px;padding-left:22px"').replace(/<p\b(?![^>]*\bstyle=)/gi, '<p style="margin:0 0 12px"');
function textCss(e, d) {
  const p = e.props;
  const isH = e.type === "heading";
  return `margin:0;font-family:${font(isH ? p.font || d.heading_font || d.font : p.font || d.font)};font-size:${px(p.size, isH ? 28 : 16)};line-height:${p.lh || (isH ? 1.2 : 1.65)};font-weight:${p.weight || (isH ? 700 : 400)};letter-spacing:${px(p.ls)};color:${p.color || d.text};text-align:${p.align || "left"}`;
}
function elementHtml(e, d, ctx, w) {
  const p = e.props || {};
  const t = (s) => fill(s, ctx);
  const h = (s) => fillHtml(s, ctx);
  const link = d.link || d.accent;
  const al = p.align || "left";
  switch (e.type) {
    case "heading": {
      const tag = ["h1", "h2", "h3"].includes(p.tag) ? p.tag : "h1";
      return `<${tag} style="${textCss(e, d)}">${linkify(clean(h(p.html || "")), link)}</${tag}>`;
    }
    case "text":
      return `<div style="${textCss(e, d)}">${lists(linkify(clean(h(p.html || "")), link))}</div>`;
    case "button": {
      const bg = p.bg || d.accent, fg = p.color || "#16120d", r = px(p.radius ?? 10);
      const border = p.bw ? `border:${px(p.bw)} solid ${p.bc || fg};` : "";
      const a = `<a href="${esc(t(p.href || "#"))}" target="_blank" style="display:${p.full ? "block" : "inline-block"};padding:${px(p.by, 14)} ${px(p.bx, 26)};font-family:${font(p.font || d.font)};font-size:${px(p.fs, 15)};font-weight:${p.weight || 600};line-height:1.2;color:${fg};text-decoration:none;border-radius:${r};${border}text-align:center">${esc(t(p.label || "Click here"))}</a>`;
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${p.full ? 'width="100%"' : ""} align="${al === "center" ? "center" : al}" style="${al === "center" ? "margin:0 auto" : ""}"><tr><td align="center" bgcolor="${bg}" style="border-radius:${r};background:${bg}">${a}</td></tr></table>`;
    }
    case "image":
    case "video": {
      if (!p.src) return `<div style="border:2px dashed #cfc8bc;border-radius:10px;padding:34px 12px;text-align:center;font-family:Arial,sans-serif;color:#9a9284;font-size:13px">${e.type === "video" ? "Video: add a thumbnail and the video link" : "Image: choose from your media library or upload"}</div>`;
      const iw = Math.max(20, Math.round(w * (p.width || 100) / 100));
      const img = `<img src="${esc(p.src)}" alt="${esc(t(p.alt || ""))}" width="${iw}" class="eimg" style="display:block;width:100%;max-width:${iw}px;height:auto;border:0;outline:none;border-radius:${px(p.radius)};${al === "center" ? "margin:0 auto" : al === "right" ? "margin:0 0 0 auto" : ""}">`;
      return p.href ? `<a href="${esc(t(p.href))}" target="_blank" style="display:block">${img}</a>` : img;
    }
    case "logo": {
      if (p.src) {
        const iw = Math.min(w, p.imgw || 150);
        const img = `<img src="${esc(p.src)}" alt="${esc(p.text || "Logo")}" width="${iw}" style="display:block;width:${iw}px;max-width:100%;height:auto;border:0;${al === "center" ? "margin:0 auto" : al === "right" ? "margin:0 0 0 auto" : ""}">`;
        return p.href ? `<a href="${esc(t(p.href))}" target="_blank">${img}</a>` : img;
      }
      return `<div style="text-align:${al};font-family:${font(d.heading_font || d.font)};font-size:${px(p.size, 22)};font-weight:700;letter-spacing:${px(p.ls, 6)};color:${p.color || d.text}">${esc(t(p.text || "TAVORYN"))}${p.dot !== false ? `<span style="color:${d.accent}">.</span>` : ""}</div>`;
    }
    case "divider": {
      const lw = Math.round(w * (p.width || 100) / 100);
      return `<table role="presentation" width="${lw}" cellpadding="0" cellspacing="0" border="0" align="${al}" style="width:${p.width || 100}%;${al === "center" ? "margin:0 auto" : ""}"><tr><td style="border-top:${px(p.thick, 1)} ${p.style || "solid"} ${p.color || "#e6e0d6"};font-size:0;line-height:0;height:1px">&nbsp;</td></tr></table>`;
    }
    case "spacer":
      return `<div style="height:${px(p.height, 24)};line-height:${px(p.height, 24)};font-size:0">&nbsp;</div>`;
    case "social": {
      const items = (p.items || []).filter((i) => i.url || ctx.__edit);
      if (!items.length) return `<div style="font-family:Arial,sans-serif;font-size:12px;color:#9a9284;text-align:${al}">Add your social links</div>`;
      const sz = p.size || 32;
      const g = Math.round((p.gap ?? 10) / 2);
      const cells = items.map((i) => `<td style="padding:0 ${g}px"><a href="${esc(i.net === "email" && !/^mailto:/.test(i.url) ? "mailto:" + i.url : t(i.url || "#"))}" target="_blank"><img src="${ICON_BASE}/${p.look || "dark"}/${i.net}.png" width="${sz}" height="${sz}" alt="${SOCIAL_LABEL[i.net] || i.net}" style="display:block;width:${sz}px;height:${sz}px;border:0"></a></td>`).join("");
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${al}" style="${al === "center" ? "margin:0 auto" : ""}"><tr>${cells}</tr></table>`;
    }
    case "list": {
      const mk = p.marker === "number" ? null : p.marker === "dot" ? "\u2022" : p.marker === "arrow" ? "\u2192" : "\u2713";
      const rows = (p.items || []).map((it, i) => `<tr><td valign="top" style="width:26px;padding:0 0 8px;font-family:${font(d.font)};font-size:${px(p.size, 16)};line-height:${p.lh || 1.6};font-weight:700;color:${p.mcolor || d.accent}">${mk || i + 1 + "."}</td><td valign="top" style="padding:0 0 8px;font-family:${font(d.font)};font-size:${px(p.size, 16)};line-height:${p.lh || 1.6};color:${p.color || d.text}">${linkify(clean(h(it)), link)}</td></tr>`).join("");
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>`;
    }
    case "html":
      return clean(h(p.code || "")).replace(/<\s*(script|iframe)[\s\S]*?>/gi, "");
    case "footer":
      return `<div style="font-family:${font(d.font)};font-size:${px(p.size, 12)};line-height:1.6;color:${p.color || "#8a8378"};text-align:${al}">${linkify(clean(h(p.html || "")), p.color || "#8a8378")}${p.unsubscribe !== false ? `<br><a href="{{unsubscribe_link}}" style="color:${p.color || "#8a8378"};text-decoration:underline">Unsubscribe</a>` : ""}</div>`;
    default:
      return "";
  }
}
function elementBox(e, d, ctx, colW) {
  const p = e.props || {};
  const inner = colW - (+p.pl || 0) - (+p.pr || 0);
  if (e.type === "spacer") return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td>${elementHtml(e, d, ctx, inner)}</td></tr></table>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${p.hideMobile ? ' class="hide-m"' : ""}><tr><td style="padding:${padOf(p)};${p.boxbg ? `background:${p.boxbg};` : ""}${p.boxbg && p.bradius ? `border-radius:${px(p.bradius)};` : ""}">${elementHtml(e, d, ctx, inner)}</td></tr></table>`;
}
function colWidths(r, width) {
  const usable = width - 2 * (r.px ?? 24) - (r.gap ?? 16) * (r.cols.length - 1);
  const sum = r.cols.reduce((a, b) => a + b, 0) || 1;
  return r.cols.map((c) => Math.floor(usable * c / sum));
}
var rowCss = (r) => `padding:${px(r.py, 8)} ${px(r.px, 24)};${r.bg ? `background-color:${r.bg};` : ""}${r.bgImage ? `background-image:url('${r.bgImage}');background-size:cover;background-position:center;` : ""}${r.radius ? `border-radius:${px(r.radius)};` : ""}`;
function rowHtml(r, d, ctx) {
  const W = colWidths(r, d.width);
  const gap = r.gap ?? 16;
  const n = r.cols.length;
  const bgAttr = r.bgImage ? ` background="${esc(r.bgImage)}"` : "";
  const cell = (els, i) => (els || []).map((e) => elementBox(e, d, ctx, W[i])).join("") || "&nbsp;";
  const inner = n === 1 ? cell(r.cells[0], 0) : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${r.cols.map((_, i) => `<td class="${r.stack === false ? "ecol-ns" : "ecol"}" width="${W[i]}" valign="${r.valign || "top"}" style="width:${W[i]}px;padding-left:${i ? Math.floor(gap / 2) : 0}px;padding-right:${i < n - 1 ? Math.ceil(gap / 2) : 0}px">${cell(r.cells[i], i)}</td>`).join("")}</tr></table>`;
  return `<tr${r.hideMobile ? ' class="hide-m"' : ""}><td class="erow"${bgAttr} style="${rowCss(r)}">${inner}</td></tr>`;
}
function renderEmail(design, ctx, opts = {}) {
  const d = normalize(design);
  const rows = d.rows.map((r) => rowHtml(r, d, ctx)).join("");
  const used = new Set([d.font, d.heading_font, ...d.rows.flatMap((r) => r.cells.flat().map((e) => e.props?.font))].filter(Boolean));
  const g = [...used].map((k) => FONTS[k]?.google).filter(Boolean);
  const fontsLink = g.length ? `<link href="https://fonts.googleapis.com/css2?${g.map((x) => "family=" + x).join("&")}&display=swap" rel="stylesheet">` : "";
  return `<!doctype html><html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(fill(opts.subject || "", ctx))}</title>${fontsLink}
<style>body{margin:0;padding:0;-webkit-text-size-adjust:100%}img{border:0;outline:none;-ms-interpolation-mode:bicubic}table{border-collapse:collapse}a{text-decoration:none}h1,h2,h3{margin:0}
@media (max-width:${d.width + 20}px){.wrap{width:100%!important}.ecol{display:block!important;width:100%!important;padding-left:0!important;padding-right:0!important;padding-bottom:12px!important}.erow{padding-left:16px!important;padding-right:16px!important}.hide-m{display:none!important;max-height:0;overflow:hidden}.eimg{max-width:100%!important}}</style></head>
<body style="margin:0;padding:0;background:${d.bg}"><div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(fill(opts.preheader || "", ctx))}&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${d.bg}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="wrap" width="${d.width}" cellpadding="0" cellspacing="0" border="0" style="width:${d.width}px;max-width:100%;background:${d.content_bg};border-radius:${px(d.radius ?? 14)};overflow:hidden">${rows}</table>
</td></tr></table></body></html>`;
}
var strip = (html) => String(html || "").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h\d)>/gi, "\n").replace(/<li[^>]*>/gi, "\u2022 ").replace(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, "$2 ($1)").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/\n{3,}/g, "\n\n").trim();
function toText(design, ctx) {
  const d = normalize(design);
  return d.rows.flatMap((r) => r.cells.flat()).map((e) => {
    const p = e.props || {};
    if (e.type === "heading" || e.type === "text" || e.type === "footer") return strip(fill(p.html || "", ctx));
    if (e.type === "button") return `${fill(p.label, ctx)}: ${fill(p.href, ctx)}`;
    if (e.type === "list") return (p.items || []).map((i) => "\u2022 " + strip(fill(i, ctx))).join("\n");
    if ((e.type === "image" || e.type === "video") && p.href) return `${fill(p.alt || "Link", ctx)}: ${fill(p.href, ctx)}`;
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
  const id2 = uid();
  await sb.from("messages").insert({ id: id2, contact_id: contact.id, direction: "out", channel: "email", subject, body: toText(t.design, ctx), html, status: "queued", template_id: t.id, automation_id: opts.automation_id || null, sent_by: opts.sent_by || null, read: true });
  await deliver(sb, id2);
  await sb.from("activities").insert({ contact_id: contact.id, type: "email_sent", summary: `Email sent: \u201C${subject}\u201D` });
  return id2;
}

// server/automation-runner.ts
var UNIT_MS = { minutes: 6e4, hours: 36e5, days: 864e5 };
var findStep = (l, id2) => {
  for (const s of l || []) {
    if (s.id === id2) return s;
    const r = findStep(s.yes, id2) || findStep(s.no, id2);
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
        const id2 = uid();
        await sb.from("opportunities").insert({ id: id2, title: `${contact.company || `${contact.first_name} ${contact.last_name}`.trim()}${contact.service ? " \xB7 " + contact.service : ""}`, contact_id: contact.id, pipeline_id: c.pipeline_id, stage_id: c.stage_id, value: 0, status: "open", owner_id: contact.owner_id, service: contact.service, position: -1 });
        r.opportunity_id = id2;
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
