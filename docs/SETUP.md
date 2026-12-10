# Setup guide

Setup takes about five minutes and happens inside a normal Claude conversation.

1. **Add the skill** (see the README's quick start).
2. **Start a conversation** and say: `Set up job outreach`. Attach your resume if you have it.
3. **Confirm your proof points.** Claude lists what it found in your resume. Keep, fix or delete each one. Only confirmed items are ever used in messages.
4. **Answer two short batches of questions:** what you want (roles, locations, sectors, who never to contact) and how to send (email account, sign-off, booking link, channels, style rules).
5. **Optionally give screening answers** (experience, notice period, work authorisation, salary expectations). Anything you skip becomes a question at the moment a form asks for it.
6. **Check what you got:** `outreach-profile.md` and a `Job Outreach Tracker` sheet. Both are yours to edit.
7. **Try a dry run:** `Do a dry run of my job outreach`. Nothing is sent.

## Changing things later

Edit `outreach-profile.md` directly, or tell Claude: `Update my outreach profile: add Berlin to locations`.

## Draft-only mode

If Claude has no way to send email or open sites as you in the current session, it still scouts, maps people and drafts. You get subject lines, addresses and messages ready to paste.

## Troubleshooting

| Symptom | What to do |
|---|---|
| Claude asks setup questions again | It could not find your profile. Attach `outreach-profile.md` or tell it where the file is |
| Emails bounce | Normal for inferred addresses. The next run tries a second pattern, then LinkedIn |
| A site asks for a sign-in | Sign in yourself in your browser, then ask Claude to continue |
| The skill does not start | Mention it by name: "use the job outreach pipeline skill" |
