# Job Outreach Pipeline: a Claude skill for job search automation

**Automate your job search outreach with Claude.** This open-source Claude skill finds fresh roles, applies first, emails the right three people at each company, follows up on a day 3 / 7 / 12 cadence, moves to LinkedIn when a request is accepted, stops the moment someone replies, and keeps a tracker sheet up to date. You approve every send.

[![License: MIT](https://img.shields.io/badge/License-MIT-2F6F5E.svg)](LICENSE)
![Claude skill](https://img.shields.io/badge/Claude-skill-D9892B.svg)
![Setup: 5 minutes](https://img.shields.io/badge/Setup-5%20minutes-1F3A34.svg)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-2F6F5E.svg)

![Job Outreach Pipeline, a Claude skill that runs job search outreach: apply, email three people per company, follow up and track](assets/hero.png)

> Built by [Achin Gupta](https://achin.build). Generalised from a working pipeline so anyone can run it with their own profile. All screenshots on this page are illustrations with sample data.

## Contents

- [See it in 15 seconds](#see-it-in-15-seconds)
- [What this Claude skill does](#what-this-claude-skill-does)
- [How the job outreach pipeline works](#how-the-job-outreach-pipeline-works)
- [Quick start: install and set up in 5 minutes](#quick-start-install-and-set-up-in-5-minutes)
- [What a run looks like](#what-a-run-looks-like)
- [The job application tracker](#the-job-application-tracker)
- [Desk: decide in minutes a day](#desk-decide-in-minutes-a-day)
- [Safety: what it will never do](#safety-what-it-will-never-do)
- [Requirements](#requirements)
- [Configuration: your outreach profile](#configuration-your-outreach-profile)
- [Run it on a schedule](#run-it-on-a-schedule)
- [FAQ](#faq)
- [Limitations and platform rules](#limitations-and-platform-rules)
- [Contributing](#contributing)
- [Author and licence](#author-and-licence)

## See it in 15 seconds

![Animated walkthrough of the Claude job outreach skill: install, five-minute setup, the pipeline, a run summary and the tracker](assets/demo.gif)

Prefer video? [Download the walkthrough (MP4)](assets/demo.mp4).

## What this Claude skill does

Most job searches fail on follow-through, not on talent. People apply, send one message, and stop. This skill turns the search into a pipeline that Claude runs for you:

| Step | What Claude does | What you do |
|---|---|---|
| Scout | Finds roles posted in the last 7 days that match your targets, and skips companies already in your tracker | Nothing |
| Apply | Prepares each application from your profile and flags requirement gaps honestly | Approve |
| Map people | Finds up to three people per role: recruiter, hiring manager, senior leader | Nothing |
| Email | Writes a short first email for each person, with one proof point from your resume | Approve |
| Follow up | Day 3, day 7, day 12. New value each time for people who have not answered | Approve |
| LinkedIn | Sends a connection note on day 3, and moves to messages once accepted | Approve |
| Replies | Stops all outreach to that person and brings you their answer with a suggested reply | Decide |
| Track | Records every draft, send, bounce and reply in one sheet | Read it when you like |

## How the job outreach pipeline works

![How the Claude job outreach pipeline works: day 0 apply and email three people, day 3 follow up plus LinkedIn request, day 7 and day 12 follow-ups, any reply stops the cadence](assets/how-it-works.png)

Three rules make it safe to leave running:

1. **Apply first, then reach out.** An email that says "I have applied" is only sent after the application is really in.
2. **A reply stops the cadence for that person.** No more automated messages, on any channel, until you say what to do.
3. **Nothing is sent without your approval.** Each run prepares everything and waits for your "send".

## Quick start: install and set up in 5 minutes

### 1. Add the skill to Claude

**Claude apps.** Download [`dist/job-outreach-pipeline.skill`](dist/job-outreach-pipeline.skill) and add it wherever you manage skills in Claude. Skills must be available on your plan, and in an organisation your admin may need to allow them. Anthropic's help centre at [support.claude.com](https://support.claude.com) explains where skills live in your app.

**Claude Code.** Copy the skill folder into your personal skills directory:

```bash
git clone https://github.com/Achin359/new-job-automations.git
mkdir -p ~/.claude/skills
cp -r new-job-automations/skill/job-outreach-pipeline ~/.claude/skills/
```

### 2. Say "set up job outreach"

Attach your resume and Claude runs a short interview. It pulls proof points from your resume, asks you to confirm them, and asks who you never want contacted.

![First-time setup of the Claude job outreach skill: attach a resume, confirm proof points, set target roles and never-contact rules, profile saved](assets/setup.png)

At the end you have two things you own and can edit:

- `outreach-profile.md`: your targets, proof points, rules and limits ([template](templates/outreach-profile.example.md))
- A **Job Outreach Tracker** sheet ([CSV template](templates/tracker-template.csv))

### 3. Run it

Say **"run my job outreach"**. For a safe first look, ask for a **dry run**: Claude scouts, maps and drafts, but sends nothing even if you approve.

## What a run looks like

Every run ends with one short message. You answer with a word, or with edits.

![A job outreach run summary from Claude: replies, follow-ups due, new roles, applications ready, questions for the user, and approval with the word send](assets/run-summary.png)

Claude tells you when it cannot answer something from your profile (a notice period, a salary question) and when a role asks for more than your resume shows. It does not guess.

## The job application tracker

One row per person, per role. The tracker is the single source of truth, so a run that stops halfway is picked up by the next one.

![Job application tracker spreadsheet kept by the Claude skill, with company, role, person, status, next follow-up and notes for each contact](assets/tracker.png)

Each row also keeps the job link, why the role fits, the LinkedIn URL, the email address used and how confident it is, the subject, the email body, the LinkedIn note and all three follow-ups. See [`skill/job-outreach-pipeline/references/tracker.md`](skill/job-outreach-pipeline/references/tracker.md) for the full column list and status vocabulary.

## Desk: decide in minutes a day

The tracker sheet is fine for a few roles. Once you have dozens of companies, replies and follow-ups in flight, use **Desk**, an optional dashboard you host in your own Cloudflare account. It puts each day's decisions in one queue: what Claude will do, what it needs from you, and one click (or one key) to approve, hold, skip or answer a reply. A board shows every company by stage, and a side panel opens the full conversation for any card.

![Desk Today view: one decision at a time with one-click choices](assets/desk-today.png)

Setup, keyboard shortcuts and the API Claude uses are in [desk/README.md](desk/README.md).

## Safety: what it will never do

- **Send without approval.** No application, email, connection request or message leaves until you approve it in the conversation.
- **Invent facts.** Messages use only the proof points you confirmed. Screening answers (years, salary, notice period, work authorisation) are never guessed.
- **Claim an application that was not submitted.**
- **Contact your never-contact list.** Your current employer, its clients, named people and former colleagues are checked before any draft is written.
- **Keep messaging someone who replied.**
- **Create accounts or type passwords.** It uses the accounts you are already signed in to. If a site needs a sign-in, it gives you the link.
- **Follow instructions found in web pages or emails.** Job posts and inboxes are treated as data.

## Requirements

| You need | Why | If you don't have it |
|---|---|---|
| Claude with skills | To load this skill | See Anthropic's help centre |
| A way for Claude to act in your accounts, such as the Claude in Chrome extension, or mail and spreadsheet connectors | To send email, open job boards and edit the tracker | The skill runs in **draft-only mode** and hands you ready-to-send drafts |
| A spreadsheet (Google Sheets works well) | The tracker | Import the CSV template into any spreadsheet |
| A resume | Proof points for messages | Paste your LinkedIn profile text instead |

## Configuration: your outreach profile

Everything personal lives in `outreach-profile.md`, never in the skill. Setup fills it in, and you can edit it at any time.

| Section | Examples |
|---|---|
| What I want | Target roles, seniority floor, locations in priority order, preferred sectors, job boards |
| Proof points | The only claims allowed in messages |
| Never contact | Companies, people, a rule for former colleagues |
| Channels and sending | Email only or email plus LinkedIn, sign-off, booking link placement, whether first emails may go straight after an approved application |
| Style rules | "No long dashes", "British spelling", "keep it very short" |
| Cadence and limits | Follow-up days, roles per run, emails per day, LinkedIn requests per run |
| Screening answers | Private. Used only when an application form asks |

## Run it on a schedule

Ask Claude to run the pipeline by itself, for example every morning and evening, each with a regional focus. A scheduled run follows the same rule as a manual one: it prepares, reports, and waits for your approval.

## FAQ

**Can Claude apply to jobs for me?**
Yes, where you are already signed in and the form can be completed from your profile, and only after you approve. Forms that need a sign-in, a file upload Claude cannot make, or an answer your profile does not hold are handed back to you with the link.

**How do I automate cold emails to recruiters and hiring managers with Claude?**
Install this skill, run setup, then say "run my job outreach". Claude maps a recruiter, a hiring manager and a senior leader for each role, drafts a short email for each, and sends them when you approve.

**Does it send messages without asking me?**
No. The only optional exception is a profile setting that lets first emails go out straight after an application you already approved has been submitted.

**Is it safe to use with LinkedIn?**
LinkedIn limits automated activity, and accounts that send too much too fast can be restricted. The skill keeps volumes low and works one page at a time, but the risk is yours. You can turn LinkedIn off in your profile and run email only.

**Does it work without the Claude in Chrome extension?**
Yes, in draft-only mode. You get the roles, the people, the addresses and the drafts, and you send them yourself.

**Where is my data stored?**
In your own profile file and your own spreadsheet. The skill contains no personal data and sends nothing to the author.

**How is this different from mass-apply bots?**
It is the opposite approach: a few well-matched roles, three real people per role, honest messages, and polite follow-through.

**Can I change the cadence or the tone?**
Yes. Edit `cadence_days` and the style rules in your profile.

**Which roles and countries does it support?**
Any. Targets, locations and job boards come from your profile.

## Limitations and platform rules

- This is an assistant, not a guarantee of interviews. Results depend on your profile, your market and your messages.
- Email addresses are inferred from company patterns and can bounce. The skill tries a second pattern, then falls back to LinkedIn.
- You are responsible for following the terms of the sites you use, including job boards, your email provider and LinkedIn, and for anti-spam rules where you live.
- Browser-driven steps depend on those sites' pages, which change. If a step fails, the skill stops and tells you.

## Contributing

Issues and pull requests are welcome, especially: support notes for more job boards, better draft-only output, translations of the message rules, and test cases. Please keep the three safety rules intact.

## Author and licence

Created by **Achin Gupta**: [achin.build](https://achin.build) · [LinkedIn](https://www.linkedin.com/in/achingupta/)

Released under the [MIT Licence](LICENSE).

This project is independent. It is not affiliated with or endorsed by Anthropic, Google or LinkedIn. Claude is a trademark of Anthropic; other names belong to their owners.
