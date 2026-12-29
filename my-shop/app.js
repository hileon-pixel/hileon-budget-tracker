// The owner's page and the Hileon page. Who sees what is decided by the database, not here.
(()=>{
const {DB,KEY,clean,value,strip}=Live,$=(s,e=document)=>e.querySelector(s),app=$('#app'),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+(+n).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2}),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x));
const keep={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const TRY=new URLSearchParams(location.search).has('try'),SITE=location.origin+'/sites/';
let tt;const toast=t=>{const e=$('#toast');e.textContent=t;if(e.showPopover){try{e.hidePopover()}catch(x){}e.showPopover()}requestAnimationFrame(()=>e.classList.add('on'));clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3200)};
const when=t=>{const d=new Date(t),n=new Date(),h=d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),y=new Date(n-864e5);return d.toDateString()===n.toDateString()?`today at ${h}`:d.toDateString()===y.toDateString()?`yesterday at ${h}`:d.toLocaleDateString('en-GB',{day:'numeric',month:'long',...(d.getFullYear()!==n.getFullYear()&&{year:'numeric'})})};
const OFF='No internet right now. Try again in a moment.';

/* ---- talking to the database */
let me=keep.get('hs-login'),fresh;
const err=(m,s)=>Object.assign(new Error(m),{status:s});
async function raw(path,o={}){let r;try{r=await fetch(DB+path,{...o,headers:{apikey:KEY,...o.headers}})}catch(e){throw err(OFF,0)}
 const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){}if(!r.ok)throw err(j&&(j.error||j.msg||j.message||j.error_description)||'Something went wrong. Try again.',r.status);return j}
const hold=j=>{me={a:j.access_token,r:j.refresh_token,x:Date.now()+(j.expires_in-60)*1000,id:j.user.id};keep.set('hs-login',me)};
const auth=(kind,b)=>raw('/auth/v1/token?grant_type='+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(hold);
// two open tabs share one login, so always look for a newer one first
const renew=()=>fresh||(fresh=(async()=>{const k=keep.get('hs-login');if(k&&k.x>Date.now()&&k.a!==me.a){me=k;return}try{await auth('refresh_token',{refresh_token:me.r})}catch(e){if(e.status&&e.status<500){out();throw err('Please log in again.',401)}throw e}})().finally(()=>fresh=null));
async function call(path,o={},again){if(!me)throw err('Please log in again.',401);if(me.x<Date.now())await renew();
 try{return await raw(path,{...o,headers:{Authorization:'Bearer '+me.a,...(typeof o.body==='string'&&{'Content-Type':'application/json'}),...o.headers}})}catch(e){if(e.status===401&&!again&&me){me.x=0;return call(path,o,1)}throw e}}
const post=(p,b)=>call(p,{method:'POST',body:JSON.stringify(b)}),rpc=(f,b)=>post('/rest/v1/rpc/'+f,b),rows=(t,q)=>call(`/rest/v1/${t}?${q}`);
function out(){me=null;keep.set('hs-login',null);S=null;login()}

/* ---- log in */
function login(){
 closeAll();app.innerHTML=`<main class="in"><form><h1>My shop</h1><label class="fd"><span>Phone number</span><small>With the country code, such as 263771234567</small><div class="we"><input id="u" autocomplete="username" inputmode="tel" required></div></label><label class="fd"><span>Password</span><div class="we"><input id="p" type="password" autocomplete="current-password" required></div></label><div><button class="btn full">Log in</button><span class="er" role="alert"></span></div><p><small>Forgot it? Send Hileon a WhatsApp and we will give you a new one.</small></p></form></main>`;
 $('form').onsubmit=async e=>{e.preventDefault();const u=$('#u').value.trim(),b=$('.btn'),er=$('.er');er.textContent='';const n=u.replace(/\D/g,'').replace(/^00/,'');
  if(!u.includes('@')&&(n.length<8||n[0]==='0')){er.textContent='Start the number with your country code, such as 263.';return}
  busy(b,1);try{await auth('password',{email:u.includes('@')?u:`p${n}@login.hileonapp.com`,password:$('#p').value});await start()}catch(x){er.textContent=x.status===400?'That number and password do not match.':x.message}busy(b,0)}}
const busy=(b,on)=>b&&b.setAttribute('aria-busy',!!on);

/* ---- pop-out screens */
const opened=[];const closeAll=()=>{for(const d of [...opened].reverse())d.close()};
function sheet(title,body,foot='',cls='sh'){
 const d=document.createElement('dialog');d.className=cls;d.setAttribute('aria-label',title);d.innerHTML=`<div class="dh"><h2>${esc(title)}</h2><button type="button" class="x" aria-label="Close">×</button></div>${cls==='sh'?`<div class="db">${body}</div>`:body}${foot?`<div class="df">${foot}</div>`:''}`;
 document.body.append(d);opened.push(d);let down;d.addEventListener('pointerdown',e=>down=e.target===d);d.addEventListener('click',e=>{if(e.target.closest('.x')||e.target===d&&down&&cls==='sh')d.close()});
 d.addEventListener('close',()=>{opened.splice(opened.indexOf(d),1);d.remove()});d.showModal();return d}
const ask=(title,text,yes,bad)=>new Promise(ok=>{const d=sheet(title,`<p>${esc(text)}</p>`,`<button class="btn alt" data-n>No, go back</button><button class="btn ${bad?'bad':''}" data-y>${esc(yes)}</button>`);let v=false;$('[data-n]',d).onclick=()=>d.close();$('[data-y]',d).onclick=()=>{v=true;d.close()};d.addEventListener('close',()=>ok(v))});

/* ---- one shop */
let S=null,boss=false;   // S: {shop, F, draft, live, at, undo}
const I={tag:'<path d="M4 4h8l9 9-8 8-9-9z"/><path d="M8.500 8.500h.01"/>',pump:'<path d="M8 21V7h6v14M5 21h12M14 10h4v5M8 7 4 3M8 11h6"/>',map:'<path d="M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>',drill:'<path d="M3 6h18M9 6v11l3 4 3-4V6M9 10l6 3M9 14l6 3"/>',photo:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.800"/><path d="m4 18 6-5 4 3 3-2 4 4"/>',phone:'<path d="M5 3h4l2 5-2.500 2a12 12 0 0 0 5.500 5.500L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>'};
async function openShop(id){
 app.innerHTML='<p class="wait">Opening your shop</p>';
 if(TRY){const F=Forms['bore-drill'],k=keep.get('hs-try')||{};S={shop:{id:'try',slug:'try-it',name:'Clearwell Drilling',status:'live',look:{},template:'bore-drill'},F,live:k.live||{...clean(F,F.d,false),phone:'15550102030'},at:k.at||Date.now(),undo:!!k.old,old:k.old};S.draft=k.draft||copy(S.live);return draw()}
 const [s]=await rows('shops','select=*&id=eq.'+id),[l]=await rows('live','select=data,at&shop_id=eq.'+id),v=await rows('versions',`select=id&shop_id=eq.${id}&order=id.desc&limit=2`),F=s&&Forms[s.template];
 if(!F)throw err('This shop is not here any more.');
 const w=keep.get('hs-wait-'+id);   // changes made without internet
 S={shop:s,F,draft:clean(F,w||s.draft),live:l?clean(F,l.data):null,at:l&&l.at,undo:v.length>1};draw();if(w)save();const me_=S;connected(s.domain).then(y=>{if(y&&S===me_){s.own=true;const a=$('.st a');if(a)a.href=url()}})}
let timer,sending,note='';
function changed(){if(TRY){keep.set('hs-try',{...keep.get('hs-try'),draft:S.draft});note='';return bar()}keep.set('hs-wait-'+S.shop.id,S.draft);note='Saving';bar();clearTimeout(timer);timer=setTimeout(()=>save().catch(()=>{}),900)}
// sends the newest draft; if something changed while it was travelling, sends again
async function save(){if(TRY||!S)return;clearTimeout(timer);if(sending)await sending.catch(()=>{});const s=S,sent=copy(s.draft);
 sending=rpc('save_draft',{shop:s.shop.id,d:sent});try{await sending;if(same(sent,s.draft))keep.set('hs-wait-'+s.shop.id,null);note='Saved'}catch(e){note=e.status?'Not saved: '+e.message:'No internet. Kept on this phone.';if(S===s)bar();throw e}finally{sending=null}if(S===s)bar();if(!same(sent,s.draft))return save()}
addEventListener('online',()=>S&&!TRY&&keep.get('hs-wait-'+S.shop.id)&&save().catch(()=>{}));
addEventListener('beforeunload',e=>{if(S&&!TRY&&note==='Saving')e.preventDefault()});

const show=(f,x)=>f.type==='money'?money(x):f.type==='num'?`${(+x).toLocaleString('en-US')} ${f.u}`:f.type==='photo'?(x?'Your photo':'The sample photo'):f.type==='place'?(x?'Set':'Not set'):x||'Empty';
// every difference between what customers see and the draft
function diffs(){const A=S.live,B=S.draft,R=[];if(!A)return R;
 for(const r of S.F.rooms){for(const f of (r.list?r.more||[]:r.f))if(f.k&&!same(A[f.k],B[f.k]))R.push({r:r.id,t:f.t,a:show(f,A[f.k]),b:show(f,B[f.k]),big:f.type==='money'&&A[f.k]>0&&(B[f.k]>A[f.k]*3||B[f.k]<A[f.k]/3)});
  if(r.list){const a=A[r.list],b=B[r.list],name=x=>r.say(x)[0];
   const gone=a.filter(x=>!b.some(y=>same(x,y))),neu=b.filter(x=>!a.some(y=>same(x,y)));
   for(const y of neu){let i=gone.findIndex(x=>name(x)===name(y));if(i<0&&gone.length&&a.length===b.length)i=gone.findIndex(x=>a.indexOf(x)===b.indexOf(y));
    if(i>=0){const x=gone.splice(i,1)[0];for(const f of r.f)if(x[f.k]!==y[f.k])R.push({r:r.id,t:`${name(y)}: ${f.t.toLowerCase()}`,a:show(f,x[f.k]),b:show(f,y[f.k]),big:f.type==='money'&&x[f.k]>0&&(y[f.k]>x[f.k]*3||y[f.k]<x[f.k]/3)})}else R.push({r:r.id,t:name(y),b:'New: '+r.say(y)[1]})}
   gone.forEach(x=>R.push({r:r.id,t:name(x),b:'Taken off'}))}}
 return R}
const url=()=>S.shop.own?`https://${S.shop.domain}/`:`${SITE}${S.F.page}/?shop=${S.shop.slug}`;
// does this domain already open the shop?
const connected=async d=>{if(!d||TRY)return false;const c=new AbortController(),t=setTimeout(()=>c.abort(),5000);try{return (await(await fetch(`https://${d}/hileon-check`,{signal:c.signal,cache:'no-store'})).text())==='ok'}catch(e){return false}finally{clearTimeout(t)}};
const sum=r=>{const d=S.draft;if(r.list){const n=d[r.list].length;return n?`${n} ${n===1?r.one:r.one+'s'}`:'None yet'}if(r.id==='notice')return d.notice||'No notice';if(r.id==='contact')return d.phone?'+'+d.phone:'Add your number';if(r.id==='photos'){const n=r.f.filter(f=>d[f.k]).length;return n?`${n} of ${r.f.length} are yours`:'Sample photos'}return r.s};
function bar(){const b=$('#bar');if(!b)return;const D=diffs(),first=!S.live;b.innerHTML=`<div><p><span>${first?'Not published yet':D.length?`${D.length} change${D.length>1?'s':''} customers can’t see yet`:'Customers see everything'}</span><span>${esc(note)}</span></p><button class="btn alt see" data-see>See my shop</button><button class="btn" data-pub>Publish</button></div>`;
 const e=$('#ex');if(e){const x=S.F.example(S.draft),o=S.live&&S.F.example(S.live);e.innerHTML=`<small>${esc(x.t)}</small><div class="big">${money(x.n)}${o&&o.n!==x.n?`<s>${money(o.n)}</s>`:''}</div>`}
 for(const r of S.F.rooms){const q=$(`[data-room="${r.id}"]`);if(q){$('small',q).textContent=sum(r);$('.tg',q).hidden=first||!D.some(x=>x.r===r.id)}}
 clearTimeout(bar.t);bar.t=setTimeout(peek,700)}
function peek(){const f=$('.side iframe');if(!f||!S||getComputedStyle(f.parentNode).display==='none')return;const j=JSON.stringify(S.draft);if(f.dataset.j===j)return;let y=0;try{y=f.contentWindow.scrollY}catch(e){}f.dataset.j=j;f.onload=()=>setTimeout(()=>{try{f.contentWindow.scrollTo({top:y,behavior:'instant'})}catch(e){}},120);f.src=preview()}
const preview=()=>{keep.set('hs-preview',{slug:S.shop.slug,name:S.shop.name,template:S.shop.template,look:S.shop.look,data:S.draft});return `${SITE}${S.F.page}/?shop=${S.shop.slug}&preview=${Date.now()}`};
function draw(){
 if(!S)return;const s=S.shop,p=s.status==='paused',hide=(s.look||{}).hide||[];
 app.innerHTML=`<div class="ow"><main class="pg">${boss?'<div class="back"><button class="ln" data-home>All shops</button></div>':S.many?'<div class="back"><button class="ln" data-home>My shops</button></div>':''}<div class="hd"><h1>${esc(s.name)}</h1><button class="btn alt" data-menu>Menu</button></div>
 <div class="st"><div id="ex"></div><div class="li"><span>${p?'<b class="tg off">Paused by Hileon</b>':S.live?`Published ${when(S.at)}`:'Customers can’t see your shop yet'}</span>${S.live&&!p&&!TRY?`<a href="${esc(url())}" target="_blank" rel="noopener">Open my site</a>`:''}</div></div>
 <nav class="rm" aria-label="Change my shop">${S.F.rooms.filter(r=>!hide.includes(r.id)).map(r=>`<button type="button" data-room="${r.id}"><svg viewBox="0 0 24 24" aria-hidden="true">${I[r.icon]}</svg><span><b>${esc(r.t)}</b><small></small></span><span class="tg" hidden>Changed</span></button>`).join('')}</nav><div class="bar" id="bar"></div></main><aside class="side"><iframe title="How your shop looks"></iframe></aside></div>`;bar();peek()}
app.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;if(d.room)room(d.room);else if('see'in d)see();else if('pub'in d)publish();else if('menu'in d)menu();else if('home'in d)leave();else if(d.shop)settings(d.shop);else if(d.mine)go(()=>openShop(d.mine).then(()=>{S.many=1;draw()}));else if('new'in d)newShop();else if('out'in d)quit();else if('pass'in d)password()});
const go=async f=>{try{await f()}catch(e){if(e.status!==401)app.innerHTML=`<main class="in"><form><h1>We could not open this</h1><p>${esc(e.message)}</p><button type="button" class="btn" onclick="location.reload()">Try again</button></form></main>`}};
async function leave(){if(note!=='Saved'&&keep.get('hs-wait-'+S.shop.id))try{await save()}catch(e){}S=null;note='';go(start)}
async function quit(){if(S&&!TRY&&keep.get('hs-wait-'+S.shop.id)){try{await save()}catch(e){return toast('Wait for the internet first, so your changes are not lost.')}}try{await call('/auth/v1/logout?scope=local',{method:'POST'})}catch(e){}out()}

/* ---- fields */
const read=t=>{t=t.trim().replace(/[$\s]/g,'');if(/^\d+,\d{1,2}$/.test(t))t=t.replace(',','.');t=t.replace(/,/g,'');return /^\d*\.?\d+$|^\d+\.$/.test(t)?+t:NaN};
const fid=(f,p)=>`${p}-${f.k}`;
function field(f,x,p){
 if(f.h)return `<h3>${esc(f.h)}</h3>`;const id=fid(f,p),h=f.s?`<small>${esc(f.s)}</small>`:'';
 if(f.type==='money'||f.type==='num')return `<label class="pr"><span>${esc(f.t)}${f.type==='num'&&f.u?`<small>${esc(f.u)}</small>`:''}${h}</span><div class="we">${f.type==='money'?'<i>$</i>':''}<input id="${id}" data-k="${f.k}" inputmode="decimal" autocomplete="off" value="${x==null?'':x}" aria-describedby="${id}e"></div><span class="er" id="${id}e" role="alert"></span></label>`;
 if(f.type==='area')return `<label class="fd"><span>${esc(f.t)}</span><div class="we"><select id="${id}" data-k="${f.k}">${S.draft.areas.map(a=>`<option ${a.n===x?'selected':''}>${esc(a.n)}</option>`).join('')}</select></div></label>`;
 if(f.type==='photo')return `<div class="ph"><h3>${esc(f.t)}</h3><small>${esc(f.s)}</small><img src="${esc(x||'../sites/'+f.was)}" alt="${x?'Your photo':'Sample photo'}"><div class="bs"><input type="file" accept="image/*" id="${id}" data-k="${f.k}"><label class="btn alt" for="${id}">${x?'Change photo':'Add your photo'}</label>${x?`<button type="button" class="ln bad" data-drop="${f.k}">Use the sample again</button>`:''}</div><span class="er" role="alert"></span></div>`;
 if(f.type==='place')return `<div class="fd"><span>${esc(f.t)}</span>${h}<button type="button" class="btn alt" data-place="${f.k}">${x?'Set again from here':'I am at the yard now'}</button> ${x?`<button type="button" class="ln bad" data-noplace="${f.k}">Remove</button>`:''}<span class="er" role="alert"></span></div>`;
 return `<label class="fd"><span>${esc(f.t)}</span>${h}<div class="we"><input id="${id}" data-k="${f.k}" ${f.type==='phone'?'inputmode="tel" autocomplete="tel"':''} maxlength="${f.max||24}" value="${esc(x)}" aria-describedby="${id}e"></div><span class="er" id="${id}e" role="alert"></span></label>`}
// returns the clean value, or an error to show
function check(f,t){
 if(f.type==='money'||f.type==='num'){const n=read(t),v=value(f,n);const w=f.type==='money'?money:x=>x.toLocaleString('en-US');return v==null?{e:isNaN(n)?'Type a number.':`Between ${w(f.min)} and ${w(f.max)}.`}:{v}}
 if(f.type==='phone'){const n=t.replace(/\D/g,'').replace(/^00/,'');return !n?{v:''}:value(f,n)?{v:n}:{e:'Start with your country code, such as 263, then the number without the first 0.'}}
 return {v:value(f,t)}}
function room(id){const r=S.F.rooms.find(x=>x.id===id);r.list?list(r):form(r)}
const wired=(d,F)=>d.addEventListener('input',e=>{const f=F.find(x=>x.k===e.target.dataset.k);if(!f||f.type==='photo')return;const c=check(f,e.target.value),er=$('#'+e.target.id+'e');er&&(er.textContent=c.e||'');e.target.setAttribute('aria-invalid',!!c.e);if(!c.e&&!same(S.draft[f.k],c.v)){S.draft[f.k]=c.v;changed()}});
const guard=d=>{d.addEventListener('cancel',()=>{});const f=()=>{const b=$('[aria-invalid=true]',d);if(b){b.focus();toast('One box needs fixing first.')}else d.close()};$('[data-ok]',d).onclick=f};
function form(r){const hide=(S.shop.look||{}).hide||[],F=r.f.filter(f=>!f.sec||!hide.includes(f.sec)),grid=F.some(f=>f.type==='money');
 const d=sheet(r.t,`<div class="${grid?'fl':r.id==='photos'?'phs':'stk'}">${F.map(f=>field(f,S.draft[f.k],'f')).join('')}</div>`,'<button class="btn" data-ok>Done</button>');wired(d,F);guard(d);
 const redo=()=>{$('.db>div',d).innerHTML=F.map(f=>field(f,S.draft[f.k],'f')).join('')},put=(k,v)=>{S.draft[k]=v;changed();redo()};
 d.addEventListener('change',async e=>{const t=e.target;if(t.type!=='file'||!t.files[0])return;const b=t.closest('.ph'),er=$('.er',b),l=$('label',b);er.textContent='';l.textContent='Sending your photo';busy(l,1);try{put(t.dataset.k,await upload(t.files[0],t.dataset.k));toast('Photo added. Publish to show it.')}catch(x){redo();const n=$(`#f-${t.dataset.k}`,d);n&&($('.er',n.closest('.ph')).textContent=x.message)}});
 d.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const q=t.dataset;if(q.drop)put(q.drop,'');if(q.noplace)put(q.noplace,null);
  if(q.place){const er=$('.er',t.parentNode);er.textContent='';if(!navigator.geolocation){er.textContent='This phone cannot share its place.';return}busy(t,1);navigator.geolocation.getCurrentPosition(p=>{if(p.coords.accuracy>500){busy(t,0);er.textContent='The phone is not sure where it is. Step outside and try again.';return}put(q.place,[+p.coords.latitude.toFixed(5),+p.coords.longitude.toFixed(5)]);toast('Your yard is set.')},()=>{busy(t,0);er.textContent='Allow location for this page, then try again.'},{enableHighAccuracy:true,timeout:15000})}})}
function list(r){
 const body=()=>`<div class="rw">${S.draft[r.list].map((x,i)=>{const [a,b]=r.say(x);return `<button type="button" data-i="${i}"><span><b>${esc(a)}</b><small>${esc(b)}</small></span><span class="ln">Change</span></button>`}).join('')||`<p><small>No ${r.one}s yet.</small></p>`}</div>${S.draft[r.list].length<r.max?`<button type="button" class="btn alt full" data-add>Add ${/^[aeiou]/.test(r.one)?'an':'a'} ${r.one}</button>`:`<p><small>You have the most this site can show, ${r.max}.</small></p>`}${r.more?`<div class="fl">${r.more.map(f=>field(f,S.draft[f.k],'m')).join('')}</div>`:''}`;
 const d=sheet(r.t,body(),'<button class="btn" data-ok>Done</button>');if(r.more)wired(d,r.more);guard(d);
 $('.db',d).addEventListener('click',e=>{const b=e.target.closest('button');if(b)row(r,b.dataset.i==null?-1:+b.dataset.i,()=>{$('.db',d).innerHTML=body()})})}
function row(r,i,done){
 const L=S.draft[r.list],x=i<0?{}:L[i],few=r.min&&L.length<=r.min;
 const d=sheet(i<0?`New ${r.one}`:r.say(x)[0],`<div class="stk">${r.f.map(f=>field(f,x[f.k]==null&&f.type==='area'?S.draft.areas[0].n:x[f.k],'r')).join('')}</div>${i>=0&&!few?`<button type="button" class="ln bad" data-del>Take this ${r.one} off</button>`:''}`,'<button class="btn" data-ok>Save</button>');
 $('[data-ok]',d).onclick=()=>{const o={};let bad;for(const f of r.f){const t=$(`#r-${f.k}`,d),er=$(`#r-${f.k}e`,d);let c=check(f,t.value);if(!c.e&&f.type==='text'&&!c.v)c={e:'Fill this in.'};if(!c.e&&f.k==='n'&&r.list==='areas'&&L.some((y,j)=>j!==i&&y.n.toLowerCase()===c.v.toLowerCase()))c={e:'You already have this area.'};if(er)er.textContent=c.e||'';if(c.e)bad=bad||t;o[f.k]=c.v}
  if(!bad&&r.check&&r.check(o)){const t=$(`#r-${r.f[3].k}`,d);$(`#${t.id}e`,d).textContent=r.check(o);bad=t}if(bad)return bad.focus();
  if(r.list==='areas'&&i>=0&&x.n!==o.n)S.draft.holes&&S.draft.holes.forEach(h=>{if(h.a===x.n)h.a=o.n});i<0?L.push(o):L[i]=o;changed();done();d.close()};
 const k=$('[data-del]',d);if(k)k.onclick=async()=>{if(!await ask('Take it off?',`${r.say(x)[0]} will leave your site when you publish.`,'Take it off',1))return;L.splice(i,1);if(r.list==='areas')S.draft.holes&&S.draft.holes.forEach(h=>{if(h.a===x.n)h.a=S.draft.areas[0].n});changed();done();d.close()}}
// photos are made small on the phone first, so they cost little data
async function shrink(file,big=1600,alpha){
 let im;try{im=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){im=await new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(err('This phone cannot open that picture. Try another one.'));i.src=URL.createObjectURL(file)})}
 for(let s=big,q=.82;s>300;s*=.8,q=Math.max(.6,q-.06)){const k=Math.min(1,s/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  let b=await new Promise(ok=>c.toBlob(ok,'image/webp',q));if(!b||b.type!=='image/webp')b=await new Promise(ok=>c.toBlob(ok,alpha?'image/png':'image/jpeg',q));if(b&&b.size<600000)return b}
 throw err('That picture is too big. Try another one.')}
async function upload(file,k,big,alpha){const b=await shrink(file,big,alpha);if(TRY)throw err('Photos work once you have your own shop.');
 const n=`${S.shop.id}/${k}-${Date.now()}.${{'image/webp':'webp','image/png':'png'}[b.type]||'jpg'}`;await call('/storage/v1/object/photos/'+n,{method:'POST',body:b,headers:{'Content-Type':b.type,'cache-control':'max-age=31536000'}});return `${DB}/storage/v1/object/public/photos/${n}`}

/* ---- see it, publish it, go back */
function see(){const d=sheet('Not published yet',`<iframe title="How your shop looks" src="${esc(preview())}"></iframe>`,'<button class="btn alt" data-b>Keep changing</button><button class="btn" data-p>Publish</button>','pv');$('h2',d).textContent=S.live&&!diffs().length?'What customers see':'Only you can see this';$('[data-b]',d).onclick=()=>d.close();$('[data-p]',d).onclick=()=>{d.close();publish()}}
function publish(){
 if(S.shop.status==='paused'&&!boss)return toast('Your shop is paused. Send Hileon a WhatsApp.');
 if(!S.draft.phone){toast('Add your WhatsApp number first.');return room('contact')}
 const first=!S.live,D=diffs();if(!first&&!D.length)return toast('Customers already see everything.');
 const li=D.map(x=>`<li><b>${esc(x.t)}</b><span>${x.a!=null?`<s>${esc(x.a)}</s> `:''}${esc(x.b)}${x.big?' <em>Big change. Is it right?</em>':''}</span></li>`).join('');
 const prices=first?S.F.rooms.flatMap(r=>r.list?r.id==='holes'?[]:S.draft[r.list].map(x=>r.say(x)):r.f.filter(f=>f.type==='money').map(f=>[f.t,money(S.draft[f.k])])).map(([a,b])=>`<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join(''):'';
 const d=sheet(first?'Are these your prices?':'Publish these changes?',`<ul class="ch">${first?prices:li}</ul>`,`<button class="btn alt" data-b>Go back</button><button class="btn" data-p>${first?'Yes, publish':'Publish'}</button><span class="er" role="alert" hidden></span>`);
 $('[data-b]',d).onclick=()=>d.close();$('[data-p]',d).onclick=async e=>{const b=e.target;busy(b,1);try{
   if(TRY){const old=S.live;S.live=copy(S.draft);S.at=Date.now();S.old=old;S.undo=true;keep.set('hs-try',{live:S.live,draft:S.draft,at:S.at,old})}
   else{await save();S.undo=!!S.live;S.at=await rpc('publish',{shop:S.shop.id});S.live=copy(S.draft);if(S.shop.status==='setup')S.shop.status='live'}
   note='';d.close();draw();toast('Published. Customers can see it now.')}catch(x){busy(b,0);toast(x.message)}}}
async function undo(){if(!await ask('Go back?','Your site returns to the version you published before this one. The newest version is thrown away.','Go back',1))return;try{let o;if(TRY){o=S.old;S.old=null;S.undo=false}else{o=await rpc('undo',{shop:S.shop.id});const v=await rows('versions',`select=id&shop_id=eq.${S.shop.id}&order=id.desc&limit=2`);S.undo=v.length>1;keep.set('hs-wait-'+S.shop.id,null)}S.live=clean(S.F,o);S.draft=copy(S.live);S.at=Date.now();if(TRY)keep.set('hs-try',{live:S.live,draft:S.draft,at:S.at});note='';draw();toast('Done. The version before is back.')}catch(e){toast(e.message)}}
function menu(){const D=S.live&&diffs().length,d=sheet('Menu',`<div class="rw">${!TRY&&S.live?'<button data-m="link"><b>Copy the link to my site</b></button>':''}${D?'<button data-m="drop"><b>Throw away my changes</b></button>':''}${S.undo?'<button data-m="undo"><b>Go back to the version before</b></button>':''}${boss?'<button data-m="set"><b>Shop settings</b></button>':''}${TRY?'<button data-m="again"><b>Start the sample again</b></button>':'<button data-m="pass"><b>Change my password</b></button><button data-m="out"><b>Log out</b></button>'}</div>`);
 d.onclick=async e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;d.close();
  if(m==='link')navigator.clipboard.writeText(url()).then(()=>toast('Link copied.'),()=>prompt('Your link',url()));if(m==='undo')undo();if(m==='pass')password();if(m==='out')quit();if(m==='set'){const id=S.shop.id;try{await save()}catch(e){}S=null;go(()=>admin().then(()=>settings(id)))}if(m==='again'){keep.set('hs-try',null);openShop()}
  if(m==='drop'&&await ask('Throw away your changes?','Everything goes back to what customers see now.','Throw away',1)){S.draft=copy(S.live);changed();draw()}}}
function password(){const d=sheet('Change my password',`<form class="stk"><label class="fd"><span>New password</span><small>At least 8 letters or numbers</small><div class="we"><input type="password" id="n1" autocomplete="new-password" minlength="8" required></div></label><label class="fd"><span>Type it once more</span><div class="we"><input type="password" id="n2" autocomplete="new-password" required></div></label><span class="er" role="alert"></span><button class="btn">Change it</button></form>`);
 $('form',d).onsubmit=async e=>{e.preventDefault();const er=$('.er',d),a=$('#n1').value;if(a.length<8||a!==$('#n2').value){er.textContent=a.length<8?'Make it at least 8 long.':'The two are not the same.';return}const b=$('.btn',d);busy(b,1);try{await call('/auth/v1/user',{method:'PUT',body:JSON.stringify({password:a})});d.close();toast('Password changed.')}catch(x){er.textContent=x.message;busy(b,0)}}}

/* ---- Hileon's own page */
let all=[];
async function admin(){S=null;all=await rows('shops','select=*&order=draft_at.desc');
 app.innerHTML=`<main class="pg ad"><div class="hd"><h1>Shops</h1><button class="btn" data-new>New shop</button></div>${all.length>7?'<label class="fd"><span>Find a shop</span><div class="we"><input id="find" type="search"></div></label>':''}<nav class="rm" id="list"></nav><p style="margin-top:18px"><button class="ln" data-pass style="margin-right:24px">Change my password</button><button class="ln" data-out>Log out</button></p></main>`;
 const f=(q='')=>$('#list').innerHTML=all.filter(s=>(s.name+' '+(s.owner_name||'')+' '+(s.owner_phone||'')).toLowerCase().includes(q.toLowerCase())).map(s=>`<button type="button" data-shop="${s.id}" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(s.name)}</b><small>${esc((Forms[s.template]||{title:s.template}).title)}. Changed ${when(s.draft_at)}</small></span><span class="tg ${{live:'ok',paused:'off'}[s.status]||''}">${{live:'Live',paused:'Paused'}[s.status]||'Setting up'}</span></button>`).join('')||'<p style="padding:20px 0">No shops yet. Press New shop when somebody buys.</p>';f();const q=$('#find');if(q)q.oninput=()=>f(q.value)}
const change=(id,b)=>call('/rest/v1/shops?id=eq.'+id,{method:'PATCH',body:JSON.stringify(b),headers:{Prefer:'return=representation'}}).then(r=>{if(!r||!r[0])throw err('Could not save that.');all=all.map(s=>s.id===id?r[0]:s);return r[0]});
const slugOf=n=>n.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,38).replace(/-+$/,'');
function newShop(){const d=sheet('New shop',`<form class="stk"><label class="fd"><span>Template they bought</span><div class="we"><select id="s-t">${Object.entries(Forms).map(([k,f])=>`<option value="${k}">${esc(f.title)}</option>`).join('')}</select></div></label><label class="fd"><span>Shop name</span><div class="we"><input id="s-n" maxlength="40" required></div></label><label class="fd"><span>Web address</span><small>Small letters, numbers and dashes</small><div class="we"><input id="s-s" maxlength="40" required autocapitalize="none"></div></label><label class="fd"><span>Owner’s name</span><div class="we"><input id="s-o" maxlength="60" required></div></label><label class="fd"><span>Owner’s phone</span><small>With the country code. This is what they log in with.</small><div class="we"><input id="s-p" inputmode="tel" required></div></label><span class="er" role="alert"></span><button class="btn">Make the shop</button></form>`);
 let own;$('#s-n').oninput=()=>{if(!own)$('#s-s').value=slugOf($('#s-n').value)};$('#s-s').oninput=()=>own=1;
 $('form',d).onsubmit=async e=>{e.preventDefault();const er=$('.er',d),b=$('.btn',d),slug=$('#s-s').value.trim(),name=strip($('#s-n').value),t=$('#s-t').value;er.textContent='';if(slugOf(slug)!==slug||slug.length<3){er.textContent='The web address needs at least 3 small letters, numbers or dashes.';return}busy(b,1);
  try{const r=await post('/functions/v1/admin',{do:'shop',template:t,name,slug,owner:strip($('#s-o').value),phone:$('#s-p').value.replace(/\D/g,'').replace(/^00/,'')});await rpc('save_draft',{shop:r.id,d:{...clean(Forms[t],{}),phone:r.phone}});d.close();await admin();settings(r.id);key(r)}catch(x){er.textContent=x.message;busy(b,0)}}}
function key(r){const s=all.find(x=>x.owner_phone===r.phone)||{},t=`Hello ${s.owner_name||''}, your page for changing your shop is ready.\n\nOpen: ${location.origin}/my-shop/\nPhone: ${r.phone}\n${r.password?`Password: ${r.password}\n\nPlease change the password after you log in: Menu, then Change my password.`:'Password: the one you already use.'}`;
 const d=sheet('Login for the owner',`<div class="key">Phone <b>${esc(r.phone)}</b>${r.password?`<br>Password <b>${esc(r.password)}</b>`:'<br>They already have a login. The same password opens both shops.'}</div><p style="margin-top:14px"><small>${r.password?'This password is shown only once. If it gets lost, make a new one.':''}</small></p>`,`<button class="btn alt" data-c>Copy</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${esc(r.phone)}?text=${encodeURIComponent(t)}">Send on WhatsApp</a>`);$('[data-c]',d).onclick=()=>navigator.clipboard.writeText(t).then(()=>toast('Copied.'))}
function settings(id){let s=all.find(x=>x.id===id);const F=Forms[s.template];if(!F)return toast('This template is not connected yet.');const L=()=>s.look||{},hide=()=>L().hide||[];
 const d=sheet(s.name,`<div class="ad"><div class="two"><button class="btn" data-a="open">Open as owner</button><button class="btn alt" data-a="link">Copy the link</button></div>
 <section><h2>Sections on this site</h2>${F.sections.map(([k,t])=>`<label class="sw"><span>${esc(t)}</span><input type="checkbox" role="switch" data-sec="${k}" ${hide().includes(k)?'':'checked'}></label>`).join('')}</section>
 <section><h2>Colours</h2><div class="th">${Object.entries(F.themes).map(([k,[n,c]],i)=>`<label><input type="radio" name="th" value="${k}" ${(L().theme||Object.keys(F.themes)[0])===k?'checked':''}><span><i style="background:${c.so}"></i><i style="background:${c.s2}"></i><i style="background:${c.ye}"></i></span>${esc(n)}</label>`).join('')}</div></section>
 <section class="ph"><h2>Logo</h2><div id="lo"></div></section>
 <section class="stk"><h2 style="margin:0">Name and domain</h2><label class="fd"><span>Shop name</span><div class="we"><input data-c="name" maxlength="40" value="${esc(s.name)}"></div></label><label class="fd"><span>Domain</span><small>The customer’s own domain, such as clearwell.com</small><div class="we"><input data-c="domain" maxlength="120" autocapitalize="none" value="${esc(s.domain)}"></div><small id="dm" aria-live="polite" style="margin:8px 0 0"></small></label><label class="fd"><span>Domain renews on</span><div class="we"><input data-c="domain_renews" type="date" value="${esc(s.domain_renews)}"></div></label></section>
 <section><h2>Owner</h2><p>${esc(s.owner_name)}<br>+${esc(s.owner_phone)}</p><button class="ln" data-a="pass">Make a new password</button></section>
 <section><button class="btn ${s.status==='paused'?'':'bad'} full" data-a="pause">${s.status==='paused'?'Open the shop again':'Pause this shop'}</button></section></div>`);
 let link=`${SITE}${F.page}/?shop=${s.slug}`;const dom=async()=>{const e=$('#dm',d),n=s.domain;link=`${SITE}${F.page}/?shop=${s.slug}`;e.textContent=n?'Looking':'';if(!n)return;const y=await connected(n);if(s.domain!==n)return;if(y)link=`https://${n}/`;e.innerHTML=y?'<span class="tg ok">Connected</span>':'<span class="tg">Not connected yet</span>'};dom();
 const logo=()=>{const u=L().logo;$('#lo',d).innerHTML=`${u?`<img class="logo" src="${esc(u)}" alt="Logo" style="width:auto;aspect-ratio:auto">`:'<p><small>The shop name is shown until there is a logo.</small></p>'}<div class="bs"><input type="file" accept="image/*" id="lf"><label class="btn alt" for="lf">${u?'Change logo':'Add a logo'}</label>${u?'<button class="ln bad" data-a="nologo">Remove</button>':''}</div>`};logo();
 const put=async(b,ok='Saved.')=>{try{s=await change(id,b);toast(ok);return 1}catch(e){toast(e.message==='Could not save that.'||!e.status?e.message:'That was not accepted. Check it and try again.')}};
 let line=Promise.resolve();const look=f=>line=line.then(()=>put({look:{...L(),...f()}}));
 d.addEventListener('change',async e=>{const t=e.target;if(t.dataset.sec)look(()=>({hide:t.checked?hide().filter(x=>x!==t.dataset.sec):[...new Set([...hide(),t.dataset.sec])]}));else if(t.name==='th')look(()=>({theme:t.value}));
  else if(t.dataset.c){let v=t.dataset.c==='name'?strip(t.value):t.value.trim().toLowerCase().replace(/^https?:\/\//,'').replace(/^www\.|\/.*$/g,'');if(t.dataset.c==='name'&&v.length<2)return toast('The name is too short.');await put({[t.dataset.c]:v||null},'Saved.');if(t.dataset.c==='domain'){t.value=s.domain||'';dom()}}
  else if(t.id==='lf'&&t.files[0]){busy($('label[for=lf]',d),1);const was=S;try{S={shop:s};const u=await upload(t.files[0],'logo',500,1);S=was;await look(()=>({logo:u}))}catch(x){toast(x.message)}S=was;logo()}});
 d.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='open'){closeAll();go(()=>openShop(id))}if(a==='link')navigator.clipboard.writeText(link).then(()=>toast('Link copied.'),()=>prompt('Link',link));if(a==='nologo'){await look(()=>({logo:''}));logo()}
  if(a==='pass'&&await ask('Make a new password?',`The old password of ${s.owner_name||'the owner'} stops working.`,'Make a new one'))try{key(await post('/functions/v1/admin',{do:'password',shop:id}))}catch(x){toast(x.message)}
  if(a==='pause'){const p=s.status==='paused';if(!p&&!await ask('Pause this shop?','Customers will see that it is closed for now. Nothing is deleted.','Pause it',1))return;if(await put({status:p?(s.draft_at&&await isLive(id)?'live':'setup'):'paused'},p?'The shop is open again.':'The shop is paused.')){d.close();admin()}}});
 d.addEventListener('close',()=>{if(!S&&$('#list'))admin().catch(()=>{})})}
const isLive=id=>rows('live','select=shop_id&shop_id=eq.'+id).then(r=>!!r.length);

/* ---- start */
async function start(){
 if(TRY)return openShop();if(!me)return login();app.innerHTML='<p class="wait">Opening your shop</p>';
 boss=(await rows('admins','select=user_id')).length>0;if(boss)return admin();
 const mine=await rows('shops','select=id,name&order=created_at');if(mine.length===1)return openShop(mine[0].id);
 app.innerHTML=mine.length?`<main class="pg"><div class="hd"><h1>My shops</h1></div><nav class="rm">${mine.map(s=>`<button type="button" data-mine="${s.id}" style="grid-template-columns:1fr"><b>${esc(s.name)}</b></button>`).join('')}</nav><p style="margin-top:18px"><button class="ln" data-out>Log out</button></p></main>`:`<main class="in"><form><h1>No shop yet</h1><p>This login has no shop. Send Hileon a WhatsApp and we will look at it.</p><button type="button" class="btn alt" data-out>Log out</button></form></main>`}
go(start);
})();
