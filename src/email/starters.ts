import { EmailBlock, EmailDesign } from '../data/types';

const id = () => crypto.randomUUID();
const B = (type: string, props: Record<string, any> = {}): EmailBlock => ({ id: id(), type, props });
export const FOOTER_TEXT = 'TAVORYN · We Build Digital Possibilities.\nYou are receiving this because you contacted TAVORYN.';

export const BLOCK_DEFAULTS: Record<string, () => EmailBlock> = {
  logo: () => B('logo', { text: 'TAVORYN', align: 'left' }),
  heading: () => B('heading', { text: 'A clear, friendly headline', size: 28, align: 'left' }),
  text: () => B('text', { text: 'Hi {{contact.first_name|there}},\n\nWrite your message here. Use **bold**, *italics* and [links](https://tavoryn.com).', size: 16, align: 'left' }),
  button: () => B('button', { label: 'Book a call', href: '{{booking.link}}', align: 'left', radius: 10 }),
  image: () => B('image', { src: '', alt: '', width: 100, radius: 10 }),
  columns: () => B('columns', { left: { title: 'Websites & SEO', text: 'Sites that turn visitors into customers.' }, right: { title: 'CRM & Automation', text: 'Follow-ups that happen on their own.' } }),
  divider: () => B('divider', { space: 16 }),
  spacer: () => B('spacer', { height: 24 }),
  social: () => B('social', { website: 'https://tavoryn.com', instagram: '', linkedin: '', whatsapp: '', align: 'center' }),
  footer: () => B('footer', { text: FOOTER_TEXT, unsubscribe: true }),
};
export const BLOCK_LABELS: Record<string, string> = { logo: 'Logo', heading: 'Heading', text: 'Text', button: 'Button', image: 'Image', columns: 'Two columns', divider: 'Divider', spacer: 'Spacer', social: 'Social links', footer: 'Footer' };

export const baseDesign = (blocks: EmailBlock[]): EmailDesign => ({ bg: '#f3efe8', content_bg: '#ffffff', width: 600, font: 'modern', text: '#1b1712', accent: '#ec7a22', blocks });

export const STARTERS: { name: string; category: string; subject: string; preheader: string; design: () => EmailDesign }[] = [
  {
    name: 'Thanks for your enquiry', category: 'Leads', subject: 'Thanks for reaching out, {{contact.first_name|there}}', preheader: "Here's what happens next.",
    design: () => baseDesign([
      B('logo', { text: 'TAVORYN' }), B('heading', { text: 'Thanks for getting in touch, {{contact.first_name|there}}.', size: 28 }),
      B('text', { text: "We've received your enquiry about **{{contact.service|your project}}** and someone from the team will reply within one working day.\n\nIf you'd like to move faster, pick a time for a free 30-minute discovery call:" }),
      B('button', { label: 'Book a discovery call', href: '{{booking.link}}' }),
      B('text', { text: 'Speak soon,\n{{user.full_name}}\nTAVORYN', size: 15 }), B('divider', {}), B('footer', { text: FOOTER_TEXT, unsubscribe: true }),
    ]),
  },
  {
    name: 'Discovery call booked', category: 'Appointments', subject: "You're booked: {{appointment.date}} at {{appointment.time}}", preheader: 'Your discovery call with TAVORYN is confirmed.',
    design: () => baseDesign([
      B('logo', { text: 'TAVORYN' }), B('heading', { text: "You're booked in.", size: 30 }),
      B('text', { text: 'Hi {{contact.first_name|there}}, your discovery call is confirmed for **{{appointment.date}} at {{appointment.time}}**.\n\nWe\'ll talk through your goals, what you have today, and what a great result looks like.' }),
      B('button', { label: 'Join the meeting', href: '{{appointment.link}}' }),
      B('text', { text: 'Need to change the time? Just reply to this email.', size: 14 }), B('divider', {}), B('footer', { text: FOOTER_TEXT, unsubscribe: false }),
    ]),
  },
  {
    name: 'Proposal follow-up', category: 'Sales', subject: 'Any questions about your proposal?', preheader: 'Happy to walk you through it.',
    design: () => baseDesign([
      B('logo', { text: 'TAVORYN' }), B('heading', { text: 'Did you get a chance to look?', size: 26 }),
      B('text', { text: "Hi {{contact.first_name|there}},\n\nJust checking in on the proposal we sent for {{contact.company|your business}}. If anything is unclear, or you'd like to adjust the scope, reply here and we'll sort it." }),
      B('button', { label: 'View your proposal', href: '{{document.link}}' }),
      B('text', { text: 'Best,\n{{user.full_name}}', size: 15 }), B('footer', { text: FOOTER_TEXT, unsubscribe: true }),
    ]),
  },
  {
    name: 'Invoice reminder', category: 'Billing', subject: 'Friendly reminder: invoice for {{document.total}}', preheader: 'A quick reminder about your invoice.',
    design: () => baseDesign([
      B('logo', { text: 'TAVORYN' }), B('heading', { text: 'A quick reminder', size: 26 }),
      B('text', { text: 'Hi {{contact.first_name|there}},\n\nThis is a friendly reminder that your invoice for **{{document.total}}** is due. You can view and pay it securely here:' }),
      B('button', { label: 'View invoice', href: '{{document.link}}' }),
      B('text', { text: 'If you have already paid, thank you, and please ignore this email.', size: 14 }), B('footer', { text: FOOTER_TEXT, unsubscribe: false }),
    ]),
  },
  {
    name: 'Monthly newsletter', category: 'Marketing', subject: "What's new at TAVORYN this month", preheader: 'Ideas, results and one tip you can use today.',
    design: () => baseDesign([
      B('logo', { text: 'TAVORYN', align: 'center' }), B('image', { src: '', alt: 'Header image', width: 100, radius: 12 }),
      B('heading', { text: 'This month at TAVORYN', size: 28, align: 'center' }),
      B('text', { text: 'Hi {{contact.first_name|there}}, here are the projects we shipped and one idea to help your business grow.', align: 'center' }),
      B('columns', { left: { title: 'New website launched', text: 'A roofing company went from 2 to 11 enquiries a week.' }, right: { title: 'Tip: reply in 5 minutes', text: 'Leads contacted within 5 minutes are far more likely to convert.' } }),
      B('button', { label: 'Talk to us', href: '{{booking.link}}', align: 'center' }), B('social', { website: 'https://tavoryn.com', instagram: 'https://instagram.com/', linkedin: 'https://linkedin.com/', align: 'center' }),
      B('footer', { text: FOOTER_TEXT, unsubscribe: true }),
    ]),
  },
  { name: 'Blank', category: 'Other', subject: '', preheader: '', design: () => baseDesign([B('logo', { text: 'TAVORYN' }), B('text', {}), B('footer', { text: FOOTER_TEXT, unsubscribe: true })]) },
];
