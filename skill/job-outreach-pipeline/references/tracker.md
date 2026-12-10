# Tracker

One spreadsheet, one row per person per role. A company with no contact yet gets one row with the person fields empty.

## Columns (in this order)

| # | Column | Notes |
|---|---|---|
| A | # | Role number; rows for the same role share it |
| B | Company | |
| C | Role | Title as posted |
| D | Location | Include work mode |
| E | Posted | Date the role was posted |
| F | Job link | |
| G | Fit | One line: why it fits, and any requirement gap |
| H | Person | Full name as on their profile |
| I | Their title | Add "(likely hiring manager, to verify)" when unsure |
| J | LinkedIn | Profile URL |
| K | Email used | The address actually sent to |
| L | Email confidence | High / medium / low, and why |
| M | Email subject | |
| N | Email body | As sent, without the signature |
| O | LinkedIn note | Under 300 characters |
| P | Follow-up 1 | Day 3 |
| Q | Follow-up 2 | Day 7 |
| R | Follow-up 3 | Day 12 |
| S | Approved | Yes / No |
| T | Status | See vocabulary below |
| U | Sent date | First touch |
| V | Next follow-up | A date, or `None (replied)` / `None (closed)` |
| W | Reply / notes | What they said, decisions, anything the next run needs |

## Status vocabulary

Always record the stage with its date, in this order as the role progresses:

`Draft` → `Applied (platform, date)` → `Emailed (date)` → `LinkedIn sent (date)` → `LinkedIn accepted` or `Email only` → `Replied (date, summary)` → `Call booked (date)`

Side states: `Paused (reason)`, `Closed (reason)`, `Skipped (reason)`, `Bounced (address tried)`.

A run that stops halfway must still leave every row in a true state, so update Status as each action completes rather than at the end.

## Reading and writing

- Read once per run and select only the columns you need. Email bodies are long; leave them out unless you are about to send or rewrite them.
- When writing through a browser, add whole rows in one paste and then read the range back to confirm the row count and values. Typed tab characters usually do not split into cells.
- Change single cells for status updates. Never overwrite a column wholesale from a partial read: some readers drop cells whose type differs from the rest of the column.
- Before changing anything in bulk, note what you are about to change, and after writing, compare with what you intended.
