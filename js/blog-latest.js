/* Home page "From the blog" row: the three newest posts.
   The cards are already in the page; this only swaps them when /blog/posts.json has newer posts,
   so a new daily post shows on the home page without editing index.html. */
(function(){
  "use strict";
  var box=document.getElementById('blog-latest');
  if(!box||!window.fetch)return;
  var tones={jade:1,brass:1,plum:1,steel:1};
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  fetch('/blog/posts.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(list){
    if(!list||!list.length)return;
    var top=list.slice(0,3);
    var now=[].map.call(box.querySelectorAll('.bcard'),function(a){return a.getAttribute('data-slug');}).join('|');
    if(top.map(function(p){return p.slug;}).join('|')===now)return;
    box.innerHTML=top.map(function(p){
      var tone=tones[p.tone]?p.tone:'jade';
      var url=/^\/blog\/[a-z0-9-]+\/$/.test(p.url)?p.url:'/blog/';
      return '<a class="bcard bc-'+tone+'" href="'+url+'" data-slug="'+esc(p.slug)+'"><span class="bc-pill">'+esc(p.category)+
        '</span><span class="bc-title">'+esc(p.title)+'</span><span class="bc-ex">'+esc(p.excerpt)+
        '</span><span class="bc-meta">'+esc(p.date)+' · '+esc(p.mins)+' min read</span></a>';
    }).join('');
  }).catch(function(){});
})();
