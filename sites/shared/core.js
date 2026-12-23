// Shared shop engine: pick options, fill a basket, send the order on WhatsApp.
// Every shop calls Shop.init({...}) with its own products, options and delivery areas.
const Shop=(()=>{
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>(n<0?'-$':'$')+Math.abs(Math.round(n*100)/100).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
let C,cart=[],form={how:'Delivery',area:0,km:'',name:'',pay:0},cur=null,here=null,note='',ref='';   // ref: payment reference, never saved so an old one can't go out with a new order
const key=()=>'shop-'+C.id;
const save=()=>{try{localStorage.setItem(key(),JSON.stringify({cart,form}))}catch(e){}};
// a photo wins over a drawing when the shop lists one
const pic=(slot,draw,alt='')=>C.photos&&C.photos[slot]?`<img src="${esc(C.photos[slot])}" alt="${esc(alt)}" loading="lazy">`:draw();
const photos=ids=>Object.fromEntries(ids.split(' ').map(i=>[i,`img/${i}.webp`]));
const picture=(p,sel)=>pic(p.id,()=>p.art(sel||first(p)),p.n);
// fading slideshow: list is [[file, alt, caption, focus point]]. Stops on hover, in a hidden tab and for people who ask for less motion.
function slides(el,list,ms=5500){
 let i=0,t;el.classList.add('show');el.setAttribute('role','group');el.setAttribute('aria-roledescription','slideshow');
 el.innerHTML=list.map((s,k)=>`<img src="${esc(s[0])}" alt="${esc(s[1])}" ${k?'loading="lazy"':''} class="${k?'':'on'}" ${k?'aria-hidden="true"':''} style="object-position:${s[3]||'50% 50%'}">`).join('')+`<div class="ctl"><button data-s="-1" aria-label="Previous picture">‹</button><span></span><button data-s="1" aria-label="Next picture">›</button></div>`;
 const im=[...el.querySelectorAll('img')],go=n=>{i=(n+im.length)%im.length;im.forEach((x,k)=>{x.classList.toggle('on',k===i);x.toggleAttribute('aria-hidden',k!==i);k!==i&&x.setAttribute('aria-hidden','true')});el.querySelector('.ctl span').textContent=list[i][2]||`${i+1} of ${im.length}`};
 const stop=()=>clearInterval(t),run=()=>{stop();if(!matchMedia('(prefers-reduced-motion:reduce)').matches)t=setInterval(()=>document.hidden||go(i+1),ms)};
 el.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b){go(i+ +b.dataset.s);run()}});
 el.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();go(i+d);run()}});
 el.addEventListener('pointerenter',stop);el.addEventListener('pointerleave',run);go(0);run();
}
const first=p=>Object.fromEntries((p.opts||[]).map(o=>[o.k,o.v[o.d||0]]));
const val=(p,sel)=>(p.opts||[]).reduce((t,o)=>t+(sel[o.k][1]||0),p.p);
const link=t=>'https://wa.me/'+(C.whatsapp||'')+'?text='+encodeURIComponent(t);
function init(c){
 C=c;try{const s=JSON.parse(localStorage.getItem(key()));if(s&&Array.isArray(s.cart)){cart=s.cart.filter(l=>C.items.some(p=>p.id===l.id)||l.pic);form={...form,...s.form};if(form.area<-1||form.area>=C.areas.length||form.area===-1)form.area=form.area===-2?-2:0}}catch(e){}
 document.body.insertAdjacentHTML('beforeend',`<dialog id="sheet" aria-label="Choose options"></dialog><dialog id="cart" aria-label="Your order"></dialog><button class="btn bar" id="bar" hidden></button>`);
 for(const d of [$('#sheet'),$('#cart')])d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.x'))d.close()});
 $('#sheet').addEventListener('input',e=>{const o=e.target.dataset.o;if(o){const g=cur.p.opts.find(x=>x.k===o);cur.sel[o]=g.v[+e.target.value];const l=e.target.closest('fieldset').querySelector('legend i');if(l)l.textContent=cur.sel[o][0];stage()}});
 $('#sheet').addEventListener('click',e=>{const q=e.target.closest('[data-q]');if(q){cur.q=Math.max(1,cur.q+ +q.dataset.q);stage()}if(e.target.closest('[data-add]')){add(cur.p,cur.sel,cur.q);$('#sheet').close();open()}});
 $('#cart').addEventListener('click',e=>{const q=e.target.closest('[data-l]');if(q){const l=cart[+q.dataset.l];l.q+= +q.dataset.q;if(l.q<1)cart.splice(+q.dataset.l,1);changed();draw()}});
 $('#cart').addEventListener('input',e=>{const f=e.target.dataset.f;if(!f||/area|km/.test(f))return;if(f==='ref'){ref=e.target.value.trim();totals();return}form[f]=f==='pay'?+e.target.value:e.target.value;save();if(f==='how')draw();else{if(f==='pay')payBox();totals()}});
 bindWhere($('#cart'),again=>again?draw():totals());
 $('#bar').addEventListener('click',open);
 document.addEventListener('click',e=>{
  const a=e.target.closest('[data-item]');if(a){const p=C.items.find(x=>x.id===a.dataset.item);p.quick&&a.dataset.quick?add(p,first(p),1):item(p)}
  const g=e.target.closest('[data-to]');if(g){e.preventDefault();const t=document.getElementById(g.dataset.to);t&&t.scrollIntoView&&t.scrollIntoView()}
  if(e.target.closest('[data-cart]'))open()});
 changed();
}
function item(p,preset){
 cur={p,q:1,sel:{...first(p),...preset}};
 $('#sheet').innerHTML=`<button class="x" aria-label="Close">×</button><div class="stage"></div><div class="pick"><div class="in"><h2>${esc(p.n)}</h2><p class="d">${esc(p.d||'')}</p>${(p.opts||[]).map(o=>`<fieldset class="grp"><legend>${esc(o.label)}: <i>${esc(cur.sel[o.k][0])}</i></legend><div class="chips">${o.v.map((v,i)=>`<label class="${o.sw?'sw':''}" title="${esc(v[0])}"><input type="radio" name="o-${o.k}" data-o="${o.k}" value="${i}" aria-label="${esc(v[0])}" ${cur.sel[o.k]===v?'checked':''}><span ${o.sw&&!/</.test(o.sw(v))?`style="background:${o.sw(v)}"`:''}>${o.sw?(/</.test(o.sw(v))?o.sw(v):''):esc(v[0])+(v[1]?`<small>+${money(v[1])}</small>`:'')}</span></label>`).join('')}</div></fieldset>`).join('')}</div><div class="foot"></div></div>`;
 stage();$('#sheet').showModal();
}
function stage(){
 const {p,sel,q}=cur;const ph=C.photos&&C.photos[p.id];
 // items whose look changes with the options keep the live drawing, with the photo beside it
 $('.stage').innerHTML=ph&&!p.live?`<div class="full">${picture(p,sel)}</div>`:`<div class="${p.full?'full':''}">${p.art(sel)}</div>${ph?`<span class="snap">${picture(p,sel)}</span>`:''}`;
 $('#sheet .foot').innerHTML=`<span class="pr">${money(val(p,sel)*q)}</span><span class="qty"><button data-q="-1" aria-label="One less">−</button><b>${q}</b><button data-q="1" aria-label="One more">+</button></span><button class="btn" data-add>${C.addText||'Add to order'}</button>`;
}
function add(p,sel,q=1,note){
 const t=(p.opts||[]).map(o=>sel[o.k][0]).concat(note||[]).join(', '),same=cart.find(l=>l.id===p.id&&l.t===t);
 same?same.q+=q:cart.push({id:p.id,n:p.n,t,p:val(p,sel),q,s:Object.fromEntries((p.opts||[]).map(o=>[o.k,o.v.indexOf(sel[o.k])]))});changed();
}
function less(id){const i=cart.findIndex(l=>l.id===id);if(i>=0&&--cart[i].q<1)cart.splice(i,1);changed()}
const sum=()=>cart.reduce((t,l)=>t+l.p*l.q,0),count=()=>cart.reduce((t,l)=>t+l.q,0);
function changed(){
 save();const b=$('#bar');b.hidden=!cart.length;b.innerHTML=`See your order · ${count()} · ${money(sum())}`;
 document.querySelectorAll('[data-count]').forEach(e=>e.textContent=count());
 if(C.onChange)C.onChange(cart);
}
function open(){draw();const d=$('#cart');if(!d.open)d.showModal()}
// Delivery by distance. area is a place from the list, -1 for the phone's location, -2 for a typed distance.
// areas: [name, km, price]. A price here is the shop's own zone price and always wins. Without one the price comes from the km.
const zone=a=>a[2]!=null?a[2]:Dist.fee(C.rate,a[1]);
const zoneText=a=>{if(C.rateNote)return a[1]?` (${a[1]} km)`:'';if(a[1]===0)return '';const f=zone(a);return f==null?'':f<0?', we quote':f?`, ${money(f)}`:', free'};
const place=()=>form.area===-1&&here?['my location',here.km]:form.area===-2?['my address',+form.km||null]:C.areas[Math.max(0,form.area)];
const quote=()=>{const p=place();return {n:p[0],km:p[1],fee:zone(p),guess:form.area<0,map:form.area===-1&&here?here.map:''}};
const feeLine=q=>q.fee==null?'Type your distance':q.fee<0?'We quote on WhatsApp':money(q.fee);
const rateText=()=>C.rateNote||`Not on the list? It is ${C.rate.base?money(C.rate.base)+' plus ':''}${money(C.rate.perKm)} a km, up to ${C.rate.max} km. We confirm it on WhatsApp.`;
function whereHTML(lab='Deliver to'){return `<div class="where"><label class="fld">${lab}<select id="f-area" data-f="area">${here?`<option value="-1" ${form.area===-1?'selected':''}>My location (about ${here.km} km)</option>`:''}${C.areas.map((a,i)=>`<option value="${i}" ${i===form.area?'selected':''}>${esc(a[0])}${zoneText(a)}</option>`).join('')}<option value="-2" ${form.area===-2?'selected':''}>Somewhere else, I will type the distance</option></select></label>${form.area===-2?`<label class="fld">Distance from the shop, km<input id="f-km" data-f="km" type="number" inputmode="decimal" min="1" max="999" value="${esc(form.km)}"></label>`:''}<button type="button" class="btn alt loc" data-loc>Use my location</button><p class="hint" role="status">${esc(note||rateText())}</p></div>`}
function bindWhere(el,changed){
 el.addEventListener('input',e=>{const f=e.target.dataset.f;if(f==='area'){form.area=+e.target.value;note='';save();changed(true);const s=$(form.area===-2?'#f-km':'#f-area');s&&s.focus()}else if(f==='km'){form.km=e.target.value;save();changed(false)}});
 el.addEventListener('click',e=>{const b=e.target.closest('[data-loc]');if(!b)return;b.textContent='Finding you...';b.disabled=true;
  Dist.find(C.at,C.road).then(r=>{here=r;form.area=-1;note=r.sample?`Roughly ${r.km} km by road. This is a sample shop, so we placed it near you.`:`Roughly ${r.km} km by road from our shop. We confirm it on WhatsApp.`},m=>{note=m}).then(()=>{save();changed(true)})});
}
const fee=()=>{const f=form.how==='Delivery'?quote().fee:0;return f>0?f:0};
const open_=()=>form.how==='Delivery'&&!(quote().fee>=0&&quote().fee!=null);
function text(){return [`Hello ${C.name}, I would like to order:`,'',...cart.map(l=>`${l.q} x ${l.n}${l.t?` (${l.t})`:''}: ${money(l.p*l.q)}`),'',`Items: ${money(sum())}`,form.how==='Delivery'?`Delivery to ${quote().n}${quote().km?` (about ${quote().km} km)`:''}: ${open_()?'please quote':money(fee())+(quote().guess?', please confirm':'')}`:'I will collect from the shop',form.how==='Delivery'&&quote().map?`Map: ${quote().map}`:'',`Total: ${money(sum()+fee())}${open_()?' plus delivery':''}`,`Paying by: ${C.pay[form.pay]}`,...(payTo()?[ref?`Payment reference: ${ref}`:'Not paid yet']:[]),form.name?`Name: ${form.name}`:''].filter((x,i,a)=>x||a[i-1]!=='').join('\n').trim()}
// payTo: where the money goes for each way to pay. Ways that are not listed (cash, card) show nothing.
const payTo=()=>(C.payTo||{})[C.pay[form.pay]];
function payBox(){const t=payTo();$('#payto').innerHTML=t?`<div class="payto"><b id="payamt"></b><span>${esc(t)}</span><label class="fld">Payment reference from your message<input id="f-ref" data-f="ref" autocomplete="off" value="${esc(ref)}"></label><p class="hint">Not paid yet? Leave it empty and pay after the shop confirms.</p></div>`:''}
const radios=(f,list,v)=>`<div class="chips">${list.map(x=>`<label><input type="radio" name="${f}" data-f="${f}" value="${x}" ${v===x?'checked':''}><span>${x}</span></label>`).join('')}</div>`;
const sel=(f,list,v,lab)=>`<label class="fld">${lab}<select id="f-${f}" data-f="${f}">${list.map((x,i)=>`<option value="${i}" ${i===v?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
function draw(){
 const el=$('#cart');
 if(!cart.length){el.innerHTML=`<button class="x" aria-label="Close">×</button><div class="in"><h2>Your order</h2><p>Nothing here yet. Pick something you like and it will show up here.</p></div>`;return}
 el.innerHTML=`<button class="x" aria-label="Close">×</button><div class="in"><h2>Your order</h2>${cart.map((l,i)=>{const p=C.items.find(x=>x.id===l.id);const s=p&&p.opts?Object.fromEntries(p.opts.map(o=>[o.k,o.v[l.s&&l.s[o.k]>=0?l.s[o.k]:0]])):{};return `<div class="line"><div class="th">${p?picture(p,s):''}</div><div><b>${esc(l.n)}</b><small>${esc(l.t)}</small><span class="qty"><button data-l="${i}" data-q="-1" aria-label="One less ${esc(l.n)}">−</button><b>${l.q}</b><button data-l="${i}" data-q="1" aria-label="One more ${esc(l.n)}">+</button></span></div><div class="r">${money(l.p*l.q)}</div></div>`}).join('')}
 <fieldset class="grp"><legend>How do you want it?</legend>${radios('how',['Delivery','Collect'],form.how)}</fieldset>
 ${form.how==='Delivery'?whereHTML():''}${sel('pay',C.pay,form.pay,'Pay by')}<div id="payto"></div>
 <label class="fld">Your name<input id="f-name" data-f="name" autocomplete="name" value="${esc(form.name)}"></label>
 <details class="msg"><summary>See the message we send</summary><pre></pre></details></div><div class="foot"></div>`;payBox();totals();
}
function totals(){
 $('#cart .foot').innerHTML=`<div class="tot"><span>Items</span><span>${money(sum())}</span></div>${form.how==='Delivery'?`<div class="tot"><span>Delivery${quote().km?`, ${quote().km} km`:''}</span><span>${feeLine(quote())}</span></div>`:''}<div class="tot big"><span>Total</span><span>${money(sum()+fee())}${open_()?' + delivery':''}</span></div><a class="btn" id="send" target="_blank" rel="noopener" href="${esc(link(text()))}">Send order on WhatsApp</a>`;
 $('#cart pre').textContent=text();const pa=$('#payamt');if(pa)pa.textContent=open_()?'Wait for the delivery price before you pay':`Send ${money(sum()+fee())}`;
}
return {init,whereHTML,bindWhere,quote,feeLine,photos,slides,item,add,less,open,money,esc,first,val,link,text,pic,picture,get cart(){return cart},$};
})();
