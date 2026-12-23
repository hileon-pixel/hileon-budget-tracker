/* the hero phone: real app screens, opened from the section icon they belong to */
(function(){
  var root=document.documentElement; root.classList.add('js');
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ph=document.getElementById('phone'), stage=ph&&ph.closest('.stage');
  if(ph&&stage){
    /* chip text comes from the same screens. orb: centre x, centre y, radius (all as a share of the screen width/height), liquid top */
    var S=[
      {k:'personal',c:['#4FA584','#1F5A46'],t:[['Left this month','USD 290.74'],['Against November','+2%'],['A usual day','USD 33.87']],o:[.5,.294,.375,.212]},
      {k:'business',c:['#C79E55','#8A6626'],t:[['Net profit','USD 4,027.13'],['Against November','+4%'],['Kept from sales','50%']],o:[.5,.391,.355,.40]},
      {k:'project',c:['#8D5C89','#4D2C4C'],t:[['Still to spend','USD 1,024.00'],['Deadline','40 days left'],['Money lasts','32 more days']],o:[.5,.391,.355,.34]},
      {k:'team',c:['#517C99','#294257'],t:[['Team spending','USD 10,101.00'],['To approve','2 waiting'],['On the team','5 people']],o:[.497,.391,.345,.385]}
    ];
    var im=[].slice.call(ph.querySelectorAll('.dv-s img')), bt=[].slice.call(stage.querySelectorAll('.dv-tabs button')), pill=stage.querySelector('.dv-tabs i');
    var chips=[].slice.call(stage.querySelectorAll('.chip')), cv=ph.querySelector('canvas');
    var cur=0, timer=0, seen=false, held=false, swapT=0;
    function place(){ var b=bt[cur]; pill.style.width=b.offsetWidth+'px'; pill.style.transform='translateX('+b.offsetLeft+'px)'; }
    function load(i){ var e=im[i]; if(e.dataset.src){ e.srcset=e.dataset.srcset; e.src=e.dataset.src; delete e.dataset.src; } return e; }
    function show(i){
      if(i===cur)return; var e=load(i), was=cur; cur=i;
      function go(){
        if(cur!==i)return;
        im.forEach(function(x,k){ x.classList.remove('open','on'); x.classList.toggle('was',k===was); x.setAttribute('aria-hidden',k===i?'false':'true'); });
        void e.offsetWidth; e.classList.add('on'); if(!still)e.classList.add('open');
      }
      if(e.decode) e.decode().then(go,go); else go();
      bt.forEach(function(b,k){ b.setAttribute('aria-pressed',k===i?'true':'false'); });
      stage.style.setProperty('--ta',S[i].c[0]); stage.style.setProperty('--tb',S[i].c[1]); place();
      stage.classList.add('swap'); clearTimeout(swapT);
      swapT=setTimeout(function(){ chips.forEach(function(c,k){ c.querySelector('.t1').textContent=S[i].t[k][0]; c.querySelector('.t2').textContent=S[i].t[k][1]; }); stage.classList.remove('swap'); },240);
      if(cv){ cv.style.opacity=0; setTimeout(function(){ if(cur===i){ seed(); cv.style.opacity=1; } },950); }
    }
    bt.forEach(function(b,i){ b.addEventListener('click',function(){ held=true; clearInterval(timer); show(i); }); });
    addEventListener('resize',place); place(); if(document.fonts&&document.fonts.ready)document.fonts.ready.then(place);
    addEventListener('load',function(){ setTimeout(function(){ if(ph.offsetWidth)im.forEach(function(e,i){ load(i); }); },1200); });

    /* small bubbles rising through the liquid, the way they do in the app */
    var B=[], x=cv&&cv.getContext('2d'), raf=0, last=0, W=0, H=0;
    function seed(){ B=[]; for(var i=0;i<16;i++)B.push({x:Math.random()*2-1,y:Math.random(),r:.0022+Math.random()*.0052,v:.045+Math.random()*.06,p:Math.random()*6.3}); }
    function draw(t){
      raf=seen&&!document.hidden?requestAnimationFrame(draw):0;
      if(t-last<33)return; var dt=Math.min(.1,(t-last)/1000); last=t;
      if(!W){ W=cv.width=cv.clientWidth*Math.min(2,devicePixelRatio||1); H=cv.height=W*cv.clientHeight/cv.clientWidth; }
      var o=S[cur].o, cx=o[0]*W, cy=o[1]*H, R=o[2]*W, top=o[3]*H, bot=cy+R*.97;
      x.clearRect(0,0,W,H);
      B.forEach(function(b){
        b.y-=b.v*dt; if(b.y<0){ b.y=1; b.x=Math.random()*1.4-.7; }
        var py=top+(bot-top)*b.y, half=Math.sqrt(Math.max(0,R*R-(py-cy)*(py-cy)))*.93, px=cx+Math.max(-half,Math.min(half,b.x*R+Math.sin(t/900+b.p)*W*.006)), r=b.r*W;
        var a=Math.min(1,b.y*7)*Math.min(1,(1-b.y)*7)*.6;
        x.beginPath(); x.arc(px,py,r,0,6.284); x.fillStyle='rgba(255,252,244,'+a*.28+')'; x.fill(); x.lineWidth=Math.max(.7,W*.0011); x.strokeStyle='rgba(255,252,244,'+a*.75+')'; x.stroke();
        x.beginPath(); x.arc(px-r*.35,py-r*.35,r*.26,0,6.284); x.fillStyle='rgba(255,255,255,'+a+')'; x.fill();
      });
    }
    addEventListener('resize',function(){ W=0; });
    function run(on){
      seen=on; clearInterval(timer);
      if(on&&!still){ if(cv&&!raf){ last=0; raf=requestAnimationFrame(draw); } if(!held)timer=setInterval(function(){ if(!document.hidden&&!stage.matches(':hover'))show((cur+1)%4); },5200); }
    }
    seed();
    document.addEventListener('visibilitychange',function(){ if(!document.hidden&&seen)run(true); });
    if('IntersectionObserver' in window)new IntersectionObserver(function(e){ run(e[0].isIntersecting); },{threshold:.15}).observe(ph); else run(true);
    if(!still)stage.addEventListener('pointermove',function(e){ if(e.pointerType!=='mouse')return; var r=stage.getBoundingClientRect(); ph.style.setProperty('--gx',((e.clientX-r.left)/r.width-.5)*2); },{passive:true});
  }

  /* say it: three things people really say */
  var say=document.getElementById('capSay'), snap=document.getElementById('capSnap');
  if(say){
    var E=[['Add 12.50 lunch yesterday','#D9B46C','Lunch','Food, yesterday','12.50'],
           ['Add sale 150 to Daniel','#7FCBA8','Sale to Daniel','Business, today','+150.00'],
           ['Will I stay within budget?','#E58C84','Not at this pace','You would finish the month USD 216.40 over your USD 1,800.00 budget.','']];
    var q=say.querySelector('q'), g=say.querySelector('.got'), n=0, tt=0, on=false;
    function fill(e){ g.style.setProperty('--gc',e[1]); g.querySelector('b').textContent=e[2]; g.querySelector('.d').textContent=e[3]; g.querySelector('em').textContent=e[4]; }
    function next(){
      if(!on)return; var e=E[n%3], w=e[0].split(' '), i=0; n++; g.classList.add('wait'); q.textContent=w[0];
      (function word(){ if(!on)return; i++; if(i<w.length){ q.textContent=w.slice(0,i+1).join(' '); tt=setTimeout(word,210); } else tt=setTimeout(function(){ fill(e); g.classList.remove('wait'); tt=setTimeout(next,4200); },520); })();
    }
    if(!still&&'IntersectionObserver' in window)new IntersectionObserver(function(e){ var v=e[0].isIntersecting; if(v===on)return; on=v; clearTimeout(tt); if(v)next(); },{threshold:.35}).observe(say);
  }
  if(snap){ if('IntersectionObserver' in window){ var so=new IntersectionObserver(function(e){ if(e[0].isIntersecting){ snap.classList.add('live'); so.disconnect(); } },{threshold:.4}); so.observe(snap); } else snap.classList.add('live'); }
})();
