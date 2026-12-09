const K='campustrace.v1',DAY=864e5;
const CAMPUSES=[
{name:'District Six',places:['Main Library','Student Centre','Engineering Building','Lecture Theatres','Security Office']},
{name:'Bellville',places:['Main Library','Student Centre','Engineering Building','Science Building','Sports Centre','Security Office']},
{name:'Mowbray',places:['Main Library','Student Centre','Education Building','Lecture Theatres','Residence','Security Office']},
{name:'Wellington',places:['Main Library','Student Centre','Education Building','Lecture Theatres','Security Office']},
{name:'Granger Bay',places:['Hotel School','Maritime Engineering Building','Student Centre','Security Office']}
];
const LOCATIONS=CAMPUSES.flatMap(c=>c.places.map(p=>`${c.name} · ${p}`));
function h(s){let x=5381;for(const c of s)x=(x*33^c.charCodeAt(0))>>>0;return x.toString(36)}
function fresh(){return{users:[{id:1,name:'Administrator',email:'admin@cput.ac.za',pw:h('Admin#2026'),role:'admin'}],items:[],claims:[],notifs:[],log:[],cats:['Electronics','Bags','Stationery','Clothing','Keys','ID & Cards','Accessories','Other'],locs:LOCATIONS.slice(),days:14,seq:10}}
let D;try{D=JSON.parse(localStorage.getItem(K))}catch(e){}D=D||fresh();
let migrated=false;
if(D){
const oldLocs={'Main Library':'District Six · Main Library','Student Union':'District Six · Student Centre','Science Block':'Bellville · Science Building','Engineering Hall':'Bellville · Engineering Building','Sports Centre':'Bellville · Sports Centre','Lecture Theatres':'Mowbray · Lecture Theatres','Residence Halls':'Mowbray · Residence','Security Office':'District Six · Security Office'};
D.items.forEach(i=>{if(oldLocs[i.loc]){i.loc=oldLocs[i.loc];migrated=true}});
D.users.forEach(u=>{if(u.email&&u.email.endsWith('@campus.local')){u.email=u.role==='admin'?'admin@cput.ac.za':u.email.replace(/@campus\.local$/,'@mycput.ac.za');migrated=true}});
if(JSON.stringify(D.locs)!==JSON.stringify(LOCATIONS)){D.locs=LOCATIONS.slice();migrated=true}
}
let S;try{S=+localStorage.getItem(K+'.s')||0}catch(e){}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(D))}catch(e){toast('Storage full. Try a smaller photo.')}};
if(migrated)save();
const me=()=>D.users.find(u=>u.id===S),uname=id=>(D.users.find(u=>u.id===id)||{}).name||'Unknown';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s),fmt=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
const slug=s=>s.replace(/ /g,'-');
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),2600)}
function log(item,user,text){D.log.unshift({id:D.seq++,item,user,text,at:Date.now()})}
function notify(user,text,link){D.notifs.unshift({id:D.seq++,user,text,link,read:false,at:Date.now()})}
const T={'Reported':['Claim Pending','Under Review','Expired','Returned'],'Claim Pending':['Verification in Progress','Claim Approved','Reported','Under Review'],'Verification in Progress':['Claim Pending','Claim Approved','Reported','Under Review'],'Claim Approved':['Returned','Reported','Under Review'],'Under Review':['Reported'],'Expired':['Reported','Under Review'],'Returned':[]};
function setStatus(i,s,by,why){if(!T[i.status].includes(s)||(s==='Returned'&&i.type==='found'&&i.status!=='Claim Approved'))return false;log(i.id,by,`Status: ${i.status} → ${s}${why?' ('+why+')':''}`);i.status=s;return true}
function sweep(){let ch=0;D.items.forEach(i=>{if(i.type!=='found'||i.status!=='Reported')return;const d=Math.ceil((i.expires-Date.now())/DAY);if(d<=0){setStatus(i,'Expired',0,'expiry policy');notify(i.owner,`“${i.name}” has expired and is ready for storage handover.`,'item-'+i.id);ch=1}else if(d<=3&&!i.warned){i.warned=1;notify(i.owner,`“${i.name}” moves to campus storage in ${d} day${d>1?'s':''}.`,'item-'+i.id);ch=1}});if(ch)save()}
const pub=i=>i.status!=='Under Review'||(me()&&(me().role==='admin'||me().id===i.owner));
const left=i=>i.type==='found'&&i.status==='Reported'?`Moves to campus storage in ${Math.max(0,Math.ceil((i.expires-Date.now())/DAY))} days`:'';
const stc=s=>slug(s);
function card(i,n){return `<a class="card" style="--i:${n}" href="#item-${i.id}"><div class="ph" style="${i.photo?`background-image:url(${i.photo})`:''}">${i.photo?'':art(i.cat)}<span class="tag ${i.type}">${i.type.toUpperCase()}</span>${i.sample?'<span class="tag sample">EXAMPLE</span>':''}</div><div class="cb"><b>${esc(i.name)}</b><div class="mu sm">${esc(i.cat)} · ${esc(i.loc)}</div><div class="mu sm">${fmt(i.created)}</div><div style="margin-top:8px"><span class="st ${stc(i.status)}">${i.status}</span></div>${left(i)?`<div class="sm mu" style="margin-top:6px">${left(i)}</div>`:''}</div></a>`}
const empty=(t,b)=>`<div class="empty"><div style="font-size:32px">◎</div><p>${t}</p>${b||''}</div>`;
let F={q:'',cat:'',loc:'',type:'',status:'',from:''};

function nav(){const u=me(),r=(location.hash.slice(1)||'browse').split('-')[0];const unread=u?D.notifs.filter(n=>n.user===u.id&&!n.read).length:0;
const L=u?[['browse','Browse'],['map','Map'],['dashboard','Dashboard'],['report-lost','Report lost'],['report-found','Report found'],['mine','My reports'],['notifications','Alerts'+(unread?`<span class="badge-n">${unread}</span>`:'')],...(u.role==='admin'?[['admin','Admin']]:[]),['profile','Profile']]:[['browse','Browse'],['map','Map'],['login','Sign in'],['register','Register']];
$('#nav').innerHTML=L.map(([k,t])=>`<a href="#${k}" class="${(k.startsWith('report')?(location.hash.slice(1)||'browse')===k:k===r)?'on':''}">${t}</a>`).join('')}

const V={};
V.browse=()=>{const u=me();let L=D.items.filter(pub).filter(i=>(!F.q||(i.name+i.desc).toLowerCase().includes(F.q.toLowerCase()))&&(!F.cat||i.cat===F.cat)&&(!F.loc||i.loc===F.loc)&&(!F.type||i.type===F.type)&&(!F.status||i.status===F.status)&&(!F.from||i.date>=F.from)).sort((a,b)=>b.created-a.created);
const o=(a,v,p)=>`<option value="">${p}</option>`+a.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
return `<section class="hero campus-hero"><div class="campus-copy"><div class="radar"><i></i><b></b><b></b><b></b></div><div class="hud">● CPUT · FIVE CAMPUSES</div><h1>Lost something.<br><span class="glow">Find your way back.</span></h1><p class="mu">A shared lost &amp; found for District Six, Bellville, Mowbray, Wellington and Granger Bay.</p><div class="row"><a class="btn" href="#${u?'report-found':'register'}">${u?'Report found item':'Get started'}</a><a class="btn g" href="#${u?'report-lost':'login'}">${u?'Report lost item':'Sign in'}</a></div></div><figure class="campus-photo"><img src="https://www.cput.ac.za/images/About/About-CPUT.jpg" alt="Cape Peninsula University of Technology campus" fetchpriority="high"><figcaption>Cape Peninsula University of Technology</figcaption></figure></section>
${how()}${chips()}<div class="filters" id="flt"><input data-k="q" placeholder="Search items…" value="${esc(F.q)}"><select data-k="type"><option value="">Lost &amp; found</option><option value="lost" ${F.type=='lost'?'selected':''}>Lost</option><option value="found" ${F.type=='found'?'selected':''}>Found</option></select><select data-k="cat">${o(D.cats,F.cat,'All categories')}</select><select data-k="loc">${o(D.locs,F.loc,'All campus locations')}</select><select data-k="status">${o(Object.keys(T),F.status,'Any status')}</select><input type="date" data-k="from" value="${F.from}" title="Reported since"></div>${D.seeded?'<p class="mu sm sample-note">Starter listings are illustrative examples; confirm any item handover through campus security.</p>':''}
<div id="res">${res(L)}</div>`};
const res=L=>L.length?`<div class="grid">${L.map(card).join('')}</div>`:empty(D.items.length?'No items match your filters.':'No reports yet. Be the first to post one.',`<br><a class="btn" href="#report-lost">Report an item</a>`);
V.login=()=>`<div class="auth panel"><h1>Welcome back</h1><form data-f="login"><label>CPUT email</label><input name="email" type="email" placeholder="you@mycput.ac.za" required><label>Password</label><input name="pw" type="password" required><p><button class="btn" style="width:100%">Sign in</button></p></form><p class="mu sm">New here? <a href="#register" style="color:var(--pri)">Create an account</a></p></div>`;
V.register=()=>`<div class="auth panel"><h1>Create account</h1><form data-f="register"><label>Full name</label><input name="name" required maxlength="60"><label>CPUT email</label><input name="email" type="email" placeholder="you@mycput.ac.za" required><label>Password (8+ characters)</label><input name="pw" type="password" minlength="8" required><p><button class="btn" style="width:100%">Register</button></p></form><p class="mu sm">Use your CPUT student or staff email. Never share passwords or PINs with anyone.</p></div>`;
V.dashboard=()=>{const u=me(),mi=D.items.filter(i=>i.owner===u.id),mc=D.claims.filter(c=>c.claimant===u.id);
const rev=D.claims.filter(c=>D.items.find(i=>i.id===c.item&&i.owner===u.id)&&['pending'].includes(c.status));
const soon=mi.filter(i=>i.type==='found'&&i.status==='Reported'&&i.expires-Date.now()<7*DAY);
const st=[['My lost reports',mi.filter(i=>i.type==='lost').length],['My found reports',mi.filter(i=>i.type==='found').length],['Pending claims',mc.filter(c=>['pending','more'].includes(c.status)).length+rev.length],['Items returned',mi.filter(i=>i.status==='Returned').length+mc.filter(c=>c.status==='returned').length]];
const act=D.log.filter(l=>mi.some(i=>i.id===l.item)||mc.some(c=>c.item===l.item)).slice(0,6);
return `<h1>Hi, ${esc(u.name.split(' ')[0])}</h1><p class="mu">Your activity at a glance.</p><div class="stats">${st.map((s,i)=>`<div class="stat" style="--i:${i}"><b>${s[1]}</b><span class="mu sm">${s[0]}</span></div>`).join('')}</div>
<div class="two"><div><h2>Needs your review</h2><div class="panel">${rev.length?rev.map(c=>`<div class="li"><a href="#item-${c.item}"><b>${esc(D.items.find(i=>i.id===c.item).name)}</b></a><div class="mu sm">Claim from ${esc(uname(c.claimant))}</div></div>`).join(''):'<span class="mu">Nothing waiting.</span>'}</div>
<h2>Approaching expiry</h2><div class="panel">${soon.length?soon.map(i=>`<div class="li"><a href="#item-${i.id}"><b>${esc(i.name)}</b></a><div class="mu sm">${left(i)}</div></div>`).join(''):'<span class="mu">No items near expiry.</span>'}</div></div>
<div><h2>Recent activity</h2><div class="panel">${act.length?act.map(l=>`<div class="li"><div class="sm">${esc(l.text)}</div><div class="mu sm">${fmt(l.at)}</div></div>`).join(''):'<span class="mu">No activity yet.</span>'}</div></div></div>`};
V.report=t=>{const f=t==='found';return `<div style="max-width:620px"><h1>Report ${f?'a found':'a lost'} item</h1><p class="mu">${f?'Private details stay hidden from public listings.':'Short and specific works best.'}</p><form data-f="report" data-t="${t}" class="panel"><label>Item name</label><input name="name" required maxlength="80"><label>Category</label><select name="cat">${D.cats.map(c=>`<option>${esc(c)}</option>`).join('')}</select><label>Public description</label><textarea name="desc" rows="3" maxlength="400" required></textarea><label>${f?'Approximate location found':'Approximate location lost'}</label><select name="loc">${D.locs.map(c=>`<option>${esc(c)}</option>`).join('')}</select><label>Date ${f?'found':'lost'}</label><input type="date" name="date" required max="${new Date().toISOString().slice(0,10)}"><label>Photograph (optional, JPG/PNG/WebP, 5 MB max)</label><input type="file" name="photo" accept="image/jpeg,image/png,image/webp">
${f?`<div class="note">Don’t put serial numbers, passwords or PINs in public text. Describe private identifiers below.</div><label>Private identifying details (only you and admins see this)</label><textarea name="priv" rows="2" maxlength="400"></textarea><label>Verification questions for claimants (one per line)</label><textarea name="q" rows="3" required placeholder="What sticker is on the back?&#10;What is in the front pocket?"></textarea>`:''}
<p><button class="btn">Submit report</button></p></form></div>`};
V.mine=()=>{const u=me(),mi=D.items.filter(i=>i.owner===u.id),mc=D.claims.filter(c=>c.claimant===u.id);
return `<h1>My reports &amp; claims</h1><h2>Reports</h2>${mi.length?`<div class="grid">${mi.map(card).join('')}</div>`:empty('You haven’t reported anything yet.','<br><a class="btn" href="#report-lost">Report an item</a>')}<h2>My claims</h2>${mc.length?`<div class="panel">${mc.map(c=>{const i=D.items.find(x=>x.id===c.item);return `<div class="li row" style="justify-content:space-between"><a href="#item-${i.id}"><b>${esc(i.name)}</b> <span class="mu sm">${i.ref}</span></a><span class="st ${c.status==='approved'||c.status==='returned'?'ok':''}">${c.status}</span></div>`}).join('')}</div>`:empty('No claims submitted.')}`};
V.notifications=()=>{const u=me(),L=D.notifs.filter(n=>n.user===u.id);return `<div class="row" style="justify-content:space-between"><h1>Notifications</h1>${L.some(n=>!n.read)?'<button class="btn g sm" data-a="readall">Mark all read</button>':''}</div>${L.length?L.map((n,i)=>`<a class="panel ${n.read?'':'unread'}" style="display:block;padding:14px 18px;--i:${i}" href="#${n.link||'notifications'}" data-a="read" data-id="${n.id}">${esc(n.text)}<div class="mu sm">${fmt(n.at)}</div></a>`).join(''):empty('You’re all caught up.')}`};
V.profile=()=>{const u=me();return `<div style="max-width:480px"><h1>Profile</h1><form data-f="profile" class="panel"><label>Name</label><input name="name" value="${esc(u.name)}" required><label>Email</label><input value="${esc(u.email)}" disabled><label>Role</label><input value="${u.role}" disabled><label>New password (optional)</label><input name="pw" type="password" minlength="8"><p class="row"><button class="btn">Save</button><button type="button" class="btn g" data-a="theme">Toggle theme</button><button type="button" class="btn err" data-a="logout">Sign out</button></p></form></div>`};
V.admin=()=>{const q=(V.admin.q||'').toLowerCase(),A=D.items.filter(i=>!q||(i.name+i.ref+uname(i.owner)).toLowerCase().includes(q));
const disp=D.claims.filter(c=>c.status==='rejected'||c.status==='more');
const st=[['Active listings',D.items.filter(i=>['Reported','Claim Pending','Verification in Progress','Claim Approved'].includes(i.status)).length],['Pending claims',D.claims.filter(c=>['pending','more'].includes(c.status)).length],['Items returned',D.items.filter(i=>i.status==='Returned').length],['Needs review',D.items.filter(i=>i.status==='Under Review').length]];
return `<h1>Administration</h1><div class="stats">${st.map((s,i)=>`<div class="stat" style="--i:${i}"><b>${s[1]}</b><span class="mu sm">${s[0]}</span></div>`).join('')}</div>
<h2>Reports</h2><input id="aq" placeholder="Search name, reference or reporter" value="${esc(V.admin.q||'')}"><div class="panel" style="margin-top:12px">${A.length?A.slice(0,25).map(i=>`<div class="li row" style="justify-content:space-between"><a href="#item-${i.id}"><b>${esc(i.name)}</b> <span class="mu sm">${i.ref} · ${esc(uname(i.owner))}</span></a><span class="row"><span class="st ${stc(i.status)}">${i.status}</span>${i.status==='Under Review'?`<button class="btn sm" data-a="restore" data-id="${i.id}">Restore</button>`:`<button class="btn err sm" data-a="flag" data-id="${i.id}">Moderate</button>`}</span></div>`).join(''):'<span class="mu">No reports.</span>'}</div>
<div class="two"><div><h2>Claims to investigate</h2><div class="panel">${disp.length?disp.map(c=>`<div class="li"><a href="#item-${c.item}"><b>${esc(D.items.find(i=>i.id===c.item).name)}</b></a><div class="mu sm">${esc(uname(c.claimant))} · ${c.status}</div></div>`).join(''):'<span class="mu">None.</span>'}</div>
<h2>Policies</h2><form class="panel" data-f="policy"><label>Expiry period for found items (days)</label><input type="number" name="days" min="1" max="120" value="${D.days}"><label>Bulk photos (matched to items in order)</label><input type="file" multiple accept="image/jpeg,image/png,image/webp" data-bulk="1"><p class="mu sm">${[...D.items].sort((a,b)=>a.id-b.id).map((i,n)=>`${n+1}. ${esc(i.name)}`).join(' · ')}</p><label>Add category</label><input name="cat" maxlength="30"><p class="row"><button class="btn sm">Save</button><button type="button" class="btn g sm" data-a="reseed">Reset starter data</button></p></form></div>
<div><h2>Audit history</h2><div class="panel" style="max-height:440px;overflow:auto">${D.log.length?D.log.slice(0,40).map(l=>`<div class="li sm">${esc(l.text)}<div class="mu">${l.user?esc(uname(l.user)):'System'} · ${new Date(l.at).toLocaleString()}</div></div>`).join(''):'<span class="mu">No records.</span>'}</div></div></div>`};
V.item=id=>{const i=D.items.find(x=>x.id===+id),u=me();if(!i||!pub(i))return V.nf();
const own=u&&i.owner===u.id,adm=u&&u.role==='admin',priv=own||adm,cl=D.claims.filter(c=>c.item===i.id),mine=u&&cl.find(c=>c.claimant===u.id);
const open=['Reported','Claim Pending','Verification in Progress'].includes(i.status);
let h=`<a class="mu sm" href="#browse">← Back</a><div class="two" style="margin-top:12px;align-items:start"><div>${i.photo?`<img class="hero-img" src="${i.photo}" alt="${esc(i.name)}">`:`<div class="ph hero-img" style="aspect-ratio:4/3;border-radius:16px">${art(i.cat,84)}</div>`}</div><div><div class="row"><span class="tag ${i.type}">${i.type.toUpperCase()}</span><span class="st ${stc(i.status)}">${i.status}</span></div><h1 style="margin-top:10px">${esc(i.name)}</h1><p>${esc(i.desc)}</p><p class="mu sm">${esc(i.cat)} · ${esc(i.loc)} · ${fmt(i.date)}<br>Ref ${i.ref}${left(i)?'<br>'+left(i):''}${i.stored?'<br>Storage handover confirmed by admin':i.status==='Expired'?'<br>Ready for storage (awaiting admin confirmation)':''}</p>`;
if(u&&!own)h+=`<button class="btn g sm" data-a="flag" data-id="${i.id}" data-r="1">Report listing</button>`;
if(own&&i.status!=='Returned')h+=`<button class="btn g sm" data-a="edit" data-id="${i.id}">Edit details</button> `;
if(own||adm)h+=`<label class="btn g sm" style="cursor:pointer">Change photo<input type="file" hidden accept="image/jpeg,image/png,image/webp" data-ph="${i.id}"></label> `;
if(i.type==='lost'&&own&&i.status==='Reported')h+=`<button class="btn ok sm" data-a="recovered" data-id="${i.id}">Mark recovered</button>`;
if(adm&&i.status==='Expired'&&!i.stored)h+=` <button class="btn sm" data-a="store" data-id="${i.id}">Confirm storage handover</button>`;
h+='</div></div>';
if(priv&&i.type==='found')h+=`<div class="panel"><b>Private details</b><p class="mu">${esc(i.priv)||'None provided.'}</p><b>Verification questions</b><ol class="mu">${i.q.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`;
if(i.type==='found'&&!own){
 if(!u)h+=`<div class="panel">${empty('Sign in to claim this item.','<br><a class="btn" href="#login">Sign in</a>')}</div>`;
 else if(mine){h+=`<div class="panel"><b>Your claim</b> <span class="st">${mine.status}</span>${thread(mine)}`;
  if(mine.status==='more')h+=`<form data-f="reply" data-id="${mine.id}"><label>Your response</label><textarea name="t" required rows="2"></textarea><p><button class="btn">Send</button></p></form>`;
  if(mine.status==='approved')h+=safe();h+='</div>'}
 else if(open&&!adm)h+=`<form class="panel" data-f="claim" data-id="${i.id}"><b>Claim this item</b><p class="mu sm">Answer privately. The reporter reviews your answers; nothing is auto-approved.</p>${i.q.map((q,n)=>`<label>${esc(q)}</label><input name="a${n}" required maxlength="200">`).join('')}<label>Anything else that proves it’s yours?</label><textarea name="x" rows="2" maxlength="300"></textarea><p><button class="btn">Submit claim</button></p></form>`;
}
if(priv&&i.type==='found'&&cl.length)h+=`<h2>Claims</h2>`+cl.map(c=>`<div class="panel"><div class="row" style="justify-content:space-between"><b>${esc(uname(c.claimant))}</b><span class="st">${c.status}</span></div>${i.q.map((q,n)=>`<p class="sm"><span class="mu">${esc(q)}</span><br>${esc(c.a[n])}</p>`).join('')}${c.x?`<p class="sm mu">Extra: ${esc(c.x)}</p>`:''}${thread(c)}${c.by?`<p class="mu sm">Decision by ${esc(uname(c.by))} · ${new Date(c.at).toLocaleString()}</p>`:''}
${['pending','more'].includes(c.status)&&c.claimant!==u.id?`<div class="row"><button class="btn ok sm" data-a="approve" data-id="${c.id}">Approve</button><button class="btn err sm" data-a="reject" data-id="${c.id}">Reject</button><button class="btn g sm" data-a="more" data-id="${c.id}">Request more info</button></div>`:''}
${c.status==='approved'?safe()+`<button class="btn sm" data-a="return" data-id="${c.id}">Confirm return &amp; close case</button>`:''}</div>`).join('');
const hist=D.log.filter(l=>l.item===i.id);
if(priv&&hist.length)h+=`<h2>History</h2><div class="panel">${hist.map(l=>`<div class="li sm">${esc(l.text)} <span class="mu">· ${new Date(l.at).toLocaleString()}</span></div>`).join('')}</div>`;
return h};
const thread=c=>c.m.length?c.m.map(m=>`<p class="sm"><span class="mu">${esc(uname(m.u))}:</span> ${esc(m.t)}</p>`).join(''):'';
const safe=()=>`<div class="note"><b>Safe return:</b> meet on campus in a public, staffed place such as the Security Office. Bring student ID. For identity documents or high-value items, hand over only via campus security. Never share passwords or PINs.</div>`;
V.unauth=()=>empty('You don’t have access to this page.','<br><a class="btn" href="#browse">Back to browse</a>');
V.nf=()=>empty('Page not found.','<br><a class="btn" href="#browse">Back to browse</a>');

function render(){sweep();const raw=location.hash.slice(1)||'browse',[r,...p]=raw.split('-'),a=p.join('-'),u=me();nav();let v;
const pubR=['browse','map','login','register','item'];
if(!u&&!pubR.includes(r))v=V.login();
else if(r==='admin'&&u.role!=='admin')v=V.unauth();
else if(r==='report')v=['lost','found'].includes(a)?V.report(a):V.nf();
else if(r==='item')v=V.item(a);
else v=(V[r]&&r!=='nf'&&r!=='unauth')?V[r]():V.nf();
$('#app').innerHTML=v;$('#app').style.animation='none';$('#app').offsetWidth;$('#app').style.animation='';scrollTo(0,0)}
addEventListener('hashchange',render);

document.addEventListener('input',e=>{const k=e.target.dataset.k;if(k){F[k]=e.target.value;const L=D.items.filter(pub).filter(i=>(!F.q||(i.name+i.desc).toLowerCase().includes(F.q.toLowerCase()))&&(!F.cat||i.cat===F.cat)&&(!F.loc||i.loc===F.loc)&&(!F.type||i.type===F.type)&&(!F.status||i.status===F.status)&&(!F.from||i.date>=F.from)).sort((a,b)=>b.created-a.created);$('#res').innerHTML=res(L)}
if(e.target.id==='aq'){V.admin.q=e.target.value;const p=e.target.selectionStart;render();const n=$('#aq');n.focus();n.setSelectionRange(p,p)}});

function shrink(f){return new Promise((ok,no)=>{if(!f||!f.size)return ok('');if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>5e6)return no('Photo must be JPG, PNG or WebP under 5 MB.');const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,640/im.width),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.7))};im.onerror=()=>no('Unreadable image.');im.src=r.result};r.readAsDataURL(f)})}

document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,k=f.dataset.f,d=Object.fromEntries(new FormData(f)),u=me();if(!k)return;
if(k==='login'){const x=D.users.find(x=>x.email===d.email.trim().toLowerCase()&&x.pw===h(d.pw));if(!x)return toast('Incorrect email or password.');S=x.id;try{localStorage.setItem(K+'.s',S)}catch(e){}location.hash='dashboard';render();return}
if(k==='register'){const em=d.email.trim().toLowerCase();if(D.users.some(x=>x.email===em))return toast('Email already registered.');if(d.pw.length<8)return toast('Password too short.');const x={id:D.seq++,name:d.name.trim(),email:em,pw:h(d.pw),role:'student'};D.users.push(x);save();S=x.id;try{localStorage.setItem(K+'.s',S)}catch(e){}toast('Welcome to CAMPUS TRACE');location.hash='dashboard';render();return}
if(!u)return;
if(k==='report'){const t=f.dataset.t;let photo='';try{photo=await shrink(f.photo.files[0])}catch(m){return toast(m)}
const qs=(d.q||'').split('\n').map(s=>s.trim()).filter(Boolean).slice(0,5);if(t==='found'&&!qs.length)return toast('Add at least one verification question.');
const i={id:D.seq++,ref:'CT-'+Math.random().toString(36).slice(2,8).toUpperCase(),type:t,name:d.name.trim(),cat:d.cat,desc:d.desc.trim(),loc:d.loc,date:d.date,photo,priv:(d.priv||'').trim(),q:qs,owner:u.id,status:'Reported',created:Date.now(),expires:Date.now()+D.days*DAY};
D.items.unshift(i);log(i.id,u.id,`${t==='found'?'Found':'Lost'} report ${i.ref} created`);save();toast('Submitted. Reference '+i.ref);location.hash='item-'+i.id;return}
if(k==='claim'){const i=D.items.find(x=>x.id===+f.dataset.id);if(!i||i.owner===u.id||!['Reported','Claim Pending','Verification in Progress'].includes(i.status)||D.claims.some(c=>c.item===i.id&&c.claimant===u.id))return toast('Claim not allowed.');
const c={id:D.seq++,item:i.id,claimant:u.id,a:i.q.map((_,n)=>d['a'+n].trim()),x:(d.x||'').trim(),status:'pending',m:[],at:Date.now()};D.claims.push(c);if(i.status==='Reported')setStatus(i,'Claim Pending',u.id,'claim submitted');log(i.id,u.id,`Claim submitted by ${u.name}`);notify(i.owner,`New claim on “${i.name}”. Review the answers.`,'item-'+i.id);save();toast('Claim submitted');render();return}
if(k==='reply'){const c=D.claims.find(x=>x.id===+f.dataset.id);if(!c||c.claimant!==u.id||c.status!=='more')return;const i=D.items.find(x=>x.id===c.item);c.m.push({u:u.id,t:d.t.trim()});c.status='pending';setStatus(i,'Claim Pending',u.id,'info provided');log(i.id,u.id,'Claimant provided more information');notify(i.owner,`${u.name} replied on “${i.name}”.`,'item-'+i.id);save();render();return}
if(k==='profile'){u.name=d.name.trim();if(d.pw){if(d.pw.length<8)return toast('Password too short.');u.pw=h(d.pw)}save();toast('Saved');nav();return}
if(k==='policy'&&u.role==='admin'){D.days=Math.min(120,Math.max(1,+d.days||14));if(d.cat.trim()&&!D.cats.includes(d.cat.trim()))D.cats.push(d.cat.trim());log(0,u.id,`Policy updated: expiry ${D.days} days`);save();toast('Policy saved');render()}});

document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,u=me(),id=+b.dataset.id;
if(a==='theme'){setTheme();return}
if(a==='logout'){S=0;try{localStorage.removeItem(K+'.s')}catch(e){}location.hash='browse';render();return}
if(a==='read'){const n=D.notifs.find(x=>x.id===id);if(n&&n.user===u.id){n.read=true;save()}return}
if(a==='readall'){D.notifs.forEach(n=>{if(n.user===u.id)n.read=true});save();render();return}
if(a==='eye'){const i=b.parentElement.querySelector('input');i.type=i.type==='password'?'text':'password';b.textContent=i.type==='password'?'Show':'Hide';return}
if(a==='reseed'&&u&&u.role==='admin'){if(!confirm('Replace all data with the starter set?'))return;D=fresh();seed();ensureCampusCoverage();D.seeded=1;S=0;save();try{localStorage.removeItem(K+'.s')}catch(x){}location.hash='login';render();return}
if(a==='campus'){M.campus=b.dataset.v;M.loc='';M.vb=[0,0,800,520];rr();return}
if(a==='pin'){M.loc=M.loc===b.dataset.loc?'':b.dataset.loc;rr();return}
if(a==='mt'){M.t=b.dataset.v;rr();return}
if(a==='zoom'){b.dataset.v==='0'?(M.vb=[0,0,800,520],applyVB()):zoom(+b.dataset.v);return}
if(a==='chip'){const k=b.dataset.k,v=b.dataset.v;if(!k){F.type='';F.status=''}else F[k]=F[k]===v?'':v;rr();return}
if(!u)return;
const it=D.items.find(x=>x.id===id),c=D.claims.find(x=>x.id===id),ci=c&&D.items.find(x=>x.id===c.item);
const canR=ci&&(ci.owner===u.id||u.role==='admin')&&c.claimant!==u.id;
if(a==='approve'&&canR&&['pending','more'].includes(c.status)){c.status='approved';c.by=u.id;c.at=Date.now();setStatus(ci,'Claim Approved',u.id,'claim approved');D.claims.forEach(o=>{if(o.item===ci.id&&o.id!==c.id&&['pending','more'].includes(o.status)){o.status='rejected';o.by=u.id;o.at=Date.now();notify(o.claimant,`Your claim on “${ci.name}” was not approved.`,'item-'+ci.id)}});log(ci.id,u.id,`Claim by ${uname(c.claimant)} approved`);notify(c.claimant,`Your claim on “${ci.name}” was approved. Arrange a safe return.`,'item-'+ci.id);save();toast('Claim approved');render()}
else if(a==='reject'&&canR&&['pending','more'].includes(c.status)){c.status='rejected';c.by=u.id;c.at=Date.now();if(!D.claims.some(o=>o.item===ci.id&&['pending','more'].includes(o.status)))setStatus(ci,'Reported',u.id,'claim rejected');log(ci.id,u.id,`Claim by ${uname(c.claimant)} rejected`);notify(c.claimant,`Your claim on “${ci.name}” was rejected.`,'item-'+ci.id);save();toast('Claim rejected');render()}
else if(a==='more'&&canR&&['pending','more'].includes(c.status)){const t=prompt('What additional information do you need?');if(!t)return;c.m.push({u:u.id,t:t.trim().slice(0,300)});c.status='more';setStatus(ci,'Verification in Progress',u.id,'more info requested');log(ci.id,u.id,'More information requested');notify(c.claimant,`More information requested on “${ci.name}”.`,'item-'+ci.id);save();render()}
else if(a==='return'&&canR&&c.status==='approved'){c.status='returned';setStatus(ci,'Returned',u.id,'return confirmed');log(ci.id,u.id,'Return confirmed; case closed');notify(c.claimant,`Return of “${ci.name}” confirmed.`,'item-'+ci.id);save();toast('Case closed');render()}
else if(a==='flag'&&it){if(it.status==='Under Review'||it.status==='Returned')return;const r=b.dataset.r;if(!r&&u.role!=='admin')return;setStatus(it,'Under Review',u.id,r?'reported by user':'moderation');notify(it.owner,`Your listing “${it.name}” was flagged for review.`,'item-'+it.id);D.users.filter(x=>x.role==='admin').forEach(x=>notify(x.id,`Listing ${it.ref} needs review.`,'item-'+it.id));save();toast(r?'Thanks, an admin will review it.':'Listing moderated');render()}
else if(a==='restore'&&it&&u.role==='admin'){setStatus(it,'Reported',u.id,'restored by admin');notify(it.owner,`“${it.name}” was restored.`,'item-'+it.id);save();render()}
else if(a==='store'&&it&&u.role==='admin'){it.stored=1;log(it.id,u.id,'Storage handover confirmed');notify(it.owner,`Storage handover confirmed for “${it.name}”.`,'item-'+it.id);save();render()}
else if(a==='recovered'&&it&&it.owner===u.id){setStatus(it,'Returned',u.id,'owner recovered item');save();render()}
else if(a==='edit'&&it&&it.owner===u.id){const t=prompt('Public description',it.desc);if(t&&t.trim()){it.desc=t.trim().slice(0,400);log(it.id,u.id,'Description edited');save();render()}}});

const cu=()=>document.querySelectorAll('.stat b').forEach(b=>{const n=+b.textContent;if(!n)return;let s=null;const t=x=>{s=s||x;const p=Math.min(1,(x-s)/800);b.textContent=Math.round(n*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(t)};requestAnimationFrame(t)});
addEventListener('pointermove',e=>{const c=e.target.closest&&e.target.closest('.card,.stat,.panel');if(!c)return;const r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;c.style.setProperty('--mx',x+'px');c.style.setProperty('--my',y+'px');if(e.pointerType==='mouse'&&c.matches('a.card')){c.style.setProperty('--ry',((x/r.width-.5)*10).toFixed(1)+'deg');c.style.setProperty('--rx',((.5-y/r.height)*10).toFixed(1)+'deg')}});
addEventListener('pointerout',e=>{const c=e.target.closest&&e.target.closest('a.card');if(c){c.style.removeProperty('--rx');c.style.removeProperty('--ry')}});
new MutationObserver(cu).observe($('#app'),{childList:true});
const ic=(p,s=44)=>`<svg viewBox="0 0 48 48" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ART={Electronics:'<rect x="8" y="10" width="32" height="22" rx="2"/><path d="M4 38h40"/>',Bags:'<path d="M14 14c0-6 20-6 20 0"/><rect x="10" y="14" width="28" height="28" rx="8"/><path d="M18 28h12"/>',Stationery:'<path d="M8 40l4-10 22-22 6 6-22 22z"/><path d="M30 12l6 6"/>',Clothing:'<path d="M16 8L6 16l6 6 4-3v21h16V19l4 3 6-6-10-8c-2 4-12 4-16 0z"/>',Keys:'<circle cx="16" cy="24" r="8"/><path d="M24 24h18M36 24v7M42 24v5"/>','ID & Cards':'<rect x="5" y="11" width="38" height="26" rx="4"/><circle cx="17" cy="23" r="4"/><path d="M26 21h12M26 27h9M11 33c2-4 10-4 12 0"/>',Accessories:'<circle cx="14" cy="28" r="8"/><circle cx="34" cy="28" r="8"/><path d="M22 28h4M6 26l3-12M42 26l-3-12"/>',Other:'<path d="M24 5l17 9v20l-17 9-17-9V14z"/><path d="M7 14l17 9 17-9M24 23v20"/>',pin:'<path d="M24 44s14-12 14-24a14 14 0 10-28 0c0 12 14 24 14 24z"/><circle cx="24" cy="20" r="5"/>',shield:'<path d="M24 5l16 6v12c0 10-7 17-16 20C15 40 8 33 8 23V11z"/><path d="M17 24l5 5 9-10"/>',swap:'<path d="M6 17h32M30 9l8 8-8 8M42 31H10M18 23l-8 8 8 8"/>'};
const art=(c,s=56)=>ic(ART[c]||ART.Other,s);
const how=()=>`<div class="how">${[['pin','1 · Report','Post a lost or found item with a photo.'],['shield','2 · Verify','Owners answer private questions.'],['swap','3 · Return','A human approves. The return is logged.']].map(([i,t,d],n)=>`<div class="panel" style="--i:${n}">${ic(ART[i])}<div><b>${t}</b><span class="mu sm">${d}</span></div></div>`).join('')}</div>`;
const chips=()=>{const L=D.items.filter(pub),c=(k,v)=>L.filter(i=>i[k]===v).length;const a=[['','','All',L.length],['type','lost','Lost',c('type','lost')],['type','found','Found',c('type','found')],...Object.keys(T).map(s=>['status',s,s,c('status',s)])];return `<div class="chips">${a.map(([k,v,t,n])=>`<button class="chip ${(k?F[k]===v:!F.type&&!F.status)?'on':''}" data-a="chip" data-k="${k}" data-v="${esc(v)}"><b>${n}</b>${t}</button>`).join('')}</div>`};
const rr=()=>{const y=scrollY,a=$('#app');a.classList.add('norm');render();scrollTo(0,y);setTimeout(()=>a.classList.remove('norm'),90)};
let M={campus:'District Six',loc:'',t:'',vb:[0,0,800,520]};
const PINS=[[190,140],[400,250],[620,130],[640,350],[150,400],[400,95],[420,430],[270,300]];
const applyVB=()=>{const s=$('#msvg');if(s)s.setAttribute('viewBox',M.vb.map(x=>+x.toFixed(1)).join(' '))};
const zoom=f=>{const[x,y,w,h]=M.vb,nw=Math.min(800,Math.max(260,w/f)),nh=nw*.65;M.vb=[Math.max(0,Math.min(800-nw,x+(w-nw)/2)),Math.max(0,Math.min(520-nh,y+(h-nh)/2)),nw,nh];applyVB()};
V.map=()=>{const campus=CAMPUSES.find(c=>c.name===M.campus)||CAMPUSES[0],L=D.items.filter(pub).filter(i=>i.status!=='Returned'&&(!M.t||i.type===M.t)),by=campus.places.map((p,n)=>{const l=`${campus.name} · ${p}`;return{l,p,n,a:L.filter(i=>i.loc===l)}}),sel=M.loc&&by.find(x=>x.l===M.loc);
const pins=by.map(x=>{const[px,py]=PINS[x.n]||[400,260],f=x.a.some(i=>i.type==='found');return `<g class="bg"><rect class="bl" x="${px-56}" y="${py-32}" width="112" height="58" rx="10"/><text class="lb" x="${px}" y="${py+17}">${esc(x.p)}</text></g><g class="pin ${f?'f':''} ${x.a.length?'':'z'} ${sel&&sel.l===x.l?'on':''}" data-a="pin" data-loc="${esc(x.l)}" transform="translate(${px} ${py-10})">${f?'<circle class="pr" r="14"/>':''}<circle class="c" r="14"/><text y="5">${x.a.length}</text></g>`}).join('');
const row=i=>`<a class="li row" href="#item-${i.id}"><span class="th" style="${i.photo?`background-image:url(${i.photo})`:''}">${i.photo?'':art(i.cat,26)}</span><span style="flex:1"><b>${esc(i.name)}</b><br><span class="mu sm">${i.type} · ${fmt(i.created)}</span></span><span class="st ${stc(i.status)}">${i.status}</span></a>`;
const mapUrl='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(`Cape Peninsula University of Technology ${campus.name} Campus`);
return `<div class="row" style="justify-content:space-between"><div><h1>CPUT campus map</h1><div class="hud">● ${L.length} ACTIVE LISTINGS · ${campus.name.toUpperCase()}</div></div><div class="row">${[['','All'],['found','Found'],['lost','Lost']].map(([v,t])=>`<button class="btn ${M.t===v?'':'g'} sm" data-a="mt" data-v="${v}">${t}</button>`).join('')}</div></div>
<div class="campus-tabs">${CAMPUSES.map(c=>`<button class="chip ${M.campus===c.name?'on':''}" data-a="campus" data-v="${esc(c.name)}">${esc(c.name)}</button>`).join('')}</div>
<div class="mg"><div class="panel mapbox"><svg id="msvg" viewBox="${M.vb.join(' ')}" role="img" aria-label="${esc(campus.name)} campus schematic with clickable locations"><path class="rd" d="M400 40V490M40 262H760M190 140V262M620 130V262M640 262V350M270 262V300M150 262V400"/><path class="rd2" d="M400 40V490M40 262H760M190 140V262M620 130V262M640 262V350M270 262V300M150 262V400"/><ellipse class="gr" cx="520" cy="196" rx="70" ry="36"/><ellipse class="gr" cx="610" cy="458" rx="80" ry="36"/><ellipse class="gr" cx="90" cy="120" rx="55" ry="42"/><text class="lb" x="400" y="508">SCHEMATIC CAMPUS GUIDE · NOT TO SCALE</text>${pins}</svg><div class="zc"><button class="btn g" data-a="zoom" data-v="1.4" aria-label="Zoom in">+</button><button class="btn g" data-a="zoom" data-v=".7" aria-label="Zoom out">−</button><button class="btn g" data-a="zoom" data-v="0" aria-label="Reset zoom">⟲</button></div></div>
<div class="panel campus-places" style="margin:0"><h2 style="margin-top:0">${sel?esc(sel.p):`${esc(campus.name)} locations`}</h2><p class="mu sm">Select a place to see reports. For navigation, open the campus in Google Maps.</p><a class="btn g sm" href="${mapUrl}" target="_blank" rel="noopener noreferrer">Open campus map ↗</a><div class="place-list">${by.map(x=>`<button class="li row place-button ${sel&&sel.l===x.l?'selected':''}" data-a="pin" data-loc="${esc(x.l)}"><span style="flex:1;text-align:left">${esc(x.p)}</span><span class="badge-n">${x.a.length}</span></button>`).join('')}</div>${sel?`<h2>${sel.a.length?'Active reports':'No active reports here'}</h2>${sel.a.length?sel.a.map(row).join(''):'<p class="mu sm">No active listings at this location yet.</p>'}`:''}</div></div>`};
let dr=null;
addEventListener('pointerdown',e=>{const s=e.target.closest&&e.target.closest('#msvg');if(s&&!e.target.closest('.pin'))dr={x:e.clientX,y:e.clientY,vb:[...M.vb],w:s.getBoundingClientRect().width}});
addEventListener('pointermove',e=>{if(!dr)return;const k=dr.vb[2]/dr.w;M.vb=[dr.vb[0]-(e.clientX-dr.x)*k,dr.vb[1]-(e.clientY-dr.y)*k,dr.vb[2],dr.vb[3]];applyVB()});
addEventListener('pointerup',()=>dr=null);
addEventListener('wheel',e=>{if(e.target.closest&&e.target.closest('#msvg')){e.preventDefault();zoom(e.deltaY<0?1.15:.87)}},{passive:false});
addEventListener('storage',e=>{if(e.key!==K||!e.newValue)return;try{D=JSON.parse(e.newValue)}catch(x){return}const r=(location.hash.slice(1)||'browse').split('-')[0];if(['map','dashboard','browse','notifications'].includes(r)&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))rr()});
const itemPhoto=name=>{
const photos={
'Lenovo ThinkPad laptop':'photo-1496181133206-80ce9b88a853',
'Navy backpack':'photo-1553062407-98eeb64c6a62',
'Car keys with red lanyard':'photo-1558618666-fcd25c85cd64',
'Student ID card':'photo-1511707171634-5f897ff02aa9',
'CPUT student card':'photo-1511707171634-5f897ff02aa9',
'Maritime access card':'photo-1511707171634-5f897ff02aa9',
'Silver earbuds case':'photo-1583394838336-acd977736f90',
'Grey hoodie':'photo-1556821840-3a63f95609a7',
'Casio scientific calculator':'photo-1587145820266-a5951ee6f620',
'Prescription glasses':'photo-1574258495973-f010dfbb5371',
'Blue steel water bottle':'photo-1602143407151-7111542de6e8',
'Sony wireless headphones':'photo-1505740420928-5e560c06d30e',
'Brown leather wallet':'photo-1627123424574-724758594e93',
'Green lecture notebook':'photo-1544816155-12df9643f363',
'Free iPhone giveaway — DM me':'photo-1511707171634-5f897ff02aa9'
};
const id=photos[name]||'photo-1544816155-12df9643f363';
return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=960&q=80`
};
function seed(){const pw=h('Student#2026'),mk=(n,e)=>{let u=D.users.find(x=>x.email===e);if(!u){u={id:D.seq++,name:n,email:e,pw,role:'student'};D.users.push(u)}return u.id};
const A=mk('Amara Okafor','student@mycput.ac.za'),B=mk('Liam Naidoo','liam@mycput.ac.za'),C=mk('Zanele Mokoena','zanele@mycput.ac.za'),now=Date.now();
const add=p=>{const[n,c,l,d,t,o,cols,q,pv,age]=p,t0=now-age*DAY,i={id:D.seq++,ref:'CT-'+Math.random().toString(36).slice(2,8).toUpperCase(),type:t,name:n,cat:c,loc:l,desc:d,owner:o,priv:pv||'',q:q||[],status:'Reported',sample:1,photo:itemPhoto(n),date:new Date(t0).toISOString().slice(0,10),created:t0,expires:t0+D.days*DAY};D.items.push(i);log(i.id,o,`${t==='found'?'Found':'Lost'} report ${i.ref} created`);return i};
const cl=(i,u,a,st,m,by)=>{D.claims.push({id:D.seq++,item:i.id,claimant:u,a,x:'',status:st,m:m||[],by,at:now-DAY});log(i.id,u,`Claim submitted by ${uname(u)}`)};
const ss=(i,s,u)=>{log(i.id,u,`Status: ${i.status} → ${s}`);i.status=s};
const I=[['Lenovo ThinkPad laptop','Electronics','Bellville · Engineering Building','Black 14-inch laptop left on a desk after the evening lab.','found',B,['#0251B0','#04265A'],['What sticker is on the lid?','Which accessory was plugged in?'],'Cracked corner on the lid.',3],
['Navy backpack','Bags','District Six · Main Library','Navy backpack found under a study table on level 2.','found',A,['#2D6FD0','#071F4D'],['What keychain is attached?','What is in the front pocket?'],'Name tag inside, initials Z.M.',5],
['Car keys with red lanyard','Keys','District Six · Student Centre','Set of keys on a red lanyard found near the cafe.','found',C,['#7BA600','#0A3A7A'],['What is on the lanyard?','What is the locker key tag number?'],'Locker key tagged 214.',6],
['Student ID card','ID & Cards','District Six · Security Office','Student card handed in at the front desk.','found',B,['#4C8DEB','#0251B0'],['What is the first name on the card?'],'Card belongs to Amara O.',9],
['Silver earbuds case','Electronics','Mowbray · Lecture Theatres','Silver wireless earbuds case found in row F.','found',A,['#5C6F8C','#0A1F44'],['What colour is the case sleeve?','Which engraving is on the case?'],'Initials engraved on the back.',12],
['Grey hoodie','Clothing','Bellville · Sports Centre','Grey zip hoodie left on the changing-room bench.','found',C,['#8FA2BF','#0251B0'],['What logo is on the chest?','What is in the pocket?'],'',2],
['Casio scientific calculator','Stationery','Bellville · Science Building','Calculator found in exam hall B.','found',B,['#C7D1DD','#0251B0'],['What name is written on the cover?'],'Name written inside cover.',20],
['Prescription glasses','Accessories','Mowbray · Residence','Black-framed glasses in a hard case in the common room.','found',C,['#1B6FD6','#07245A'],['What colour is the case?','Which lens has the scratch?'],'',4],
['Blue steel water bottle','Other','Bellville · Sports Centre','Lost after Tuesday training. Dented base.','lost',A,['#0251B0','#4C8DEB'],0,0,1],
['Sony wireless headphones','Electronics','District Six · Main Library','Lost near the silent study area.','lost',C,['#04265A','#2D6FD0'],0,0,2],
['Brown leather wallet','Accessories','District Six · Student Centre','Lost on the way to the cafe.','lost',B,['#7BA600','#0251B0'],0,0,8],
['Green lecture notebook','Stationery','Mowbray · Lecture Theatres','A5 notebook with diagrams, lost after Physics 201.','lost',A,['#3E8A5A','#0A3A7A'],0,0,3],
['Free iPhone giveaway — DM me','Other','District Six · Student Centre','Suspicious listing flagged by students.','found',B,['#5C6F8C','#0A1F44'],['Reply?'],'',1]];
const it=I.map(add);
ss(it[0],'Claim Pending',A);cl(it[0],A,['An orange rocket sticker','A USB-C hub and a mouse dongle'],'pending');notify(B,'New claim on “Lenovo ThinkPad laptop”. Review the answers.','item-'+it[0].id);
ss(it[1],'Verification in Progress',A);cl(it[1],C,['A cat keychain','Earphones and a card holder'],'more',[{u:A,t:'What colour is the cat keychain?'}]);notify(A,'Zanele Mokoena submitted a claim on “Navy backpack”.','item-'+it[1].id);notify(C,'More information requested on “Navy backpack”.','item-'+it[1].id);
ss(it[2],'Claim Approved',C);cl(it[2],B,['Red Toyota key on a red lanyard','Brass key tagged 214'],'approved',[],C);log(it[2].id,C,`Claim by ${uname(B)} approved`);notify(B,'Your claim on “Car keys with red lanyard” was approved. Arrange a safe return.','item-'+it[2].id);
ss(it[3],'Claim Pending',A);ss(it[3],'Claim Approved',B);ss(it[3],'Returned',B);cl(it[3],A,['Amara'],'returned',[],B);log(it[3].id,B,'Return confirmed; case closed');notify(A,'Return of “Student ID card” confirmed.','item-'+it[3].id);
ss(it[10],'Returned',B);ss(it[12],'Under Review',1);D.users.filter(x=>x.role==='admin').forEach(x=>notify(x.id,`Listing ${it[12].ref} needs review.`,'item-'+it[12].id));notify(B,'Your listing “Free iPhone giveaway” was flagged for review.','item-'+it[12].id)}
function ensureCampusCoverage(){
const starter=[
['Wellington','CPUT student card','Wellington · Student Centre','Blue CPUT student card found near reception.','found','ID & Cards',['#0251B0','#F58220'],['What is the first name on the card?'],'Card handed in with student affairs.',0],
['Granger Bay','Maritime access card','Granger Bay · Maritime Engineering Building','Maritime access card found outside the engineering lab.','found','ID & Cards',['#0251B0','#4C8DEB'],['What department is printed on the card?'],'Card belongs to a registered CPUT student.',0]
];
let changed=false;
for(const [campusName,name,loc,desc,type,cat,cols,q,pv,age] of starter){
if(D.items.some(i=>i.loc&&i.loc.startsWith(campusName+' · ')))continue;
const owner=(D.users.find(u=>u.role==='student')||D.users[0]).id;
const t0=Date.now()-age*DAY;
const i={id:D.seq++,ref:'CT-'+Math.random().toString(36).slice(2,8).toUpperCase(),type,name,cat,loc,desc,owner,priv:pv||'',q:q||[],status:'Reported',sample:1,photo:itemPhoto(name),date:new Date(t0).toISOString().slice(0,10),created:t0,expires:t0+D.days*DAY};
D.items.push(i);log(i.id,owner,`${type==='found'?'Found':'Lost'} report ${i.ref} created`);changed=true;
}
if(changed)save();
}
const gate=r=>{const L=D.items.filter(i=>i.status!=='Under Review').length,R=D.items.filter(i=>i.status==='Returned').length,F=D.items.filter(i=>i.type==='found'&&i.status!=='Returned').length,reg=r==='register',fl=(n,t,p,ph2,x)=>`<div class="fld">${ic(p,18)}<input name="${n}" type="${t}" placeholder="${ph2}" required ${x||''}>${t==='password'?'<button type="button" class="eye" data-a="eye">Show</button>':''}</div>`;
return `<div class="gate"><section class="gl"><div class="orb"><i class="rg r1"></i><i class="rg r2"></i><i class="rg r3"></i><i class="sweep"></i><i class="sat"></i><i class="core"></i></div><div class="hud">● SECURE ACCESS TERMINAL</div><h1>Lost it.<br><span class="glow">Trace it back.</span></h1><p class="mu" style="max-width:380px">Photo-first lost &amp; found with human-verified claims and a traceable return trail.</p><div class="gstats"><div><b>${L}</b>signals</div><div><b>${F}</b>awaiting owners</div><div><b>${R}</b>returned</div></div></section>
<section><div class="ac"><div class="ai"><div class="tabs ${reg?'r':''}"><i></i><a href="#login" class="${reg?'':'on'}">Sign in</a><a href="#register" class="${reg?'on':''}">Register</a></div><form data-f="${r}">${reg?`<label>Full name</label>${fl('name','text','<circle cx="24" cy="15" r="8"/><path d="M8 42c2-10 30-10 32 0"/>','Your name','maxlength="60"')}`:''}<label>CPUT email</label>${fl('email','email','<rect x="6" y="11" width="36" height="26" rx="4"/><path d="M6 15l18 13 18-13"/>','you@mycput.ac.za')}<label>Password</label>${fl('pw','password','<rect x="9" y="21" width="30" height="21" rx="4"/><path d="M16 21v-6a8 8 0 0116 0v6"/>',reg?'8+ characters':'Your password',reg?'minlength="8" data-m="1"':'')}${reg?'<div class="meter" id="meter" data-s="0"><i></i><i></i><i></i><i></i></div>':''}<p><button class="btn" style="width:100%;padding:13px">${reg?'Create account':'Sign in'} →</button></p></form>
<p class="mu sm">Students: use your @mycput.ac.za address. Staff may use @cput.ac.za.</p></div></div></section></div>`};
V.login=()=>gate('login');V.register=()=>gate('register');
addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.m){let s=0,v=t.value;if(v.length>=8)s++;if(/[A-Z]/.test(v)&&/[a-z]/.test(v))s++;if(/\d/.test(v))s++;if(/[^\w]/.test(v)&&v.length>=10)s++;const m=$('#meter');if(m)m.dataset.s=v?s:0}});
addEventListener('change',async e=>{const t=e.target,id=t.dataset&&t.dataset.ph,u=me();if(t.dataset&&t.dataset.bulk&&u&&u.role==='admin'){const L=[...D.items].sort((a,b)=>a.id-b.id);let k=0,ok=0;for(const f of [...t.files].slice(0,L.length)){try{const p=await shrink(f);if(p){L[k].photo=p;ok++}}catch(m){}k++}log(0,u.id,`Bulk photos applied (${ok})`);save();toast(ok+' photos applied');rr();return}if(!id||!u)return;const i=D.items.find(x=>x.id===+id);if(!i||(i.owner!==u.id&&u.role!=='admin'))return;try{const p=await shrink(t.files[0]);if(!p)return;i.photo=p;log(i.id,u.id,'Photo updated');save();toast('Photo updated');rr()}catch(m){toast(m)}});
try{const t=localStorage.getItem('ct.theme');if(t)document.documentElement.dataset.theme=t}catch(e){}
const SV=p=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`,SUN=SV('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>'),MOON=SV('<path d="M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.5z"/>');
const isDark=()=>getComputedStyle(document.documentElement).colorScheme==='dark';
const tgIcon=()=>{const t=$('#tg');if(t)t.innerHTML=isDark()?SUN:MOON};
const setTheme=()=>{const n=isDark()?'light':'dark';document.documentElement.dataset.theme=n;try{localStorage.setItem('ct.theme',n)}catch(e){}tgIcon()};
new MutationObserver(tgIcon).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});tgIcon();
const CH={msgs:[],busy:0,ctl:null};
const chSys=()=>{const u=me(),L=D.items.filter(pub).slice(0,40).map(i=>`${i.ref} | ${i.type} | ${i.name} | ${i.cat} | ${i.loc} | ${i.status} | ${fmt(i.created)}`).join('\n');return ['You are Trace, the assistant inside CAMPUS TRACE, a campus lost & found app with human-verified claims.','Be concise and friendly (max 90 words). Help people find items from the public list below, report items, and understand the process: report, claim with private verification answers, owner or admin approves/rejects/requests more info, safe return, return confirmed.','Never ask for or reveal passwords, PINs, serial numbers, private details or verification answers. Never approve claims; only a human owner or admin can. For ID documents and valuables, advise handing over via campus security. If the list has no match, suggest reporting the item. Only use the data below; do not invent items.',`Viewer: ${u?u.role+' (signed in)':'not signed in'}.`,'Public listings (ref | type | name | category | location | status | date):',L||'(none yet)'].join('\n')};
const chToggle=v=>{const c=$('#chat'),o=v===undefined?!c.classList.contains('on'):v;c.classList.toggle('on',o);c.setAttribute('aria-hidden',!o);if(o){if(!$('#cmsgs').children.length)chHello();setTimeout(()=>$('#cin').focus(),250)}};
const chMk=(r,x)=>{const m=$('#cmsgs'),d=document.createElement('div');d.className='cm '+r;d.textContent=x;m.appendChild(d);m.scrollTop=m.scrollHeight;return d};
const chHello=()=>{chMk('assistant','Hi, I’m Trace. Ask me to find an item or explain how claims work.');const q=document.createElement('div');q.className='cq';q.innerHTML=['How do claims work?','Any laptops found?','I lost my keys'].map(t=>`<button type="button" class="chip" data-c="q">${t}</button>`).join('');$('#cmsgs').appendChild(q)};
async function ask(t){t=(t||'').trim();if(!t||CH.busy)return;const q=$('#cmsgs .cq');if(q)q.remove();CH.msgs.push({role:'user',content:t});chMk('user',t);const el=chMk('assistant t','…'),m=$('#cmsgs');CH.busy=1;CH.ctl=new AbortController();
try{const s=window.claude&&await window.claude.use('sample');if(!s)throw{code:'na'};const inp=CH.msgs.map((x,i)=>i?x:{role:'user',content:chSys()+'\n\nUser question: '+x.content});
const r=await s(inp,{onText:({text})=>{el.classList.remove('t');el.textContent=text;m.scrollTop=m.scrollHeight},signal:CH.ctl.signal,cache:false});el.classList.remove('t');el.textContent=r.text;CH.msgs.push({role:'assistant',content:r.text})}
catch(e){CH.msgs.pop();el.classList.remove('t');el.textContent=e&&e.name==='AbortError'?'Stopped.':e&&e.code==='rate_limited'?'Too many requests. Try again shortly.':'The assistant isn’t available right now.'}
CH.busy=0}
document.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;const c=b.dataset.c;if(c==='tog')chToggle();else if(c==='x')chToggle(false);else if(c==='clr'){if(CH.ctl)CH.ctl.abort();CH.msgs=[];CH.busy=0;$('#cmsgs').innerHTML='';chHello()}else if(c==='q')ask(b.textContent)});
$('#cform').addEventListener('submit',e=>{e.preventDefault();const i=$('#cin'),v=i.value;i.value='';ask(v)});
if(!D.seeded){seed();D.seeded=1;save()}
ensureCampusCoverage();
let photosUpdated=false;
D.items.forEach(i=>{if(i.sample&&i.photo&&i.photo.startsWith('data:image/svg+xml;base64,')){i.photo=itemPhoto(i.name);photosUpdated=true}});
if(photosUpdated)save();
render();cu();
