import { EmailBlock, EmailDesign } from '../data/types';

/* ------------------------------------------------------------------ *
 * Email rendering: table-based HTML with inline styles, which is what
 * Gmail, Outlook and Apple Mail display reliably.
 * ------------------------------------------------------------------ */
export const esc = (s: string) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** **bold**, *italic*, [label](url) and line breaks → safe HTML */
export function richText(s: string, linkColor: string) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, l, u) => `<a href="${u}" style="color:${linkColor};text-decoration:underline">${l}</a>`)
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
export function fill(s: string, ctx: MergeCtx) {
  return String(s ?? '').replace(/\{\{\s*([\w.]+)\s*(?:\|\s*([^}]*))?\}\}/g, (_, k, fb) => (ctx[k] ?? '') || (fb ?? '').trim());
}

const FONTS: Record<string, string> = {
  modern: "'Poppins','Helvetica Neue',Helvetica,Arial,sans-serif",
  clean: "'Open Sans','Helvetica Neue',Helvetica,Arial,sans-serif",
  classic: "Georgia,'Times New Roman',serif",
};
export const FONT_LABELS: Record<string, string> = { modern: 'Modern (Poppins)', clean: 'Clean (Open Sans)', classic: 'Classic (Georgia)' };

function block(b: EmailBlock, d: EmailDesign, ctx: MergeCtx): string {
  const p = b.props; const f = FONTS[d.font] || FONTS.modern; const t = (s: string) => fill(s, ctx);
  const pad = (inner: string, py = 12) => `<tr><td style="padding:${py}px 32px">${inner}</td></tr>`;
  switch (b.type) {
    case 'logo':
      return pad(`<div style="text-align:${p.align || 'left'};font-family:${f};font-size:22px;font-weight:700;letter-spacing:6px;color:${p.color || d.text}">${esc(t(p.text || 'TAVORYN'))}<span style="color:${d.accent}">.</span></div>`, 22);
    case 'image': {
      if (!p.src) return pad(`<div style="border:2px dashed #ccc;padding:30px;text-align:center;font-family:${f};color:#999;font-size:13px">Image: upload or paste a link</div>`);
      const img = `<img src="${esc(p.src)}" alt="${esc(t(p.alt || ''))}" width="${Math.round(d.width * (p.width || 100) / 100) - (p.full ? 0 : 64)}" style="display:block;width:${p.full ? '100%' : (p.width || 100) + '%'};max-width:100%;height:auto;border:0;border-radius:${p.radius || 0}px;margin:0 auto">`;
      const inner = p.href ? `<a href="${esc(t(p.href))}" target="_blank">${img}</a>` : img;
      return p.full ? `<tr><td style="padding:0;line-height:0">${inner}</td></tr>` : pad(inner);
    }
    case 'heading':
      return pad(`<h1 style="margin:0;font-family:${f};font-size:${p.size || 28}px;line-height:1.2;font-weight:700;color:${p.color || d.text};text-align:${p.align || 'left'}">${richText(t(p.text || ''), d.accent)}</h1>`, 10);
    case 'text':
      return pad(`<div style="font-family:${f};font-size:${p.size || 16}px;line-height:1.65;color:${p.color || d.text};text-align:${p.align || 'left'}">${richText(t(p.text || ''), d.accent)}</div>`, 8);
    case 'button': {
      const bg = p.bg || d.accent, fg = p.color || '#16120d';
      return pad(`<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${p.full ? 'width="100%"' : ''} align="${p.align || 'left'}" style="margin:${p.align === 'center' ? '0 auto' : '0'}"><tr><td align="center" bgcolor="${bg}" style="border-radius:${p.radius ?? 10}px;background:${bg}"><a href="${esc(t(p.href || '#'))}" target="_blank" style="display:inline-block;padding:14px 26px;font-family:${f};font-size:15px;font-weight:600;color:${fg};text-decoration:none;border-radius:${p.radius ?? 10}px">${esc(t(p.label || 'Click here'))}</a></td></tr></table>`, 16);
    }
    case 'divider':
      return pad(`<div style="border-top:1px solid ${p.color || '#e6e0d6'};font-size:0;line-height:0">&nbsp;</div>`, p.space || 16);
    case 'spacer':
      return `<tr><td style="height:${p.height || 24}px;line-height:${p.height || 24}px;font-size:0">&nbsp;</td></tr>`;
    case 'columns': {
      const cell = (c: any) => `<td class="ecol" valign="top" width="50%" style="padding:0 8px">${c?.src ? `<img src="${esc(c.src)}" width="100%" style="display:block;width:100%;height:auto;border-radius:8px;margin-bottom:10px">` : ''}<div style="font-family:${f};font-size:17px;font-weight:700;color:${d.text};margin-bottom:6px">${esc(t(c?.title || ''))}</div><div style="font-family:${f};font-size:14px;line-height:1.6;color:${d.text};opacity:.8">${richText(t(c?.text || ''), d.accent)}</div></td>`;
      return `<tr><td style="padding:12px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cell(p.left)}${cell(p.right)}</tr></table></td></tr>`;
    }
    case 'social': {
      const L = [['website', 'Website'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn'], ['facebook', 'Facebook'], ['x', 'X'], ['whatsapp', 'WhatsApp']].filter(([k]) => p[k]);
      return pad(`<div style="text-align:${p.align || 'center'};font-family:${f};font-size:13px">${L.map(([k, l]) => `<a href="${esc(p[k])}" style="color:${d.accent};text-decoration:none;margin:0 8px;font-weight:600">${l}</a>`).join('<span style="color:#ccc">·</span>')}</div>`);
    }
    case 'footer':
      return `<tr><td style="padding:22px 32px 30px;font-family:${f};font-size:12px;line-height:1.6;color:#8a8378;text-align:${p.align || 'center'}">${richText(t(p.text || ''), '#8a8378')}${p.unsubscribe !== false ? `<br><a href="{{unsubscribe_link}}" style="color:#8a8378;text-decoration:underline">Unsubscribe</a>` : ''}</td></tr>`;
    default: return '';
  }
}

export function renderBlock(b: EmailBlock, d: EmailDesign, ctx: MergeCtx) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${d.content_bg}">${block(b, d, ctx)}</table>`;
}

export function renderEmail(design: EmailDesign, ctx: MergeCtx, opts: { subject?: string; preheader?: string } = {}) {
  const rows = design.blocks.map(b => block(b, design, ctx)).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><title>${esc(fill(opts.subject || '', ctx))}</title>
<style>body{margin:0;padding:0}img{border:0;outline:none}a{text-decoration:none}@media (max-width:620px){.wrap{width:100%!important}.ecol{display:block!important;width:100%!important;padding:0 0 18px!important}}</style></head>
<body style="margin:0;padding:0;background:${design.bg}"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(fill(opts.preheader || '', ctx))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${design.bg}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="wrap" width="${design.width}" cellpadding="0" cellspacing="0" border="0" style="width:${design.width}px;max-width:100%;background:${design.content_bg};border-radius:14px;overflow:hidden">${rows}</table>
</td></tr></table></body></html>`;
}

export function toText(design: EmailDesign, ctx: MergeCtx) {
  return design.blocks.map(b => {
    const p = b.props;
    if (b.type === 'heading' || b.type === 'text') return fill(p.text || '', ctx).replace(/\*\*|\*/g, '').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)');
    if (b.type === 'button') return `${fill(p.label, ctx)}: ${fill(p.href, ctx)}`;
    if (b.type === 'footer') return fill(p.text || '', ctx);
    return '';
  }).filter(Boolean).join('\n\n');
}
