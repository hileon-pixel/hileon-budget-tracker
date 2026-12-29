// Fills a template with one shop's own details. Without a shop in the address the template shows its sample shop, as before.
// The published details come from the Hileon database. If that is slow or down, the copy saved with the site is used,
// then the last one this phone saw. A real shop never falls back to the sample prices.
window.Live=(()=>{
const DB='https://pswmpojnwheuipxdaunf.supabase.co',KEY='sb_publishable_bpTtP3NDKWZGRjnXykE2Xg_IwySyVwM',me=document.currentScript.src;
const q=new URLSearchParams(location.search),host=location.hostname.replace(/^www\./,''),home=/^(hileonapp\.com|localhost|127\.0\.0\.1)$/.test(host);
const slug=home?(q.get('shop')||'').toLowerCase():(window.SHOP||{}).slug||'',real=!home||!!slug,ok=/^[a-z0-9-]{3,40}$/.test(slug),preview=home&&ok&&q.has('preview');
const strip=s=>String(s==null?'':s).replace(/[<>"`\u0000-\u001f]/g,' ').replace(/ +/g,' ').trim();
const photo=s=>typeof s==='string'&&s.startsWith(DB+'/storage/v1/object/public/photos/')&&/^[\w\-./:]+$/.test(s)?s:'';
// one value, made safe. Anything missing or odd becomes the fallback
function value(f,x,back){
 if(f.type==='money'||f.type==='num'){const n=typeof x==='number'?x:NaN;return n>=f.min&&n<=f.max?(f.type==='num'?Math.round(n):Math.round(n*100)/100):back}
 if(f.type==='phone')return /^[1-9]\d{7,14}$/.test(x)?String(x):'';
 if(f.type==='photo')return photo(x);
 if(f.type==='place')return Array.isArray(x)&&x.length===2&&Math.abs(x[0])<=90&&Math.abs(x[1])<=180&&x.every(n=>typeof n==='number')?x:null;
 return x==null?back:strip(x).slice(0,f.max||40)}
function clean(F,x,isReal=true){
 const d={},z={...F.d,...(isReal?F.start:{})};x=x&&typeof x==='object'?x:{};
 for(const r of F.rooms){
  for(const f of [...(r.list?r.more||[]:r.f)])if(f.k)d[f.k]=value(f,x[f.k],z[f.k]);
  if(r.list){const L=Array.isArray(x[r.list])?x[r.list]:z[r.list];
   d[r.list]=L.slice(0,r.max).map(i=>{const o={};for(const f of r.f){const g=value(f,i&&i[f.k]);if(g==null||g===''&&f.type==='text')return null;o[f.k]=g}return r.check&&r.check(o)?null:o}).filter(Boolean);
   if(r.min&&d[r.list].length<r.min)d[r.list]=z[r.list].map(i=>({...i}))}}
 d.short=z.short;return d}
const get=(u,ms,h)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);return fetch(u,{headers:h,signal:c.signal,cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject(r.status)).finally(()=>clearTimeout(t))};
const css=document.createElement('style');css.textContent='html.lv-wait body{visibility:hidden}.lv-say{display:grid;place-content:center;min-height:100svh;padding:30px;text-align:center;font:500 20px/1.5 system-ui,sans-serif;background:#f6efe4;color:#2a2117}.lv-say b{display:block;font-size:30px;line-height:1.2;margin-bottom:10px}.lv-say button{font:inherit;font-weight:600;margin:20px auto 0;min-height:52px;padding:0 26px;border:0;border-radius:12px;background:#1f5a46;color:#f6efe4;cursor:pointer}.lv-note{position:relative;z-index:5;background:#ffe39a;color:#2a1d05;font-weight:600;text-align:center;padding:12px 18px;font-size:18px;line-height:1.35}';document.head.append(css);
let job;
// on a shop's own address pictures come from hileonapp.com, so links inside the page need a hand
if(window.SHOP)document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||e.ctrlKey||e.metaKey)return;e.preventDefault();const t=document.getElementById(a.getAttribute('href').slice(1));if(t){t.scrollIntoView();history.replaceState(null,'',location.origin+location.pathname+a.getAttribute('href'))}});
if(real){document.documentElement.classList.add('lv-wait');
 const seen='live-'+(slug||host),old=()=>{try{return JSON.parse(localStorage.getItem(seen))}catch(e){}};
 if(preview)job=Promise.resolve().then(()=>JSON.parse(localStorage.getItem('hs-preview'))).then(r=>r&&r.slug===slug?r:null);
 else if(window.SHOP)job=Promise.resolve(SHOP);   // the shop's own address sends the details with the page
 else job=(home&&!ok?Promise.resolve([]):get(`${DB}/rest/v1/live?select=slug,name,template,data,look,paused&${home?'slug':'domain'}=eq.${encodeURIComponent(slug||host)}`,4000,{apikey:KEY})).then(r=>{if(r[0])try{localStorage.setItem(seen,JSON.stringify(r[0]))}catch(e){}return r[0]||null},()=>get(new URL('copies/'+(slug||host)+'.json',me),5000).catch(()=>old()||'down'))}
const say=(b,t,again)=>{document.documentElement.classList.remove('lv-wait');document.body.innerHTML=`<div class="lv-say"><div><b>${b}</b>${t}${again?'<br><button type="button" onclick="location.reload()">Try again</button>':''}</div></div>`};
// go(d, shop): d is the shop's details, shop is null for the sample
function run(id,go){
 const F=Forms[id];if(!real)return go(clean(F,F.d,false),null);
 job.catch(()=>'down').then(r=>{
  if(r==='down')return say('We could not load this shop','Check your internet and try once more.',1);
  if(!r||r.template!==id)return say('There is no shop here','Check the address, or ask the shop to send it again.');
  const name=strip(r.name),d=clean(F,r.data);document.title=name;
  if(r.paused&&!preview)return say(name,'This shop is closed for now.');
  const look=r.look||{},hide=Array.isArray(look.hide)?look.hide:[],th=F.themes[look.theme];
  document.querySelectorAll('[data-sec]').forEach(e=>{if(hide.includes(e.dataset.sec)){document.querySelectorAll(`a[href="#${e.id}"]`).forEach(a=>a.remove());e.remove()}});
  if(th)for(const k in th[1])document.documentElement.style.setProperty('--'+k,th[1][k]);
  if(!preview){const n=document.querySelector('meta[name=robots]');n&&n.remove()}
  if(d.notice){const n=document.createElement('div');n.className='lv-note';n.textContent=d.notice;document.body.prepend(n)}
  d.short=name;go(d,{slug:r.slug,name,logo:photo(look.logo),preview});
  if(!d.at)document.head.insertAdjacentHTML('beforeend','<style>.where .loc{display:none!important}</style>');
  document.documentElement.classList.remove('lv-wait')}).catch(e=>{console.error(e);say('We could not load this shop','Please try once more.',1)})}
return {run,clean,value,strip,DB,KEY}})();
