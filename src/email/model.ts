import { EmailBlock, EmailDesign, EmailRow } from '../data/types';
import { richText } from './render';

/* ------------------------------------------------------------------ *
 * Email design model, the same shape GHL and AWeber use:
 *   email → rows (sections) → columns → elements
 * Older templates (a flat list of blocks) are converted on the fly.
 * ------------------------------------------------------------------ */
const id = () => crypto.randomUUID();
export const el = (type: string, props: Record<string, any> = {}): EmailBlock => ({ id: id(), type, props: { ...ELEMENT_PROPS[type]?.(), ...props } });
export const row = (cells: EmailBlock[][], opts: Partial<EmailRow> = {}): EmailRow => ({ id: id(), cols: cells.map(() => 1), py: 8, px: 24, gap: 16, stack: true, ...opts, cells });
export const one = (...els: EmailBlock[]) => row([els]);

export const ELEMENT_PROPS: Record<string, () => Record<string, any>> = {
  heading: () => ({ html: 'Your headline here', tag: 'h1', size: 28, weight: 700, lh: 1.2, ls: 0, align: 'left', pt: 10, pb: 10, pl: 8, pr: 8 }),
  text: () => ({ html: 'Hi {{contact.first_name|there}},<br><br>Write your message here.', size: 16, lh: 1.65, align: 'left', pt: 8, pb: 8, pl: 8, pr: 8 }),
  button: () => ({ label: 'Book a call', href: '{{booking.link}}', align: 'left', radius: 10, fs: 15, weight: 600, bx: 26, by: 14, full: false, bw: 0, bc: '#16120d', pt: 14, pb: 14, pl: 8, pr: 8 }),
  image: () => ({ src: '', alt: '', href: '', width: 100, align: 'center', radius: 10, pt: 8, pb: 8, pl: 8, pr: 8 }),
  logo: () => ({ src: '', text: 'TAVORYN', dot: true, size: 22, ls: 6, imgw: 150, align: 'left', pt: 20, pb: 14, pl: 8, pr: 8 }),
  divider: () => ({ color: '#e6e0d6', thick: 1, style: 'solid', width: 100, align: 'center', pt: 14, pb: 14, pl: 8, pr: 8 }),
  spacer: () => ({ height: 24 }),
  social: () => ({ items: [{ net: 'website', url: 'https://tavoryn.com' }, { net: 'instagram', url: '' }, { net: 'linkedin', url: '' }, { net: 'facebook', url: '' }], look: 'dark', size: 32, gap: 10, align: 'center', pt: 12, pb: 12, pl: 8, pr: 8 }),
  video: () => ({ src: '', href: '', alt: 'Watch the video', width: 100, align: 'center', radius: 12, pt: 8, pb: 8, pl: 8, pr: 8 }),
  list: () => ({ items: ['First benefit', 'Second benefit', 'Third benefit'], marker: 'check', size: 16, lh: 1.6, pt: 6, pb: 6, pl: 8, pr: 8 }),
  html: () => ({ code: '<p style="margin:0;font-family:Arial,sans-serif">Your own HTML</p>', pt: 8, pb: 8, pl: 8, pr: 8 }),
  footer: () => ({ html: 'TAVORYN · We Build Digital Possibilities.<br>You are receiving this because you contacted TAVORYN.', unsubscribe: true, size: 12, color: '#8a8378', align: 'center', pt: 20, pb: 26, pl: 8, pr: 8 }),
};
export const ELEMENT_LABELS: Record<string, string> = {
  heading: 'Heading', text: 'Text', button: 'Button', image: 'Image', logo: 'Logo', divider: 'Divider', spacer: 'Spacer',
  social: 'Social icons', video: 'Video', list: 'List', html: 'Custom HTML', footer: 'Footer',
};
export const ELEMENT_ORDER = ['heading', 'text', 'button', 'image', 'logo', 'list', 'video', 'social', 'divider', 'spacer', 'html', 'footer'];

export const LAYOUTS: { cols: number[]; label: string }[] = [
  { cols: [1], label: '1 column' }, { cols: [1, 1], label: '2 columns' }, { cols: [1, 1, 1], label: '3 columns' }, { cols: [1, 1, 1, 1], label: '4 columns' },
  { cols: [1, 2], label: '1/3 + 2/3' }, { cols: [2, 1], label: '2/3 + 1/3' }, { cols: [1, 3], label: '1/4 + 3/4' }, { cols: [3, 1], label: '3/4 + 1/4' },
];

export const SOCIAL_NETS: { net: string; label: string }[] = [
  { net: 'website', label: 'Website' }, { net: 'facebook', label: 'Facebook' }, { net: 'instagram', label: 'Instagram' }, { net: 'linkedin', label: 'LinkedIn' },
  { net: 'x', label: 'X (Twitter)' }, { net: 'youtube', label: 'YouTube' }, { net: 'tiktok', label: 'TikTok' }, { net: 'whatsapp', label: 'WhatsApp' },
  { net: 'pinterest', label: 'Pinterest' }, { net: 'threads', label: 'Threads' }, { net: 'email', label: 'Email' },
];

/* ---------- old flat blocks → rows ---------- */
function fromBlock(b: EmailBlock): EmailRow {
  const p = b.props || {}; const mk = (type: string, props: Record<string, any>) => ({ id: b.id, type, props: { ...ELEMENT_PROPS[type](), ...props } });
  switch (b.type) {
    case 'logo': return row([[mk('logo', { text: p.text || 'TAVORYN', align: p.align || 'left', color: p.color })]]);
    case 'heading': return row([[mk('heading', { html: richText(p.text || ''), size: p.size || 28, align: p.align || 'left', color: p.color })]]);
    case 'text': return row([[mk('text', { html: richText(p.text || ''), size: p.size || 16, align: p.align || 'left', color: p.color })]]);
    case 'button': return row([[mk('button', { label: p.label, href: p.href, align: p.align || 'left', bg: p.bg, color: p.color, radius: p.radius ?? 10, full: !!p.full })]]);
    case 'image': return p.full
      ? row([[mk('image', { src: p.src, alt: p.alt, href: p.href, width: 100, radius: 0, pt: 0, pb: 0, pl: 0, pr: 0 })]], { px: 0, py: 0 })
      : row([[mk('image', { src: p.src, alt: p.alt, href: p.href, width: p.width || 100, radius: p.radius || 0 })]]);
    case 'divider': return row([[mk('divider', { color: p.color || '#e6e0d6', pt: p.space || 16, pb: p.space || 16 })]]);
    case 'spacer': return row([[mk('spacer', { height: p.height || 24 })]], { py: 0 });
    case 'social': return row([[mk('social', { items: SOCIAL_NETS.map(n => ({ net: n.net, url: p[n.net] || '' })).filter(i => i.url), align: p.align || 'center' })]]);
    case 'footer': return row([[mk('footer', { html: richText(p.text || ''), unsubscribe: p.unsubscribe !== false })]]);
    case 'columns': {
      const cell = (c: any) => [
        ...(c?.src ? [el('image', { src: c.src, radius: 8, pl: 0, pr: 0 })] : []),
        el('heading', { html: richText(c?.title || ''), tag: 'h3', size: 17, pl: 0, pr: 0, pt: 4, pb: 4 }),
        el('text', { html: richText(c?.text || ''), size: 14, pl: 0, pr: 0, pt: 0 }),
      ];
      return row([cell(p.left), cell(p.right)]);
    }
    default: return row([[mk(b.type, p)]]);
  }
}
/** an element produced elsewhere (AI, older code) with the old field names */
export function upgradeElement(b: { type: string; props?: Record<string, any> }): EmailRow { return fromBlock({ id: id(), type: b.type, props: b.props || {} }); }

export function normalize(d: EmailDesign): EmailDesign & { rows: EmailRow[] } {
  const rows = d.rows && d.rows.length ? d.rows : (d.blocks || []).map(fromBlock);
  return { link: d.accent, radius: 14, heading_font: d.font, ...d, rows };
}

export const cloneRow = (r: EmailRow): EmailRow => ({ ...structuredClone(r), id: id(), cells: r.cells.map(c => c.map(e => ({ ...structuredClone(e), id: id() }))) });
export const cloneEl = (e: EmailBlock): EmailBlock => ({ ...structuredClone(e), id: id() });
