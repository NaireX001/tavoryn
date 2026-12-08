# TAVORYN CRM

TAVORYN's own CRM for managing every lead through to a converted client. Internal use only: team accounts are created by an admin, and there is no public sign-up.

**Built so far:** contacts, multiple editable pipelines, tasks, team logins with roles, a dashboard, conversations (inbox), calendars with public booking pages, an email template builder (blocks, merge fields, upload-and-slice your own design, AI writing), automations (triggers, waits, wait-for-reply, if/else, tags, tasks, team alerts, pipeline moves), and proposals and invoices with a client view for accepting and paying.

**Switched on in the Supabase step:** real email sending (Resend), the server-side automation runner, public booking and document pages for logged-out visitors, AI email writing (Claude API), and card payments (Stripe). In demo mode all of these work in the browser with sample data; emails are logged rather than sent.

## Stack

- React 19 and TypeScript, bundled with esbuild into a static site (no server to run)
- Supabase: Postgres database, logins, row-level security, realtime updates and Edge Functions
- Hosted at `app.tavoryn.com` (Vercel, Netlify or Cloudflare Pages all work)

Until `config.js` has Supabase keys, the app runs in **demo mode** with sample data saved only in the browser.

## Run it locally

```bash
npm install
npm run build        # outputs dist/
npx serve dist       # open http://localhost:3000
```

## Go live with Supabase

1. Create a project at supabase.com (choose the London region).
2. Open **SQL Editor**, paste all of `supabase/schema.sql` and press **Run**. This creates the tables, the security rules and the starter pipelines.
3. Under **Authentication → Users**, click **Add user** and create your own login.
4. Back in the SQL Editor, make yourself the admin (change the email):
   ```sql
   insert into public.profiles (id, email, full_name, role, title)
   select id, email, 'Your Name', 'admin', 'Founder & Creative Director'
   from auth.users where email = 'you@tavoryn.com';
   ```
5. Copy `config.example.js` to `config.js` and fill in the **Project URL** and the **anon public** key from **Project Settings → API**. Never put the `service_role` key in this file.
6. Deploy the two Edge Functions with the Supabase CLI:
   ```bash
   supabase functions deploy invite-user
   supabase functions deploy lead-intake --no-verify-jwt
   supabase secrets set ALLOWED_ORIGINS=https://tavoryn.com,https://www.tavoryn.com
   ```
7. Under **Authentication → URL Configuration**, set the Site URL to `https://app.tavoryn.com`.

## Website leads

The website's Start a Project form posts JSON to:

```
POST https://<project>.supabase.co/functions/v1/lead-intake
{ "name": "...", "email": "...", "phone": "...", "company": "...", "service": "Websites & SEO", "message": "...", "budget": "...", "source": "Website form" }
```

This creates or updates the contact, opens an opportunity in the first stage of the intake pipeline (set in Settings → Workspace), saves the message as a note, and gives the owner a "reply" task due in one hour.

## Deploy to app.tavoryn.com

Build with `npm run build` and deploy the `dist/` folder. Then add a DNS record at your domain registrar:

```
CNAME  app  →  (the address your host gives you, e.g. cname.vercel-dns.com)
```

## Roles

| | Admin | Manager | Member |
|---|---|---|---|
| Work contacts, opportunities, tasks | ✓ | ✓ | ✓ |
| Delete records | ✓ | ✓ | |
| Edit pipelines, stages, custom fields | ✓ | ✓ | |
| Team, roles, workspace settings | ✓ | | |

These rules are enforced by the database (row-level security), not only hidden in the interface.
