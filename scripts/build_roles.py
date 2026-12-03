"""Build one detail page per internship role into public/internships/."""
import html, os, re

ROOT = os.path.join(os.path.dirname(__file__), "..", "public")
OUT = os.path.join(ROOT, "internships")

COMMON_REQ = [
    "A university or college student on industrial attachment, or a graduate from the last two years",
    "Good written and spoken English",
    "A laptop and a reliable internet connection",
    "About 20 to 25 hours a week for 3 months, with some flexibility around exams",
    "Able to join a short weekly video call with your team",
]

DOCS = [
    "Your CV (PDF or Word, under 5 MB)",
    "Your LinkedIn profile link",
    "A short message on why you want this role",
    "If you are on industrial attachment: a signed introduction letter from your lecturer, department or attachment coordinator",
]

ROLES = [
 dict(team="Growth team", title="Growth Team Lead (Intern)",
  summary="Lead the growth team, set weekly priorities and report results to the CEO.",
  about="You run the six-person growth team day to day. You turn our goals into a weekly plan, make sure each intern knows what they own, and report honestly on what worked and what didn't.",
  do=["Run a 30-minute weekly planning call and write up clear actions","Track growth numbers: site visits, checks run, followers and partner leads","Review the work of the growth interns before it is published","Send the CEO a one-page progress report every Friday","Spot problems early and suggest fixes"],
  need=["Experience leading a team, club, society or project","Organised, reliable and calm under deadlines","Comfortable with spreadsheets and simple dashboards","Studying business, marketing, management or a related subject (or similar experience)"],
  nice=["Experience with Notion, Trello or a similar planning tool","Interest in online safety or consumer protection"],
  learn=["Leading people and running meetings","Setting goals and measuring growth","Reporting to senior management"]),
 dict(team="Growth team", title="Partnerships Associate Intern, Africa",
  summary="Build partnerships with banks, mobile money providers, telecoms and universities across Africa.",
  about="You find and approach organisations in Africa that want to protect their customers or students from fake websites, and help turn interest into real partnerships.",
  do=["Research and list 100+ target partners across African markets","Write tailored outreach emails and LinkedIn messages","Book and join intro calls, and take clear notes","Keep the partner tracker up to date","Prepare short partner proposals and one-pagers"],
  need=["Confident, professional writer","Good knowledge of at least one African market","Comfortable speaking with senior people","Studying business, marketing, international relations or similar"],
  nice=["A second language such as Swahili, French, Hausa, Yoruba, Amharic or Zulu","Contacts in banking, fintech, telecoms or universities"],
  learn=["Business development and partner outreach","Writing proposals","Negotiation basics"]),
 dict(team="Growth team", title="Partnerships Associate Intern, Global",
  summary="Work with consumer protection bodies, NGOs and online-safety groups worldwide.",
  about="You connect Rafiki Check with organisations around the world that fight online fraud and protect consumers, so more people learn to check a link before they pay.",
  do=["Map consumer protection agencies, NGOs and online-safety groups worldwide","Draft partnership emails and short proposals","Prepare background notes before calls","Track every conversation in our partner tracker","Find conferences, campaigns and awareness days we can join"],
  need=["Strong research and writing skills","Interest in consumer rights, cybersecurity or online safety","Organised and good at follow-up","Studying international relations, law, communications, business or similar"],
  nice=["A second language","Experience with an NGO or student society"],
  learn=["International partnerships","Stakeholder research","Professional outreach"]),
 dict(team="Growth team", title="Social Media Marketing Intern",
  summary="Run our LinkedIn, X, Facebook and Instagram, and grow an engaged community.",
  about="You plan, write and schedule our social media so more people discover Rafiki Check and learn the warning signs of fake sites.",
  do=["Plan a monthly content calendar","Write and schedule 4 to 6 posts a week","Reply to comments and messages politely and quickly","Track reach and engagement and report weekly","Work with the video intern on short clips"],
  need=["Strong writing with a friendly, clear tone","Active on social media and understands each platform","Basic design skills in Canva or similar","Studying marketing, communications, media or similar"],
  nice=["Experience running a page or account with real growth","Basic knowledge of Meta Business Suite"],
  learn=["Social media strategy","Content planning and analytics","Community management"]),
 dict(team="Growth team", title="Digital Content and Video Production Intern",
  summary="Create short videos for TikTok, YouTube Shorts and Reels that teach people to spot fake sites.",
  about="You turn real warning signs into short, clear and engaging videos that people share with friends and family.",
  do=["Script, film and edit 2 to 3 short videos a week","Create simple screen recordings showing how to use Rafiki Check","Add captions, subtitles and branding","Track which videos perform best and why","Keep a library of reusable clips and templates"],
  need=["Experience editing video in CapCut, Premiere, DaVinci Resolve or similar","A good eye for short-form storytelling","A phone or camera that records clear video","A portfolio or links to videos you have made (add it in the other link field)"],
  nice=["Motion graphics or animation","Voice-over experience"],
  learn=["Short-form video production","Educational content design","Growing an audience"]),
 dict(team="Growth team", title="Communications and Public Relations Intern",
  summary="Pitch stories to journalists, write our newsletter and run the ambassador programme.",
  about="You help the media and the public understand what Rafiki Check does, and you build a network of student ambassadors.",
  do=["Build a media list of journalists covering tech, money and consumer issues","Write press releases and story pitches","Write a monthly newsletter","Recruit and support campus ambassadors","Track every mention of Rafiki Check in the media"],
  need=["Excellent writing and editing","Confident communicator","Interest in news and current affairs","Studying communications, journalism, PR or similar"],
  nice=["Experience with a student paper, radio or blog","Event organising experience"],
  learn=["Media relations","Writing press releases","Running a community programme"]),
 dict(team="Revenue and funding team", title="Business Development Team Lead (Intern)",
  summary="Lead the revenue and funding team and track every lead, grant and deal.",
  about="You run the five-person revenue and funding team, keep the pipeline organised and make sure no lead or deadline is missed.",
  do=["Run a weekly pipeline review with the team","Keep one tracker of leads, grants and investors up to date","Set weekly targets and check progress","Review proposals before they are sent","Report results to the CEO every Friday"],
  need=["Experience leading a team or project","Strong organisation and attention to detail","Comfortable with numbers and spreadsheets","Studying business, finance, economics or similar"],
  nice=["Sales or fundraising experience","Experience with a CRM tool"],
  learn=["Pipeline management","Team leadership","Commercial reporting"]),
 dict(team="Revenue and funding team", title="Sales and Business Development Intern",
  summary="Find the first business customers for our API and brand-protection alerts.",
  about="You find companies that need to protect their brand or customers from fake websites, and help turn them into our first paying customers.",
  do=["Research target companies such as online shops, banks and fintechs","Write outreach emails and follow-ups","Book demo calls and take notes","Keep the sales tracker accurate","Collect customer feedback for the product team"],
  need=["Persuasive, professional communication","Resilient and comfortable with rejection","Organised follow-up","Studying business, marketing or similar"],
  nice=["Sales or customer-facing experience","Basic understanding of APIs or software products"],
  learn=["B2B sales","Prospecting and outreach","Running demos"]),
 dict(team="Revenue and funding team", title="Grants and Proposal Writing Intern",
  summary="Research grants and write strong applications to foundations and public funds.",
  about="You find grants that fit our mission and write clear, convincing applications that help fund free tools for the public.",
  do=["Research grants, foundations and innovation funds","Keep a calendar of deadlines","Draft and edit grant applications and budgets with the finance intern","Collect the documents each funder asks for","Track results and lessons learned"],
  need=["Excellent writing and editing","Careful with details and deadlines","Good research skills","Studying development studies, social sciences, business, English or similar"],
  nice=["Experience writing a grant, scholarship or research proposal","Knowledge of donor and NGO funding"],
  learn=["Grant writing","Budget justification","Working with funders"]),
 dict(team="Revenue and funding team", title="Investor Relations Intern",
  summary="Prepare the pitch deck, build the investor list and handle accelerator applications.",
  about="You help Rafiki Check get ready to raise money, from a sharp pitch deck to a clean list of investors and accelerators.",
  do=["Research investors and accelerators that back early-stage tech","Build and maintain the investor list","Help update the pitch deck and one-pager","Draft accelerator applications","Prepare short research notes on the market"],
  need=["Strong research and writing","Interest in startups and venture capital","Comfortable with slides and spreadsheets","Studying finance, business, economics or similar"],
  nice=["Startup or pitch competition experience","Basic financial modelling"],
  learn=["Fundraising","Pitch deck design","Market research"]),
 dict(team="Revenue and funding team", title="Finance and Accounts Intern",
  summary="Keep the budget, track costs and prepare a clear monthly finance report.",
  about="You keep our money organised so we can plan well, report honestly and support grant and investor work.",
  do=["Record income and costs every week","Keep the budget up to date","Prepare a monthly finance report","Support grant budgets with the grants intern","Organise receipts and records"],
  need=["Good with numbers and spreadsheets (Excel or Google Sheets)","Careful, honest and discreet","Studying accounting, finance, economics or similar"],
  nice=["Experience with bookkeeping software","Progress in an accounting qualification such as CPA or ACCA"],
  learn=["Budgeting and cost tracking","Financial reporting","Grant finance"]),
 dict(team="Operations and trust team", title="Customer Success Intern",
  summary="Answer user emails and site-owner appeals quickly, fairly and kindly.",
  about="You are the friendly voice of Rafiki Check. You help users understand results and handle appeals from website owners fairly.",
  do=["Answer emails within one working day","Log appeals and pass them to the right person","Write and update help articles and FAQs","Spot common questions and suggest improvements","Keep a tidy support log"],
  need=["Patient, polite and clear writer","Fair and good at following a process","Organised with a shared inbox","Any field of study"],
  nice=["Customer service experience","A second language"],
  learn=["Customer support","Writing help content","Handling complaints fairly"]),
 dict(team="Operations and trust team", title="Legal and Compliance Intern",
  summary="Keep our policies and agreements up to date as we grow into new countries.",
  about="You help make sure Rafiki Check follows privacy and consumer law in the countries we serve, and that our documents stay clear and current.",
  do=["Review our terms, privacy notice and other policies","Research data protection and consumer laws in new countries","Draft and update agreement templates for review","Keep a register of legal requirements","Support fair handling of appeals"],
  need=["Studying law (or a recent law graduate)","Careful reading and clear writing","Interest in data protection, technology or consumer law"],
  nice=["Knowledge of GDPR or the Kenya Data Protection Act","Moot court or legal clinic experience"],
  learn=["Tech and privacy law in practice","Policy drafting","Compliance tracking"]),
 dict(team="Operations and trust team", title="Market Research Analyst Intern",
  summary="Study users, competitors and pricing, and turn findings into recommendations.",
  about="You find out what users need and what competitors offer, and turn that into clear recommendations for the team.",
  do=["Run short user surveys and interviews","Compare competitors and their pricing","Analyse site and survey data","Write short research reports with clear recommendations","Present findings to the team"],
  need=["Good analytical skills and comfort with data","Clear writing and simple charts","Curious and methodical","Studying economics, statistics, business, social sciences or similar"],
  nice=["Experience with Google Forms, Excel, Python or SPSS","Survey design experience"],
  learn=["Market and user research","Data analysis","Turning findings into decisions"]),
 dict(team="Operations and trust team", title="Project Coordination Intern",
  summary="Track tasks and deadlines across all teams and keep everyone moving together.",
  about="You keep all three teams connected, making sure work is planned, deadlines are met and nothing falls through the cracks.",
  do=["Keep the shared task board up to date","Run reminders and follow-ups on deadlines","Take notes in key meetings and share actions","Help onboard new interns","Prepare a weekly status summary"],
  need=["Very organised and reliable","Clear communicator who follows up","Comfortable with tools like Notion, Trello or Google Workspace","Any field of study, with project management or business a plus"],
  nice=["Experience coordinating events or projects","Interest in project management certification"],
  learn=["Project coordination","Running remote teams","Working across departments"]),
]

def slug(t):
    t = re.sub(r"\(intern\)", "", t, flags=re.I)
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")

def ul(items):
    return "<ul>" + "".join(f"<li>{html.escape(i)}</li>" for i in items) + "</ul>"

FOOT = open(os.path.join(ROOT, "careers.html")).read().split('<footer class="site">')[1].split("</footer>")[0]

def page(r):
    t = html.escape(r["title"]); s = slug(r["title"])
    from urllib.parse import quote
    apply = f'/careers.html?role={quote(r["title"])}#form'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{t} | Rafiki Check internships</title>
  <meta name="description" content="{html.escape(r["summary"])} Remote, 3 months, free to apply.">
  <meta property="og:title" content="{t} at Rafiki Check">
  <meta property="og:description" content="{html.escape(r["summary"])}">
  <meta property="og:url" content="https://rafikicheck.com/internships/{s}.html">
  <meta property="og:image" content="https://rafikicheck.com/og-image.png">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/styles.css?v=22">
</head>
<body>
<header class="site"><div class="wrap"><a class="brand" href="/"><img src="/favicon.svg" width="32" height="32" alt="" class="logo-mark"> Rafiki Check</a><nav class="main"><a class="btn btn-ghost btn-sm" href="/careers.html#roles">All internships</a></nav></div></header>
<main>
  <section class="join-hero role-hero">
    <div class="wrap careers-wrap">
      <span class="join-tag">{html.escape(r["team"])} · Internship</span>
      <h1>{t}</h1>
      <p class="join-lead">{html.escape(r["summary"])}</p>
      <div class="join-cta"><a class="btn join-btn" href="{apply}">Apply for this role</a></div>
      <div class="join-facts">
        <div><b>Remote</b><span>work from anywhere</span></div>
        <div><b>3 months</b><span>placement</span></div>
        <div><b>20 to 25 h</b><span>per week</span></div>
        <div><b>Free</b><span>to apply</span></div>
      </div>
    </div>
  </section>
  <section style="padding-top:0;">
    <div class="wrap careers-wrap role-detail">
      <div class="card"><h2>About the role</h2><p>{html.escape(r["about"])}</p></div>
      <div class="card"><h2>What you will do</h2>{ul(r["do"])}</div>
      <div class="card"><h2>What we are looking for</h2>{ul(r["need"])}<h3>Everyone also needs</h3>{ul(COMMON_REQ)}</div>
      <div class="card"><h2>Nice to have</h2>{ul(r["nice"])}<p class="muted">Don't have these? Apply anyway.</p></div>
      <div class="card"><h2>What you will learn</h2>{ul(r["learn"])}</div>
      <div class="card"><h2>What you get</h2>{ul(["A named supervisor and a weekly check-in","A reference letter and certificate when you finish well","Your supervisor signs your logbook and completes your school's assessment","Real work you can show employers"])}<p class="muted">This is an unpaid internship unless agreed otherwise in writing. We never ask applicants to pay any fee.</p></div>
      <div class="card"><h2>What to send</h2>{ul(DOCS)}<p>Then: a short video interview, a school acceptance letter, school approval and our intern agreement. See the <a href="/careers.html#apply">full process</a>.</p></div>
      <div class="join-cta"><a class="btn join-btn" href="{apply}">Apply for this role</a><a class="join-link dark" href="/careers.html#roles">See all 15 roles</a></div>
    </div>
  </section>
</main>
<footer class="site">{FOOT}</footer>
</body>
</html>
'''

os.makedirs(OUT, exist_ok=True)
for r in ROLES:
    open(os.path.join(OUT, slug(r["title"]) + ".html"), "w").write(page(r))

# Link each role card on the careers page
p = os.path.join(ROOT, "careers.html"); c = open(p).read()
for r in ROLES:
    t = html.escape(r["title"]); s = slug(r["title"])
    c = re.sub(r'<div class="card role"><h4>' + re.escape(t) + r'</h4><p>(.*?)</p></div>',
               lambda m: f'<a class="card role" href="/internships/{s}.html"><h4>{t}</h4><p>{m.group(1)}</p><span class="role-more">Full details and requirements &rarr;</span></a>', c)
open(p, "w").write(c)
print(len(ROLES), "pages")
