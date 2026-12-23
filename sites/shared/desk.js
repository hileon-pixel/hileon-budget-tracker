// Small helpers for hand-made order pages: choices, place, date, the bill and the WhatsApp message.
// Each page draws its own look; this only keeps the sums and the message the same everywhere.
const Desk=(()=>{const $=i=>document.getElementById(i),m=Shop.money,esc=Shop.esc;let up=()=>{};
const on=f=>{up=f};
// L: [name, small text, extra html]. v[k] holds the index, or a list of indexes when many is true
const pick=(id,L,v,k,many,then)=>{$(id).innerHTML=L.map((o,i)=>`<label><input type="${many?'checkbox':'radio'}" name="${id}" value="${i}" aria-label="${esc(o[0])}" ${(many?v[k].includes(i):v[k]===i)?'checked':''}><span>${o[2]||''}<b>${o[0]}</b>${o[1]?`<small>${o[1]}</small>`:''}</span></label>`).join('');$(id).oninput=()=>{const q=[...$(id).querySelectorAll('input:checked')].map(i=>+i.value);v[k]=many?q:q[0];then&&then();up()}};
const set=(id,L)=>{$(id).querySelectorAll('input').forEach(i=>{i.checked=[].concat(L).includes(+i.value)})};
const range=(id,v,k,show)=>{const e=$(id),f=()=>{e.value=v[k];e.style.setProperty('--p',(v[k]-e.min)/(e.max-e.min)*100+'%');const t=show?show(v[k]):v[k];$(id+'v').innerHTML=t;e.setAttribute('aria-valuetext',String(t).replace(/<[^>]+>/g,''))};e.oninput=()=>{v[k]=+e.value;f();up()};f();return f};
const count=(id,v,k,a,b,show)=>{const f=()=>{$(id).innerHTML=`<button type="button" aria-label="Less">−</button><b aria-live="polite">${show?show(v[k]):v[k]}</b><button type="button" aria-label="More">+</button>`;const [x,y]=$(id).querySelectorAll('button');x.disabled=v[k]<=a;y.disabled=v[k]>=b;x.onclick=()=>{v[k]=Math.max(a,v[k]-1);f();up()};y.onclick=()=>{v[k]=Math.min(b,v[k]+1);f();up()}};f();return f};
const where=(id,t)=>{const f=()=>{$(id).innerHTML=Shop.whereHTML(t)};f();Shop.bindWhere($(id),a=>{if(a)f();up()})};
const date=(id,n=1)=>{const t=new Date();t.setDate(t.getDate()+n);$(id).min=t.toISOString().slice(0,10);$(id).oninput=()=>up()};
const day=id=>$(id).value?new Date($(id).value+'T12:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}):'';
const text=(...a)=>a.forEach(id=>{$(id).oninput=()=>up()});
// L: [what, dollars, small text]. o: {fee:'Bringing it', total:'All of it', note:T=>'...', btn:'Send', where:false}
const bill=(id,L,o)=>{L=L.filter(x=>x&&x[1]!==0);const w=o.where!==false,q=w?Shop.quote():{fee:0},fee=q.fee>0?q.fee:0,open=w&&!(q.fee>=0&&q.fee!=null),T=Math.round((L.reduce((s,x)=>s+(+x[1]||0),0)+fee)*100)/100;
 $(id).innerHTML=L.map(x=>`<div class="ln"><span>${x[0]}${x[2]?`<small>${x[2]}</small>`:''}</span><b>${typeof x[1]==='string'?x[1]:m(x[1])}</b></div>`).join('')+(w?`<div class="ln"><span>${o.fee}<small>${esc(q.n)}</small></span><b>${open?(q.fee<0?'We quote':'?'):fee?m(fee):'Free'}</b></div>`:'')+`<div class="ln to"><span>${o.total}</span><b>${m(T)}</b></div>${o.note?`<p>${o.note(T)}</p>`:''}<a class="btn" target="_blank" rel="noopener">${o.btn}</a>`;return {T,q,fee,open,w,L}};
const plain=t=>String(t).replace(/<[^>]+>/g,'').replace(/&amp;/g,'&');
const send=(id,R,b,name)=>{const n=name&&$(name).value.trim();$(id).querySelector('a.btn').href=Shop.link([...R,'','Prices:',...b.L.map(x=>`${plain(x[0])}: ${typeof x[1]==='string'?x[1].toLowerCase():m(x[1])}`),b.w&&'',b.w&&`Place: ${b.q.n}`,b.w&&b.q.map&&`Map: ${b.q.map}`,'',b.w&&`Transport: ${b.open?'please quote':m(b.fee)+(b.q.guess?', please confirm':'')}`,`Price I saw: ${m(b.T)}`,n&&`Name: ${n}`].filter((x,i,z)=>x||x===''&&z[i-1]!=='').join('\n'))};
// photos that exist are shown, the rest keep their material
const photos=H=>document.querySelectorAll('[data-ph]').forEach(w=>{const q=w.dataset.ph;if(H.includes(q))w.innerHTML=`<img src="img/${q}.webp" alt="${w.getAttribute('aria-label')}" loading="lazy">`;w.setAttribute('role','img')});
return {$,on,pick,set,range,count,where,date,day,text,bill,send,photos,m,esc}})();
