// Most computers have no WhatsApp on them. On a computer, any WhatsApp button opens this box instead:
// scan the code and the full order opens in WhatsApp on the phone. Copying and calling are the way out for everyone else.
// Phones never see it, the button there opens WhatsApp straight away.
(()=>{
const src=document.currentScript.src,pc=()=>matchMedia('(hover:hover) and (pointer:fine)').matches&&!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let box,lib;
const load=()=>lib||(lib=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src.replace(/send\.js.*/,'qr.js');s.onload=ok;s.onerror=()=>{lib=0;no()};document.head.append(s)}));
function make(){
 document.head.insertAdjacentHTML('beforeend',`<style>#sendbox{border:0;padding:0;border-radius:22px;width:min(860px,calc(100vw - 28px));max-width:none;max-height:calc(100dvh - 28px);overflow:auto;background:#fff;color:#1c1b1f;font-size:17px;line-height:1.45;box-shadow:0 30px 90px #0006}#sendbox::backdrop{background:#120c08b0}
#sendbox .sbx{display:grid;grid-template-columns:minmax(0,400px) minmax(0,1fr);gap:34px;padding:34px;align-items:center}#sendbox svg{display:block;width:100%;height:auto}#sendbox h2{font-size:clamp(26px,3.4vw,34px);line-height:1.08;margin:0 34px 14px 0;color:inherit}#sendbox ol{margin:0 0 20px;padding-left:1.25em}#sendbox li{padding:3px 0}
#sendbox .no{border-top:1px solid #1c1b1f26;padding-top:16px}#sendbox .no p{margin:0 0 10px}#sendbox .tel{display:block;font-weight:700;font-size:25px;color:inherit;text-decoration:none;margin:0 0 14px}#sendbox .tel small{font-size:14px;font-weight:400;opacity:.7;margin-left:8px}
#sendbox .bt{display:flex;flex-wrap:wrap;gap:10px}#sendbox .bt>*{font:inherit;font-weight:600;font-size:16px;min-height:46px;padding:0 18px;border-radius:12px;border:1.5px solid #1c1b1f;background:#fff;color:#1c1b1f;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}#sendbox .bt .cp{background:#1c1b1f;color:#fff}#sendbox .cl{position:absolute;top:12px;right:12px;width:44px;height:44px;border:0;border-radius:50%;background:#1c1b1f12;color:inherit;font-size:24px;line-height:1;cursor:pointer}#sendbox :focus-visible{outline:3px solid #2f6fed;outline-offset:2px}
@media(max-width:640px){#sendbox .sbx{grid-template-columns:minmax(0,1fr);gap:18px;padding:54px 22px 24px}#sendbox .q{max-width:300px;margin:auto;width:100%}}</style>`);
 document.body.insertAdjacentHTML('beforeend','<dialog id="sendbox" aria-labelledby="sb-h"></dialog>');box=document.getElementById('sendbox');
 box.addEventListener('click',e=>{if(e.target===box||e.target.closest('.cl'))box.close();const c=e.target.closest('.cp');if(c){const done=()=>{c.textContent='Copied';setTimeout(()=>c.textContent='Copy the order',2500)},t=box.dataset.t,old=()=>{const a=document.createElement('textarea');a.value=t;box.append(a);a.select();document.execCommand('copy');a.remove();done()};navigator.clipboard?navigator.clipboard.writeText(t).then(done,old):old()}});
}
async function open(url){
 if(!box)make();const u=new URL(url),t=u.searchParams.get('text')||'',n=u.pathname.replace(/\D/g,''),order=t.length>90;
 let q='';try{await load();qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];const c=qrcode(0,'L');c.addData(url);c.make();q=c.createSvgTag({cellSize:4,margin:12,scalable:true})}catch(e){}
 box.dataset.t=t;
 box.innerHTML=`<button class="cl" aria-label="Close">×</button><div class="sbx">${q?`<div class="q" role="img" aria-label="Code to scan with your phone">${q}</div>`:'<div></div>'}<div><h2 id="sb-h">${order?'Send it from your phone':'Chat from your phone'}</h2>${q?`<ol><li>Open the camera on your phone.</li><li>Point it at the code and tap the link.</li><li>WhatsApp opens${order?' with your order typed out':''}. Press send.</li></ol>`:''}<div class="no"><p>No WhatsApp? Call us or send an SMS.</p><a class="tel" href="tel:${n?'+'+n:'0700000000'}">${n?'+'+n:'0700 000 000<small>sample number</small>'}</a><div class="bt">${order?'<button class="cp">Copy the order</button>':''}<a target="_blank" rel="noopener" data-direct href="${esc(url)}">Use WhatsApp here</a></div></div></div></div>`;
 box.showModal();
}
addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="https://wa.me/"]');if(!a||a.dataset.direct!=null||e.ctrlKey||e.metaKey||!pc())return;e.preventDefault();e.stopPropagation();open(a.href)},true);
})();
