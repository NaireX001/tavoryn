import { EmailBlock, EmailDesign, EmailRow } from '../data/types';
import { el, row, one } from './model';

export const FOOTER_TEXT = 'TAVORYN · We Build Digital Possibilities.<br>You are receiving this because you contacted TAVORYN.';
const INK = '#16120d', CREAM = '#f7f3ec', ORANGE = '#ec7a22';

export const design = (rows: EmailRow[], extra: Partial<EmailDesign> = {}): EmailDesign =>
  ({ bg: '#efe9df', content_bg: '#ffffff', width: 600, font: 'modern', heading_font: 'modern', text: '#1b1712', accent: ORANGE, link: ORANGE, radius: 14, blocks: [], rows, ...extra });
/** kept for older code that builds a design from a flat list */
export const baseDesign = (blocks: EmailBlock[]): EmailDesign => design([], { blocks });

const header = (dark = true) => row([[el('logo', { text: 'TAVORYN', color: dark ? '#f7f3ec' : undefined, pt: 26, pb: 22 })]], dark ? { bg: INK, py: 0, px: 32 } : { py: 0, px: 32 });
const footer = (unsub = true) => [
  one(el('divider', { pt: 6, pb: 6 })),
  row([[el('social', { look: 'dark', size: 28, items: [{ net: 'website', url: 'https://tavoryn.com' }, { net: 'instagram', url: '' }, { net: 'linkedin', url: '' }, { net: 'whatsapp', url: '' }] })]], { py: 4 }),
  one(el('footer', { html: FOOTER_TEXT, unsubscribe: unsub, pt: 8 })),
];
const sign = (pre = 'Speak soon,') => one(el('text', { html: `${pre}<br><strong>{{user.full_name}}</strong><br>{{user.title|TAVORYN}}`, size: 15 }));

export const STARTERS: { name: string; category: string; subject: string; preheader: string; design: () => EmailDesign }[] = [
  {
    name: 'Thanks for your enquiry', category: 'Leads', subject: 'Thanks for reaching out, {{contact.first_name|there}}', preheader: "Here's what happens next.",
    design: () => design([
      header(),
      row([[el('heading', { html: 'Thanks for getting in touch, {{contact.first_name|there}}.', size: 30, color: '#f7f3ec', pt: 6, pb: 8 }),
        el('text', { html: "We've received your enquiry and you'll hear from a real person within one working day.", color: '#d8d0c4', size: 16, pb: 30 })]], { bg: INK, px: 32 }),
      row([[el('text', { html: "Hi {{contact.first_name|there}},<br><br>Thanks for telling us about <strong>{{contact.service|your project}}</strong>. While we look over the details, here's how we usually work:", pt: 28 })]], { px: 32 }),
      row([
        [el('heading', { html: '1', size: 26, color: ORANGE, tag: 'h3', pb: 2 }), el('text', { html: '<strong>Discovery call</strong><br>30 minutes on your goals.', size: 14, pt: 0 })],
        [el('heading', { html: '2', size: 26, color: ORANGE, tag: 'h3', pb: 2 }), el('text', { html: '<strong>Clear proposal</strong><br>Scope, timeline and price.', size: 14, pt: 0 })],
        [el('heading', { html: '3', size: 26, color: ORANGE, tag: 'h3', pb: 2 }), el('text', { html: '<strong>We build</strong><br>With updates every week.', size: 14, pt: 0 })],
      ], { bg: CREAM, py: 18, px: 32, radius: 0 }),
      row([[el('text', { html: 'Want to move faster? Pick a time that suits you:', pt: 24 }), el('button', { label: 'Book a discovery call', href: '{{booking.link}}' })]], { px: 32 }),
      sign(), ...footer(),
    ]),
  },
  {
    name: 'Discovery call booked', category: 'Appointments', subject: "You're booked: {{appointment.date}} at {{appointment.time}}", preheader: 'Your discovery call with TAVORYN is confirmed.',
    design: () => design([
      header(false),
      row([[el('heading', { html: "You're booked in, {{contact.first_name|there}}.", size: 30, align: 'center', pt: 18 }),
        el('text', { html: 'Your discovery call with TAVORYN is confirmed.', align: 'center', color: '#6b6357' })]], { px: 32 }),
      row([[el('text', { html: '<strong>DATE</strong><br>{{appointment.date}}', align: 'center', size: 15 })], [el('text', { html: '<strong>TIME</strong><br>{{appointment.time}}', align: 'center', size: 15 })]], { bg: CREAM, py: 16, px: 32, stack: false }),
      row([[el('button', { label: 'Join the meeting', href: '{{appointment.link}}', align: 'center', pt: 22 }),
        el('text', { html: "We'll talk through your goals, what you have today and what a great result looks like. Need another time? Just reply to this email.", align: 'center', size: 14, color: '#6b6357', pb: 20 })]], { px: 40 }),
      ...footer(false),
    ]),
  },
  {
    name: 'Proposal follow-up', category: 'Sales', subject: 'Any questions about your proposal?', preheader: 'Happy to walk you through it.',
    design: () => design([
      header(false),
      row([[el('heading', { html: 'Did you get a chance to look?', size: 28 }),
        el('text', { html: "Hi {{contact.first_name|there}},<br><br>Just checking in on the proposal we sent for <strong>{{contact.company|your business}}</strong>. If anything is unclear, or you'd like to change the scope, reply here and we'll sort it." }),
        el('button', { label: 'View your proposal', href: '{{document.link}}' })]], { px: 32 }),
      row([[el('text', { html: '<strong>Total:</strong> {{document.total}}<br>Valid for 14 days. Accept online in one click.', size: 14, pt: 14, pb: 14, pl: 18, pr: 18, boxbg: CREAM, bradius: 10 })]], { px: 32 }),
      sign('Best,'), ...footer(),
    ]),
  },
  {
    name: 'Invoice reminder', category: 'Billing', subject: 'Friendly reminder: invoice for {{document.total}}', preheader: 'A quick reminder about your invoice.',
    design: () => design([
      header(false),
      row([[el('heading', { html: 'A quick reminder', size: 26 }),
        el('text', { html: 'Hi {{contact.first_name|there}},<br><br>This is a friendly reminder that your invoice for <strong>{{document.total}}</strong> is due. You can view and pay it securely here:' }),
        el('button', { label: 'View and pay invoice', href: '{{document.link}}' }),
        el('text', { html: 'Already paid? Thank you, please ignore this email.', size: 14, color: '#6b6357', pb: 18 })]], { px: 32 }),
      ...footer(false),
    ]),
  },
  {
    name: 'Monthly newsletter', category: 'Marketing', subject: "What's new at TAVORYN this month", preheader: 'Ideas, results and one tip you can use today.',
    design: () => design([
      row([[el('logo', { text: 'TAVORYN', align: 'center', pt: 26, pb: 6 }), el('text', { html: 'THE MONTHLY BUILD', align: 'center', size: 11, ls: 3, color: '#8a8378', weight: 600, pt: 0, pb: 18 })]], { py: 0 }),
      row([[el('image', { src: '', alt: 'This month at TAVORYN', radius: 12 })]], { px: 24 }),
      row([[el('heading', { html: 'This month at TAVORYN', size: 28, align: 'center', pt: 14 }),
        el('text', { html: 'Hi {{contact.first_name|there}}, here are the projects we shipped and one idea to help your business grow.', align: 'center', color: '#5b544a' })]], { px: 40 }),
      row([
        [el('image', { src: '', alt: 'Project', radius: 10, pl: 0, pr: 0 }), el('heading', { html: 'New website launched', tag: 'h3', size: 17, pl: 0, pr: 0 }), el('text', { html: 'A roofing company went from 2 to 11 enquiries a week.', size: 14, pl: 0, pr: 0 }), el('button', { label: 'Read the story', href: 'https://tavoryn.com', fs: 13, bx: 16, by: 10, pl: 0, pr: 0, bg: INK, color: '#f7f3ec' })],
        [el('image', { src: '', alt: 'Tip', radius: 10, pl: 0, pr: 0 }), el('heading', { html: 'Tip: reply in 5 minutes', tag: 'h3', size: 17, pl: 0, pr: 0 }), el('text', { html: 'Leads contacted within 5 minutes are far more likely to become customers.', size: 14, pl: 0, pr: 0 }), el('button', { label: 'See how', href: 'https://tavoryn.com', fs: 13, bx: 16, by: 10, pl: 0, pr: 0, bg: INK, color: '#f7f3ec' })],
      ], { py: 16 }),
      row([[el('heading', { html: 'Ready for your next project?', size: 22, align: 'center', color: '#f7f3ec', pt: 26 }), el('button', { label: 'Talk to us', href: '{{booking.link}}', align: 'center', pb: 28 })]], { bg: INK, px: 32 }),
      ...footer(),
    ]),
  },
  {
    name: 'Welcome aboard', category: 'Onboarding', subject: 'Welcome to TAVORYN, {{contact.first_name|there}}', preheader: 'Everything you need for a smooth start.',
    design: () => design([
      header(),
      row([[el('heading', { html: 'Welcome aboard 🎉', size: 32, color: '#f7f3ec', align: 'center', pt: 10 }), el('text', { html: "We're excited to build with you, {{contact.first_name|there}}.", align: 'center', color: '#d8d0c4', pb: 30 })]], { bg: INK }),
      row([[el('text', { html: "Here's what happens in your first week:", pt: 26 }),
        el('list', { items: ['A kick-off call to agree goals and dates', 'A shared folder for your logo, photos and content', 'Your project board, so you can see progress any time', 'Weekly updates from your project lead'] })]], { px: 32 }),
      row([[el('button', { label: 'Book your kick-off call', href: '{{booking.link}}', align: 'center', pt: 10, pb: 18 })]], { px: 32 }),
      sign('Welcome to the team,'), ...footer(),
    ]),
  },
  {
    name: 'Special offer', category: 'Marketing', subject: '{{contact.first_name|There}}, a limited offer for you', preheader: 'Only for the next 7 days.',
    design: () => design([
      row([[el('logo', { text: 'TAVORYN', align: 'center', color: '#16120d', pt: 22, pb: 8 })]], { bg: ORANGE, py: 0 }),
      row([[el('text', { html: 'LIMITED OFFER · 7 DAYS ONLY', align: 'center', size: 12, ls: 3, weight: 700, color: INK, pt: 4, pb: 4 }),
        el('heading', { html: '20% off your new website', size: 36, align: 'center', color: INK, pt: 4 }),
        el('text', { html: 'Book a call this week and get 20% off any website or landing page project.', align: 'center', color: '#2b2219', pb: 8 }),
        el('button', { label: 'Claim my 20% off', href: '{{booking.link}}', align: 'center', bg: INK, color: '#f7f3ec', radius: 30, bx: 34, pb: 30 })]], { bg: ORANGE, px: 40 }),
      row([[el('heading', { html: 'Fast', tag: 'h3', size: 17, align: 'center' }), el('text', { html: 'Live in as little as 2 weeks.', size: 14, align: 'center', pt: 0 })],
        [el('heading', { html: 'Found on Google', tag: 'h3', size: 17, align: 'center' }), el('text', { html: 'SEO set up from day one.', size: 14, align: 'center', pt: 0 })],
        [el('heading', { html: 'Built to convert', tag: 'h3', size: 17, align: 'center' }), el('text', { html: 'Every page has a clear next step.', size: 14, align: 'center', pt: 0 })]], { py: 22 }),
      ...footer(),
    ]),
  },
  { name: 'Blank', category: 'Other', subject: '', preheader: '', design: () => design([header(false), one(el('text', {})), ...footer()]) },
];
