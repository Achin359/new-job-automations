# Desk: a daily decision dashboard for your job outreach

Desk is the companion dashboard for the Job Outreach Pipeline skill. Claude does the outreach work; Desk is where you make the calls, a few minutes a day.

![Desk Today view: one decision at a time with one-click choices](../assets/desk-today.png)

## What you get

- **Today.** One decision at a time: replies to answer first, then items that need your input, then items ready to approve. Each card says in one sentence what Claude will do, shows what Claude needs from you, and takes one click (or one key) to decide. Undo is one click too.
- **Waiting for your go.** Approving saves your choice; Claude sends or submits nothing until you say "go" in the chat. The side panel lists what is approved and waiting, with a button that copies the "go" message.
- **Board.** One card per company, in the column for the furthest stage it reached: To apply, Applied, Reaching out, Connected, Replied, Calls and interviews, Closed.
- **Card panel.** Click a card to open everything about the company in a panel from the right: roles, approvals, each person with their stage and full conversation. Move with Prev and Next, jump columns, or use the keyboard. Each card has its own link.
- **Insights.** Funnel, turnaround times, a source to channel to outcome flow, reply rate by persona and channel, and a timeline per company.
- **Activity.** Every send, bounce and reply, newest first, with a CSV export.

![Board with the card panel open](../assets/desk-card.png)

### Keyboard

| Where | Keys |
|---|---|
| Today, approvals | A approve, H not now, S skip, N write a note |
| Today, replies | R draft a reply, F keep following up, I handle it yourself, X stop outreach |
| Today | J or Right: next decision, K or Left: previous |
| Card panel | Up and Down or J and K: card, Left and Right: column, Esc: close |

## How it is built

- `page/`: a static page (plain HTML, CSS and JavaScript, no build step) with a strict Content Security Policy.
- `api/`: a Cloudflare Worker with a D1 (SQLite) database. The database is the record; the page and Claude both read and write through the API.
- Access: put the whole domain behind Cloudflare Access (free for small teams). The API also checks the Access token itself, so only your email (and, if you add one, a service token for scheduled runs) gets in.
- Writes need a custom header and a same-origin request, columns are whitelisted, values are checked and all SQL is parameterised.

## Set it up (about 20 minutes)

You need a Cloudflare account and a domain on Cloudflare.

1. **Fork or copy this folder** into its own GitHub repo.
2. **Create the database:** `cd api && npm i && npx wrangler d1 create desk-db`, and paste the id into `api/wrangler.toml`.
3. **Protect the domain first.** In Cloudflare Zero Trust, add a self-hosted Access application for `desk.yourdomain.com` that allows only your email. Copy its Application Audience (AUD) tag and your team domain.
4. **Fill in the settings:** in `api/wrangler.toml` set `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `ALLOWED_EMAIL` and the route; in `wrangler.toml` set your desk domain.
5. **Deploy.** Either connect the repo to Cloudflare Workers Builds (one Worker with root `/`, one with root `/api`, so every push to `main` deploys) or run `npx wrangler deploy` in both folders.
6. **Open your desk.** It starts empty. The schema creates itself on the first request.

### Try it locally with sample data

```bash
cd api && npm i
node ../test/keys.mjs              # local test keys and tokens, never used in production
npx wrangler dev --local           # API on http://localhost:8787
bash ../test/api_test.sh           # security and validation checks
node ../test/seed.mjs              # fictional sample companies, people and replies
```

## Connect it to the skill

Tell Claude in your outreach profile: "Record everything on my desk at https://desk.yourdomain.com through its API, and read my approvals and calls from it each run." Claude needs a browser tab signed in to your desk (for example Claude in Chrome), because the API sits behind Access.

| Call | What it does |
|---|---|
| `GET /api/overview` | Everything the page needs: people, pending items, recent events, approvals, calls |
| `GET /api/thread?person=<id>` or `?company=<name>` | One conversation: messages, events and pending items |
| `GET /api/events?before=&limit=` | Activity, paged |
| `GET /api/state` | Your saved approvals and calls |
| `GET /api/export.csv` | All people as CSV, for a sheet export |
| `POST /api/people`, `/api/messages`, `/api/events`, `/api/pending` | Add or update rows (`{people:[...]}` and so on); existing rows take partial updates |
| `POST /api/pending/close` | `{ids:[...]}` once an item is done |
| `POST /api/state` | `{type:"approvals" or "decisions", id, doc}`; Claude sends `{done:true}` after acting |

Every write needs the header `x-desk: 1` and a JSON body. Required fields for new rows: people need `company`; messages need `company` and `direction` (`out` or `in`); pending items need `kind` and `action`.

## Privacy

Your outreach data lives only in your own Cloudflare account. Nothing in this folder contains anyone's data: the screenshots and `seed.mjs` use fictional companies and people. Do not commit your filled-in `wrangler.toml` values if your repo is public; the AUD tag and email are not secrets, but there is no reason to publish them.
