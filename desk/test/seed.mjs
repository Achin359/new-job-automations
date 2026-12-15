// Fills a local desk with fictional sample data, for trying the page.
// Usage: node test/seed.mjs [base url, default http://localhost:8787]
import { readFileSync } from 'node:fs';
const U = process.argv[2] || 'http://localhost:8787';
const tok = JSON.parse(readFileSync(new URL('./tokens.json', import.meta.url), 'utf8')).owner;
const post = (p, b) => fetch(U + p, { method: 'POST', headers: { 'cf-access-jwt-assertion': tok, 'x-desk': '1', 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.status);
const day = n => { const d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); };
const at = (n, h = 10) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 11) + String(h).padStart(2, '0') + ':00:00+05:30';
const cos = [
  ['Northwind Robotics', 'Head of Product', 'Ashby', 'Remote (global)'], ['Lumen Health', 'Director of Product', 'Greenhouse', 'India'],
  ['Kestrel Data', 'Group Product Manager', 'Lever', 'India'], ['Harbor Pay', 'VP Product', 'LinkedIn Easy Apply', 'UK & Europe'],
  ['Atlas Freight', 'Principal PM', 'Workday', 'US'], ['Quill Learning', 'Head of Product', '', 'India'],
  ['Orchard Labs', 'Director of Product', 'Ashby', 'Remote (global)'], ['Tidewater AI', 'Staff PM, Platform', 'Greenhouse', 'US'],
  ['Saffron Retail', 'Head of Product', 'LinkedIn Easy Apply', 'India'], ['Beacon Mobility', 'Director, Product', 'Lever', 'UK & Europe']];
const first = ['Priya', 'Daniel', 'Meera', 'Tom', 'Ananya', 'Lucas', 'Sara', 'Rohan', 'Elena', 'Kabir', 'Nina', 'Arjun', 'Grace', 'Vikram', 'Hannah', 'Omar', 'Leah', 'Ishaan', 'Maya', 'Felix'];
const stages = ['Replied', 'Emailed', 'LinkedIn sent', 'LinkedIn accepted', 'Applied', 'Draft', 'Call booked', 'Emailed', 'Replied', 'Emailed'];
const personas = ['Recruiter / job poster', 'Hiring manager', 'Founder / CEO'];
const people = [], events = [], messages = [], pending = [];
let f = 0;
cos.forEach(([co, role, plat, region], i) => {
  const st = stages[i], applied = plat && st !== 'Draft' ? day(-10 + i % 4) : '';
  for (let k = 0; k < (st === 'Draft' ? 0 : 2 + (i % 2)); k++) {
    const name = first[f++ % first.length] + ' ' + 'ABCDEFGHJK'[(i + k) % 10] + '.', id = (co + '-' + k).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const replied = (st === 'Replied' || st === 'Call booked') && k === 0;
    const pst = replied ? st : st === 'Replied' || st === 'Call booked' ? 'Emailed' : st;
    people.push({ id, n: i + 1, company: co, role, location: region === 'India' ? 'Bengaluru (hybrid)' : 'Remote', region, applied, apply_platform: plat, person: name, title: ['Talent Partner', 'VP Product', 'CEO'][k], persona: personas[k],
      channel: 'Email + LinkedIn', stage: pst, emailed: day(-8 + k), emails_sent: 2, emails_bounced: 0, email_status: 'Delivered', linkedin: pst === 'LinkedIn accepted' ? 'Accepted' : 'Sent',
      replied: replied ? 'Yes' : 'No', reply_channel: replied ? 'Email' : '', reply_date: replied ? day(-1) : '', call_booked: st === 'Call booked' && k === 0 ? 'Yes' : 'No', call_date: st === 'Call booked' && k === 0 ? day(2) : '',
      next_followup: replied ? '' : day(k - 1), status: replied ? 'Replied: happy to talk, asked for availability.' : 'Day-0 email and day-3 follow-up sent; waiting.' });
    messages.push({ id: id + ':day0', person_id: id, company: co, direction: 'out', channel: 'Email', kind: 'day0', subject: role + ' at ' + co, body: 'Hi ' + name.split(' ')[0] + ', I applied for the ' + role + ' role. One line on why I fit. Would a short call work?', status: 'sent', at: at(-8 + k) });
    messages.push({ id: id + ':followup_1', person_id: id, company: co, direction: 'out', channel: 'Email', kind: 'followup_1', body: 'Hi ' + name.split(' ')[0] + ', I know your time is tight, and I would value 15 minutes of it. Would any day this week work?', status: 'sent', at: at(-5 + k) });
    events.push({ id: 'e-' + id + '-0', at: at(-8 + k), company: co, person: name, person_id: id, action: 'Email sent', channel: 'Email', detail: 'Day-0 email' });
    if (replied) { messages.push({ id: id + ':reply', person_id: id, company: co, direction: 'in', channel: 'Email', kind: 'reply', body: 'Thanks for reaching out. Happy to talk. What does your week look like?', status: 'sent', at: at(-1, 15) });
      events.push({ id: 'e-' + id + '-r', at: at(-1, 15), company: co, person: name, person_id: id, action: 'Reply received', channel: 'Email', detail: 'Happy to talk' }); }
  }
  if (!people.some(p => p.company === co)) people.push({ id: co.toLowerCase().replace(/[^a-z0-9]+/g, '-'), n: i + 1, company: co, role, region, stage: 'Draft', apply_platform: plat });
});
pending.push({ id: 'app-quill', kind: 'Application', company: 'Quill Learning', role: 'Head of Product', action: 'Submit the application on the careers page with the tailored resume, then send day-0 emails to the recruiter and the CEO.', needs: 'The form asks for your notice period and whether you can relocate to Pune.' });
pending.push({ id: 'fu-kestrel', kind: 'Day-3 follow-up', company: 'Kestrel Data', role: 'Group Product Manager', action: 'Send the day-3 follow-up to two people who have not replied, and a LinkedIn request with a note to each.', needs: '' });
pending.push({ id: 'li-orchard', kind: 'LinkedIn request', company: 'Orchard Labs', role: 'Director of Product', action: 'Send LinkedIn requests with notes to the hiring manager and the founder.', needs: '' });
const w = ms => new Promise(r => setTimeout(r, ms));
console.log('people', await post('/api/people', { people })); await w(300);
console.log('messages', await post('/api/messages', { messages })); await w(300);
console.log('events', await post('/api/events', { events })); await w(300);
console.log('pending', await post('/api/pending', { pending }));
