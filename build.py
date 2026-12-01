#!/usr/bin/env python3
"""Generates the TAVORYN inner pages + shared assets into out/ (home.html is copied to out/index.html)."""
import json, os, re, urllib.parse, html as H

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'out')
os.makedirs(OUT, exist_ok=True)
import shutil
if os.path.isdir(os.path.join(ROOT,'src','img')):
    shutil.copytree(os.path.join(ROOT,'src','img'), os.path.join(OUT,'img'), dirs_exist_ok=True)
HOME = os.path.join(ROOT, 'home.html')

def e(s): return H.escape(s, quote=True)

# ---------- shared css: home css + inner css ----------
home = open(HOME).read()
home_css = re.search(r'<style>(.*?)</style>', home, re.S).group(1)
base = """*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0}
:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
img{max-width:100%}
[hidden]{display:none!important}
"""
inner_css = open(os.path.join(ROOT, 'src', 'inner.css')).read()
open(os.path.join(OUT, 'site.css'), 'w').write(base + home_css + inner_css)
open(os.path.join(OUT, 'site.js'), 'w').write(open(os.path.join(ROOT, 'src', 'site.js')).read())

VPATH = re.search(r'<symbol id="vmark"[^>]*><path[^>]* d="([^"]+)"', home).group(1)
FAV = 'data:image/svg+xml,' + urllib.parse.quote(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 700"><rect width="700" height="700" rx="150" fill="#121110"/><g transform="translate(20 177)"><path fill="#f7f3eb" d="{VPATH}"/><circle cx="614.2" cy="56.8" r="42.3" fill="#ec7a22"/></g></svg>')
DEFS = re.search(r'(<svg width="0" height="0".*?</svg>)\s*\n\s*<header', home, re.S).group(1)
VOUT = open(os.path.join(ROOT,'brand','D.txt')).read()

# ---------- data ----------
SVCS = [
 dict(slug='branding', hash='svc-branding', mock='brand', short='Branding & Identity', title='Branding & Visual Identity',
  h1='Make your brand <em>impossible to overlook.</em>', one='Build a brand people recognize, remember and trust.',
  body=["We create distinctive brand identities that communicate your values, connect with your audience and give your business a consistent, recognizable presence.","From brand strategy and logo design to complete visual identity systems, we help your business make a lasting impression."],
  items=["Brand strategy and positioning","Logo design and visual identity","Brand guidelines","Business stationery and marketing materials","Brand refresh and redesign"],
  who=[("New businesses","Launching soon and need a brand that looks established from day one."),("Growing companies","Your look no longer matches the business you've become."),("Teams preparing a launch","A rebrand, a new product line or a new market needs a clear identity.")],
  exp=[("A clear brand strategy","Who you serve, what makes you different and how you should sound."),("A visual system that works everywhere","A logo, colors and typography that hold up on screens, print and signage."),("Guidelines your team can follow","So everyone uses your brand the same way, every time.")],
  faq=[("Can you refresh my existing logo instead of starting over?","Yes. A brand refresh keeps what customers already recognize and modernizes the rest."),("What will I receive at the end?","Your logo and brand assets in the formats you need for print, web and social media, together with your brand guidelines.")]),
 dict(slug='websites', hash='svc-websites', mock='web', short='Websites', title='Website Design & Development',
  h1='Digital experiences designed <em>to make an impression.</em>', one='Create digital experiences that communicate value and turn visitors into customers.',
  body=["Your website should do more than look good. It should communicate your value, build trust and turn visitors into customers.","We design and develop responsive, user-friendly websites that combine thoughtful design, seamless functionality and performance."],
  items=["Business and corporate websites","E-commerce website development","Landing pages and sales funnels","Website redesign and optimization","Website maintenance and support","Mobile and tablet optimization"],
  who=[("Businesses without a site","Or with one that no longer reflects who you are."),("Online stores","That need a smoother path from browsing to buying."),("Teams running campaigns","That need focused landing pages and sales funnels.")],
  exp=[("Works on every screen","A responsive site that feels right on phones, tablets and desktops."),("Pages that lead to action","Clear structure that explains your value and guides visitors to get in touch or buy."),("Support after launch","Ongoing maintenance and updates so your site keeps performing.")],
  faq=[("Can you redesign my current website?","Yes. We can redesign and optimize your existing site or rebuild it, depending on what serves your business best."),("Will I be able to update the website myself?","We can build on a platform your team can manage and show you how to make everyday updates.")]),
 dict(slug='seo', hash='svc-seo', mock='seo', short='SEO & Growth', title='SEO & Digital Growth',
  h1='Get discovered. Get noticed. <em>Grow organically.</em>', one='Improve search visibility and connect with the right audience.',
  body=["We help businesses improve their online visibility, attract relevant audiences and build a stronger presence across search engines.","Through strategic optimization and data-driven improvements, we position your business to reach the people already searching for what you offer."],
  items=["Technical SEO","On-page and off-page SEO","Keyword research","Local SEO","Website audits","Content optimization","Search performance monitoring"],
  who=[("Hard-to-find businesses","Customers search for what you do but find your competitors."),("Local businesses","That want to show up when people nearby search."),("Sites with quiet traffic","Visitors arrive but few of them become enquiries.")],
  exp=[("A clear audit","What's holding your visibility back, in plain language."),("Keywords that match real searches","Research based on what your customers actually type."),("Visible progress","Regular monitoring so you can see how your search performance changes.")],
  faq=[("How long does SEO take to work?","SEO builds over time. Technical fixes can help quickly, while rankings for competitive searches usually take several months of steady work."),("Can you guarantee first place on Google?","No one can honestly guarantee rankings. We focus on the improvements that give your business the best chance to be found.")]),
 dict(slug='social-media', hash='svc-social', mock='social', short='Social & Advertising', title='Social Media Management & Advertising',
  h1='Turn attention into <em>meaningful business connections.</em>', one='Build an active digital presence and reach potential customers through strategic campaigns.',
  body=["Your audience is already online. We help your brand show up with purpose, communicate consistently and create campaigns that drive engagement and business opportunities.","From content planning and community management to paid advertising, we help your business build meaningful relationships with its audience."],
  items=["Social media strategy","Social media account management","Content planning and scheduling","Creative content and graphic design","Community management","Facebook and Instagram advertising","Campaign management and optimization","Performance reporting"],
  who=[("Occasional posters","You post now and then and want a consistent presence."),("Brands ready for ads","Ready to reach new customers on Facebook and Instagram."),("Busy teams","No time to manage content, comments and messages.")],
  exp=[("A strategy built on your goals","Clear direction on who to reach, where and with what message."),("Content that sounds like you","Planned and scheduled posts designed around your brand."),("Reports you can act on","Performance reporting that shows what's working and what to change.")],
  faq=[("Do you create the content or only post it?","Both. We plan, design and schedule content, and we can manage your community and ads."),("Is the advertising budget included?","Ad spend is paid to the platforms, separate from our management fee, so you stay in control of how much you invest.")]),
 dict(slug='ai-automation', hash='svc-ai', mock='ai', short='AI & Automation', title='AI & Automation Solutions',
  h1='Less repetitive work. <em>More room to grow.</em>', one='Simplify repetitive tasks and connect your business processes with intelligent technology.',
  body=["We help businesses simplify everyday operations through intelligent automation and AI-powered workflows.","From lead capture and automated follow-ups to customer communication and business process integration, we connect the tools your business needs to work smarter."],
  items=["AI-powered business workflows","Automated lead generation and follow-ups","Chatbot and conversational AI integration","Workflow automation","Third-party app integrations","Automated email and customer communication","Business process optimization"],
  who=[("Teams buried in admin","Hours lost every week to copying, chasing and following up."),("Businesses losing leads","Because replies come too late or not at all."),("Companies with disconnected tools","Apps that don't talk to each other.")],
  exp=[("A map of what to automate first","The tasks that will save the most time, in order."),("Follow-ups that happen on their own","Workflows that capture leads and reply automatically."),("Tools that work together","Chatbots and integrations connected to the apps you already use.")],
  faq=[("Do I need technical knowledge to use these automations?","No. We set everything up, test it and show your team how it works day to day."),("Will automation replace my team?","It takes repetitive work off their plate, so they have more time for customers and the work that needs a person.")]),
 dict(slug='video', hash='svc-video', mock='video', short='Video & AI Video', title='Video Editing & AI Video Production',
  h1='Stories that capture attention <em>and communicate value.</em>', one='Edit, create and generate video content that tells your brand story.',
  body=["We transform raw footage and creative ideas into polished visual content that communicates your message and keeps your audience engaged.","Whether it's short-form social content, professional business videos or AI-generated visuals, we help your brand tell better stories, faster."],
  items=["Short-form video editing","Reels, TikTok and YouTube Shorts","AI video generation","AI avatars and spokesperson videos","AI voiceovers and dubbing","Promotional and marketing videos","Corporate videos","Video ads","Motion graphics","Content repurposing"],
  who=[("Brands that need volume","A steady flow of Reels, TikToks and Shorts."),("Businesses with unused footage","Clips you never had time to edit."),("Teams without a camera crew","Videos made from a script, images or brand assets with AI.")],
  exp=[("Edits sized for every platform","Vertical, square or widescreen, ready to post."),("AI-powered production","Scripts turned into finished videos with AI visuals, avatars and voiceovers."),("More from every recording","Long videos repurposed into short clips for more reach.")],
  faq=[("Can you create videos without filming?","Yes. With AI video generation, avatars and voiceovers, we can produce videos from a script, images or your existing brand assets."),("What do you need from me to start?","Your footage or script, brand assets and a short brief about the message and the audience. We'll guide you through the rest.")]),
 dict(slug='customer-support', hash='svc-support', mock='support', short='Customer Support', title='Customer Support Solutions',
  h1='Better customer experiences. <em>Stronger relationships.</em>', one='Deliver responsive customer experiences that strengthen relationships and build loyalty.',
  body=["Every customer interaction is an opportunity to build trust. We help businesses deliver responsive, professional and consistent customer support across their communication channels.","From handling enquiries to managing customer requests, we help you create experiences that keep customers coming back."],
  items=["Email and live chat support","Customer enquiry management","Helpdesk and ticket management","Customer onboarding","Order and service support","Customer feedback management","Customer experience optimization"],
  who=[("Busy businesses","More enquiries than your team can answer."),("Online stores","Order and service questions that need quick replies."),("Teams that want consistency","The same standard across email and chat.")],
  exp=[("Faster, friendlier replies","Responsive email and live chat support for your customers."),("Nothing slips through","An organized helpdesk where every request is tracked."),("Feedback you can use","A clear view of how customers feel about your service.")],
  faq=[("Which channels can you support?","Email and live chat, plus helpdesk and ticket management across your communication channels."),("Can you follow our existing procedures?","Yes. We learn your policies, tone and processes so customers get the same experience every time.")]),
 dict(slug='crm', hash='svc-crm', mock='crm', short='CRM & Systems', title='CRM & Business Management',
  h1='Bring your customers, conversations <em>and operations together.</em>', one='Organize your customer relationships, streamline sales processes and improve business visibility.',
  body=["A growing business needs organized systems. We help businesses implement and manage CRM solutions that make it easier to organize leads, manage customer relationships and track business opportunities.","We connect your customer data, sales processes and communication workflows to create a more organized business operation."],
  items=["CRM setup and configuration","CRM customization","Sales pipeline management","Lead management","Customer database organization","CRM integrations","Automated follow-ups","CRM workflow optimization"],
  who=[("Spreadsheet-run sales","Leads tracked in sheets, inboxes and memory."),("Sales teams","That need a clear view of the pipeline."),("Scattered data","Customer details spread across several tools.")],
  exp=[("A CRM shaped around how you sell","Set up and customized for your pipeline."),("One home for customer data","Organized lead and customer records in one place."),("Automatic follow-ups","Integrations and workflows that keep deals moving.")],
  faq=[("Which CRM should I use?","It depends on your size, budget and tools. We'll recommend an option that fits, or work with the CRM you already have."),("Can you move our existing data into the CRM?","Yes. Organizing your customer database and connecting it to your other tools is part of the setup.")]),
]
for i, s in enumerate(SVCS):
    s['n'] = f'{i+1:02d}'; s['file'] = f"service-{s['slug']}.html"

GEN_FAQ = [
 ("Do you work with businesses outside Canada?","Yes. We're based in Canada and work with businesses across Canada and beyond, online and across time zones."),
 ("Can I hire you for just one service?","Yes. Our services work on their own or as part of a larger digital growth plan, so you can start with what you need most and add more later."),
 ("How much does a project cost?","Every project is priced to its scope. We work with budgets from under $500 to $5,000 and above, and you'll receive a clear quote before any work starts."),
 ("How long will my project take?","It depends on what we're building. A landing page moves faster than a full brand and website. You'll get a timeline together with your quote."),
 ("Who owns the finished work?","You do. Once the project is complete and paid for, your brand files, website and content belong to your business."),
 ("Do you offer support after launch?","Yes. After launch we test, refine and optimize, and we offer ongoing website maintenance and support so your business keeps moving forward."),
]
STEPS = [("Discover","We start by understanding your business, your audience, your challenges and what success looks like."),
 ("Strategize","We develop a clear direction, identify opportunities and map out the right solution for your goals."),
 ("Create & Build","Our team brings the strategy to life through thoughtful design, development and technical implementation."),
 ("Launch & Optimize","We test, refine and deliver your solution, then help you improve and grow as your business evolves.")]
FORM_SVC = ["Branding & Visual Identity","Website Design & Development","SEO","Social Media Management","Advertising","AI & Automation","Video Editing & AI Video","Customer Support","CRM Solutions","Multiple Services","Not Sure Yet"]
BUDGET = ["Under $500","$500–$1,000","$1,000–$3,000","$3,000–$5,000","$5,000+","Let's Discuss"]
WHEN = ["Immediately","Within 2–4 weeks","Within 1–3 months","Still exploring"]

NAV = [("about.html","About"),("services.html","Services"),("work.html","Work"),("testimonials.html","Testimonials"),("team.html","Team"),("blog.html","Blog"),("contact.html","Contact")]
AR = '<span class="ar" aria-hidden="true">→</span>'

# ---------- shell pieces ----------
def header(active):
    links = ''.join(f'<a href="{h}"' + (' aria-current="page"' if h == active else '') + f'>{t}</a>' for h, t in NAV)
    return f'''<header class="top">
  <a class="brand" href="index.html" aria-label="TAVORYN home"><svg viewBox="0 0 660 346" aria-hidden="true"><use href="#vmark"/></svg>TAVORYN</a>
  <nav class="nav" aria-label="Main">{links}</nav>
  <div class="row-btns">
    <a class="btn btn-gold magnet" href="contact.html">Start a Project {AR}</a>
    <button class="menu-btn" id="menuBtn" aria-expanded="false" aria-controls="menu">Menu</button>
  </div>
</header>'''

def menu(active):
    links = ''.join(f'<a class="big" href="{h}"' + (' aria-current="page"' if h == active else '') + f'>{t}</a>' for h, t in [("index.html","Home")] + NAV)
    return f'''<nav class="menu" id="menu" aria-label="Menu" aria-hidden="true">
  <button class="icon-btn menu-x" type="button" id="menuX">Close ✕</button>
  <div>{links}</div>
  <div><a class="btn btn-gold" href="contact.html">Start a Project {AR}</a></div>
</nav>'''

FOOT_SVC = ''.join(f'<li><a href="{s["file"]}">{e(n)}</a></li>' for s, n in zip(SVCS, ["Branding","Web Design & Development","SEO","Social Media & Advertising","AI & Automation","Video & AI Video","Customer Support","CRM Solutions"]))
FOOTER = f'''<footer data-tone="dark" id="footer">
  <div class="wrap">
    <p class="ft-tag" id="ftTag">We Build Digital <em>Possibilities.</em></p>
    <div class="ft-grid">
      <div class="ft-brand">
        <a class="brand" href="index.html" style="color:var(--gold-hi)"><svg viewBox="0 0 660 346" aria-hidden="true"><use href="#vmark"/></svg>TAVORYN</a>
        <p>We build brands, digital experiences and smarter business systems that help businesses move forward.</p>
        <p>Canada · Working with businesses across Canada and beyond.</p>
        <p><a href="tel:+17809037595" style="color:var(--gold-hi);text-decoration:none">+1 (780) 903-7595</a><br><a href="mailto:support@domain.com" style="color:var(--gold-hi);text-decoration:none">support@domain.com</a></p>
      </div>
      <div><h4>Quick links</h4><ul>
        <li><a href="index.html">Home</a></li><li><a href="about.html">About Us</a></li><li><a href="services.html">Our Services</a></li><li><a href="work.html">Our Work</a></li>
        <li><a href="testimonials.html">Testimonials</a></li><li><a href="team.html">Our Team</a></li><li><a href="blog.html">Blog</a></li><li><a href="contact.html">Contact</a></li></ul></div>
      <div><h4>Our services</h4><ul>{FOOT_SVC}</ul></div>
      <div><h4>Connect with us</h4><ul>
        <li><a href="#" data-soon="The LinkedIn link">LinkedIn</a></li><li><a href="https://www.instagram.com/tavoryn95/" target="_blank" rel="noopener">Instagram</a></li><li><a href="https://www.facebook.com/profile.php?id=61596569376422" target="_blank" rel="noopener">Facebook</a></li><li><a href="#" data-soon="The YouTube link">YouTube</a></li></ul></div>
    </div>
  </div>
  <div class="wrap ft-bot"><span>© 2026 TAVORYN. All Rights Reserved.</span><span><a href="privacy.html">Privacy Policy</a> · <a href="terms.html">Terms &amp; Conditions</a></span></div>
</footer>'''

WIDGETS = f'''<div class="wipe" id="wipe" aria-hidden="true"><svg viewBox="0 0 660 346"><use href="#vink"/></svg></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<button class="chat-fab" id="chatFab" type="button" aria-label="Chat with TAVORYN" aria-expanded="false" data-added>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/></svg>
</button>
<div class="chat-panel" id="chatPanel" role="dialog" aria-label="Talk to our team">
  <b>Talk to our team</b>
  <p>Pick the way that suits you. We usually reply within one business day.</p>
  <a class="btn btn-gold" href="https://wa.me/17809037595?text=Hi%20TAVORYN%2C%20I%27d%20like%20to%20talk%20about%20a%20project." target="_blank" rel="noopener">Chat on WhatsApp {AR}</a>
  <a class="btn btn-line" href="contact.html">Send a project enquiry {AR}</a>
</div>
<div class="peek" id="peek" aria-hidden="true"><img id="peekImg" alt=""><span class="ph">Placeholder preview</span></div>
<div class="cursor-ring" id="cRing" hidden></div><div class="cursor-dot" id="cDot" hidden></div>'''

def page(file, title, desc, body, active=None):
    doc = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="website">
<script>try{{if(sessionStorage.getItem('vwipe'))document.documentElement.classList.add('wiping')}}catch(e){{}}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&family=Gelasio:ital,wght@0,400;1,400;1,500&family=Open+Sans:wght@400;500;600&family=Montserrat:wght@500;600&family=Raleway:wght@200;300&family=Playfair+Display:ital,wght@1,500&display=swap">
<link rel="stylesheet" href="site.css">
<link rel="icon" href="{FAV}">
</head>
<body>
{DEFS}
{header(active)}
<main>
{body}
</main>
{FOOTER}
{menu(active)}
{WIDGETS}
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js"></script>
<script src="site.js"></script>
</body>
</html>
'''
    open(os.path.join(OUT, file), 'w').write(doc)

# ---------- components ----------
def hero(crumbs, eyebrow, h1, paras, btns, extra='', cls='', cx='0.72', hcls=''):
    cr = ' <span>/</span> '.join((f'<a href="{h}">{e(t)}</a>' if h else f'<span>{e(t)}</span>') for h, t in crumbs)
    ps = ''.join(f'<p class="body">{p}</p>' for p in paras)
    return f'''<section class="ph tone-dark {cls}" data-tone="dark">
  <canvas class="vfield" data-cx="{cx}" aria-hidden="true"></canvas>
  {extra}
  <div class="wrap ph-in">
    <nav class="crumbs" aria-label="Breadcrumb">{cr}</nav>
    <p class="eyebrow">{e(eyebrow)}</p>
    <h1 class="ph-h {hcls}">{h1}</h1>
    <div class="ph-foot"><div class="stack">{ps}</div><div class="row-btns">{btns}</div></div>
  </div>
  <div class="ph-scroll" aria-hidden="true">Scroll<i></i></div>
</section>'''

def faq(items, tone='light', title='Questions, <em>answered.</em>', lede='The things businesses usually ask before starting a project with us.', idp='q'):
    qs = ''.join(f'<div class="qa"><button type="button" aria-expanded="{"true" if i==0 else "false"}" aria-controls="{idp}a{i}" id="{idp}b{i}"><span>{e(q)}</span><span class="pm" aria-hidden="true"></span></button><div class="ans" id="{idp}a{i}" role="region" aria-labelledby="{idp}b{i}"><div><p>{e(a)}</p></div></div></div>' for i, (q, a) in enumerate(items))
    return f'''<section class="band tone-{tone}" data-tone="{tone}" data-added>
  <div class="wrap faq-grid">
    <div class="stack rv"><p class="eyebrow" style="margin:0">Good to know</p><h2 class="h2">{title}</h2><p class="body">{lede}</p></div>
    <div class="faq-list rv">{qs}</div>
  </div>
</section>'''

def steps(tone='dark', head=True):
    st = ''.join(f'<div class="st"><span class="n">{i+1:02d}</span><h3>{e(t)}</h3><p>{e(d)}</p></div>' for i, (t, d) in enumerate(STEPS))
    hd = f'''<div class="sec-head rv"><div><p class="eyebrow">How we work</p><h2 class="h2">Good work doesn't happen by accident. <em>It happens by design.</em></h2></div>
      <div class="stack"><p class="body">We believe the best digital solutions come from understanding the problem before creating the solution.</p><p class="body">Our process combines strategic thinking, creative exploration and purposeful execution.</p></div></div>''' if head else ''
    return f'''<section class="band tone-{tone}" data-tone="{tone}"><div class="wrap">{hd}<div class="steps4"><i class="fill"></i>{st}</div></div></section>'''

def goldband(eyebrow, h2, p, btn_text, href, added=False):
    return f'''<section class="band goldband" data-tone="light"{' data-added' if added else ''}>
  <svg class="gv" viewBox="0 0 660 346" aria-hidden="true"><path d="{VOUT}"/></svg>
  <div class="wrap">
    <div class="stack"><p class="eyebrow" style="margin:0">{e(eyebrow)}</p><h2>{h2}</h2></div>
    <div class="stack"><p>{p}</p><div><a class="btn btn-ink magnet" href="{href}">{e(btn_text)} {AR}</a></div></div>
  </div>
</section>'''

def mq(words, alt=False):
    return f'<div class="mq{" alt" if alt else ""}">' + ''.join(f'<span>{e(w)}</span>' for w in words) + '</div>'

def opts(name, typ, lst):
    return ''.join(f'<label class="opt"><input type="{typ}" name="{name}" value="{e(v)}" id="{name}-{i}"><span>{e(v)}</span></label>' for i, v in enumerate(lst))

# =====================================================================
# ABOUT
# =====================================================================
beliefs = ["A great website should work as hard as it looks.","A strong brand should communicate more than a logo.","Marketing should connect with the right people.","Business systems should make everyday operations easier."]
VALUES = [("Creativity with purpose","We believe creativity should solve problems, communicate ideas and create meaningful experiences."),
 ("Excellence in execution","We pay attention to the details and take pride in delivering work that meets a high standard."),
 ("Innovation that matters","We embrace emerging technologies and use them to create practical solutions for real business challenges."),
 ("Partnership and transparency","We believe great outcomes come from clear communication, collaboration and mutual trust."),
 ("Continuous improvement","We stay curious, keep learning and continuously look for better ways to deliver value.")]
DIFF = [("Everything under one roof","Brand, website, marketing and business systems from one team, so nothing gets lost between providers."),
 ("Creativity with a business purpose","Every design decision is made to win customers or save time, not only to look good."),
 ("Technology you can actually use","We build systems your team understands and can run day to day."),
 ("Clear communication","You'll always know what we're working on, what comes next and why.")]
about = hero([("index.html","Home"),(None,"About")], "Get to know us",
  "We believe better businesses are built through better <em>digital experiences.</em>",
  ["TAVORYN is a creative and technology-driven agency helping businesses navigate the digital world with confidence.",
   "We bring branding, design, technology, marketing and business automation together to help organizations build stronger foundations and unlock new opportunities."],
  f'<a class="btn btn-gold magnet" href="contact.html">Work With TAVORYN {AR}</a><a class="btn btn-line" href="services.html">Our services</a>')
about += f'''
<section class="band tone-light" data-tone="light">
  <div class="wrap split">
    <div class="stick rv"><p class="eyebrow">Our story</p><h2 class="h2">Built around one idea: <em>helping businesses move forward.</em></h2></div>
    <div>
      <p class="lightp">The digital landscape is constantly evolving. Customers expect better experiences, businesses need smarter systems and brands must find meaningful ways to stand out.</p>
      <p class="lightp">We saw an opportunity to bring the essential pieces together.</p>
      <p class="lightp">TAVORYN was established to help businesses bridge the gap between <em>creativity and technology.</em></p>
      <p class="eyebrow" style="margin-top:48px">We believe</p>
      <ul class="beliefs rv">{''.join(f'<li><span>{i+1:02d}</span>{e(b)}</li>' for i, b in enumerate(beliefs))}</ul>
      <p class="body" style="margin-top:28px">That's why we bring different digital disciplines together under one roof.</p>
      <p class="goal">Our goal is simple: help businesses build, connect, grow and operate better.</p>
    </div>
  </div>
  <div class="wrap" style="margin-top:clamp(56px,8vw,110px)"><div class="giant-row" aria-label="Build, connect, grow, operate"><span>Build.</span><span>Connect.</span><span>Grow.</span><span>Operate.</span></div></div>
</section>
<section class="band tone-dark" data-tone="dark">
  <div class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Mission &amp; vision</p><h2 class="h2">Why we exist and <em>where we're going.</em></h2></div></div>
    <div class="mv">
      <article class="mv-card rv tilt"><svg viewBox="0 0 660 346" aria-hidden="true"><use href="#vmark"/></svg><span class="lab">Our mission</span><p>To empower businesses with creative, strategic and technology-driven solutions that strengthen their digital presence, improve operations and support sustainable growth.</p></article>
      <article class="mv-card rv tilt"><svg viewBox="0 0 660 346" aria-hidden="true"><use href="#vmark"/></svg><span class="lab">Our vision</span><p>To become a trusted global digital solutions partner, recognized for transforming ideas into meaningful digital experiences and helping businesses thrive in an increasingly connected world.</p></article>
    </div>
  </div>
</section>
<section class="band tone-light" data-tone="light">
  <div class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Our values</p><h2 class="h2">What guides <em>every project.</em></h2></div><p class="body">Five principles behind how we think, build and work with our clients.</p></div>
    <div class="vals rv">{''.join(f'<article class="val{" on" if i==0 else ""}" tabindex="0"><span class="vn">{i+1:02d}</span><div><h3>{e(t)}</h3><p>{e(d)}</p></div></article>' for i, (t, d) in enumerate(VALUES))}</div>
  </div>
</section>
<section class="band tone-dark" data-tone="dark" data-added>
  <div class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Why TAVORYN</p><h2 class="h2">What makes working with us <em>different.</em></h2></div><p class="body">The reasons businesses choose one connected partner instead of several separate providers.</p></div>
    <div class="cards4">{''.join(f'<article class="card rv tilt"><span class="ci">{i+1:02d}</span><h3>{e(t)}</h3><p>{e(d)}</p></article>' for i, (t, d) in enumerate(DIFF))}</div>
  </div>
</section>
<section class="tone-dark plat" data-tone="dark" aria-label="Our services">
  <p class="lab">Eight services, one team</p>
  {mq([s['title'] for s in SVCS])}
</section>
''' + goldband("Work with TAVORYN", "Your next stage of growth starts with <em>the right partner.</em>", "Let's discuss what you're building and how we can help.", "Work With TAVORYN", "contact.html")
page('about.html', 'About TAVORYN', 'TAVORYN is a creative and technology-driven agency helping businesses build, connect, grow and operate better.', about, 'about.html')

# =====================================================================
# SERVICES
# =====================================================================
orbit = '<div class="orbit" aria-hidden="true"><div class="orbit-ring">' + ''.join(f'<span style="--a:{i*45}deg">{e(s["short"])}</span>' for i, s in enumerate(SVCS)) + '</div><svg class="orbit-v" viewBox="0 0 660 346"><use href="#vmark"/></svg></div>'
svc = hero([("index.html","Home"),(None,"Services")], "Our expertise",
  "Creative solutions. Intelligent technology. <em>One connected approach.</em>",
  ["We bring together the creative, technical and operational capabilities businesses need to compete in a digital-first world.",
   "Explore our services and discover how we can help your business move forward."],
  f'<a class="btn btn-gold magnet" href="contact.html">Start a Project {AR}</a><a class="btn btn-line" href="#approach">See how it connects</a>', extra=orbit, cx='0.5', hcls='mid')
eco_items = json.dumps([[s['short'], s['file']] for s in SVCS])
WAYS = [("Single service","Start with one thing","Begin with what you need most, from a new logo to a landing page or an automation.",["One clear scope","Fixed quote before work starts","Add more services anytime"],False),
 ("Connected project","Several services, one plan","Combine services, such as a brand, website and launch campaign, delivered by one team on one timeline.",["Shared strategy across services","One point of contact","Consistent brand everywhere"],True),
 ("Ongoing partnership","Support as you grow","Monthly help with marketing, maintenance, automation or customer support, adjusted as your business changes.",["Regular check-ins and reports","Priority support","Flexible monthly scope"],False)]
svc += f'''
<section class="band tone-light" data-tone="light">
  <div class="wrap">
    <p class="eyebrow">What we offer</p>
    <p class="scrub" style="max-width:24ch">Whether you need a complete brand identity, a high-performing website, a stronger marketing strategy or automated business workflows, our team brings the right expertise together to deliver <em>a connected solution.</em></p>
    <p class="body rv" style="margin-top:32px">Our services are designed to work independently or as part of a larger digital growth strategy.</p>
    <div class="svc-rows" style="margin-top:clamp(48px,7vw,90px)">{''.join(f'<a class="svc-row" href="{s["file"]}" data-peek="{s["mock"]}"><span class="ix">{s["n"]}</span><span class="nm">{e(s["title"])}</span><p class="ds">{e(s["one"])}</p><span class="go" aria-hidden="true">→</span></a>' for s in SVCS)}</div>
  </div>
</section>
<section class="band tone-dark" id="approach" data-tone="dark">
  <div class="wrap eco-wrap">
    <div class="stack rv">
      <p class="eyebrow" style="margin:0">Our integrated approach</p>
      <h2 class="h2">More than individual services. <em>A connected digital ecosystem.</em></h2>
      <p class="body">Your brand, website, marketing, customer experience and business operations all influence one another.</p>
      <p class="body">That's why we look beyond individual tasks and consider how every solution contributes to your wider business goals.</p>
      <p class="body">From creating your brand identity to building your website, attracting visitors and automating customer communication, we help connect the pieces.</p>
      <div><a class="btn btn-gold magnet" href="contact.html">Let's Discuss Your Business Needs {AR}</a></div>
    </div>
    <div class="eco" id="eco" data-items='{e(eco_items)}'><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg><div class="eco-core"><svg viewBox="0 0 660 346" aria-hidden="true"><use href="#vmark"/></svg></div></div>
  </div>
</section>
<section class="band tone-light" data-tone="light" data-added>
  <div class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Ways to work with us</p><h2 class="h2">Start small or <em>go all in.</em></h2></div><p class="body">Three ways to begin, depending on where your business is today.</p></div>
    <div class="ways">{''.join(f'<article class="way rv{" feat" if f else ""}"><span class="wl">{e(l)}</span><h3>{e(t)}</h3><p>{e(d)}</p><ul>{"".join(f"<li>{e(x)}</li>" for x in xs)}</ul><div><a class="btn {"btn-gold" if f else "btn-line"}" href="contact.html">Talk to us {AR}</a></div></article>' for l, t, d, xs, f in WAYS)}</div>
  </div>
</section>
{steps('dark')}
{faq(GEN_FAQ)}
''' + goldband("Start a project", "Have an idea? <em>Let's make it happen.</em>", "Whether you're building something new, improving what already exists or looking for smarter ways to run your business, we're ready to help.", "Start a Project", "contact.html")
page('services.html', 'Services · TAVORYN', 'Branding, websites, SEO, social media, AI & automation, video, customer support and CRM, delivered as one connected approach.', svc, 'services.html')

TALK={'branding':'your brand','websites':'your website','seo':'SEO','social-media':'social media','ai-automation':'automation','video':'video','customer-support':'customer support','crm':'your CRM'}
# =====================================================================
# SERVICE PAGES
# =====================================================================
for i, s in enumerate(SVCS):
    rel = [SVCS[(i+k) % len(SVCS)] for k in (1, 2, 3)]
    body = hero([("index.html","Home"),("services.html","Services"),(None,s['short'])], f"Service {s['n']} · {s['title']}", s['h1'], [s['body'][0]],
      f'<a class="btn btn-gold magnet" href="contact.html#{s["hash"]}">Start Your Project {AR}</a><a class="btn btn-line" href="services.html">All services</a>',
      extra=f'<span class="ph-num" aria-hidden="true">{s["n"]}</span>')
    body += f'''
<section class="band tone-light" data-tone="light">
  <div class="wrap split">
    <div class="stick rv"><p class="eyebrow">Overview</p><h2 class="h2">{e(s['title'])}</h2><div style="margin-top:28px"><a class="btn btn-ink magnet" href="contact.html#{s['hash']}">Start Your Project {AR}</a></div></div>
    <div>{''.join(f'<p class="lightp">{e(p)}</p>' for p in s['body'])}<p class="lightp"><em>{e(s['one'])}</em></p></div>
  </div>
</section>
<section class="band tone-dark" data-tone="dark">
  <div class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Services include</p><h2 class="h2">What's <em>included.</em></h2></div><p class="body">Choose what you need. Each part can be delivered on its own or as one complete package.</p></div>
    <div class="inc-grid">{''.join(f'<div class="inc rv"><span class="k">{k+1:02d}</span><b>{e(it)}</b></div>' for k, it in enumerate(s['items']))}</div>
  </div>
</section>
<section class="band tone-light" data-tone="light" data-added>
  <div class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Who it's for</p><h2 class="h2">Built for businesses <em>like yours.</em></h2></div></div>
    <div class="cards3">{''.join(f'<article class="card rv tilt"><span class="ci">{k+1:02d}</span><h3>{e(t)}</h3><p>{e(d)}</p></article>' for k, (t, d) in enumerate(s['who']))}</div>
  </div>
</section>
<section class="band tone-dark" data-tone="dark" data-added>
  <div class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">What you can expect</p><h2 class="h2">What you walk away <em>with.</em></h2></div></div>
    <div class="cards3">{''.join(f'<article class="card rv tilt"><span class="ci">◆</span><h3>{e(t)}</h3><p>{e(d)}</p></article>' for t, d in s['exp'])}</div>
  </div>
</section>
{faq(s['faq'] + GEN_FAQ[2:4], title=f"{e(s['short'])}, <em>answered.</em>", lede=f"Common questions about our {e(s['title'].lower())} work.")}
{steps('dark')}
<section class="band tone-light" data-tone="light">
  <div class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Related services</p><h2 class="h2">Works even better <em>together.</em></h2></div><p class="body">Our services are designed to work independently or as part of a larger digital growth strategy.</p></div>
    <div class="rel">{''.join(f'<a class="rv" href="{r["file"]}"><span class="k">{r["n"]}<span aria-hidden="true">→</span></span><div style="display:grid;gap:8px"><b>{e(r["title"])}</b><span class="t">{e(r["one"])}</span></div></a>' for r in rel)}</div>
  </div>
</section>
''' + goldband("Start your project", f"Ready to talk about <em>{e(TALK[s['slug']])}?</em>", "Tell us a little about your business and what you need. We'll explore how we can help.", "Start Your Project", f"contact.html#{s['hash']}")
    page(s['file'], f"{s['title']} · TAVORYN", s['body'][0], body, 'services.html')

# =====================================================================
# WORK
# =====================================================================
FILTERS = [("All Work","all"),("Branding","branding"),("Web Design","web-design"),("Web Development","web-development"),("E-commerce","ecommerce"),("SEO","seo"),("Social Media","social"),("Advertising","advertising"),("AI & Automation","ai"),("Video & AI Video","video"),("CRM & Integrations","crm")]
COVER = {'web':'web-jewelry-appraiser','shop':'web-peach-lily','social':'social-bonos-menu','ai':'ai-thread-generator'}
CARD_TXT = {'web':'Live client websites, from Your Jewelry Appraiser to Social Story and Keaton Mills.','shop':'Online stores for Peach & Lily, Moral Skincare and Crumbl.','social':'Social content and campaigns for Bono\'s Caribbean.','ai':'AI agents and automations built in n8n and Make: chatbots, call and SMS booking, email sorting and cold outreach.'}
def card_media(m):
    if m in COVER: return f'<div class="im"><img src="img/{COVER[m]}.jpg" alt="" loading="lazy"></div>'
    return f'<div class="im"><img data-mock="{m}" alt=""><span class="ph-tag">Placeholder</span></div>'
PF_OF = {'brand':'branding','web':'websites','shop':'ecommerce','seo':'seo','social':'social','ai':'ai','video':'video','crm':'crm','support':'support'}
PROJ = [("Brand identity","Branding","branding","brand"),("Business website","Web Design · Development","web-design web-development","web"),("Online store","E-commerce","ecommerce web-development","shop"),
 ("Local search growth","SEO","seo","seo"),("Social & ad campaign","Social Media · Advertising","social advertising","social"),("Lead follow-up automation","AI & Automation · CRM","ai crm","ai"),
 ("Video & AI video","Video & AI Video","video","video"),("Sales pipeline setup","CRM & Integrations","crm","crm"),("Customer helpdesk","Customer Support","crm","support")]
work = hero([("index.html","Home"),(None,"Our Work")], "Selected projects", "Good ideas deserve <em>great execution.</em>",
  ["Explore the brands, digital experiences and business solutions we've helped bring to life.",
   "Every project starts with a challenge, an idea or an opportunity. Our work reflects how we turn those starting points into purposeful digital solutions."],
  f'<a class="btn btn-gold magnet" href="contact.html">Have a Project in Mind? Let\'s Talk. {AR}</a>')
work += f'''
<section class="band tone-light" data-tone="light">
  <div class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Portfolio</p><h2 class="h2">A closer look at <em>what we create.</em></h2></div><p class="body">From brand identities and business websites to digital campaigns and intelligent business systems, explore a growing collection of our creative and technical work.</p></div>
    <div class="chips" id="chips" role="group" aria-label="Filter projects">{''.join(f'<button class="chip" type="button" data-k="{k}" aria-pressed="{"true" if k=="all" else "false"}">{e(n)}</button>' for n, k in FILTERS)}</div>
    <div class="pgrid" id="pgrid" style="margin-top:36px">{''.join(f'<a class="pcard rv" href="portfolio-{PF_OF[m]}.html" data-k="{k}">{card_media(m)}<div class="meta"><span>{e(c)}</span><span>View portfolio →</span></div><h3>{e(t)} portfolio</h3><p>{e(CARD_TXT.get(m,'Work samples, visuals and client details to be added.'))}</p></a>' for t, c, k, m in PROJ)}</div>
    <p class="body" style="margin-top:40px" data-added>Each card opens a portfolio of image and video samples from that niche. Real work replaces these placeholders as it's published.</p>
  </div>
</section>
{steps('dark')}
''' + goldband("Let's work together", "Your business could be our <em>next success story.</em>", "Have something in mind? We'd love to hear about it.", "Let's Work Together", "contact.html")
page('work.html', 'Our Work · TAVORYN', 'Brands, websites, campaigns and business systems by TAVORYN.', work, 'work.html')

# =====================================================================
# NICHE PORTFOLIOS (one per Work card)
# =====================================================================
NICHES = [
 dict(slug='branding', mock='brand', name='Branding & Identity', hash='svc-branding', h1='Brands we\'ve helped <em>bring to life.</em>', videos=4),
 dict(slug='websites', mock='web', name='Website Design & Development', hash='svc-websites', h1='Websites built to <em>turn visitors into customers.</em>', videos=4),
 dict(slug='ecommerce', mock='shop', name='E-commerce', hash='svc-websites', h1='Online stores <em>designed to sell.</em>', videos=4),
 dict(slug='seo', mock='seo', name='SEO & Digital Growth', hash='svc-seo', h1='Visibility that <em>grows over time.</em>', videos=3),
 dict(slug='social', mock='social', name='Social Media & Advertising', hash='svc-social', h1='Content and campaigns <em>people stop for.</em>', videos=5),
 dict(slug='ai', mock='ai', name='AI & Automation', hash='svc-ai', h1='Workflows that <em>run themselves.</em>', videos=4),
 dict(slug='video', mock='video', name='Video & AI Video', hash='svc-video', h1='Stories <em>in motion.</em>', videos=7),
 dict(slug='crm', mock='crm', name='CRM & Integrations', hash='svc-crm', h1='Systems that keep <em>every customer in view.</em>', videos=3),
 dict(slug='support', mock='support', name='Customer Support', hash='svc-support', h1='Support experiences <em>customers remember.</em>', videos=3),
]
SHAPES_IMG = ['4/5','16/10','1/1','3/4','16/9','4/5','1/1','16/10','3/4','4/5','16/9','1/1']
DURS = ['0:32','1:05','0:48','0:21','1:30','0:58','0:40']

REAL = {
 'websites': [
  ('web-jewelry-appraiser','4/5','Your Jewelry Appraiser','Website for a St. Petersburg, FL jewelry appraiser: heirloom-led design, services, store and Discovery Fridays booking.','https://www.yourjewelryappraiser.com/'),
  ('web-peach-lily','4/5','Peach & Lily · The Holiday Shop','Holiday gift shop on Shopify for the Korean skincare brand, with 44 products grouped by gift type and budget.','https://www.peachandlily.com/collections/holiday-shop'),
  ('web-social-story','4/5','Social Story','Website for a marketing boutique in Dubai, Riyadh and London, with an editorial black-and-white look.','https://www.social-story.co.uk/'),
  ('web-keaton-mills','16/9.6','Keaton Mills Modular','Website for a builder of modular homes, site offices and acoustic booths delivered across Australia.','https://keatonmills.com/'),
  ('web-moral','4/5','Moral Skincare','Online store for a minimal, science-backed skincare brand, with product pages built around rituals.','https://moral-skin.com/'),
  ('web-healing-majestically','4/5','Healing Majestically','Website for a consultancy that supports survivors through the healing arts, with a calm, hopeful design.','https://healingmajestically.com'),
  ('web-crumbl','4/5','Crumbl','Pages for the cookie and dessert brand, with playful pink seasonal promotions.','https://crumblcookies.com/'),
  ('web-social-story-footer','16/9.6','Social Story · Contact section','The bold "Hello, let\'s talk!" footer with partner logos and contact details.','https://www.social-story.co.uk/'),
  ('web-crumbl-banner','16/9.6','Crumbl · Seasonal banner','Gift card sale banner from the homepage carousel.','https://crumblcookies.com/'),
 ],
 'ecommerce': [
  ('web-peach-lily','4/5','Peach & Lily · The Holiday Shop','Shopify gift guide turning 44 holiday products into an easy, giftable shopping experience.','https://www.peachandlily.com/collections/holiday-shop'),
  ('web-moral','4/5','Moral Skincare','Skincare store with clean product pages, reviews and ingredient highlights.','https://moral-skin.com/'),
  ('web-crumbl','4/5','Crumbl','Online ordering and seasonal promotions for the cookie and dessert brand.','https://crumblcookies.com/'),
 ],
 'social': [
  ('social-bonos-menu','4/5','Bono\'s Caribbean · Menu post','Menu graphic for a Caribbean food truck in Richmond, VA, built around their best-selling plates.',''),
  ('social-bonos-food-truck','4/5','Bono\'s Caribbean · Opening flyer','Bold launch post announcing the food truck schedule and location.',''),
  ('social-bonos-top-pick','1/1','Bono\'s Caribbean · Top pick','Product post spotlighting the "Lil\' Bit of Everything" plate.',''),
  ('social-bonos-spicy','1/1','Bono\'s Caribbean · Spicy campaign','Playful campaign post with bold type and pattern details.',''),
  ('social-bonos-every-bite','1/1','Bono\'s Caribbean · Engagement post','Interactive post inviting followers to share their favorite memories.',''),
  ('social-bonos-spread','3/2','Bono\'s Caribbean · Food spread','Overhead food photography used across their social content.',''),
  ('social-bonos-schedule','16/9','Bono\'s Caribbean · Monthly schedule','Food truck calendar showing locations and opening hours for the month.',''),
 ],
 'ai': [
  ('ai-data-analyst-demo','16/7.5','AI Data Analyst Chatbot · Live demo','Screen recording: the agent answers sales questions in plain English by querying Google Sheets, filtering by date and status and doing the maths.','','img/ai-data-analyst-demo.mp4'),
  ('ai-thread-generator','16/7','Thread Generator Agent (Telegram)','Send a topic on Telegram and an OpenAI agent with memory writes the thread, copies a Google Drive template and fills a timestamped sheet.',''),
  ('ai-thread-splitter','16/8.5','Thread Splitter · Bulk upload','Drop a CSV into Telegram and each row becomes its own file in Google Drive, paced with waits and a confirmation message for every item.',''),
  ('ai-timestamps-sheet','16/8.5','Timestamps & Sheet Filler','Sub-workflow that merges new content with existing rows, adds posting timestamps in code and appends them to Google Sheets.',''),
  ('ai-data-analyst','16/8.7','AI Data Analyst Chatbot','Chat agent on Groq with tools to pull transactions by status, product or date range, plus a calculator for totals.',''),
  ('ai-email-autosorter','16/7.8','Email Reply & Auto-sorter (Make)','Every 15 minutes new Gmail messages are classified by AI, matched to a reply prompt in Google Sheets, drafted, formatted as HTML and sent.',''),
  ('ai-linkedin-generator','16/8.2','AI LinkedIn Connection Writer','A form takes sender and receiver profiles, OpenAI writes a friendly connection note under 300 characters and Gmail delivers it.',''),
  ('ai-sms-appointments','16/5.9','SMS Appointment Booking Agent','An AI agent replies to texts, checks calendar availability and creates the booking, remembering the conversation as it goes.',''),
  ('ai-vapi-calls','16/7','Consultation Call Automation','New leads trigger an AI voice call through Vapi; the call summary is saved to the contact in GoHighLevel, with a retry if the call fails.',''),
  ('ai-docs-from-form','16/8.7','Form to Google Docs','A form submission copies a Google Docs template and fills every {{placeholder}} with the answers, ready to send.',''),
  ('ai-apollo-emails','16/8.7','Cold Email Campaign · Engagement','Multi-step outreach sequences in Apollo: 25,000+ emails delivered and 3,700+ opens tracked. Recipient details hidden.',''),
  ('ai-apollo-enrichment','16/10.9','Cold Email Campaign · Data enrichment','Contact enrichment dashboard: 1.6K emails and 63 mobile numbers enriched, with job-change and missing-email tracking.',''),
  ('ai-n8n-hosting','16/6','Self-hosted n8n','Our client workflows run on an autoscaling n8n instance, so automations stay online around the clock.',''),
 ],
}
for ni, n in enumerate(NICHES):
    total = 12; vids = n['videos']
    vid_slots = set(round(k * total / vids) + 1 for k in range(vids))
    tiles = ''
    vcount = 0
    for t in range(total):
        isv = t in vid_slots and vcount < vids
        if isv:
            vcount += 1
            shape = '9/16' if n['slug'] in ('social', 'video') and vcount % 2 == 0 else '16/9'
            extra = f'<span class="play" aria-hidden="true"></span><span class="dur">{DURS[t % len(DURS)]}</span><i class="prog" aria-hidden="true"></i>'
            kind = 'Video'
        else:
            shape = SHAPES_IMG[t % len(SHAPES_IMG)]
            extra = '<span class="view" aria-hidden="true">View</span>'
            kind = 'Image'
        tiles += (f'<article class="pf-item" data-type="{kind.lower()}" data-ph><button class="pf-media" type="button" style="aspect-ratio:{shape}" aria-label="Open {kind.lower()} sample {t+1}">'
                  f'<img data-mock="{n["mock"]}" data-v="{t+1}" alt=""><span class="ph-tag">Placeholder</span><span class="kind">{kind}</span>{extra}</button>'
                  f'<div class="pf-cap"><b>Sample title</b><span>One or two lines about this piece of work and who it was for.</span></div></article>')
    if n['slug'] in REAL:
        tiles = ''
        vids = 0
        for t, (img, shape, title, desc, link, *vsrc) in enumerate(REAL[n['slug']]):
            lk = f' data-link="{e(link)}"' if link else ''
            if vsrc:
                vids += 1
                tiles += (f'<article class="pf-item" data-type="video" data-src="{vsrc[0]}"><button class="pf-media" type="button" style="aspect-ratio:{shape}" aria-label="Play {e(title)}">'
                          f'<img src="img/{img}.jpg" alt="{e(title)}" loading="lazy"><span class="kind">Video</span><span class="play" aria-hidden="true"></span><span class="dur">{vsrc[1] if len(vsrc)>1 else "3:23"}</span><i class="prog" aria-hidden="true"></i></button>'
                          f'<div class="pf-cap"><b>{e(title)}</b><span>{e(desc)}</span></div></article>')
                continue
            visit = f'<a class="pf-visit" href="{e(link)}" target="_blank" rel="noopener">Visit live site ↗</a>' if link else ''
            tiles += (f'<article class="pf-item" data-type="image"{lk}><button class="pf-media" type="button" style="aspect-ratio:{shape}" aria-label="Open {e(title)}">'
                      f'<img src="img/{img}.jpg" alt="{e(title)}" loading="lazy"><span class="kind">Image</span><span class="view" aria-hidden="true">View</span></button>'
                      f'<div class="pf-cap"><b>{e(title)}</b><span>{e(desc)}</span>{visit}</div></article>')
        total = len(REAL[n['slug']])
    nxt = NICHES[(ni + 1) % len(NICHES)]
    others = ''.join(f'<a href="portfolio-{o["slug"]}.html">{e(o["name"])}</a>' for o in NICHES if o is not n)
    stats = f'<div class="pf-stats"><span class="pf-stat"><b>{total}</b>Samples</span><span class="pf-stat"><b>{total-vids}</b>Images</span><span class="pf-stat"><b>{vids}</b>{'Video' if vids==1 else 'Videos'}</span></div>'
    body = hero([("index.html","Home"),("work.html","Our Work"),(None,n['name'])], f"Portfolio · {n['name']}", n['h1'],
      [f"A growing collection of our {e(n['name'].lower()) if n['slug'] not in ('seo','crm','ai') else e(n['name'])} work: images, videos and the stories behind them."],
      stats, cx='0.78')
    body += f'''
<section class="band tone-light" data-tone="light" style="padding-top:clamp(56px,7vw,96px)">
  <div class="wrap">
    <div class="pf-bar">
      <div class="chips" id="pfChips" role="group" aria-label="Filter samples" style="margin:0"><button class="chip" type="button" data-k="all" aria-pressed="true">All work</button><button class="chip" type="button" data-k="image" aria-pressed="false">Images</button><button class="chip" type="button" data-k="video" aria-pressed="false">Videos</button></div>
      <p class="pf-note">Select any sample to view it full screen.</p>
    </div>
    <div class="pf-grid" id="pfGrid">{tiles}</div>
  </div>
</section>
<section class="tone-dark" data-tone="dark">
  <div class="wrap">
    <a class="pf-next" href="portfolio-{nxt['slug']}.html"><span class="lab">Next portfolio</span><span class="nm">{e(nxt['name'])} →</span></a>
    <div class="pf-others" style="padding-bottom:clamp(48px,7vw,90px)">{others}</div>
  </div>
</section>
''' + goldband("Start your project", "Want work like this <em>for your business?</em>", "Tell us what you're building and we'll show you how we can help.", "Start Your Project", f"contact.html#{n['hash']}")
    body += '''
<div class="lb" id="lb" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Sample viewer">
  <div class="lb-bg"></div>
  <div class="lb-media" id="lbMedia"></div>
  <div class="lb-bar"><span class="lb-count" id="lbCount">01 / 12</span><div class="lb-cap"><b id="lbTitle"></b><span id="lbDesc"></span></div>
    <div class="lb-nav"><button class="icon-btn" type="button" id="lbPrev">← Prev</button><button class="icon-btn" type="button" id="lbNext">Next →</button><button class="icon-btn" type="button" id="lbClose">Close ✕</button></div></div>
</div>'''
    page(f"portfolio-{n['slug']}.html", f"{n['name']} Portfolio · TAVORYN", f"{n['name']} work samples by TAVORYN.", body, 'work.html')


# =====================================================================
# TESTIMONIALS
# =====================================================================
SERV_T = ["Website Design","Branding","AI & Automation","SEO","Social Media","CRM Setup","Video Editing","Customer Support","E-commerce"]
def wcards(offset):
    out = ''
    for k in range(3):
        svcname = SERV_T[(offset*3+k) % len(SERV_T)]
        out += f'<article class="wcard"><span class="ph-tag">Placeholder</span><div class="q" aria-hidden="true">“</div><p>A verified client testimonial appears here, in the client\'s own words.</p><div class="who"><i></i><span><b>Client name</b>Company · {e(svcname)}</span></div></article>'
    return out
cols = ''.join(f'<div class="wcol{" dn" if c==1 else ""}">{wcards(c)}{wcards(c)}</div>' for c in range(3))
tst = hero([("index.html","Home"),(None,"Testimonials")], "Client feedback", "The relationships <em>behind the results.</em>",
  ["We believe great work is built on trust, communication and a shared commitment to achieving something meaningful.",
   "But don't just take our word for it. Hear directly from the businesses and people we've had the opportunity to work with."],
  f'<a class="btn btn-gold magnet" href="contact.html">Start a Conversation {AR}</a>')
tst += f'''
<section class="band tone-light" data-tone="light">
  <div class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Client experiences</p><h2 class="h2">Real experiences. <em>Honest feedback.</em></h2></div><p class="body">Explore what our clients have to say about their projects, their experience and their journey with TAVORYN.</p></div>
    <div class="wall" aria-label="Testimonial placeholders">{cols}</div>
  </div>
</section>
<section class="band tone-dark" data-tone="dark" data-added>
  <div class="wrap cta-grid" style="align-items:end">
    <div class="stack rv"><p class="eyebrow" style="margin:0">Worked with us?</p><h2 class="h2">Share your <em>experience.</em></h2></div>
    <div class="stack rv"><p class="body">Your feedback helps other businesses decide with confidence, and helps us keep improving. Tell us how your project went.</p><div><a class="btn btn-gold magnet" href="contact.html#feedback">Share Your Feedback {AR}</a></div></div>
  </div>
</section>
''' + goldband("Your story next", "We'd love to help write your <em>next success story.</em>", "Let's create something worth talking about.", "Start a Conversation", "contact.html")
page('testimonials.html', 'Testimonials · TAVORYN', 'What clients say about working with TAVORYN.', tst, 'testimonials.html')

# =====================================================================
# TEAM
# =====================================================================
TEAM_REAL = ''.join(f'<div class="member real rv"><img src="img/{img}.jpg" alt="{e(role)}" loading="lazy"><div class="scan"></div><div class="cap"><b>{e(role)}</b><span>{e(nm)}</span></div></div>' for img, role, nm in [("team-founder","Founder & Creative Director","Name to be added"),("team-cofounder","Co-Founder & Business Development Lead","Name to be added")])
ROLES = ["Brand & Graphic Designer","Website Designer & Developer","SEO Specialist","Social Media & Advertising Specialist","AI & Automation Specialist","Video Editor & Content Creator"]
team = hero([("index.html","Home"),(None,"Our Team")], "Meet the people", "Great ideas need great people <em>to bring them to life.</em>",
  ["We're a team of creative thinkers, digital specialists and problem-solvers passionate about helping businesses succeed.",
   "Different skills. Different perspectives. One shared commitment to doing meaningful work."],
  f'<a class="btn btn-gold magnet" href="contact.html">Work With Our Team {AR}</a>')
team += f'''
<section class="band tone-light" data-tone="light">
  <div class="wrap split">
    <div class="stick rv"><p class="eyebrow">Team introduction</p><h2 class="h2">The people <em>behind TAVORYN.</em></h2></div>
    <div>
      <p class="lightp">Our strength comes from bringing together people with different areas of expertise.</p>
      <p class="lightp">From design and development to marketing, automation and customer experience, every team member contributes a unique perspective to the work we do.</p>
      <p class="lightp">We believe in collaboration, continuous learning and creating an environment where <em>great ideas can grow.</em></p>
    </div>
  </div>
  <div class="wrap" style="margin-top:clamp(56px,8vw,110px)"><div class="giant-row" aria-label="Collaborate, learn, grow"><span>Collaborate.</span><span>Learn.</span><span>Grow.</span></div></div>
  <div class="wrap">
    <div class="team-grid" style="margin-top:clamp(56px,8vw,100px)">{TEAM_REAL}{''.join(f'<div class="member rv" data-ph><div class="sil"></div><div class="scan"></div><div class="cap"><span class="ph-tag">Placeholder</span><b>{e(r)}</b><span>Name, photo and LinkedIn to come</span></div></div>' for r in ROLES)}</div>
    <p class="body" style="margin-top:28px">Only real team members, associates and specialist collaborators will be shown here at launch.</p>
  </div>
</section>
<section class="band tone-dark" data-tone="dark" data-added>
  <div class="wrap cta-grid" style="align-items:center">
    <div class="stack rv"><p class="eyebrow" style="margin:0">Specialists on demand</p><h2 class="h2">The right expertise for <em>every project.</em></h2></div>
    <div class="stack rv"><p class="body">Our core team works alongside trusted specialists, so each project gets exactly the skills it needs, from brand design to automation and video.</p></div>
  </div>
</section>
<section class="tone-dark plat" data-tone="dark" aria-label="Disciplines">
  <p class="lab">Disciplines across the team</p>
  {mq(["Brand design","Web development","SEO","Social media","Advertising","AI & automation","Video editing","Customer support","CRM","Project management"])}
  <div style="height:6px"></div>
  {mq(["Strategy","Creativity","Technology","Growth","Partnership"], alt=True)}
</section>
''' + goldband("Work with our team", "Have a project that needs <em>the right people?</em>", "Let's bring the right expertise together and make it happen.", "Work With Our Team", "contact.html")
page('team.html', 'Our Team · TAVORYN', 'The creative thinkers, digital specialists and problem-solvers behind TAVORYN.', team, 'team.html')

# =====================================================================
# CONTACT
# =====================================================================
contact = hero([("index.html","Home"),(None,"Contact")], "Let's connect", "Tell us what you're building. <em>Let's make it happen.</em>",
  ["Every great project starts with a conversation.",
   "Whether you have a clear vision, a challenge to solve or simply an idea you'd like to explore, we'd love to hear from you. Tell us a little about your business and what you need. Our team will be happy to explore how we can help."],
  f'<a class="btn btn-gold magnet" href="#start">Start Your Enquiry {AR}</a><button class="btn btn-line" type="button" data-talk>Talk to Our Team</button>')
contact += f'''
<section class="band tone-dark" id="start" data-tone="dark" style="border-top:1px solid var(--rule-d)">
  <div class="wrap" style="display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,.75fr);gap:48px clamp(32px,5vw,80px);align-items:start" id="cgrid">
    <form class="msf" id="msf" novalidate>
      <div class="msf-prog" aria-hidden="true"><div><i></i><span>01 About you</span></div><div><i></i><span>02 Your project</span></div><div><i></i><span>03 Budget &amp; timing</span></div></div>
      <div class="msf-step" data-step="0">
        <h3>Let's get to know your project.</h3>
        <div class="f2">
          <div class="fld"><label for="f-name">Full name *</label><input id="f-name" name="name" autocomplete="name" required></div>
          <div class="fld"><label for="f-co">Business / company name</label><input id="f-co" name="company" autocomplete="organization"></div>
          <div class="fld"><label for="f-email">Email address *</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
          <div class="fld"><label for="f-phone">Phone number</label><input id="f-phone" name="phone" type="tel" autocomplete="tel"></div>
        </div>
        <div class="fld"><label for="f-web">Website URL (optional)</label><input id="f-web" name="website" type="url" placeholder="https://"></div>
        <div class="msf-nav"><span class="note">* Required</span><button class="btn btn-gold" type="button" data-next>Continue {AR}</button></div>
      </div>
      <div class="msf-step" data-step="1">
        <h3>What can we help with?</h3>
        <fieldset class="fld"><legend>What services are you interested in?</legend><div class="opts">{opts('services','checkbox',FORM_SVC)}</div></fieldset>
        <div class="fld"><label for="f-msg">Tell us about your project *</label><textarea id="f-msg" name="message" required></textarea></div>
        <div class="msf-nav"><button class="btn btn-line" type="button" data-back>← Back</button><button class="btn btn-gold" type="button" data-next>Continue {AR}</button></div>
      </div>
      <div class="msf-step" data-step="2">
        <h3>Budget and timing.</h3>
        <fieldset class="fld"><legend>What's your estimated project budget?</legend><div class="opts">{opts('budget','radio',BUDGET)}</div></fieldset>
        <fieldset class="fld"><legend>When would you like to get started?</legend><div class="opts">{opts('when','radio',WHEN)}</div></fieldset>
        <div class="msf-nav"><button class="btn btn-line" type="button" data-back>← Back</button><button class="btn btn-gold magnet" type="submit">Send Project Enquiry {AR}</button></div>
        <span class="promise" data-added>We reply within 1 business day</span>
        <p class="note">Preview only: this form doesn't send yet. It will be connected to your email when the site goes live.</p>
      </div>
    </form>
    <aside class="stack" style="gap:44px">
      <div class="stack">
        <p class="eyebrow" style="margin:0">Prefer a direct conversation?</p>
        <div class="altc"><div><span>Email</span><b><a href="mailto:support@domain.com" style="color:inherit">support@domain.com</a></b></div><div><span>Phone</span><b><a href="tel:+17809037595" style="color:inherit">+1 (780) 903-7595</a></b></div><div><span>WhatsApp</span><b><a href="https://wa.me/17809037595?text=Hi%20TAVORYN%2C%20I%27d%20like%20to%20talk%20about%20a%20project." target="_blank" rel="noopener" style="color:inherit">Chat with us ↗</a></b></div><div><span>Location</span><b>Canada</b></div></div>
        <p class="body">Working with businesses across Canada and beyond.</p>
      </div>
      <div class="stack" data-added>
        <p class="eyebrow" style="margin:0">What happens next</p>
        <div class="nexts">
          <div><span>1</span><div><b>We review your enquiry</b><p>We read your project details and look at your current website or pages.</p></div></div>
          <div><span>2</span><div><b>We talk it through</b><p>A short call to understand your goals and answer your questions.</p></div></div>
          <div><span>3</span><div><b>You get a clear proposal</b><p>Scope, timeline and price, so you know exactly what to expect.</p></div></div>
        </div>
      </div>
    </aside>
  </div>
</section>
<style>@media (max-width:899px){{#cgrid{{grid-template-columns:minmax(0,1fr)!important}}}}</style>
{faq(GEN_FAQ)}
'''
page('contact.html', 'Contact · TAVORYN', 'Tell us what you are building. Start a project with TAVORYN.', contact, 'contact.html')

# =====================================================================
# LEGAL (drafts)
# =====================================================================
def legal(file, title, h1, sections):
    body = f'''<section class="ph tone-dark" data-tone="dark" style="min-height:auto">
  <canvas class="vfield" data-cx="0.85" aria-hidden="true"></canvas>
  <div class="wrap ph-in"><nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> <span>/</span> <span>{e(title)}</span></nav><p class="eyebrow">Legal</p><h1 class="ph-h mid">{h1}</h1></div>
</section>
<section class="band tone-light" data-tone="light" data-added>
  <div class="wrap legal">
    <p class="draft"><b>Draft for review.</b> This is a starting point written for the preview. Have it reviewed by a legal professional before the site goes live.</p>
    <p>Last updated: [date]</p>
    {''.join(f'<h2>{e(t)}</h2>' + ''.join(f'<p>{e(p)}</p>' for p in ps) for t, ps in sections)}
  </div>
</section>'''
    page(file, f'{title} · TAVORYN', f'{title} for TAVORYN.', body)

legal('privacy.html', 'Privacy Policy', 'Privacy <em>Policy</em>', [
 ("Who we are", ["TAVORYN is a digital agency based in Canada. This policy explains how we collect and use personal information when you visit our website or contact us."]),
 ("What we collect", ["When you send an enquiry, we collect the details you provide: your name, business name, email address, phone number, website, the services you're interested in, your project description, budget range and timeline.", "Our website may also collect basic technical information, such as your browser type and the pages you visit, to help us improve the site."]),
 ("How we use it", ["We use your information to respond to your enquiry, prepare proposals, deliver our services and communicate with you about your project. We don't sell your personal information."]),
 ("Sharing", ["We only share information with trusted service providers who help us run our business, such as email and hosting providers, and only as needed to provide our services or when required by law."]),
 ("Keeping your information", ["We keep personal information only as long as we need it for the purposes above, or as required by law."]),
 ("Your choices", ["You can ask to see, correct or delete the personal information we hold about you by contacting us."]),
 ("Contact", ["Questions about this policy can be sent to support@domain.com."])])
legal('terms.html', 'Terms & Conditions', 'Terms &amp; <em>Conditions</em>', [
 ("About these terms", ["These terms apply to your use of the TAVORYN website and to the services we provide. Each project is also covered by its own proposal or agreement."]),
 ("Quotes and scope", ["We provide a written quote describing the scope, timeline and price before work begins. Work outside the agreed scope may need a separate quote."]),
 ("Payments", ["Payment terms, including any deposit, are set out in your proposal or agreement."]),
 ("Ownership", ["Once a project is complete and fully paid, the final deliverables created for you belong to your business, except for third-party tools, fonts, licenses or materials, which remain subject to their own terms."]),
 ("Your responsibilities", ["You agree to provide accurate information, timely feedback and any content or access we need to complete the work."]),
 ("Use of this website", ["The content on this website is provided for general information. We may update it at any time."]),
 ("Changes", ["We may update these terms from time to time. The latest version will always be available on this page."])])


# =====================================================================
# BLOG (sample articles for now)
# =====================================================================
POSTS = [
 dict(slug='competitors-show-up-on-google', cat='SEO', k='seo', mock='seo', img='blog-localseo-cover', real=True, date='November 24, 2026', mins=6, feat=True, cover_pos='50% 50%',
  cta=('Free local visibility check', 'Want to know why your competitors <em>show up and you don\'t?</em>', 'Book a free local visibility check with TAVORYN. We\'ll look at your Google profile, your website and your competitors, and show you exactly what to fix first.', 'Book a Free Visibility Check', 'contact.html#svc-seo'),
  title='Why your competitors show up on Google and you don\'t',
  dek='Showing up on Google locally isn\'t luck, and it isn\'t only for big companies with big budgets. It comes down to a handful of things Google looks for, and most of them you can fix.',
  body=[('p','Try this: open Google, type in the service you offer plus your town, "wedding photographer Lagos" or "jewelry appraiser St. Petersburg," and look at what comes up.'),
   ('p','If you see three competitors in the map box at the top and your business is nowhere to be found, you\'re not alone. It\'s one of the most common frustrations we hear from business owners. You know you\'re good at what you do, maybe better than the people showing up, but customers can\'t choose you if they can\'t find you.'),
   ('p','The good news is that showing up on Google locally isn\'t luck, and it isn\'t only for big companies with big budgets. It comes down to a handful of things Google looks for, and most of them are things you can fix.'),
   ('p','This is called local SEO (search engine optimisation), and here\'s how it works in plain English.'),
   ('h','How Google decides who shows up'),
   ('p','When someone searches for a local service, Google shows a map with a short list of businesses, often called the "local pack." These spots get a large share of the clicks and calls, because they appear above everything else.'),
   ('p','Google says it chooses who appears there based on three things:'),
   ('ul',['Relevance: how well your business matches what the person searched for. If you never clearly say "jewelry appraisal" anywhere, Google can\'t connect you to that search.','Distance: how close you are to the person searching, or to the place they typed in.','Prominence: how well known and trusted your business looks online, judged by things like reviews, your website and mentions around the web.']),
   ('img','blog-localseo-three-factors','Three things decide who shows up, and two of them are in your hands.'),
   ('p','You can\'t move your shop closer to every customer. But relevance and prominence are almost entirely in your hands, and that\'s where your competitors are probably beating you.'),
   ('h','1. Your Google Business Profile is missing or half-finished'),
   ('p','Your Google Business Profile is the free listing that shows your business on Google Maps and in that local box. It\'s the single most important tool for local search, and many businesses either don\'t have one or set it up once and forgot about it.'),
   ('lab','Common signs'),
   ('ul',['You\'ve never claimed or verified your profile.','The wrong business category is selected, or only one when several apply.','There are no photos, or just a blurry logo.','Opening hours, phone number or website link are missing or out of date.']),
   ('lab','How to fix it'),
   ('ul',['Claim and verify your profile at google.com/business.','Choose the right primary category, the one that best describes your main service, then add secondary categories for the others.','Fill in every section: services, service area, hours, description, booking link and website.','Add real photos of your work, your space and your team, and keep adding new ones.','Post updates about offers, events or new work. An active profile shows Google, and customers, that you\'re open for business.']),
   ('img','blog-localseo-profile','A complete Google Business Profile wins.'),
   ('h','2. Your competitors have more (and newer) reviews'),
   ('p','Reviews are one of the clearest signals of prominence. When Google, and a customer, sees one business with plenty of recent five-star reviews and another with three reviews from years ago, the choice is easy.'),
   ('lab','How to fix it'),
   ('ul',['Ask every happy client. Most people are glad to leave a review; they just need to be asked at the right moment, usually right after a great result.','Make it easy. Send a direct review link by text or email so it takes them seconds.','Reply to every review, good and bad. A short, warm reply shows you care, and a calm response to a negative review can win more trust than it loses.','Keep them coming. A steady flow of new reviews matters more than a big batch once a year.']),
   ('h','3. Your website doesn\'t say what you do and where'),
   ('p','Google reads your website to understand your business. If your homepage says "Welcome! We\'re passionate about helping you shine," Google has no idea what you sell or where you are.'),
   ('lab','How to fix it'),
   ('ul',['Use the words your customers search for. If people search "estate jewelry appraisal," those words should appear on your site, naturally, in headings and text.','Mention your location in the right places: page titles, headings, your footer and your contact page.','Give each main service its own page, so Google has a clear page to show for each search.','Write clear page titles and descriptions. These are what appear in Google results, so make them say what you do, where, and why someone should click.']),
   ('h','4. Your business details don\'t match across the internet'),
   ('p','Your business name, address and phone number, often called your NAP, appear in lots of places: your website, Google, Facebook, Instagram, Yelp and local directories. If they\'re different in each place, an old address here or a different phone number there, Google becomes less sure which details are correct, and less confident about showing you.'),
   ('lab','How to fix it'),
   ('ul',['Write down your exact business name, address and phone number, and use exactly the same version everywhere.','Search for your business name and update any old listings you find.','Make sure your details on your website match your Google Business Profile word for word.']),
   ('img','blog-localseo-nap','Same details, everywhere.'),
   ('h','5. Your website is slow or hard to use on a phone'),
   ('p','Most local searches happen on phones, often when someone needs a service soon. Google favours websites that load quickly and work well on mobile, and customers do too. If your site takes ages to load or is awkward to use on a small screen, people hit the back button and choose the next result.'),
   ('lab','How to fix it'),
   ('ul',['Test your website on your own phone. Does it load quickly? Can you tap the buttons easily?','Compress large images before uploading them, as they\'re one of the biggest causes of slow pages.','Put your phone number and booking button where mobile visitors can tap them straight away.']),
   ('q','Customers can\'t choose you if they can\'t find you.'),
   ('h','Your 30-day local SEO plan'),
   ('p','You don\'t have to do everything at once. Here\'s a simple plan to start closing the gap on your competitors this month.'),
   ('lab','Week 1: Get your Google Business Profile right'),
   ('check',['Claim and verify your profile','Choose your primary and secondary categories','Fill in services, hours, description, website and booking link','Upload at least 10 real photos']),
   ('lab','Week 2: Start collecting reviews'),
   ('check',['Create your direct Google review link','Ask 10 recent happy clients for a review','Reply to every existing review']),
   ('lab','Week 3: Fix your website wording'),
   ('check',['Add your main services and location to your homepage heading and text','Rewrite your page titles to say what you do and where','Make sure your name, address and phone match your Google profile exactly']),
   ('lab','Week 4: Clean up and keep going'),
   ('check',['Update any old directory or social media listings','Test your website speed and mobile layout','Post your first Google Business Profile update']),
   ('img','blog-localseo-30-day-plan','Save this: your 30-day local SEO plan.'),
   ('p','Local SEO isn\'t instant. It usually takes weeks to months to see steady movement. But each step builds on the last, and businesses that stay consistent are the ones that end up in the top spots.'),
   ('h','Get found by the customers already looking for you'),
   ('p','People in your area are searching for what you offer right now. The only question is whether they find you or your competitors.'),
   ('p','At TAVORYN, we help small businesses show up where it matters. We set up and optimise Google Business Profiles, build websites that Google understands and customers love to use, and research what your local competitors are doing so we can help you do it better.')]),
 dict(slug='website-visitors-no-bookings', cat='Websites', k='web', mock='web', img='blog-bookings-cover', real=True, date='November 24, 2026', mins=6, cover_pos='50% 50%',
  cta=('Free website review', 'Not sure where your website is <em>losing people?</em>', 'Book a free website review with TAVORYN. We\'ll show you exactly what\'s stopping visitors from booking, and how to fix it.', 'Book a Free Website Review', 'contact.html#audit'),
  title='Why your website gets visitors but no bookings (and how to fix it)',
  dek='People are visiting, but your calendar is still empty. This is rarely a traffic problem. It\'s almost always a conversion problem, and that\'s very fixable.',
  body=[('p','You check your website analytics and people are visiting. Some stay a while, some click around. But your calendar is still empty and your inbox is quiet.'),
   ('p','It\'s one of the most frustrating places for a business owner to be. You\'ve done the hard part, getting people to your site, and they\'re leaving without taking the next step.'),
   ('p','The good news: visitors aren\'t saying "no" to you. Something on your website is making it hard for them to say "yes." Here are the most common reasons, and what to do about each one.'),
   ('h','1. Visitors don\'t know what you want them to do'),
   ('p','Many websites are beautiful but quiet. They explain who you are and what you do, then leave the visitor to work out the next step on their own. Most won\'t.'),
   ('lab','Common signs'),
   ('ul',['Your main button says something vague like "Learn More" or "Click Here."','There are five different buttons competing for attention on one screen.','The booking link is hidden in the menu or only appears at the bottom of the page.']),
   ('lab','How to fix it'),
   ('ul',['Choose one main action for your website, such as "Book a Consultation" or "Get a Quote," and make everything point to it.','Make your buttons specific. "Book Your Free 15-Minute Call" tells people exactly what happens next. "Submit" does not.','Repeat it. Put your main call to action in the header, after the opening section, and at the end of every key page, so it\'s there whenever someone is ready.','Keep a booking button in the header on every page. On one client site we built, a permanent "Book Me" button means booking is always one tap away, whatever page someone lands on.']),
   ('img','blog-bookings-next-step','One clear next step beats five vague ones.'),
   ('h','2. Booking takes too many steps'),
   ('p','Every extra click, form field or page is a chance for someone to get distracted and leave. If booking with you feels like filling in a tax form, many people will "come back later" and never do.'),
   ('lab','Common signs'),
   ('ul',['Visitors have to email you, wait for a reply, then go back and forth to find a time.','Your contact form asks for ten details before someone has even spoken to you.','The booking button sends people to a different website that looks nothing like yours.']),
   ('lab','How to fix it'),
   ('ul',['Use online scheduling. Let people see your availability and pick a time themselves, at 11pm on a Sunday if that\'s when they decide.','Ask only for what you need right now. Name, email and one short question are often enough. You can collect the rest later.','Count the clicks. From your homepage to a confirmed booking should take three clicks or fewer.','Offer an easy first step. Not everyone is ready to commit. A free consultation, a discovery call or a low-pressure event gives hesitant visitors a way in.']),
   ('img','blog-bookings-fewer-steps','Fewer steps, more bookings: from seven steps to three clicks.'),
   ('h','3. Visitors don\'t trust you enough yet'),
   ('p','People rarely book with a stranger. Before they hand over their time or money, they look for signs that you\'re real, qualified and good at what you do. If they can\'t find them quickly, they move on to a competitor who shows them clearly.'),
   ('lab','How to fix it'),
   ('ul',['Show reviews and testimonials near your booking buttons, not hidden on a separate page.','Display credentials, certifications and experience in plain view.','Add a real photo or short video of you. People book people.','Make your contact details, location and policies easy to find.']),
   ('h','4. Your website is hard to use on a phone'),
   ('p','A large share of your visitors are probably browsing on their phones. If text is tiny, buttons are hard to tap or sections overlap, they\'ll give up, even if your site looks perfect on a laptop.'),
   ('lab','How to fix it'),
   ('ul',['Open your website on your own phone and try to book an appointment from start to finish.','Make sure buttons are large enough to tap with a thumb and forms are easy to fill in.','Check that nothing is cut off, hidden or overlapping on smaller screens.']),
   ('img','blog-bookings-mobile','Easy to book with one thumb.'),
   ('h','5. Your message is about you, not them'),
   ('p','If your homepage opens with "Welcome to our website" or a long history of your business, visitors have to work to find out whether you can help them.'),
   ('lab','How to fix it'),
   ('ul',['Lead with the problem you solve and the result your client gets.','Use your clients\' words. If they say "I need more customers," don\'t say "we optimise digital acquisition funnels."','Answer three questions within seconds: What do you do? Who is it for? What should I do next?']),
   ('q','Visitors aren\'t saying "no" to you. Something on your website is making it hard for them to say "yes."'),
   ('h','Your 10-minute website check'),
   ('p','Open your website, on your phone if you can, and tick off each one honestly:'),
   ('check',['Can I tell what this business does within five seconds?','Is there one clear main button, and does it say exactly what happens next?','Can I find the booking or contact button without scrolling or searching?','Can I book in three clicks or fewer?','Does the booking form ask only for what\'s needed right now?','Are reviews or testimonials visible near the booking button?','Is there a photo or video of the real person behind the business?','Does everything look and work properly on a phone?','Is there an easy first step for people who aren\'t ready to commit?','Does the homepage talk about the client\'s problem, not just the business?']),
   ('p','If you left more than two or three boxes unticked, your website is likely losing bookings it should be winning.'),
   ('img','blog-bookings-checklist','Save this: your 10-minute website check.'),
   ('h','Turn your visitors into clients'),
   ('p','You don\'t always need a brand-new website. Often a few focused changes, such as clearer buttons, a simpler booking path, visible reviews and a stronger opening message, are enough to turn quiet traffic into real enquiries.'),
   ('p','At TAVORYN, this is exactly what we do. We design and build websites on Squarespace, Wix Studio and Shopify that guide visitors from "just looking" to "booked." Then we help more of the right people find you through SEO, Google Business Profile, social media and ads.')]),
 dict(slug='website-costing-customers', cat='Websites', k='web', mock='web', date='November 20, 2026', mins=4,
  title='5 signs your website is quietly costing you customers',
  dek='Most websites don\'t fail loudly. They lose people one slow page and one confusing button at a time.',
  body=[('p','A website can look fine and still turn people away. Visitors decide in seconds whether to stay, and small problems add up quickly. Here are five signs worth checking today.'),
   ('h','1. It loads slowly on a phone'),('p','Most visitors arrive on mobile data. If your pages take more than a few seconds to appear, many people leave before they see what you offer.'),
   ('h','2. Visitors can\'t tell what you do'),('p','Your first screen should answer three questions: what you offer, who it\'s for and what to do next. If it takes scrolling to find out, it\'s too late.'),
   ('q','A good website should work as hard as it looks.'),
   ('h','3. There\'s no clear next step'),('p','Every page should lead somewhere: a call, a booking, an enquiry form. One clear button beats five competing links.'),
   ('h','4. It looks out of date'),('p','Old designs make businesses look inactive, even when they\'re thriving. A refresh can rebuild trust without starting from scratch.'),
   ('h','5. You can\'t update it yourself'),('p','If changing a price or adding a photo means waiting on someone else, your site will drift out of date. Choose a setup your team can manage.'),
   ('p','None of these need a full rebuild to fix. Start with the one that affects the most visitors, then work down the list.')]),
 dict(slug='brand-identity-more-than-logo', cat='Branding', k='branding', mock='brand', date='November 17, 2026', mins=4,
  title='What a brand identity actually includes (it\'s more than a logo)',
  dek='A logo is where most people start. It\'s rarely where a strong brand ends.',
  body=[('p','When businesses ask for "a brand", they often mean a logo. A logo matters, but on its own it can\'t make a business feel consistent and recognizable.'),
   ('h','Strategy comes first'),('p','Before any design, a brand needs clear answers: who you serve, what makes you different and how you want people to feel. These choices guide everything else.'),
   ('h','The visual system'),('p','A complete identity includes colors, typography, imagery style and layout rules that work together on screens, print and signage.'),
   ('q','A strong brand communicates more than a logo ever could.'),
   ('h','Voice and messaging'),('p','How you write is part of your brand. A consistent tone across your website, emails and social posts makes you easier to remember.'),
   ('h','Guidelines that keep it consistent'),('p','Brand guidelines document the rules, so anyone creating for your business uses the brand the same way, every time.'),
   ('p','Investing in the full system costs more upfront, but saves time and confusion every time you create something new.')]),
 dict(slug='automating-follow-ups', cat='AI & Automation', k='ai', mock='ai', date='November 10, 2026', mins=4,
  title='The small-business guide to automating follow-ups',
  dek='Leads go cold fast. Automation makes sure nobody waits too long for a reply.',
  body=[('p','Many businesses lose leads not because of price or quality, but because nobody followed up in time. Automation can fix that without adding to your workload.'),
   ('h','Start with the first reply'),('p','An instant, friendly confirmation when someone fills in a form tells them you\'ve received their message and what happens next.'),
   ('h','Map your follow-up sequence'),('p','Decide what should happen after one day, three days and a week. Write those messages once and let the system send them.'),
   ('q','Less repetitive work means more room to grow.'),
   ('h','Connect the tools you already use'),('p','Your website form, email and CRM can pass information to each other automatically, so nothing has to be copied by hand.'),
   ('h','Keep a human in the loop'),('p','Automation should hand warm leads to a person at the right moment. The goal is faster, more personal service, not fewer conversations.'),
   ('p','Start with one process, measure the time it saves, then automate the next.')]),
 dict(slug='short-form-video-how-often', cat='Video & AI Video', k='video', mock='video', date='November 6, 2026', mins=3,
  title='Short-form video: how often should your business post?',
  dek='Consistency matters more than volume. Here\'s how to find a rhythm you can keep.',
  body=[('p','Reels, TikToks and Shorts can reach people who have never heard of you. The challenge for most businesses is keeping up.'),
   ('h','Pick a pace you can sustain'),('p','Two or three good videos a week, every week, usually beats a burst of daily posts followed by silence.'),
   ('h','Batch your content'),('p','Plan and film several videos in one session, then edit and schedule them across the following weeks.'),
   ('q','One recording can become many pieces of content.'),
   ('h','Repurpose what you already have'),('p','Long videos, webinars and interviews can be cut into short clips. AI tools can also turn scripts and images into finished videos when filming isn\'t practical.'),
   ('h','Watch what keeps people watching'),('p','Look at where viewers drop off and which topics hold attention, then make more of what works.'),
   ('p','The best schedule is the one you can still follow three months from now.')]),
 dict(slug='crm-process-first', cat='CRM & Systems', k='crm', mock='crm', date='November 3, 2026', mins=4,
  title='Why your CRM is only as good as your sales process',
  dek='New software won\'t fix a process nobody has written down.',
  body=[('p','Many businesses buy a CRM hoping it will organize their sales. Without a clear process behind it, it often becomes one more place where information goes missing.'),
   ('h','Define your pipeline stages'),('p','Write down the steps a lead goes through, from first contact to signed deal. These become the stages in your CRM.'),
   ('h','Decide who does what'),('p','Each stage needs an owner and a clear next action, so deals don\'t stall without anyone noticing.'),
   ('q','Organized systems make growing businesses easier to run.'),
   ('h','Keep data entry light'),('p','Only ask your team to record what you\'ll actually use. Automate the rest wherever you can.'),
   ('h','Review it regularly'),('p','A quick weekly look at the pipeline shows where deals get stuck and what to improve.'),
   ('p','Get the process right first, and the CRM becomes the tool that keeps it running.')]),
 dict(slug='organic-vs-paid-social', cat='Social & Ads', k='social', mock='social', date='October 30, 2026', mins=4,
  title='Organic or paid social: where should your business start?',
  dek='Both have a place. The right first step depends on where your business is today.',
  body=[('p','Social media can feel like it demands both constant posting and an advertising budget. In practice, most businesses do better by starting with one and adding the other.'),
   ('h','When organic comes first'),('p','If your accounts are new or quiet, build a foundation of helpful, consistent posts. It gives people something to find when they check you out.'),
   ('h','When paid makes sense'),('p','Ads help you reach new people quickly, test offers and promote launches. They work best when your profile already looks active and trustworthy.'),
   ('q','Show up with purpose, and communicate consistently.'),
   ('h','Use both together'),('p','Organic posts that perform well often make strong ads. Paid campaigns, in turn, bring new followers to your organic content.'),
   ('h','Measure what matters'),('p','Track enquiries and sales, not just likes. That tells you where your time and budget are really working.'),
   ('p','Start where you can be consistent, then grow from there.')]),
]
BLOG_CATS = [('All posts','all')] + [(p['cat'], p['k']) for p in POSTS]
seen=set(); BLOG_CATS=[c for c in BLOG_CATS if not (c[1] in seen or seen.add(c[1]))]

def post_card(p, i):
    return (f'<a class="pcard rv" href="blog-{p["slug"]}.html" data-k="{p["k"]}">{(f'<div class="im"><img src="img/{p["img"]}.jpg" alt="" loading="lazy" style="object-position:0% 50%"></div>' if p.get('img') else f'<div class="im"><img data-mock="{p["mock"]}" data-v="{i+3}" alt=""><span class="ph-tag">Sample</span></div>')}'
            f'<div class="meta"><span>{e(p["cat"])}</span><span>{p["mins"]} min read</span></div><h3>{e(p["title"])}</h3><p>{e(p["dek"])}</p></a>')

feat = POSTS[0]
blog = hero([("index.html","Home"),(None,"Blog")], "Insights", "Ideas to help your business <em>move forward.</em>",
  ["Practical guides on branding, websites, search, social media, automation and video, written for busy business owners."],
  f'<a class="btn btn-gold magnet" href="#posts">Read the latest {AR}</a>', cx='0.78')
blog += f'''
<section class="band tone-light" id="posts" data-tone="light" style="padding-top:clamp(56px,7vw,96px)">
  <div class="wrap">
    <a class="bfeat rv tilt" href="blog-{feat['slug']}.html">
      <div class="im">{(f'<img src="img/{feat["img"]}.jpg" alt="">' if feat.get('img') else f'<img data-mock="{feat["mock"]}" data-v="2" alt=""><span class="ph-tag">Sample</span>')}</div>
      <div class="tx"><span class="lab">Featured · {e(feat['cat'])}</span><h2>{e(feat['title'])}</h2><p>{e(feat['dek'])}</p><span class="meta">{feat['date']} · {feat['mins']} min read</span><span class="go">Read article {AR}</span></div>
    </a>
    <div class="chips" id="chips" role="group" aria-label="Filter posts" style="margin-top:clamp(48px,6vw,80px)">{''.join(f'<button class="chip" type="button" data-k="{k}" aria-pressed="{"true" if k=="all" else "false"}">{e(n)}</button>' for n,k in BLOG_CATS)}</div>
    <div class="pgrid" id="pgrid" style="margin-top:32px">{''.join(post_card(p,i) for i,p in enumerate(POSTS[1:]))}</div>
    <p class="body" style="margin-top:36px">Posts marked "Sample" show the layout and will be replaced with real articles.</p>
  </div>
</section>
<section class="band tone-dark" data-tone="dark">
  <div class="wrap cta-grid" style="align-items:center">
    <div class="stack rv"><p class="eyebrow" style="margin:0">Newsletter</p><h2 class="h2">Get new articles <em>in your inbox.</em></h2><p class="body">One short email when we publish something new. No spam.</p></div>
    <form class="news rv" id="newsForm" novalidate><label class="sr" for="n-email">Email address</label><input id="n-email" type="email" placeholder="Your email address" autocomplete="email" required><button class="btn btn-gold" type="submit">Subscribe {AR}</button><p class="note" style="grid-column:1/-1">Preview only: sign-ups aren't saved yet.</p></form>
  </div>
</section>
''' + goldband("Start a project", "Ready to put these ideas <em>to work?</em>", "Tell us what you're building and we'll help you take the next step.", "Start a Project", "contact.html")
page('blog.html', 'Blog · TAVORYN', 'Practical guides on branding, websites, SEO, social media, automation and video from TAVORYN.', blog, 'blog.html')

for i, p in enumerate(POSTS):
    html_body = ''
    for blk in p['body']:
        kind, txt = blk[0], blk[1]
        if kind == 'h': html_body += f'<h2>{e(txt)}</h2>'
        elif kind == 'q': html_body += f'<blockquote><p>{e(txt)}</p></blockquote>'
        elif kind == 'lab': html_body += f'<p class="plab">{e(txt)}</p>'
        elif kind == 'ul': html_body += '<ul>' + ''.join(f'<li>{e(x)}</li>' for x in txt) + '</ul>'
        elif kind == 'check': html_body += '<ul class="checks">' + ''.join(f'<li><label><input type="checkbox"><span>{e(x)}</span></label></li>' for x in txt) + '</ul>'
        elif kind == 'img': html_body += f'<figure class="pfig rv"><img src="img/{txt}.jpg" alt="{e(blk[2])}" loading="lazy"><figcaption>{e(blk[2])}</figcaption></figure>'
        else: html_body += f'<p>{e(txt)}</p>'
    rel = [q for q in POSTS if q is not p][:3]
    art = f'''<div class="readbar" aria-hidden="true"><i id="readbar"></i></div>
<section class="ph tone-dark" data-tone="dark" style="min-height:auto">
  <canvas class="vfield" data-cx="0.82" aria-hidden="true"></canvas>
  <div class="wrap ph-in">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> <span>/</span> <a href="blog.html">Blog</a> <span>/</span> <span>{e(p['cat'])}</span></nav>
    <p class="eyebrow">{e(p['cat'])}{'' if p.get('real') else ' · Sample article'}</p>
    <h1 class="ph-h mid" style="max-width:20ch">{e(p['title'])}</h1>
    <div class="ameta"><span>{e(p.get('author','TAVORYN Team'))}</span><span>{p['date']}</span><span>{p['mins']} min read</span></div>
  </div>
</section>
<section class="band tone-light" data-tone="light" style="padding-top:clamp(40px,5vw,64px)">
  <div class="wrap">
    <div class="acover rv">{(f'<img src="img/{p["img"]}.jpg" alt="" style="object-position:{p.get("cover_pos","50% 62%")}">' if p.get('img') else f'<img data-mock="{p["mock"]}" data-v="{i+5}" alt=""><span class="ph-tag">Sample image</span>')}</div>
    <article class="prose" id="article"><p class="dek">{e(p['dek'])}</p>{html_body}</article>
    <div class="ashare"><span>Share this article</span><button class="chip" type="button" data-copy>Copy link</button></div>
  </div>
</section>
<section class="band tone-light" data-tone="light" style="padding-top:0">
  <div class="wrap">
    <div class="sec-head rv"><div><p class="eyebrow">Keep reading</p><h2 class="h2">More <em>insights.</em></h2></div></div>
    <div class="pgrid">{''.join(post_card(q,j) for j,q in enumerate(rel))}</div>
  </div>
</section>
''' + goldband(*p.get('cta', ("Start a project", "Need help with <em>this?</em>", "Tell us about your business and we'll show you where to start.", "Start a Project", "contact.html")))
    page(f"blog-{p['slug']}.html", f"{p['title']} · TAVORYN", p['dek'], art, 'blog.html')

print('built', sorted(os.listdir(OUT)))

# home page
shutil.copy(HOME, os.path.join(OUT, 'index.html'))
open(os.path.join(OUT, '.nojekyll'), 'w').close()
