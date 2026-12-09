// TAVORYN CRM · write an email template with Claude. Needs the ANTHROPIC_API_KEY secret.
import { json, fail, CORS, caller, env } from './_shared/core';
const BLOCKS = `Allowed block types and their props:
logo {text, align}; heading {text, size 22-34, align}; text {text (use \\n for new lines, **bold**, [label](url)), size 15-17, align};
button {label, href, align}; divider {}; spacer {height}; columns {left:{title,text}, right:{title,text}};
footer {text, unsubscribe:true|false}`;
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const me = await caller(req); if (!me) return fail('Not signed in', 401);
  if (!env('ANTHROPIC_API_KEY')) return fail('ANTHROPIC_API_KEY is not set in Supabase secrets');
  const { brief, tone, merge_tags = [], brand = {} } = await req.json().catch(() => ({}));
  if (!brief) return fail('Describe the email');
  const system = `You write marketing and client emails for ${brand.name || 'TAVORYN'}, a digital agency (websites & SEO, mobile & web apps, CRM systems, AI & automation, social media). Write in British English, ${tone || 'warm and professional'}, short paragraphs, one clear call to action. Personalise with merge fields in double braces, using only: ${merge_tags.join(', ')}. Add a fallback like {{contact.first_name|there}} for names.
Return ONLY a JSON object: {"subject": string, "preheader": string, "blocks": [{"type": string, "props": object}]}. Start with a logo block (text "${brand.name || 'TAVORYN'}") and end with a footer block. ${BLOCKS}`;
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': env('ANTHROPIC_API_KEY'), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env('ANTHROPIC_MODEL') || 'claude-sonnet-5-5', max_tokens: 2000, system, messages: [{ role: 'user', content: brief }] }) });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) return fail(out?.error?.message || `Claude API error ${r.status}`);
  const text = (out.content || []).map((c: any) => c.text || '').join('');
  const m = text.match(/\{[\s\S]*\}/); if (!m) return fail('The AI reply was not in the expected format. Try again.');
  try { const j = JSON.parse(m[0]); return json({ subject: j.subject, preheader: j.preheader, blocks: (j.blocks || []).filter((b: any) => ['logo', 'heading', 'text', 'button', 'divider', 'spacer', 'columns', 'footer', 'image', 'social'].includes(b.type)) }); }
  catch { return fail('The AI reply could not be read. Try again.'); }
});
declare const Deno: any;
