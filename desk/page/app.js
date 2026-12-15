(function(){
'use strict';
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var APPROVE=['Approve','Hold for later','Skip'];
var CHOICES=['Draft a reply for me','Keep following up','Stop all outreach',"I'll handle it myself"];
var D=null,S={approvals:{},decisions:{}},LR=[],shown=0;
function $(id){return document.getElementById(id)}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function fd(s){if(!s)return'';var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s);if(!m)return String(s);return (+m[3])+' '+MON[+m[2]-1]}
function ft(s){if(!s)return'';if(String(s).indexOf('T')<0)return fd(s);var t=new Date(s);if(isNaN(t))return String(s);return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true}).format(t)}
function today(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
function api(path,opt,tries){opt=opt||{};opt.credentials='same-origin';opt.cache='no-store';opt.headers={'x-desk':'1','content-type':'application/json'};tries=tries||0;return fetch(path,opt).then(function(r){if(r.status>=500&&tries<3)return new Promise(function(ok){setTimeout(ok,1300)}).then(function(){return api(path,opt,tries+1)});if(!r.ok)throw new Error(r.status===403?'not signed in (403)':'request failed ('+r.status+')');return r.json()})}
function banner(m){var b=$('banner');b.textContent=m||'';b.style.display=m?'block':'none'}
function pct(a,b){return b?Math.round(100*a/b):0}
function isP(c){return !!c.person}
function onLI(c){return ['Sent','Accepted','Connected'].indexOf(c.linkedin)>=0}
function con(c){return isP(c)&&((+c.emails_sent||0)>0||onLI(c))}
function rea(c){return con(c)&&(c.replied==='Yes'||((+c.emails_sent||0)>0&&c.email_status==='Delivered')||['Accepted','Connected'].indexOf(c.linkedin)>=0)}
function dd(a,b){function p(s){var x=String(s).slice(0,10).split('-');return Date.UTC(+x[0],+x[1]-1,+x[2])}return Math.round((p(b)-p(a))/864e5)}
function grp(rows,key){var m={},o=[];rows.forEach(function(r){var k=key(r);if(!m[k]){m[k]=[];o.push(m[k])}m[k].push(r)});return o}
function r1(v){return Math.round(10*v)/10}
function stats(vals){var v=vals.filter(function(x){return x!=null&&isFinite(x)&&x>=0}).sort(function(a,b){return a-b});if(!v.length)return null;var n=v.length,med=n%2?v[(n-1)/2]:(v[n/2-1]+v[n/2])/2,sum=0;v.forEach(function(x){sum+=x});return {n:n,med:r1(med),avg:r1(sum/n),max:r1(v[n-1])}}
function minOf(rows,f){var m=null;rows.forEach(function(r){var x=f(r);if(x&&(m===null||x<m))m=x});return m}
function analytics(C,L){
  var people=C.filter(con),A={};
  var ps=[['Contacted',people.length],['Reached',people.filter(rea).length],['Replied',people.filter(function(c){return c.replied==='Yes'}).length],['Call booked',people.filter(function(c){return c.call_booked==='Yes'}).length]];
  A.fp=ps.map(function(s,i){return {step:s[0],n:s[1],first:pct(s[1],ps[0][1]),prev:i?pct(s[1],ps[i-1][1]):100}});
  var live=C.filter(function(c){return c.stage!=='Skipped'}),by=grp(live,function(c){return c.company});
  function some(f){return by.filter(function(v){return v.some(f)}).length}
  var cs=[['Tracked',by.length],['Applied or contacted',some(function(c){return c.applied||con(c)})],['Contacted',some(con)],['Reached',some(rea)],['Replied',some(function(c){return c.replied==='Yes'})],['Call booked',some(function(c){return c.call_booked==='Yes'})]];
  A.fc=cs.map(function(s,i){return {step:s[0],n:s[1],first:pct(s[1],cs[0][1]),prev:i?pct(s[1],cs[i-1][1]):100}});
  A.applied=some(function(c){return c.applied});
  var timed=L.filter(function(e){return String(e.at||'').indexOf('T')>0});
  function first(rows,test){var a=rows.filter(test).map(function(e){return String(e.at)}).sort();return a[0]}
  function span(a,b){return (new Date(b)-new Date(a))/864e5}
  var T=[];
  function add(name,src,vals){var s=stats(vals);if(s)T.push({name:name,src:src,s:s})}
  add('Role drafted to applied','log',grp(timed.filter(function(e){return e.company}),function(e){return e.company}).map(function(v){var a=first(v,function(e){return /^Role (drafted|scouted)/.test(e.action)}),b=first(v,function(e){return e.action==='Applied'});return a&&b?span(a,b):null}));
  add('Applied to first email','contacts',by.map(function(v){var a=minOf(v,function(c){return c.applied}),b=minOf(v,function(c){return c.emailed});return a&&b?dd(a,b):null}));
  add('First email to reply','contacts',live.filter(function(c){return c.replied==='Yes'&&c.emailed&&c.reply_date}).map(function(c){return dd(c.emailed,c.reply_date)}));
  add('Reply to your response','log',grp(timed.filter(function(e){return e.person}),function(e){return e.person}).map(function(v){var a=first(v,function(e){return e.action==='Reply received'});var b=a&&first(v,function(e){return e.action==='Reply sent'&&String(e.at)>a});return a&&b?span(a,b):null}));
  add('Reply to call booked','contacts',live.filter(function(c){return c.call_booked==='Yes'&&c.reply_date&&c.call_date}).map(function(c){return dd(c.reply_date,c.call_date)}));
  A.tat=T;
  var t=today(),open=C.filter(function(c){return con(c)&&c.replied!=='Yes'&&['Skipped','Paused'].indexOf(c.stage)<0});
  function age(c){var s=c.emailed||c.applied;return s?dd(s,t):null}
  var bands=[['0 to 2 days',0,2],['3 to 6 days',3,6],['7 to 11 days',7,11],['12 days or more',12,1e9]];
  A.age=bands.map(function(b){var n=open.filter(function(c){var a=age(c);return a!=null&&a>=b[1]&&a<=b[2]}).length;return {band:b[0],n:n,p:pct(n,open.length)}});
  var nd=open.filter(function(c){return age(c)==null}).length;if(nd)A.age.push({band:'No date on file',n:nd,p:pct(nd,open.length)});
  return A}
function bars(id,rows,val,label,text){var B=$(id);B.textContent='';var mx=Math.max.apply(null,rows.map(val).concat([1e-9]));rows.forEach(function(r){var d=el('div','bar');d.appendChild(el('span',null,label(r)));var tr=el('span','tr'),f=el('span','fl');f.style.width=Math.min(100,100*val(r)/mx)+'%';tr.appendChild(f);d.appendChild(tr);d.appendChild(el('span','v',text(r)));B.appendChild(d)})}
function stateText(mine,what){return !mine?'Nothing saved yet.':'Saved '+ft(mine.at)+': '+mine.choice+'. '+(mine.done===true?'Claude has acted on it.':'Waiting for '+what+'.')}
function controls(card,opts,mine,ph,label,onSave){
  var w=el('div','ctl'),sel=el('select'),note=el('textarea'),btn=el('button','pri',label),st=el('div','state');
  sel.appendChild(new Option('Choose',''));opts.forEach(function(o){sel.appendChild(new Option(o,o))});
  sel.value=mine&&opts.indexOf(mine.choice)>=0?mine.choice:'';note.value=mine&&mine.note?mine.note:'';note.placeholder=ph;btn.type='button';btn.disabled=!sel.value;
  sel.addEventListener('change',function(){btn.disabled=!sel.value});
  btn.addEventListener('click',function(){btn.disabled=true;st.className='state';st.textContent='Saving...';onSave(sel.value,note.value.trim()).then(function(m){st.className='state ok';st.textContent=m;btn.disabled=!sel.value}).catch(function(e){st.className='state bad';st.textContent='Not saved: '+e.message+'. Try again.';btn.disabled=!sel.value})});
  w.appendChild(sel);w.appendChild(note);w.appendChild(btn);card.appendChild(w);card.appendChild(st);return {sel:sel,st:st,btn:btn}}
function choiceRow(card,opts,mine,ph,onSave){var note=el('textarea','qnote');note.rows=2;note.placeholder=ph;if(mine&&mine.note)note.value=mine.note;card.appendChild(note);
  var row=el('div','qacts sm'),st=el('div','state');opts.forEach(function(o,i){var b=el('button','kb2'+(mine&&mine.choice===o[0]?' cur':'')+(i===0?' go':''),o[1]);b.type='button';b.addEventListener('click',function(){row.querySelectorAll('button').forEach(function(x){x.disabled=true});st.className='state';st.textContent='Saving...';onSave(o[0],note.value.trim()).then(function(m){st.className='state ok';st.textContent=m}).catch(function(e){st.className='state bad';st.textContent='Not saved: '+e.message+'. Try again.';row.querySelectorAll('button').forEach(function(x){x.disabled=false})})});row.appendChild(b)});
  card.appendChild(row);card.appendChild(st);return {st:st}}
function saveApproval(x,choice,note){return api('/api/state',{method:'POST',body:JSON.stringify({type:'approvals',id:x.id,doc:{item:x.action,kind:x.kind,company:x.company,choice:choice,note:note,at:new Date().toISOString(),done:false}})}).then(function(s){S=s;return stateText(S.approvals[x.id],'Claude')})}

var ME={'Email sent':1,'Day-0 email sent':1,'Follow-up sent':1,'LinkedIn request sent':1,'LinkedIn message sent':1,'Reply sent':1};
var THEM={'Reply received':1,'Auto-reply received':1};
var BAD={'Email bounced':1,'Bounce':1,'Application rejected':1,'Application blocked':1,'Message blocked':1};
var SKIP={'Run summary':1,'Running totals':1,'Dashboard rebuilt':1,'Rules updated':1,'Rule changed':1,'Gmail signature updated':1,'Run stopped':1,'Run check':1,'Scouting':1,'Dashboard moved':1,'LinkedIn requests carried':1,'Drafts simplified':1,'Follow-ups prepared':1};
function kindOf(a){if(ME[a])return 'me';if(THEM[a])return 'them';if(BAD[a])return 'bad';if(SKIP[a])return null;return 'ev'}
function pendFor(company){return D?D.pending.filter(function(p){return p.company===company}):[]}
var TC={};
function fetchThread(q){if(TC[q])return Promise.resolve(TC[q]);return api('/api/thread?'+q).then(function(r){TC[q]=r;return r})}
var KL={day0:'Day-0 email',linkedin_note:'LinkedIn note',followup_1:'Follow-up 1',followup_2:'Follow-up 2',followup_3:'Follow-up 3',reply:'Reply'};
function items(r){var ms=r.messages||[],hasOut=ms.some(function(m){return m.direction==='out'&&m.status==='sent'}),hasIn=ms.some(function(m){return m.direction==='in'});
  var ev=(r.events||[]).filter(function(e){var k=kindOf(e.action);if(!k)return false;if(k==='me'&&hasOut)return false;if(k==='them'&&hasIn)return false;return true}).map(function(e){return {at:String(e.at||''),e:e}});
  var mm=ms.map(function(m){return {at:m.status==='draft'?'~':String(m.at||''),m:m}});
  return ev.concat(mm).sort(function(a,b){return a.at.localeCompare(b.at)})}
function dayKey(s){if(!s||String(s).indexOf('T')<0)return String(s||'').slice(0,10);return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(s))}
function dayLabel(k){if(!k)return 'Undated';var td=today();if(k===td)return 'Today';var y=new Date(Date.parse(td)-864e5).toISOString().slice(0,10);if(k===y)return 'Yesterday';var d=new Date(k+'T12:00:00Z');return new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(d)}
function tm(s){if(!s||String(s).indexOf('T')<0)return '';return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(s))}
function pname(id,fallback){if(D&&id){for(var i=0;i<D.contacts.length;i++)if(D.contacts[i].id===id)return D.contacts[i].person||fallback}return fallback||''}
function initials(n){var p=String(n||'?').replace(/[^A-Za-z ]/g,'').trim().split(/\s+/);return ((p[0]||'?')[0]+(p[1]?p[1][0]:'')).toUpperCase()}
function chanChip(c){if(!c)return null;var x=el('span','chn '+(/linked/i.test(c)?'li':'em'),/linked/i.test(c)?'LinkedIn':c);return x}
function bodyBlock(txt){var w=el('div','mb2');var t=el('div','tx',txt||'');w.appendChild(t);if(String(txt||'').length>420||String(txt||'').split('\n').length>7){t.classList.add('clamp');var b=el('button','tlink','Show all');b.type='button';b.addEventListener('click',function(){var c=t.classList.toggle('clamp');b.textContent=c?'Show all':'Show less'});w.appendChild(b)}return w}
function msgEl(m,draft){var out=m.direction!=='in',who=pname(m.person_id,m.person||'');
  var d=el('div','msg '+(draft?'draft':out?'me':'them')),h=el('div','mh');
  if(!out)h.appendChild(el('span','av',initials(who)));
  h.appendChild(el('b','mw',out?(draft?'Draft':'You'):(who||'They')));
  if(out&&who)h.appendChild(el('span','muted','to '+who.split(' ')[0]));
  var cc=chanChip(m.channel);if(cc)h.appendChild(cc);
  if(KL[m.kind]&&m.kind!=='reply')h.appendChild(el('span','kd2',KL[m.kind]));
  if(m.status==='failed')h.appendChild(el('span','chip w','Failed'));
  if(!draft)h.appendChild(el('span','tm',tm(m.at)));
  d.appendChild(h);if(m.subject)d.appendChild(el('div','sj',m.subject));d.appendChild(bodyBlock(m.body));return d}
function evEl(e){var k=kindOf(e.action);if(k==='me'||k==='them'){return msgEl({direction:k==='me'?'out':'in',person_id:e.person_id,person:e.person,channel:e.channel,body:e.detail||e.action,at:e.at,kind:''},false)}
  var r=el('div','evr '+(k==='bad'?'bad':''));r.appendChild(el('i'));var s=el('span',null,e.action+(e.person&&k!=='ev'?'':'')+(e.detail?': '+e.detail:''));r.appendChild(s);var t=tm(e.at);if(t)r.appendChild(el('span','tm',t));return r}
function renderList(t,list,pend){t.textContent='';var sent=list.filter(function(it){return !(it.m&&it.m.status==='draft')}),drafts=list.filter(function(it){return it.m&&it.m.status==='draft'});
  if(!sent.length&&!drafts.length&&!pend.length){t.appendChild(el('div','evr','Nothing logged yet.'));return}
  var last=null;sent.forEach(function(it){var k=dayKey(it.at);if(k!==last){t.appendChild(el('div','dday',dayLabel(k)));last=k}t.appendChild(it.e?evEl(it.e):msgEl(it.m,false))});
  if(drafts.length||pend.length){var w=el('div','drafts');w.appendChild(el('div','dday','Not sent yet'));drafts.forEach(function(it){w.appendChild(msgEl(it.m,true))});
    pend.forEach(function(p){var d=el('div','msg wait');var h=el('div','mh');h.appendChild(el('b','mw','Waiting on you'));h.appendChild(el('span','kd2',KINDN&&KINDN[p.kind]||p.kind));d.appendChild(h);d.appendChild(bodyBlock(p.action));if(p.needs)d.appendChild(el('div','need',p.needs));w.appendChild(d)});t.appendChild(w)}}
function showThread(box,q,drafts,limit){box.textContent='';var t=el('div','thr');t.appendChild(el('div','evr','Loading the conversation...'));box.appendChild(t);
  (q?fetchThread(q):Promise.resolve({events:[],messages:[]})).then(function(r){var list=items(r),pend=(drafts||[]).concat(q&&q.indexOf('company=')===0?(r.pending||[]).filter(function(p){return !(drafts||[]).some(function(d){return d.id===p.id})}):[]);
    var sent=list.filter(function(it){return !(it.m&&it.m.status==='draft')}),dr=list.filter(function(it){return it.m&&it.m.status==='draft'});
    function draw(all){var l=all||sent.length<=limit?sent:sent.slice(-limit);renderList(t,l.concat(dr),pend)}
    draw(false);
    if(sent.length>limit){var bt=el('button','tlink older','Show '+(sent.length-limit)+' earlier');bt.type='button';var full=false;bt.addEventListener('click',function(){full=!full;draw(full);bt.textContent=full?'Show latest only':'Show '+(sent.length-limit)+' earlier'});box.insertBefore(bt,t)}
  }).catch(function(e){t.textContent='';t.appendChild(el('div','evr bad','Could not load the conversation: '+e.message))})}
function convToggle(card,q,drafts){var bt=el('button','tlink','Show conversation');bt.type='button';var box=el('div');box.style.marginTop='6px';var open=false;
  bt.addEventListener('click',function(){open=!open;if(open){showThread(box,q,drafts,4);bt.textContent='Hide conversation'}else{box.textContent='';bt.textContent='Show conversation'}});card.appendChild(bt);card.appendChild(box)}
var ORDER=['Joined','Offer','Interview','Call booked','Replied','Referred','LinkedIn accepted','LinkedIn sent','Emailed','Applied','Draft','Paused','Skipped'];
function best(rows){var b=null;rows.forEach(function(c){var i=ORDER.indexOf(c.stage);if(i>=0&&(b===null||i<b))b=i});return b===null?'':ORDER[b]}
var COLS=[
  {k:'prep',t:'To apply',d:'Role found, nothing sent yet'},
  {k:'applied',t:'Applied',d:'Application in, outreach not started'},
  {k:'out',t:'Reaching out',d:'Emails or LinkedIn requests sent'},
  {k:'conn',t:'Connected',d:'LinkedIn accepted or referred'},
  {k:'rep',t:'Replied',d:'Someone answered, your call'},
  {k:'talk',t:'Calls and interviews',d:'Call booked, interview, offer'},
  {k:'closed',t:'Closed',d:'Rejected, paused or skipped'}];
var STG={Joined:'talk',Offer:'talk',Interview:'talk','Call booked':'talk',Replied:'rep',Referred:'conn','LinkedIn accepted':'conn','LinkedIn sent':'out',Emailed:'out',Applied:'applied',Draft:'prep',Paused:'closed',Skipped:'closed'};
var POPEN={},BSHOW={},ORDERED=[],CUR=null;
function lastAt(company){var m='';D.log.forEach(function(e){if(e.company===company&&String(e.at)>m)m=String(e.at)});return m}
function chans(c){var o=[];if((+c.emails_sent||0)>0)o.push('Email');if(onLI(c))o.push('LinkedIn');return o}
function rejected(company){return D.log.some(function(e){return e.company===company&&e.action==='Application rejected'})}
function openCalls(rows){return rows.filter(function(c){var d=S.decisions[c.id];return c.replied==='Yes'&&(!d||!d.choice)})}
function openPend(pend){return pend.filter(function(p){var a=S.approvals[p.id];return !a||!a.choice})}
function groups(){return grp(D.contacts,function(c){return c.company}).map(function(rows){var co=rows[0].company,st=best(rows),col=STG[st]||'prep';
    if(rejected(co)&&['talk','rep'].indexOf(col)<0)col='closed';
    var pend=pendFor(co);return {co:co,rows:rows,st:st,col:col,last:lastAt(co),pend:pend,waits:openPend(pend).length+openCalls(rows).length}})}
function board(){if(!D)return;var q=$('bq').value.toLowerCase(),f=$('bf').value,rg=$('region').value,showC=$('bclosed').checked,B=$('board');B.textContent='';ORDERED=[];
  var G=groups().filter(function(g){if(q&&[g.co].concat(g.rows.map(function(c){return [c.person,c.role,c.title,c.status].join(' ')})).join(' ').toLowerCase().indexOf(q)<0)return false;
    if(rg&&!g.rows.some(function(c){return c.region===rg}))return false;
    if(f==='wait')return g.waits>0||g.pend.length>0;if(f==='act')return g.rows.some(con);if(f==='rep')return g.rows.some(function(c){return c.replied==='Yes'});return true});
  G.sort(function(a,b){return (b.waits>0)-(a.waits>0)||b.last.localeCompare(a.last)||a.co.localeCompare(b.co)});
  var n=0;COLS.forEach(function(C){if(C.k==='closed'&&!showC)return;var L=G.filter(function(g){return g.col===C.k}),col=el('div','bcol'),h=el('div','bh');n+=L.length;
    h.appendChild(el('b',null,C.t));h.appendChild(el('span','chip',String(L.length)));var w=L.filter(function(g){return g.waits>0||g.pend.length>0}).length;if(w)h.appendChild(el('span','chip w',w+' need you'));
    col.appendChild(h);col.appendChild(el('div','bd',C.d));
    var lim=BSHOW[C.k]||20;L.slice(0,lim).forEach(function(g){g.colT=C.t;g.colK=C.k;ORDERED.push(g);col.appendChild(bcard(g))});
    if(L.length>lim){var mb=el('button','tlink','Show '+Math.min(20,L.length-lim)+' more');mb.type='button';mb.addEventListener('click',function(){BSHOW[C.k]=lim+20;board()});col.appendChild(mb)}
    if(!L.length)col.appendChild(el('div','bd','Nothing here.'));
    B.appendChild(col)});
  $('bcount').textContent=n+' companies'+(showC?'':' (closed hidden)');if(CUR)drawer(CUR,true);if(VIEW==='today'&&$('qcard')&&!CUR)renderToday()}
function bcard(g){var d=el('div','kc'+(g.waits||g.pend.length?' kw':'')+(CUR===g.co?' open':'')),hd=el('div','kh');d.dataset.co=g.co;
  var t=el('div','top');t.appendChild(el('span','co',g.co));if(g.st)t.appendChild(el('span','chip '+(cls[g.st]||''),g.st));hd.appendChild(t);
  var roles=uniqv(g.rows.map(function(c){return c.role}));if(roles.length)hd.appendChild(el('div','kr',roles.join(', ')));
  var m=el('div','km'),ppl=g.rows.filter(isP),src=uniqv(g.rows.map(function(c){return c.apply_platform}));
  m.appendChild(el('span','chip',src.length?'via '+src.join(', '):'Not applied'));
  m.appendChild(el('span','chip',ppl.length+(ppl.length===1?' person':' people')));
  uniqv([].concat.apply([],ppl.map(chans))).forEach(function(x){m.appendChild(el('span','chip a',x))});
  var reps=ppl.filter(function(c){return c.replied==='Yes'}).length;if(reps)m.appendChild(el('span','chip g',reps+(reps===1?' reply':' replies')));
  if(g.waits)m.appendChild(el('span','chip w',g.waits+' waiting on you'));else if(g.pend.length)m.appendChild(el('span','chip w',g.pend.length+' prepared'));
  hd.appendChild(m);
  var nx=minOf(ppl.filter(function(c){return c.replied!=='Yes'}),function(c){return c.next_followup});
  hd.appendChild(el('div','kd',(g.last?'Last activity '+ft(g.last):'No activity yet')+(nx?' · next follow-up '+fd(nx):'')));
  hd.addEventListener('click',function(){go(g.co)});hd.setAttribute('role','button');hd.tabIndex=0;hd.setAttribute('aria-label','Open '+g.co);
  hd.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();go(g.co)}});
  d.appendChild(hd);return d}
function bbody(g){var k=el('div','kb');var h0=el('div','ks','Roles');h0.id='ds-roles';k.appendChild(h0);
  grp(g.rows,function(c){return c.role||''}).forEach(function(rr){var r0=rr[0];k.appendChild(el('div','kt',(r0.role||'Role not set')));
    k.appendChild(el('div','muted',[r0.location,r0.applied?'applied '+fd(r0.applied)+(r0.apply_platform?' on '+r0.apply_platform:''):'not applied'].filter(Boolean).join(' · ')))});
  if(g.pend.length){var h1=el('div','ks','Waiting for your approval');h1.id='ds-approve';k.appendChild(h1);
    g.pend.forEach(function(x){var c=el('div','kp');var t=el('div','top');t.appendChild(el('span','chip a',x.kind));if(x.role)t.appendChild(el('span','muted',x.role));c.appendChild(t);
      c.appendChild(el('div',null,x.action));if(x.needs)c.appendChild(el('div','need','Needs your input: '+x.needs));
      var mine=S.approvals[x.id];var ct=choiceRow(c,[['Approve','Approve'],['Hold for later','Not now'],['Skip','Skip it']],mine,x.needs?'Type your answers here':'Optional note or edits for Claude',function(choice,note){return saveApproval(x,choice,note).then(function(m){setTimeout(board,900);return m})});ct.st.textContent=stateText(mine,'Claude');k.appendChild(c)})}
  var ppl=g.rows.filter(isP);var h2=el('div','ks',ppl.length?'People ('+ppl.length+')':'No contacts mapped yet');h2.id='ds-people';k.appendChild(h2);
  ppl.forEach(function(c){var pw=el('div','tp'),pr=el('div','trow'),po=!!POPEN[c.id];
    pr.appendChild(el('span','car',po?'▾':'▸'));pr.appendChild(el('span',null,c.person));if(c.title)pr.appendChild(el('span','muted',c.title));
    chans(c).forEach(function(x){pr.appendChild(el('span','chip a',x))});if(c.stage)pr.appendChild(el('span','chip '+(cls[c.stage]||''),c.stage));
    pr.addEventListener('click',function(){POPEN[c.id]=!POPEN[c.id];drawer(CUR,true)});pw.appendChild(pr);
    if(c.replied==='Yes'){var mine=S.decisions[c.id],dc=el('div','kp');dc.appendChild(el('div','need','Replied'+(c.reply_date?' '+fd(c.reply_date):'')+(c.reply_channel?' on '+c.reply_channel:'')+'. Outreach to them has stopped. What next?'));
      var ct=choiceRow(dc,[['Draft a reply for me','Draft a reply for me'],['Keep following up','Keep following up'],["I'll handle it myself","I'll handle it"],['Stop all outreach','Stop outreach']],mine,'Note for Claude (optional)',function(choice,note){return api('/api/state',{method:'POST',body:JSON.stringify({type:'decisions',id:c.id,doc:{person:c.person,company:c.company,choice:choice,note:note,at:new Date().toISOString(),done:false}})}).then(function(s){S=s;setTimeout(board,900);return stateText(S.decisions[c.id],'the next run')})});
      ct.st.textContent=mine?stateText(mine,'the next run'):'No call saved yet.';pw.appendChild(dc)}
    if(po){var dt=el('div','tdet');if(c.status)dt.appendChild(el('div','sum',c.status));var meta=[];if(c.persona)meta.push(c.persona);if(c.next_followup&&c.replied!=='Yes')meta.push('Next follow-up '+fd(c.next_followup));if(c.call_date)meta.push('Call '+fd(c.call_date));if(meta.length)dt.appendChild(el('div','muted',meta.join(' · ')));
      var tb=el('div','s6');showThread(tb,'person='+encodeURIComponent(c.id),[],6);dt.appendChild(tb);pw.appendChild(dt)}
    k.appendChild(pw)});
  var h3=el('div','ks','Conversation with the company');h3.id='ds-conv';k.appendChild(h3);var cb=el('div'),pp=g.rows.filter(isP);if(pp.length>1){var fr=el('div','pf'),cur='';var opts=[['','Everyone']].concat(pp.map(function(c){return [c.id,c.person]}));opts.forEach(function(o){var b=el('button','pfb'+(o[0]===''?' on':''),o[1]);b.type='button';b.addEventListener('click',function(){fr.querySelectorAll('.pfb').forEach(function(x){x.classList.remove('on')});b.classList.add('on');showThread(cb,o[0]?'person='+encodeURIComponent(o[0]):'company='+encodeURIComponent(g.co),[],8)});fr.appendChild(b)});k.appendChild(fr)}showThread(cb,'company='+encodeURIComponent(g.co),[],8);k.appendChild(cb);
  return k}

function uniqv(a){var o=[];a.forEach(function(x){if(x&&o.indexOf(x)<0)o.push(x)});return o}
var NS='http://www.w3.org/2000/svg';
function sv(t,a,txt){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;return e}
var COVE=['#257de0','#f47230','#00b894','#f2a600','#ee7fac','#008a17','#6a4ce2'];
function flow(){var box=$('flow');box.textContent='';var P=D.contacts.filter(con);if(!P.length){box.appendChild(el('div','muted','No one contacted yet.'));return}
  var srcCount={};P.forEach(function(c){var s=c.applied?(c.apply_platform||'Applied, platform not set'):'No application';srcCount[s]=(srcCount[s]||0)+1});
  var top=Object.keys(srcCount).sort(function(a,b){return srcCount[b]-srcCount[a]});var keep=top.slice(0,5);
  function sOf(c){var s=c.applied?(c.apply_platform||'Applied, platform not set'):'No application';return keep.indexOf(s)>=0?s:'Other'}
  function cOf(c){var e=(+c.emails_sent||0)>0,l=onLI(c);return e&&l?'Email and LinkedIn':e?'Email only':'LinkedIn only'}
  function oOf(c){return c.call_booked==='Yes'?'Call booked':c.replied==='Yes'?'Replied':rea(c)?'Reached, no reply':'Not reached'}
  var cols=[[],[],[]],fns=[sOf,cOf,oOf];P.forEach(function(c){fns.forEach(function(f,i){var v=f(c);if(cols[i].indexOf(v)<0)cols[i].push(v)})});
  var oo=['Call booked','Replied','Reached, no reply','Not reached'];cols[2].sort(function(a,b){return oo.indexOf(a)-oo.indexOf(b)});
  var W=760,H=Math.max(220,30+P.length*1.2+cols[0].length*10),gap=10,xs=[150,380,610],nw=10,N=P.length;
  var avail=H-20-gap*6,sc=avail/N,nodes=cols.map(function(col,i){var y=10;return col.map(function(v){var n=P.filter(function(c){return fns[i](c)===v}).length,h=Math.max(2,n*sc),o={v:v,n:n,y:y,h:h,in:0,out:0};y+=h+gap;return o})});
  var svg=sv('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'Flow of contacted people from source to channel to outcome'});
  function nd(i,v){return nodes[i].filter(function(n){return n.v===v})[0]}
  [0,1].forEach(function(i){var pairs={};P.forEach(function(c){var k=fns[i](c)+'|'+fns[i+1](c);pairs[k]=(pairs[k]||0)+1});
    Object.keys(pairs).sort(function(a,b){var A=a.split('|'),B=b.split('|');return cols[i].indexOf(A[0])-cols[i].indexOf(B[0])||cols[i+1].indexOf(A[1])-cols[i+1].indexOf(B[1])}).forEach(function(k){var a=k.split('|'),n=pairs[k],s=nd(i,a[0]),t=nd(i+1,a[1]),h=n*sc,y1=s.y+s.out+h/2,y2=t.y+t.in+h/2;s.out+=h;t.in+=h;
      var x1=xs[i]+nw,x2=xs[i+1],mx=(x1+x2)/2,col=i===0?COVE[cols[0].indexOf(a[0])%COVE.length]:(a[1]==='Call booked'||a[1]==='Replied'?'#0aac23':'#878787');
      var p=sv('path',{d:'M'+x1+' '+y1+' C'+mx+' '+y1+','+mx+' '+y2+','+x2+' '+y2,stroke:col,'stroke-opacity':'.35','stroke-width':Math.max(1,h),fill:'none'});p.appendChild(sv('title',{},a[0]+' to '+a[1]+': '+n));svg.appendChild(p)})});
  nodes.forEach(function(col,i){col.forEach(function(n,j){var fill=i===0?COVE[j%COVE.length]:i===2?(n.v==='Call booked'||n.v==='Replied'?'#0aac23':n.v==='Reached, no reply'?'#878787':'#c2c2c2'):'#878787';
    svg.appendChild(sv('rect',{x:xs[i],y:n.y,width:nw,height:n.h,rx:2,fill:fill}));
    var tx=i===0?xs[i]-6:xs[i]+nw+6,an=i===0?'end':'start',ty=n.y+n.h/2;svg.appendChild(sv('text',{x:tx,y:ty-1,'text-anchor':an,'dominant-baseline':'middle'},n.v));svg.appendChild(sv('text',{x:tx,y:ty+12,'text-anchor':an,'dominant-baseline':'middle',class:'m'},n.n+' · '+pct(n.n,N)+'%'))})});
  box.appendChild(svg)}
function heat(){var box=$('heat');box.textContent='';var P=D.contacts.filter(con);var rows=uniqv(P.map(function(c){return c.persona||'Not set'}));var colsH=['Email only','LinkedIn only','Email and LinkedIn','All'],short={'Email only':'Email','LinkedIn only':'LinkedIn','Email and LinkedIn':'Both','All':'All'};
  function ch(c){var e=(+c.emails_sent||0)>0,l=onLI(c);return e&&l?'Email and LinkedIn':e?'Email only':'LinkedIn only'}
  var t=el('table','hm'),hr=el('tr');hr.appendChild(el('th'));colsH.forEach(function(x){var th=el('th',null,short[x]);th.title=x;hr.appendChild(th)});t.appendChild(hr);
  rows.concat(['All']).forEach(function(r){var tr=el('tr');tr.appendChild(el('td','l',r));colsH.forEach(function(cn){var g=P.filter(function(c){return (r==='All'||(c.persona||'Not set')===r)&&(cn==='All'||ch(c)===cn)}),n=g.length,rp=g.filter(function(c){return c.replied==='Yes'}).length,td=el('td','c');
      if(n){var v=pct(rp,n);td.style.background='rgba(37,125,224,'+(0.08+0.8*v/100)+')';if(v>=50)td.style.color='#fff';td.appendChild(document.createTextNode(v+'%'));td.appendChild(el('small',null,rp+' of '+n))}else td.appendChild(el('small',null,'none'));tr.appendChild(td)});t.appendChild(tr)});
  box.appendChild(t)}
function funnel(A){var box=$('funnel');box.textContent='';var w=el('div','fun'),mx=A.fp[0].n||1;A.fp.forEach(function(s,i){if(i)w.appendChild(el('div','cv',s.prev+'% of previous step'));var b=el('div','st',s.step+' · '+s.n);b.style.width=Math.max(24,100*s.n/mx)+'%';w.appendChild(b)});box.appendChild(w)}
var TLALL=false;
function tline(){var box=$('tline');box.textContent='';var ev=D.log.filter(function(e){return e.company&&kindOf(e.action)&&String(e.at).indexOf('T')>0});if(!ev.length){box.appendChild(el('div','muted','No dated activity yet.'));$('tlmore').style.display='none';return}
  var byc=grp(ev,function(e){return e.company}).map(function(v){return {co:v[0].company,ev:v,last:v.map(function(e){return String(e.at)}).sort().pop()}}).sort(function(a,b){return b.last.localeCompare(a.last)});
  var list=TLALL?byc:byc.slice(0,12);$('tlmore').style.display=byc.length>12?'':'none';$('tlmore').textContent=TLALL?'Show fewer':'Show all '+byc.length+' companies';
  var t0=Math.min.apply(null,ev.map(function(e){return +new Date(e.at)})),t1=Date.now(),L=170,R=750,rh=24,H=list.length*rh+30;
  var svg=sv('svg',{viewBox:'0 0 760 '+H,role:'img','aria-label':'Timeline of touches per company'});
  function X(t){return L+(R-L)*(t-t0)/Math.max(1,t1-t0)}
  for(var d=new Date(t0);+d<=t1;d=new Date(+d+864e5)){var x=X(+d);if(d.getUTCDay()===1||+d===t0){svg.appendChild(sv('line',{x1:x,x2:x,y1:4,y2:H-22,stroke:'#878787','stroke-opacity':'.2'}));svg.appendChild(sv('text',{x:x,y:H-8,'text-anchor':'middle',class:'m'},ft(new Date(+d).toISOString().slice(0,10))))}}
  var colr={me:'#257de0',them:'#0aac23',ev:'#878787',bad:'#ec4647'};
  list.forEach(function(g,i){var y=14+i*rh;var nm=g.co.length>24?g.co.slice(0,23)+'…':g.co;svg.appendChild(sv('text',{x:L-10,y:y+4,'text-anchor':'end'},nm));svg.appendChild(sv('line',{x1:L,x2:R,y1:y,y2:y,stroke:'#878787','stroke-opacity':'.25'}));
    g.ev.forEach(function(e){var k=kindOf(e.action),c=sv('circle',{cx:X(+new Date(e.at)),cy:y,r:k==='them'?6:4.5,fill:colr[k],'fill-opacity':k==='ev'?'.7':'1'});c.appendChild(sv('title',{},ft(e.at)+': '+e.action+(e.person?' · '+e.person:'')));svg.appendChild(c)})});
  box.appendChild(svg)}
function render(){
  var C=D.contacts,L=D.log,P=D.pending;
  $('snap').textContent=ft(D.snapshot)+' IST';
  var people=C.filter(isP),cos={},applied={},sent=0,bnc=0;
  C.forEach(function(x){cos[x.company]=1;if(x.applied)applied[x.company]=1;sent+=+x.emails_sent||0;bnc+=+x.emails_bounced||0});
  var tiles=[[Object.keys(cos).length,'Companies'],[Object.keys(applied).length,'Applied'],[people.filter(con).length,'People contacted'],[sent,'Emails sent'],[bnc,'Emails bounced'],[people.filter(function(x){return onLI(x)&&x.stage!=='Draft'}).length,'On LinkedIn'],[people.filter(function(x){return x.replied==='Yes'}).length,'Replies'],[people.filter(function(x){return x.call_booked==='Yes'}).length,'Calls booked']];
  var T=$('tiles');T.textContent='';tiles.forEach(function(t){var d=el('div','tile');d.appendChild(el('b',null,t[0]));d.appendChild(el('span',null,t[1]));T.appendChild(d)});
  var A=analytics(C,L);
  bars('fp',A.fp,function(r){return r.n},function(r){return r.step},function(r){return r.n+' · '+r.first+'% · '+r.prev+'% of prev'});
  bars('fc',A.fc,function(r){return r.n},function(r){return r.step},function(r){return r.n+' · '+r.first+'% · '+r.prev+'% of prev'});
  $('fca').textContent=A.applied;
  bars('tat',A.tat,function(r){return r.s.med},function(r){return r.name+' ('+r.src+')'},function(r){return r.s.med+' d · avg '+r.s.avg+' · max '+r.s.max+' · n='+r.s.n});
  bars('age',A.age,function(r){return r.n},function(r){return r.band},function(r){return r.n+' · '+r.p+'%'});
  board();flow();heat();funnel(A);tline();
  $('apall').onclick=function(){var b=this,todo=D.pending.filter(function(x){return !x.needs&&!S.approvals[x.id]});if(!todo.length){banner('Nothing left that can be approved without your input.');return}b.disabled=true;var p=Promise.resolve();todo.forEach(function(x,i){p=p.then(function(){return i?new Promise(function(ok){setTimeout(ok,1100)}):null}).then(function(){return saveApproval(x,'Approve','')})});p.catch(function(e){banner('Some approvals were not saved: '+e.message)}).then(function(){b.disabled=false;board()})};
  function uniq(k){var o={};C.forEach(function(x){if(x[k])o[x[k]]=1});return Object.keys(o).sort()}
  function opts(id,label,vals){var s=$(id),keep=s.value;s.textContent='';s.appendChild(new Option(label,''));vals.forEach(function(v){s.appendChild(new Option(v,v))});s.value=keep}
  opts('region','All regions',uniq('region'));
  LR=[];shown=0;$('log').textContent='';$('more').style.display='';more()}
var cls={Replied:'g','Call booked':'g',Interview:'g',Referred:'a',Emailed:'a','LinkedIn sent':'a','LinkedIn accepted':'a',Applied:'a',Paused:'w',Skipped:'w'};
function more(){var before=LR.length?LR[LR.length-1].at:'9999';api('/api/events?limit=40&before='+encodeURIComponent(before)).then(function(r){var ev=r.events||[];LR=LR.concat(ev);
  ev.forEach(function(x){var row=el('div','r');row.appendChild(el('div','t',ft(x.at)));var m=el('div'),h=el('div');h.appendChild(el('b',null,x.action));var who=[x.company,x.person].filter(Boolean).join(' · ');if(who)h.appendChild(el('span','muted','  '+who));m.appendChild(h);if(x.detail)m.appendChild(el('div','muted',x.detail));row.appendChild(m);$('log').appendChild(row)});
  if(ev.length<40)$('more').style.display='none'}).catch(function(e){banner('Could not load activity: '+e.message)})}
function load(){TC={};return api('/api/overview').then(function(o){S={approvals:o.approvals||{},decisions:o.decisions||{}};D={contacts:o.people||[],log:o.events||[],pending:o.pending||[],snapshot:o.snapshot};
  if(!D.contacts.length){banner('No data yet. Runs add it through the API.');return}banner('');render()}).catch(function(e){banner('Could not load the desk: '+e.message+'. Reload the page, or sign in again if your session has expired.')})}
$('bq').addEventListener('input',board);['bf','region','bclosed'].forEach(function(i){$(i).addEventListener('change',board)});$('tlmore').addEventListener('click',function(){TLALL=!TLALL;tline()});
$('more').addEventListener('click',more);
function gOf(co){for(var i=0;i<ORDERED.length;i++)if(ORDERED[i].co===co)return i;return -1}
var PUSHED=false;
function go(co){if(co){if(!CUR)PUSHED=true;location.hash='c='+encodeURIComponent(co);return}if(PUSHED){PUSHED=false;history.back()}else{history.replaceState(null,'',location.pathname+location.search+'#'+VIEW);route()}}
function route(){var m=/^#c=(.+)$/.exec(location.hash);var co=m?decodeURIComponent(m[1]):null;if(co&&D){drawer(co,false);return}closeDrawer();var v=(location.hash||'#today').slice(1);showView(v);if(v==='today')renderToday()}
var LASTFOCUS=null;
function drawer(co,keep){var i=gOf(co);var g=i>=0?ORDERED[i]:null;if(!g){var all=groups().filter(function(x){return x.co===co});g=all[0];if(!g){closeDrawer();return}g.colT=(COLS.filter(function(c){return c.k===g.col})[0]||{}).t}
  var first=!CUR;CUR=co;var R=$('dr'),body=$('drb'),top=keep?body.scrollTop:0;
  if(first){LASTFOCUS=document.activeElement;R.hidden=false;document.body.classList.add('lock');requestAnimationFrame(function(){R.classList.add('on')})}
  $('drt').textContent=g.co;var meta=$('drm');meta.textContent='';if(g.st)meta.appendChild(el('span','chip '+(cls[g.st]||''),g.st));meta.appendChild(el('span','muted',(g.colT||'')+(i>=0?' · '+(i+1)+' of '+ORDERED.length:' · not in the current filter')));
  if(g.waits)meta.appendChild(el('span','chip w',g.waits+' waiting on you'));
  $('drprev').disabled=i<=0;$('drnext').disabled=i<0||i>=ORDERED.length-1;
  var cc=ORDERED.map(function(x){return x.colK}),ci=i>=0?cc[i]:null;$('drpcol').disabled=i<0||!ORDERED.some(function(x,j){return j<i&&x.colK!==ci});$('drncol').disabled=i<0||!ORDERED.some(function(x,j){return j>i&&x.colK!==ci});
  var nav=$('drn');nav.textContent='';[['ds-roles','Roles'],['ds-approve','Approvals'+(g.pend.length?' ('+g.pend.length+')':'')],['ds-people','People'],['ds-conv','Conversation']].forEach(function(a){if(a[0]==='ds-approve'&&!g.pend.length)return;var b=el('button','drj',a[1]);b.type='button';b.addEventListener('click',function(){var t=document.getElementById(a[0]);if(t)body.scrollTo({top:t.offsetTop-body.offsetTop-6,behavior:'smooth'})});nav.appendChild(b)});
  body.textContent='';body.appendChild(bbody(g));body.scrollTop=top;
  document.querySelectorAll('.kc.open').forEach(function(x){x.classList.remove('open')});var card=document.querySelector('.kc[data-co="'+CSS.escape(co)+'"]');if(card){card.classList.add('open');if(!keep)card.scrollIntoView({block:'nearest',inline:'nearest'})}
  if(!keep)$('drx').focus()}
function closeDrawer(){if(!CUR)return;CUR=null;var R=$('dr');R.classList.remove('on');document.body.classList.remove('lock');document.querySelectorAll('.kc.open').forEach(function(x){x.classList.remove('open')});setTimeout(function(){if(!CUR)R.hidden=true},220);if(LASTFOCUS&&LASTFOCUS.focus)LASTFOCUS.focus()}
function step(d){var i=gOf(CUR);if(i<0)return;var j=i+d;if(j>=0&&j<ORDERED.length)location.replace('#c='+encodeURIComponent(ORDERED[j].co))}
function stepCol(d){var i=gOf(CUR);if(i<0)return;var k=ORDERED[i].colK,j;if(d>0){for(j=i+1;j<ORDERED.length;j++)if(ORDERED[j].colK!==k)break}else{for(j=i-1;j>=0;j--)if(ORDERED[j].colK!==k)break;if(j>=0){var k2=ORDERED[j].colK;while(j>0&&ORDERED[j-1].colK===k2)j--}}
  if(j>=0&&j<ORDERED.length)location.replace('#c='+encodeURIComponent(ORDERED[j].co))}
$('drx').addEventListener('click',function(){go(null)});$('drbg').addEventListener('click',function(){go(null)});
$('drprev').addEventListener('click',function(){step(-1)});$('drnext').addEventListener('click',function(){step(1)});
$('drpcol').addEventListener('click',function(){stepCol(-1)});$('drncol').addEventListener('click',function(){stepCol(1)});
window.addEventListener('hashchange',route);
document.addEventListener('keydown',function(e){if(!CUR)return;var t=e.target,typing=t&&(t.tagName==='TEXTAREA'||t.tagName==='INPUT'||t.tagName==='SELECT');
  if(e.key==='Escape'){e.preventDefault();go(null);return}if(typing||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='ArrowDown'||e.key==='j'){e.preventDefault();step(1)}else if(e.key==='ArrowUp'||e.key==='k'){e.preventDefault();step(-1)}
  else if(e.key==='ArrowRight'){e.preventDefault();stepCol(1)}else if(e.key==='ArrowLeft'){e.preventDefault();stepCol(-1)}
  else if(e.key==='Tab'){var f=[].slice.call($('drp').querySelectorAll('button:not([disabled]),select,textarea,input,[tabindex="0"]'));if(!f.length)return;var a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
var VIEW='today',QI=0,QKEY=null,UNDO=null;
var KINDN={'Application':'Apply','Day-3 follow-up':'Follow-up','Held follow-up':'Follow-up','LinkedIn request':'LinkedIn requests','Reply':'Reply to send','Email':'Email','New contact':'New contact'};
function isDone(a){return a&&(a.done===true||a.done===1||a.done==='1')}
function firstSentence(t){t=String(t||'');var m=/^(.{20,220}?[.!?])(\s|$)/.exec(t);return m?m[1]:t.slice(0,220)}
function queue(){var Q=[];
  D.contacts.filter(function(c){return isP(c)&&c.replied==='Yes'&&!(S.decisions[c.id]&&S.decisions[c.id].choice)}).sort(function(a,b){return (b.reply_date||'').localeCompare(a.reply_date||'')}).forEach(function(c){Q.push({t:'call',key:'d:'+c.id,c:c,co:c.company})});
  var P=D.pending.filter(function(x){var a=S.approvals[x.id];return !(a&&a.choice)});
  P.filter(function(x){return x.needs}).concat(P.filter(function(x){return !x.needs})).forEach(function(x){Q.push({t:'pend',key:'p:'+x.id,x:x,co:x.company})});
  return Q}
function waitingGo(){return D.pending.filter(function(x){var a=S.approvals[x.id];return a&&a.choice==='Approve'&&!isDone(a)})}
function onHold(){return D.pending.filter(function(x){var a=S.approvals[x.id];return a&&a.choice==='Hold for later'&&!isDone(a)})}
function callsWaiting(){return D.contacts.filter(function(c){var d=S.decisions[c.id];return d&&d.choice&&!isDone(d)})}
function renderToday(){if(!D)return;var Q=queue();$('tcnt').textContent=Q.length?String(Q.length):'';
  if(QKEY){var k=-1;Q.forEach(function(q,i){if(q.key===QKEY)k=i});if(k>=0)QI=k}
  if(QI>=Q.length)QI=Math.max(0,Q.length-1);
  var H=$('qhead');H.textContent='';
  var h=el('h2','qtitle',Q.length?(Q.length===1?'One decision left':Q.length+' decisions left'):'Nothing to decide');H.appendChild(h);
  if(Q.length){var nc=Q.filter(function(q){return q.t==='call'}).length,nn=Q.filter(function(q){return q.t==='pend'&&q.x.needs}).length,na=Q.length-nc-nn;
    var parts=[];if(nc)parts.push(nc+(nc===1?' reply':' replies')+' to answer');if(nn)parts.push(nn+' need'+(nn===1?'s':'')+' your input');if(na)parts.push(na+' ready to approve');H.appendChild(el('p','lead',parts.join(', ')+'.'));
    var bar=el('div','qbar');Q.forEach(function(q,i){var s=el('button','seg'+(i===QI?' on':'')+(q.t==='call'?' c':q.x.needs?' n':''));s.type='button';s.title=(i+1)+'. '+q.co;s.setAttribute('aria-label','Decision '+(i+1)+': '+q.co);s.addEventListener('click',function(){QI=i;QKEY=q.key;renderToday()});bar.appendChild(s)});H.appendChild(bar)}
  var C=$('qcard');C.textContent='';
  if(!Q.length){var e=el('div','qdone');e.appendChild(el('p',null,'You are clear. Everything Claude prepared has your answer.'));var w=waitingGo().length+callsWaiting().length;e.appendChild(el('p','muted',w?w+' of your choices are waiting for Claude. Tell Claude "go" in the chat to run them.':'New items appear here after the next run.'));C.appendChild(e)}
  else{var q=Q[QI];QKEY=q.key;C.appendChild(q.t==='call'?callCard(q,QI,Q.length):pendCard(q,QI,Q.length))}
  side()}
function qnav(i,n){var nv=el('div','qnav');var a=el('button',null,'Previous');a.type='button';a.disabled=i<=0;a.addEventListener('click',function(){QI=i-1;QKEY=null;renderToday()});
  var b=el('button',null,'Next');b.type='button';b.disabled=i>=n-1;b.addEventListener('click',function(){QI=i+1;QKEY=null;renderToday()});nv.appendChild(a);nv.appendChild(el('span','muted',(i+1)+' of '+n));nv.appendChild(b);return nv}
function headOf(co,role,kind,cls2){var h=el('div','qh');var k=el('span','qk '+(cls2||''),kind);h.appendChild(k);var t=el('h3','qco',co);h.appendChild(t);if(role)h.appendChild(el('div','qrole',role));return h}
function keyBtn(label,key,cls2,fn){var b=el('button','kb2 '+(cls2||''));b.type='button';b.appendChild(el('span',null,label));if(key){var k=el('kbd',null,key);b.appendChild(k);b.dataset.key=key.toLowerCase()}b.addEventListener('click',fn);return b}
function pendCard(q,i,n){var x=q.x,d=el('article','qcard'+(x.needs?' n':''));
  var g=groups().filter(function(z){return z.co===x.company})[0];
  d.appendChild(headOf(x.company,x.role||(g&&uniqv(g.rows.map(function(c){return c.role})).join(', ')),KINDN[x.kind]||x.kind,x.needs?'n':''));
  var w=el('div','qsec');w.appendChild(el('div','ql','Claude will'));w.appendChild(el('p','qwhat',firstSentence(x.action)));
  var rest=String(x.action||'').slice(firstSentence(x.action).length).trim();
  if(rest){var det=el('details','qdet');det.appendChild(el('summary',null,'More detail'));det.appendChild(el('p',null,rest));w.appendChild(det)}d.appendChild(w);
  var note=el('textarea','qnote');note.id='qnote';note.rows=x.needs?3:2;
  if(x.needs){var nb=el('div','qneed');nb.appendChild(el('div','ql','Claude needs from you'));nb.appendChild(el('p',null,x.needs));d.appendChild(nb);note.placeholder='Type your answers here. They go to Claude with your choice.'}
  else note.placeholder='Optional note or edits for Claude';
  var mine=S.approvals[x.id];if(mine&&mine.note)note.value=mine.note;
  d.appendChild(note);
  var acts=el('div','qacts');
  acts.appendChild(keyBtn(x.needs?'Approve with my answers':'Approve','A','go',function(){decideP(x,'Approve',note.value.trim())}));
  acts.appendChild(keyBtn('Not now','H','',function(){decideP(x,'Hold for later',note.value.trim())}));
  acts.appendChild(keyBtn('Skip it','S','',function(){decideP(x,'Skip',note.value.trim())}));
  d.appendChild(acts);
  d.appendChild(el('p','qhint','Approving saves your choice. Claude sends or submits only after you say "go" in the chat.'));
  d.appendChild(context(x.company,'company='+encodeURIComponent(x.company),[x]));
  d.appendChild(qnav(i,n));return d}
function callCard(q,i,n){var c=q.c,d=el('article','qcard c');
  d.appendChild(headOf(c.company,[c.person,c.title].filter(Boolean).join(', '),'Replied'+(c.reply_date?' '+fd(c.reply_date):'')+(c.reply_channel?' on '+c.reply_channel:''),'c'));
  if(c.status){var w=el('div','qsec');w.appendChild(el('div','ql','Where it stands'));w.appendChild(el('p','qwhat',c.status));d.appendChild(w)}
  var last=el('div','qlast');d.appendChild(last);
  fetchThread('person='+encodeURIComponent(c.id)).then(function(r){var m=(r.messages||[]).filter(function(m){return m.direction==='in'}).pop();if(m){last.appendChild(el('div','ql','Their last message'+(m.at?', '+ft(m.at):'')));last.appendChild(el('blockquote',null,m.body||''))}}).catch(function(){});
  var note=el('textarea','qnote');note.id='qnote';note.rows=2;note.placeholder='Note for Claude, for example what the reply should say';d.appendChild(note);
  var acts=el('div','qacts');
  acts.appendChild(keyBtn('Draft a reply for me','R','go',function(){decideC(c,'Draft a reply for me',note.value.trim())}));
  acts.appendChild(keyBtn('Keep following up','F','',function(){decideC(c,'Keep following up',note.value.trim())}));
  acts.appendChild(keyBtn("I'll handle it",'I','',function(){decideC(c,"I'll handle it myself",note.value.trim())}));
  acts.appendChild(keyBtn('Stop outreach','X','',function(){decideC(c,'Stop all outreach',note.value.trim())}));
  d.appendChild(acts);
  d.appendChild(context(c.company,'person='+encodeURIComponent(c.id),[]));
  d.appendChild(qnav(i,n));return d}
function context(co,q,drafts){var w=el('div','qctx');var row=el('div','qctxh');var t=el('button','tlink','Show conversation');t.type='button';var o=el('a','tlink','Open full card');o.href='#c='+encodeURIComponent(co);row.appendChild(t);row.appendChild(o);w.appendChild(row);var box=el('div');w.appendChild(box);var open=false;
  t.addEventListener('click',function(){open=!open;if(open){showThread(box,q,drafts,5);t.textContent='Hide conversation'}else{box.textContent='';t.textContent='Show conversation'}});return w}
function busy(on){document.querySelectorAll('.qacts button').forEach(function(b){b.disabled=on})}
function decideP(x,choice,note){busy(true);var prev=S.approvals[x.id];saveApproval(x,choice,note).then(function(){QKEY=null;toast((choice==='Approve'?'Approved':choice==='Skip'?'Skipped':'Put on hold')+': '+x.company+' '+(KINDN[x.kind]||x.kind).toLowerCase(),function(){return saveApproval(x,prev&&prev.choice||'',prev&&prev.note||'')});renderToday();board()}).catch(function(e){busy(false);toast('Not saved: '+e.message+'. Try again.')})}
function decideC(c,choice,note){busy(true);var prev=S.decisions[c.id];function save(ch,nt){return api('/api/state',{method:'POST',body:JSON.stringify({type:'decisions',id:c.id,doc:{person:c.person,company:c.company,choice:ch,note:nt,at:new Date().toISOString(),done:false}})}).then(function(s){S=s})}
  save(choice,note).then(function(){QKEY=null;toast('Saved for '+c.person+': '+choice,function(){return save(prev&&prev.choice||'',prev&&prev.note||'')});renderToday();board()}).catch(function(e){busy(false);toast('Not saved: '+e.message+'. Try again.')})}
var TT=null;
function toast(msg,undo){var t=$('toast');t.textContent='';t.appendChild(el('span',null,msg));if(undo){var b=el('button',null,'Undo');b.type='button';b.addEventListener('click',function(){t.hidden=true;undo().then(function(){renderToday();board()}).catch(function(e){toast('Undo failed: '+e.message)})});t.appendChild(b)}t.hidden=false;clearTimeout(TT);TT=setTimeout(function(){t.hidden=true},6000)}
function side(){var G=$('gobox');G.textContent='';var W=waitingGo(),CW=callsWaiting();
  G.appendChild(el('h3',null,'Waiting for your go'));
  if(!W.length&&!CW.length)G.appendChild(el('p','muted','Nothing approved and waiting.'));
  else{var ul=el('ul','plist');W.forEach(function(x){var li=el('li');var a=el('a',null,x.company);a.href='#c='+encodeURIComponent(x.company);li.appendChild(a);li.appendChild(el('span','muted',' '+(KINDN[x.kind]||x.kind).toLowerCase()));ul.appendChild(li)});
    CW.forEach(function(c){var li=el('li');var a=el('a',null,c.person);a.href='#c='+encodeURIComponent(c.company);li.appendChild(a);li.appendChild(el('span','muted',' '+c.company+': '+String(S.decisions[c.id].choice).toLowerCase()));ul.appendChild(li)});G.appendChild(ul);
    var msg='go: run what I approved on desk ('+(W.length+CW.length)+' items)';var b=el('button','pri','Copy "go" for Claude');b.type='button';b.addEventListener('click',function(){navigator.clipboard.writeText(msg).then(function(){toast('Copied. Paste it in the chat with Claude.')}).catch(function(){toast('Copy failed. Type "go" in the chat with Claude.')})});G.appendChild(b)}
  var U=$('duebox');U.textContent='';var td=today();var due=D.contacts.filter(function(c){return isP(c)&&c.replied!=='Yes'&&c.next_followup&&c.next_followup<=td&&['Paused','Skipped','Draft'].indexOf(c.stage)<0});
  U.appendChild(el('h3',null,'Follow-ups due'));
  if(!due.length)U.appendChild(el('p','muted','None due today.'));else{var late=due.filter(function(c){return c.next_followup<td}).length;U.appendChild(el('p',null,due.length+(due.length===1?' person':' people')+(late?', '+late+' overdue':'')+'. Claude sends these on the next run; they need no choice from you.'));
    var ul2=el('ul','plist');due.slice(0,8).forEach(function(c){var li=el('li');var a=el('a',null,c.person);a.href='#c='+encodeURIComponent(c.company);li.appendChild(a);li.appendChild(el('span','muted',' '+c.company+(c.next_followup<td?', since '+fd(c.next_followup):'')));ul2.appendChild(li)});U.appendChild(ul2);if(due.length>8)U.appendChild(el('p','muted','and '+(due.length-8)+' more'))}
  var Hb=$('holdbox');Hb.textContent='';var Hd=onHold();Hb.hidden=!Hd.length;if(Hd.length){Hb.appendChild(el('h3',null,'On hold'));var ul3=el('ul','plist');Hd.forEach(function(x){var li=el('li');li.appendChild(el('span',null,x.company+' '));li.appendChild(el('span','muted',(KINDN[x.kind]||x.kind).toLowerCase()+' '));var b=el('button','tlink','Bring back');b.type='button';b.addEventListener('click',function(){saveApproval(x,'','').then(function(){renderToday();board()})});li.appendChild(b);ul3.appendChild(li)});Hb.appendChild(ul3)}}
function showView(v){if(['today','board','insights','activity'].indexOf(v)<0)v='today';VIEW=v;['today','board','insights','activity'].forEach(function(k){$('v-'+k).hidden=k!==v});
  document.querySelectorAll('.tabs a').forEach(function(a){if(a.dataset.v===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
document.addEventListener('keydown',function(e){if(VIEW!=='today'||CUR)return;var t=e.target;if(t&&(t.tagName==='TEXTAREA'||t.tagName==='INPUT'||t.tagName==='SELECT')){if(e.key==='Escape')t.blur();return}if(e.metaKey||e.ctrlKey||e.altKey)return;
  var k=e.key.toLowerCase();if(k==='arrowright'||k==='j'){var n=document.querySelector('.qnav button:last-child');if(n&&!n.disabled){e.preventDefault();n.click()}return}
  if(k==='arrowleft'||k==='k'){var p=document.querySelector('.qnav button:first-child');if(p&&!p.disabled){e.preventDefault();p.click()}return}
  if(k==='n'){var no=$('qnote');if(no){e.preventDefault();no.focus()}return}
  var b=document.querySelector('.qacts button[data-key="'+k+'"]');if(b&&!b.disabled){e.preventDefault();b.click()}});
load().then(route);
})();
