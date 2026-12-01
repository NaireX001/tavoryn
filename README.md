# Agency website — base copy for a rebrand

This is a frozen copy of the **TAVORYN** agency website as it stood on **1 December 2026**. The live TAVORYN site continues separately on the `main` branch of this repo. This copy is the starting point for a **new brand** that will reuse this design and content, with amendments.

Owner: David Adesanya. Talk to him in plain language. He sends content at random and expects it placed correctly, with a short note of where everything went.

## What the site is

- Animated, multi-page agency website: Home, About, Services (+8 service pages), Work (+9 portfolio pages), Testimonials, Team, Blog (+posts), Contact, Privacy, Terms.
- Home has a Three.js (r128, cdnjs) 3D scroll journey: towers, branches, blocks assembling into the extruded logo, an orange dot, V-shaped door frames, and three floating cards (Website / Brand Identity / Automation) textured from `src/img/card-*.jpg`.
- Smooth scroll uses Lenis 1.1.13 (jsdelivr), with a safety net that falls back to native scrolling if a wheel/touchpad gesture doesn't move the page. Keep that safety net.
- Page transitions are a V-shaped clip-path wipe (sessionStorage `vwipe` + `.wiping` class).
- Portfolio pages have a FLIP lightbox with image + video support, filters and swipe/keyboard navigation.

## Files

| Path | What it is |
|---|---|
| `home.html` | The Home page, hand-written, with all CSS inline. Its `<style>` is also the base of the shared `site.css`. |
| `build.py` | Static site generator (Python, f-strings). Builds every other page into `out/` and copies `home.html` to `out/index.html`. |
| `src/inner.css` | Styles for inner pages (portfolio, viewer, blog, prose, team…). |
| `src/site.js` | Shared behaviour for inner pages (scroll, transitions, menu, chat, forms, portfolio engine, blog). |
| `src/img/` | All images and the AI demo video. Copied into `out/img/` on build. |
| `brand/` | Logo files: `logo.jpg` (original from the owner), `mark.svg`, `mark.json`, and `D.txt` (the traced logo path that `build.py` embeds). |
| `held/` | Images waiting for data (the reptile store site cover is waiting for its URL). |

Build: `python3 build.py` → everything lands in `out/` (ready to host as a static site; `.nojekyll` included for GitHub Pages).

## Where the brand lives (what a rebrand touches)

- **Name:** "TAVORYN" appears ~48 times across `home.html`, `build.py` and `src/site.js`. Always written in capitals.
- **Tagline:** "We Build Digital Possibilities."
- **Colours:** CSS tokens on `:root` in `home.html`: `--ink #0f0e0d`, `--gold #ec7a22` (orange), `--gold-lo #d4561a`, `--gold-deep #a3400f`, `--gold-hi #f6f0e6` (ivory), `--ivory #f7f3eb`, `--paper #fdfbf6`. The 3D scene also has its own colours inside the Three.js code in `home.html`.
- **Logo:** the `<symbol id="vmark">` and `<symbol id="vink">` SVGs in `home.html` and the path in `brand/D.txt` (used by `build.py`). The favicon is built from the same path. The 3D extruded logo in the hero is built from this shape too. A new logo has to be traced to a single SVG path and swapped into all of these.
- **Brand board image:** `src/img/card-brand.jpg` (shows TAVORYN's logo and palette on the Home 3D card). Regenerate for the new brand.
- **Contact and social:** Instagram (tavoryn95), Facebook page, WhatsApp/phone +1 (780) 903-7595, and the placeholder email support@domain.com. These are TAVORYN's own accounts and must be replaced or removed for the new brand.
- **Location line:** "Canada · Working with businesses across Canada and beyond."
- **Team photos:** `src/img/team-founder.jpg` (Founder & Creative Director) and `src/img/team-cofounder.jpg` (Co-Founder & Business Development Lead). Check with the owner whether they stay.

## Content status at the time of copying

- **Real:** portfolio pages for Websites, E-commerce, Social Media and AI & Automation (including a demo video); two real blog posts ("Why your competitors show up on Google and you don't" and "Why your website gets visitors but no bookings").
- **Still placeholder:** portfolio pages for Branding, SEO, Video, CRM and Customer Support; 6 sample blog posts; testimonials (9 written + 2 videos exist but weren't added yet); 6 specialist team cards; founders' names; LinkedIn/YouTube links; legal details.
- **Contact form and newsletter don't send anywhere yet** (preview only).

## Owner's standing preferences

- Designer-level layouts and smooth animations on every page. Don't strip animation.
- Every nav item opens its own page. Don't remove things from Home without being asked.
- Use the owner's own wording for copy. Don't copy other sites' text or shapes (the original reference was dennypratama.com; nothing may resemble it).
- Testimonial deck on Home: click left/right halves to shuffle; **no visible arrows or icons**.
- No "Show Claude's additions" button.
- Portfolio covers of client websites: dark laptop on a stone slab in a black void, the site's sections cycling on screen, 4:5.
- When placing real client work, check links against images so previews match. Blur private people's names/emails in screenshots. Never publish files that contain API keys.
- After each change: rebuild, check it renders (desktop + phone width, no horizontal overflow), then publish and report briefly what changed.

## Hosting

The TAVORYN site is on GitHub Pages from `main`. For the new brand, create a **new repo** (or a new branch with its own Pages site), build from this copy, and host it there. Do not push the new brand onto `main` of this repo — that would replace the live TAVORYN site.
