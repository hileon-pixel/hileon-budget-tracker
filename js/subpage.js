/* Hileon subpages: rising dots, flowing headline, painting fade, card reveal. */
(function(){
  "use strict";
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root=document.documentElement;

  /* rising dots, as on the home page */
  var mc=document.querySelector('.sp-motes');
  if(mc&&!reduce){
    var pal=['154,116,52','154,116,52','79,165,132','141,92,137','81,124,153'];
    var n=innerWidth<640?12:(innerWidth<1024?22:40);
    for(var i=0;i<n;i++){
      var m=document.createElement('div'),sz=(2+Math.random()*2.6).toFixed(1);
      m.className='sp-mote';
      m.style.left=(Math.random()*100)+'%';m.style.top=(Math.random()*100)+'%';
      m.style.width=sz+'px';m.style.height=sz+'px';
      m.style.background='rgba('+pal[i%pal.length]+',0.7)';
      m.style.animationDuration=(9+Math.random()*11)+'s';m.style.animationDelay=(-Math.random()*14)+'s';
      mc.appendChild(m);
    }
  }

  /* headline and lead flow in word by word */
  function flow(el,start,step){
    if(!el)return start;
    var words=el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label',el.textContent.trim());
    el.textContent='';
    words.forEach(function(w,k){
      var s=document.createElement('span');
      s.className='sp-w';s.setAttribute('aria-hidden','true');
      s.textContent=w+(k<words.length-1?' ':'');
      s.style.animationDelay=(start+k*step).toFixed(3)+'s';
      el.appendChild(s);
    });
    el.classList.add('sp-flow');
    return start+words.length*step;
  }
  if(!reduce){
    var t=flow(document.querySelector('header.top h1'),0.15,0.09);
    var lead=document.querySelector('header.top .lead');
    if(lead&&!lead.querySelector('a'))flow(lead,t+0.1,0.022);
  }

  /* the painting fades and drifts as you read on */
  var img=document.querySelector('.sp-bg img');
  if(img&&!reduce){
    var ticking=false;
    var draw=function(){
      ticking=false;
      var p=Math.min(1,scrollY/(innerHeight*0.9));
      img.style.opacity=(1-p*0.72).toFixed(3);
      img.style.transform='scale('+(1.06+p*0.05).toFixed(4)+') translateY('+(-p*3).toFixed(2)+'%)';
    };
    addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(draw);}},{passive:true});
    draw();
  }

  /* cards rise in where the browser lacks scroll-linked animation */
  var hasView=window.CSS&&CSS.supports&&CSS.supports('animation-timeline: view()');
  if(!reduce&&!hasView&&'IntersectionObserver' in window){
    root.classList.add('sp-io');
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}
    });},{rootMargin:'0px 0px -8% 0px'});
    document.querySelectorAll('.card').forEach(function(c){io.observe(c);});
  }
})();
