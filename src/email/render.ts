import { EmailBlock, EmailDesign, EmailRow } from '../data/types';
import { normalize } from './model';

/* ------------------------------------------------------------------ *
 * Email rendering: table-based HTML with inline styles, which is what
 * Gmail, Outlook and Apple Mail display reliably. The same functions
 * draw the designer canvas, the previews and the emails that are sent
 * (the server imports this file), so what you see is what they get.
 * ------------------------------------------------------------------ */
export const esc = (s: string) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** **bold**, *italic*, [label](url) and line breaks → safe HTML (older templates and AI text) */
export function richText(s: string, _linkColor?: string) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, l, u) => `<a href="${u}">${l}</a>`)
    .replace(/\n/g, '<br>');
}

export const MERGE_TAGS: { tag: string; label: string; sample: string }[] = [
  { tag: 'contact.first_name', label: 'First name', sample: 'Oliver' },
  { tag: 'contact.last_name', label: 'Last name', sample: 'Bennett' },
  { tag: 'contact.full_name', label: 'Full name', sample: 'Oliver Bennett' },
  { tag: 'contact.email', label: 'Email', sample: 'oliver@example.com' },
  { tag: 'contact.phone', label: 'Phone', sample: '+44 7700 900123' },
  { tag: 'contact.company', label: 'Company', sample: 'Northgate Roofing' },
  { tag: 'contact.service', label: 'Service of interest', sample: 'Websites & SEO' },
  { tag: 'user.full_name', label: 'Your name', sample: 'TAVORYN Team' },
  { tag: 'user.title', label: 'Your job title', sample: 'Client Success' },
  { tag: 'company.name', label: 'Company name', sample: 'TAVORYN' },
  { tag: 'appointment.date', label: 'Appointment date', sample: 'Thursday 12 March' },
  { tag: 'appointment.time', label: 'Appointment time', sample: '10:30' },
  { tag: 'appointment.link', label: 'Meeting link', sample: 'https://meet.google.com/abc-defg-hij' },
  { tag: 'booking.link', label: 'Booking page link', sample: 'https://app.tavoryn.com/#/book/discovery-call' },
  { tag: 'document.link', label: 'Proposal / invoice link', sample: 'https://app.tavoryn.com/#/doc/abc123' },
  { tag: 'document.total', label: 'Proposal / invoice total', sample: '£2,400' },
];
export type MergeCtx = Record<string, string>;
export const sampleCtx = (): MergeCtx => Object.fromEntries(MERGE_TAGS.map(t => [t.tag, t.sample]));
const TAG = /\{\{\s*([\w.]+)\s*(?:\|\s*([^}]*))?\}\}/g;
/** plain text: fill fields as they are */
export function fill(s: string, ctx: MergeCtx) { return String(s ?? '').replace(TAG, (_, k, fb) => (ctx[k] ?? '') || (fb ?? '').trim()); }
/** inside HTML: fill fields, escaped. {{unsubscribe_link}} is left for the sender to fill. */
export function fillHtml(s: string, ctx: MergeCtx) { return String(s ?? '').replace(TAG, (m, k, fb) => k === 'unsubscribe_link' && !(k in ctx) ? m : esc((ctx[k] ?? '') || (fb ?? '').trim())); }

/** keeps formatting from the editor, drops anything that could run code */
export function clean(html: string) {
  return String(html ?? '')
    .replace(/<\s*(script|style|iframe|object|embed|form|textarea|select|noscript|template)\b[\s\S]*?<\/\s*\1\s*>/gi, '')
    .replace(/<\/?\s*(script|style|iframe|object|embed|form|input|textarea|select|meta|link|base|noscript|template)\b[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*(javascript|vbscript|data:text):[^"']*\2/gi, '$1="#"')
    .replace(/\s(class|id|contenteditable|data-[\w-]+)\s*=\s*("[^"]*"|'[^']*')/gi, '');
}

export const FONTS: Record<string, { label: string; stack: string; google?: string }> = {
  modern: { label: 'Poppins', stack: "'Poppins','Helvetica Neue',Helvetica,Arial,sans-serif", google: 'Poppins:wght@400;600;700' },
  clean: { label: 'Open Sans', stack: "'Open Sans','Helvetica Neue',Helvetica,Arial,sans-serif", google: 'Open+Sans:wght@400;600;700' },
  montserrat: { label: 'Montserrat', stack: "'Montserrat','Helvetica Neue',Helvetica,Arial,sans-serif", google: 'Montserrat:wght@400;600;700;800' },
  lato: { label: 'Lato', stack: "'Lato','Helvetica Neue',Helvetica,Arial,sans-serif", google: 'Lato:wght@400;700;900' },
  roboto: { label: 'Roboto', stack: "'Roboto','Helvetica Neue',Helvetica,Arial,sans-serif", google: 'Roboto:wght@400;500;700' },
  playfair: { label: 'Playfair Display', stack: "'Playfair Display',Georgia,'Times New Roman',serif", google: 'Playfair+Display:wght@500;700' },
  arial: { label: 'Arial', stack: 'Arial,Helvetica,sans-serif' },
  helvetica: { label: 'Helvetica', stack: "'Helvetica Neue',Helvetica,Arial,sans-serif" },
  verdana: { label: 'Verdana', stack: 'Verdana,Geneva,sans-serif' },
  trebuchet: { label: 'Trebuchet MS', stack: "'Trebuchet MS',Tahoma,sans-serif" },
  classic: { label: 'Georgia', stack: "Georgia,'Times New Roman',serif" },
  times: { label: 'Times New Roman', stack: "'Times New Roman',Times,serif" },
  courier: { label: 'Courier New', stack: "'Courier New',Courier,monospace" },
};
export const FONT_LABELS: Record<string, string> = Object.fromEntries(Object.entries(FONTS).map(([k, v]) => [k, v.label]));
const font = (k?: string) => (FONTS[k || ''] || FONTS.modern).stack;

/** hosted icon images (Gmail and Outlook don't show SVG or embedded images) */
export const ICON_BASE = 'https://donnaveysey25-wq.github.io/tavoryn-app/email-icons';
export const SOCIAL_LABEL: Record<string, string> = { website: 'Website', facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', x: 'X', youtube: 'YouTube', tiktok: 'TikTok', whatsapp: 'WhatsApp', pinterest: 'Pinterest', threads: 'Threads', email: 'Email' };

type Opts = { width: number; edit?: boolean };
const px = (n: any, d = 0) => `${Number.isFinite(+n) ? +n : d}px`;
const padOf = (p: any) => `${px(p.pt)} ${px(p.pr)} ${px(p.pb)} ${px(p.pl)}`;
const linkify = (html: string, color: string) => html.replace(/<a\b(?![^>]*\bstyle=)/gi, `<a style="color:${color};text-decoration:underline" target="_blank"`);
const lists = (html: string) => html.replace(/<(ul|ol)\b(?![^>]*\bstyle=)/gi, '<$1 style="margin:0 0 10px;padding-left:22px"').replace(/<p\b(?![^>]*\bstyle=)/gi, '<p style="margin:0 0 12px"');

/** css for text-like elements, shared with the designer so typing looks exactly like the email */
export function textCss(e: EmailBlock, d: EmailDesign): string {
  const p = e.props; const isH = e.type === 'heading';
  return `margin:0;font-family:${font(isH ? (p.font || d.heading_font || d.font) : (p.font || d.font))};font-size:${px(p.size, isH ? 28 : 16)};line-height:${p.lh || (isH ? 1.2 : 1.65)};font-weight:${p.weight || (isH ? 700 : 400)};letter-spacing:${px(p.ls)};color:${p.color || d.text};text-align:${p.align || 'left'}`;
}

/** the inside of one element, sized to the space it has (w = column width minus padding) */
export function elementHtml(e: EmailBlock, d: EmailDesign, ctx: MergeCtx, w: number): string {
  const p = e.props || {}; const t = (s: string) => fill(s, ctx); const h = (s: string) => fillHtml(s, ctx);
  const link = d.link || d.accent;
  const al = p.align || 'left';
  switch (e.type) {
    case 'heading': {
      const tag = ['h1', 'h2', 'h3'].includes(p.tag) ? p.tag : 'h1';
      return `<${tag} style="${textCss(e, d)}">${linkify(clean(h(p.html || '')), link)}</${tag}>`;
    }
    case 'text':
      return `<div style="${textCss(e, d)}">${lists(linkify(clean(h(p.html || '')), link))}</div>`;
    case 'button': {
      const bg = p.bg || d.accent, fg = p.color || '#16120d', r = px(p.radius ?? 10);
      const border = p.bw ? `border:${px(p.bw)} solid ${p.bc || fg};` : '';
      const a = `<a href="${esc(t(p.href || '#'))}" target="_blank" style="display:${p.full ? 'block' : 'inline-block'};padding:${px(p.by, 14)} ${px(p.bx, 26)};font-family:${font(p.font || d.font)};font-size:${px(p.fs, 15)};font-weight:${p.weight || 600};line-height:1.2;color:${fg};text-decoration:none;border-radius:${r};${border}text-align:center">${esc(t(p.label || 'Click here'))}</a>`;
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${p.full ? 'width="100%"' : ''} align="${al === 'center' ? 'center' : al}" style="${al === 'center' ? 'margin:0 auto' : ''}"><tr><td align="center" bgcolor="${bg}" style="border-radius:${r};background:${bg}">${a}</td></tr></table>`;
    }
    case 'image': case 'video': {
      if (!p.src) return `<div style="border:2px dashed #cfc8bc;border-radius:10px;padding:34px 12px;text-align:center;font-family:Arial,sans-serif;color:#9a9284;font-size:13px">${e.type === 'video' ? 'Video: add a thumbnail and the video link' : 'Image: choose from your media library or upload'}</div>`;
      const iw = Math.max(20, Math.round(w * (p.width || 100) / 100));
      const img = `<img src="${esc(p.src)}" alt="${esc(t(p.alt || ''))}" width="${iw}" class="eimg" style="display:block;width:100%;max-width:${iw}px;height:auto;border:0;outline:none;border-radius:${px(p.radius)};${al === 'center' ? 'margin:0 auto' : al === 'right' ? 'margin:0 0 0 auto' : ''}">`;
      return p.href ? `<a href="${esc(t(p.href))}" target="_blank" style="display:block">${img}</a>` : img;
    }
    case 'logo': {
      if (p.src) {
        const iw = Math.min(w, p.imgw || 150);
        const img = `<img src="${esc(p.src)}" alt="${esc(p.text || 'Logo')}" width="${iw}" style="display:block;width:${iw}px;max-width:100%;height:auto;border:0;${al === 'center' ? 'margin:0 auto' : al === 'right' ? 'margin:0 0 0 auto' : ''}">`;
        return p.href ? `<a href="${esc(t(p.href))}" target="_blank">${img}</a>` : img;
      }
      return `<div style="text-align:${al};font-family:${font(d.heading_font || d.font)};font-size:${px(p.size, 22)};font-weight:700;letter-spacing:${px(p.ls, 6)};color:${p.color || d.text}">${esc(t(p.text || 'TAVORYN'))}${p.dot !== false ? `<span style="color:${d.accent}">.</span>` : ''}</div>`;
    }
    case 'divider': {
      const lw = Math.round(w * (p.width || 100) / 100);
      return `<table role="presentation" width="${lw}" cellpadding="0" cellspacing="0" border="0" align="${al}" style="width:${p.width || 100}%;${al === 'center' ? 'margin:0 auto' : ''}"><tr><td style="border-top:${px(p.thick, 1)} ${p.style || 'solid'} ${p.color || '#e6e0d6'};font-size:0;line-height:0;height:1px">&nbsp;</td></tr></table>`;
    }
    case 'spacer':
      return `<div style="height:${px(p.height, 24)};line-height:${px(p.height, 24)};font-size:0">&nbsp;</div>`;
    case 'social': {
      const items: { net: string; url: string }[] = (p.items || []).filter((i: any) => i.url || (ctx as any).__edit);
      if (!items.length) return `<div style="font-family:Arial,sans-serif;font-size:12px;color:#9a9284;text-align:${al}">Add your social links</div>`;
      const sz = p.size || 32; const g = Math.round((p.gap ?? 10) / 2);
      const cells = items.map(i => `<td style="padding:0 ${g}px"><a href="${esc(i.net === 'email' && !/^mailto:/.test(i.url) ? 'mailto:' + i.url : t(i.url || '#'))}" target="_blank"><img src="${ICON_BASE}/${p.look || 'dark'}/${i.net}.png" width="${sz}" height="${sz}" alt="${SOCIAL_LABEL[i.net] || i.net}" style="display:block;width:${sz}px;height:${sz}px;border:0"></a></td>`).join('');
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${al}" style="${al === 'center' ? 'margin:0 auto' : ''}"><tr>${cells}</tr></table>`;
    }
    case 'list': {
      const mk = p.marker === 'number' ? null : p.marker === 'dot' ? '•' : p.marker === 'arrow' ? '→' : '✓';
      const rows = (p.items || []).map((it: string, i: number) => `<tr><td valign="top" style="width:26px;padding:0 0 8px;font-family:${font(d.font)};font-size:${px(p.size, 16)};line-height:${p.lh || 1.6};font-weight:700;color:${p.mcolor || d.accent}">${mk || i + 1 + '.'}</td><td valign="top" style="padding:0 0 8px;font-family:${font(d.font)};font-size:${px(p.size, 16)};line-height:${p.lh || 1.6};color:${p.color || d.text}">${linkify(clean(h(it)), link)}</td></tr>`).join('');
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>`;
    }
    case 'html':
      return clean(h(p.code || '')).replace(/<\s*(script|iframe)[\s\S]*?>/gi, '');
    case 'footer':
      return `<div style="font-family:${font(d.font)};font-size:${px(p.size, 12)};line-height:1.6;color:${p.color || '#8a8378'};text-align:${al}">${linkify(clean(h(p.html || '')), p.color || '#8a8378')}${p.unsubscribe !== false ? `<br><a href="{{unsubscribe_link}}" style="color:${p.color || '#8a8378'};text-decoration:underline">Unsubscribe</a>` : ''}</div>`;
    default: return '';
  }
}

/** one element wrapped with its own padding and background */
export function elementBox(e: EmailBlock, d: EmailDesign, ctx: MergeCtx, colW: number) {
  const p = e.props || {}; const inner = colW - (+p.pl || 0) - (+p.pr || 0);
  if (e.type === 'spacer') return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td>${elementHtml(e, d, ctx, inner)}</td></tr></table>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${p.hideMobile ? ' class="hide-m"' : ''}><tr><td style="padding:${padOf(p)};${p.boxbg ? `background:${p.boxbg};` : ''}${p.boxbg && p.bradius ? `border-radius:${px(p.bradius)};` : ''}">${elementHtml(e, d, ctx, inner)}</td></tr></table>`;
}

export function colWidths(r: EmailRow, width: number) {
  const usable = width - 2 * (r.px ?? 24) - (r.gap ?? 16) * (r.cols.length - 1);
  const sum = r.cols.reduce((a, b) => a + b, 0) || 1;
  return r.cols.map(c => Math.floor(usable * c / sum));
}

export const rowCss = (r: EmailRow) => `padding:${px(r.py, 8)} ${px(r.px, 24)};${r.bg ? `background-color:${r.bg};` : ''}${r.bgImage ? `background-image:url('${r.bgImage}');background-size:cover;background-position:center;` : ''}${r.radius ? `border-radius:${px(r.radius)};` : ''}`;

function rowHtml(r: EmailRow, d: EmailDesign, ctx: MergeCtx) {
  const W = colWidths(r, d.width); const gap = r.gap ?? 16; const n = r.cols.length;
  const bgAttr = r.bgImage ? ` background="${esc(r.bgImage)}"` : '';
  const cell = (els: EmailBlock[], i: number) => (els || []).map(e => elementBox(e, d, ctx, W[i])).join('') || '&nbsp;';
  const inner = n === 1 ? cell(r.cells[0], 0)
    : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${r.cols.map((_, i) => `<td class="${r.stack === false ? 'ecol-ns' : 'ecol'}" width="${W[i]}" valign="${r.valign || 'top'}" style="width:${W[i]}px;padding-left:${i ? Math.floor(gap / 2) : 0}px;padding-right:${i < n - 1 ? Math.ceil(gap / 2) : 0}px">${cell(r.cells[i], i)}</td>`).join('')}</tr></table>`;
  return `<tr${r.hideMobile ? ' class="hide-m"' : ''}><td class="erow"${bgAttr} style="${rowCss(r)}">${inner}</td></tr>`;
}

export function renderEmail(design: EmailDesign, ctx: MergeCtx, opts: { subject?: string; preheader?: string } = {}) {
  const d = normalize(design);
  const rows = d.rows.map(r => rowHtml(r, d, ctx)).join('');
  const used = new Set([d.font, d.heading_font, ...d.rows.flatMap(r => r.cells.flat().map(e => e.props?.font))].filter(Boolean));
  const g = [...used].map(k => FONTS[k as string]?.google).filter(Boolean);
  const fontsLink = g.length ? `<link href="https://fonts.googleapis.com/css2?${g.map(x => 'family=' + x).join('&')}&display=swap" rel="stylesheet">` : '';
  return `<!doctype html><html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(fill(opts.subject || '', ctx))}</title>${fontsLink}
<style>body{margin:0;padding:0;-webkit-text-size-adjust:100%}img{border:0;outline:none;-ms-interpolation-mode:bicubic}table{border-collapse:collapse}a{text-decoration:none}h1,h2,h3{margin:0}
@media (max-width:${d.width + 20}px){.wrap{width:100%!important}.ecol{display:block!important;width:100%!important;padding-left:0!important;padding-right:0!important;padding-bottom:12px!important}.erow{padding-left:16px!important;padding-right:16px!important}.hide-m{display:none!important;max-height:0;overflow:hidden}.eimg{max-width:100%!important}}</style></head>
<body style="margin:0;padding:0;background:${d.bg}"><div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(fill(opts.preheader || '', ctx))}&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${d.bg}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="wrap" width="${d.width}" cellpadding="0" cellspacing="0" border="0" style="width:${d.width}px;max-width:100%;background:${d.content_bg};border-radius:${px(d.radius ?? 14)};overflow:hidden">${rows}</table>
</td></tr></table></body></html>`;
}

const strip = (html: string) => String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d)>/gi, '\n').replace(/<li[^>]*>/gi, '• ').replace(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '$2 ($1)').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\n{3,}/g, '\n\n').trim();

export function toText(design: EmailDesign, ctx: MergeCtx) {
  const d = normalize(design);
  return d.rows.flatMap(r => r.cells.flat()).map(e => {
    const p = e.props || {};
    if (e.type === 'heading' || e.type === 'text' || e.type === 'footer') return strip(fill(p.html || '', ctx));
    if (e.type === 'button') return `${fill(p.label, ctx)}: ${fill(p.href, ctx)}`;
    if (e.type === 'list') return (p.items || []).map((i: string) => '• ' + strip(fill(i, ctx))).join('\n');
    if ((e.type === 'image' || e.type === 'video') && p.href) return `${fill(p.alt || 'Link', ctx)}: ${fill(p.href, ctx)}`;
    return '';
  }).filter(Boolean).join('\n\n');
}
