// Quote planner for trades that sell a job, a hire or a booking. The visitor answers a few questions,
// a drawing changes with them, and an itemised slip adds up the price, the distance and the deposit.
// Every page calls Kit({...}) with its own questions, rates, drawing and words.
const Kit=C=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=Shop.esc,m=Shop.money;
Shop.init({items:[],pay:[''],at:null,...C});
const v=Object.fromEntries(C.ask.map(a=>[a.k,a.v]));let res={lines:[]};const info={date:'',name:''};
const lab=a=>typeof a.t==='function'?a.t(v):a.t,opts=a=>typeof a.o==='function'?a.o(v):a.o;
const chip=(a,o,i,type,on)=>`<label class="${a.sw?'sw':''}"${a.sw?` title="${esc(o[0])}"`:''}><input type="${type}" name="k-${a.k}" data-k="${a.k}" value="${i}" ${on?'checked':''} ${a.sw?`aria-label="${esc(o[0])}"`:''}><span ${a.sw?`style="background:${o[1]}"`:''}>${a.sw?'':esc(o[0])+(o[3]?`<small>${esc(o[3])}</small>`:'')}</span></label>`;
const field=a=>{
 if(a.type==='range')return `<label class="k-r"><span>${lab(a)}</span><b data-v="${a.k}"></b><input type="range" data-k="${a.k}" min="${a.min}" max="${a.max}" step="${a.step||1}" value="${v[a.k]}"></label>`;
 if(a.type==='count')return `<div class="k-c"><span>${lab(a)}</span><div class="qty"><button type="button" data-c="${a.k}" data-d="-1" aria-label="Less: ${esc(lab(a))}">−</button><b data-v="${a.k}" aria-live="polite"></b><button type="button" data-c="${a.k}" data-d="1" aria-label="More: ${esc(lab(a))}">+</button></div></div>`;
 if(a.type==='text')return `<label class="fld">${lab(a)}<input data-k="${a.k}" maxlength="${a.max||30}" value="${esc(v[a.k])}"></label>`;
 const many=a.type==='many';
 return `<fieldset class="k-f"><legend>${lab(a)}${a.sw?`: <i data-v="${a.k}"></i>`:''}</legend><div class="chips">${opts(a).map((o,i)=>chip(a,o,i,many?'checkbox':'radio',many?v[a.k].includes(i):v[a.k]===i)).join('')}</div></fieldset>`};
const box=$('[data-ask]');
box.innerHTML=C.ask.map(a=>`<div class="k-q" data-q="${a.k}">${field(a)}</div>`).join('')+
 (C.where===0?'':`<div class="k-q" id="k-where"></div>`)+
 `<div class="k-q k-two">${C.date===0?'':`<label class="fld">${C.date||'Date'}<input type="date" id="k-date"></label>`}<label class="fld">Your name<input id="k-name" autocomplete="name"></label></div>`;
const where=()=>{const w=$('#k-where');if(w)w.innerHTML=Shop.whereHTML(C.where||'Where is it?')};
const d0=$('#k-date');if(d0){const t=new Date();t.setDate(t.getDate()+1);d0.min=t.toISOString().slice(0,10)}
const say=a=>a.sw?opts(a)[v[a.k]][0]:a.u?a.u(v[a.k],v):v[a.k];
function up(){
 C.ask.forEach(a=>{const q=$(`[data-q="${a.k}"]`);if(a.if)q.hidden=!a.if(v);$$(`[data-v="${a.k}"]`).forEach(e=>e.textContent=say(a));const r=q.querySelector('input[type=range]');if(r){r.style.setProperty('--p',(v[a.k]-a.min)/(a.max-a.min)*100+'%');r.setAttribute('aria-valuetext',say(a))}});
 const q=Shop.quote(),far=C.where!==0;res=C.sums(v,q);if(q.km===0)res.nofee=1;
 const L=res.lines.filter(l=>l&&l[1]!==0),fee=far&&!res.nofee?q.fee:0,open=far&&!res.nofee&&!(fee>=0&&fee!=null),sum=L.reduce((t,l)=>t+l[1],0),tot=sum+(open?0:fee||0),dep=C.deposit?Math.round(tot*C.deposit):0;
 $$('[data-scene]').forEach(e=>e.innerHTML=(C.scenes?C.scenes[e.dataset.scene]:C.scene)(v,res));
 $$('[data-out]').forEach(e=>{const x=res[e.dataset.out];if(x!=null)e.innerHTML=x});
 $$('[data-total]').forEach(e=>e.textContent=m(tot)+(open?' + travel':''));
 $('[data-slip]').innerHTML=`<div class="k-l">${L.map(l=>`<div><span>${esc(l[0])}${l[2]?`<small>${esc(l[2])}</small>`:''}</span><b>${m(l[1])}</b></div>`).join('')}${far&&!res.nofee?`<div><span>${C.travel||'Delivery'}<small>${q.km?`${esc(q.n)}, ${q.km} km`:'Type your distance'}</small></span><b>${open?(q.fee<0?'We quote':'?'):m(fee)}</b></div>`:''}</div><div class="k-t"><span>${C.totalWord||'Total'}</span><b>${m(tot)}${open?'<small> + travel</small>':''}</b></div>${dep?`<div class="k-d"><span>${C.depWord||'Deposit to book'}<b>${m(dep)}</b></span><span>${C.balWord||'Balance on the day'}<b>${m(tot-dep)}</b></span></div>`:''}${res.say?`<p class="k-s">${res.say}</p>`:''}<a class="btn" id="k-go" target="_blank" rel="noopener">${C.go||'Send this on WhatsApp'}</a>`;
 const ans=C.ask.filter(a=>!a.quiet&&(!a.if||a.if(v))).map(a=>{const t=lab(a).replace(/<[^>]+>/g,'');if(a.type==='text')return v[a.k]?`${t}: ${v[a.k]}`:'';if(a.type==='many'){const x=v[a.k].map(i=>opts(a)[i][0]);return x.length?`${t}: ${x.join(', ')}`:''}return `${t}: ${a.type==='range'||a.type==='count'?say(a):opts(a)[v[a.k]][0]}`});
 const day=info.date?new Date(info.date+'T12:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'';
 $('#k-go').href=Shop.link([`Hello ${C.name}, ${C.hello||'I would like to book'}:`,'',...ans.filter(Boolean),day&&`${C.date||'Date'}: ${day}`,far&&`Place: ${q.n}${q.km?` (about ${q.km} km)`:''}`,q.map&&far&&`Map: ${q.map}`,'',...L.map(l=>`${l[0]}: ${m(l[1])}`),far&&!res.nofee&&`${C.travel||'Delivery'}: ${open?'please quote':m(fee)+(q.guess?', please confirm':'')}`,`Total: ${m(tot)}${open?' plus travel':''}`,dep&&`Deposit: ${m(dep)}`,info.name&&`Name: ${info.name}`].filter((x,i,a)=>x||x===''&&a[i-1]!=='').join('\n'));
}
$('#plan').addEventListener('input',e=>{const t=e.target,k=t.dataset.k;if(t.id==='k-date')info.date=t.value;else if(t.id==='k-name')info.name=t.value.trim();else if(k){const a=C.ask.find(x=>x.k===k);if(a.type==='many'){const i=+t.value;v[k]=t.checked?[...v[k],i].sort((x,y)=>x-y):v[k].filter(x=>x!==i)}else v[k]=a.type==='text'?t.value:+t.value;C.on&&C.on(k,v,sync)}else return;up()});
box.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;const a=C.ask.find(x=>x.k===b.dataset.c);v[a.k]=Math.min(a.max,Math.max(a.min||0,v[a.k]+ +b.dataset.d*(a.step||1)));C.on&&C.on(a.k,v,sync);up()});
// put changed answers back on the controls
function sync(){C.ask.forEach(a=>{const q=$(`[data-q="${a.k}"]`);if(typeof a.o==='function')q.innerHTML=field(a);q.querySelectorAll('input').forEach(i=>{if(i.type==='range'||a.type==='text')i.value=v[a.k];else i.checked=a.type==='many'?v[a.k].includes(+i.value):v[a.k]===+i.value})})}
Shop.bindWhere(box,again=>{if(again)where();up()});
// ready-made choices elsewhere on the page: <button data-set='{"guests":120}'>
document.addEventListener('click',e=>{const b=e.target.closest('[data-set]');if(!b)return;Object.assign(v,JSON.parse(b.dataset.set));sync();up();const p=$('#plan');p.scrollIntoView&&p.scrollIntoView()});
document.body.insertAdjacentHTML('beforeend',`<a class="k-bar" href="#slip"><span>${C.totalWord||'Total'} <b data-total></b></span><span>${C.barWord||'See the quote'}</span></a>`);
if('IntersectionObserver'in window){let p=0,s=0;const bar=$('.k-bar'),o=new IntersectionObserver(E=>{E.forEach(x=>x.target.id==='plan'?p=x.isIntersecting:s=x.isIntersecting);bar.classList.toggle('on',!!p&&!s)});o.observe($('#plan'));o.observe($('#slip'))}
where();up();
return {v,up,sync,m,get res(){return res}};
};
// small drawing helpers shared by the scenes
const D={
 svg:(w,h,s,t='')=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${t}">${s}</svg>`,
 r:(x,y,w,h,f,r=0,o='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${o}/>`,
 c:(x,y,r,f,o='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`,
 p:(d,f,o='')=>`<path d="${d}" fill="${f}" ${o}/>`,
 l:(d,s,w=2,o='')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`,
 t:(x,y,s,f,z=14,o='')=>`<text x="${x}" y="${y}" fill="${f}" font-size="${z}" ${o}>${s}</text>`,
 // scatter n things evenly inside an oval, the same way every time
 s:(x,y,rx,ry,n,f)=>Array.from({length:n},(_,i)=>{const q=Math.sqrt((i+.5)/n),a=i*2.39996;return f(x+Math.cos(a)*q*rx,y+Math.sin(a)*q*ry,i)}).join(''),
 n:(k,f)=>Array.from({length:Math.max(0,k)},(_,i)=>f(i)).join(''),
 // a person seen from the front, seated or standing, in one of a few skin and clothing colours
 who:(x,y,s,i,cl=['#c2452d','#2f6f8f','#e0a526','#5b3f8c','#2f7d4f','#f3efe6'])=>{const sk=['#4a2c1d','#6b4028','#3a2218','#7d4c2f'][i*7%4];return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0c0-13 18-13 18 0v13h-18z" fill="${cl[i*5%cl.length]}"/><circle cy="-15" r="6.600" fill="${sk}"/><path d="M-6.800-16a6.800 6.800 0 0 1 13.600 0c-2-3.600-11-3.600-13.600 0" fill="#17100d"/></g>`}
};
