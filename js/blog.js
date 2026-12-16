/* Hileon blog: reading bar, charts, calculators, filters. No libraries. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  root.classList.add('js');
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); };
  var fmt = function (n, d) {
    return Number(n).toLocaleString(undefined, { minimumFractionDigits: d || 0, maximumFractionDigits: d === undefined ? 0 : d });
  };
  var money = function (n) { return fmt(Math.round(n * 100) / 100, Math.abs(n) < 100 && n % 1 ? 2 : 0); };

  /* copy link */
  $$('.copy').forEach(function (b) {
    b.addEventListener('click', function () {
      var u = b.getAttribute('data-url');
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(
        function () { b.textContent = 'Link copied'; },
        function () { window.prompt('Copy this link', u); });
    });
  });
  $$('.intoc a').forEach(function (a) { a.addEventListener('click', function () { a.closest('details').open = false; }); });

  /* reading bar and contents highlight */
  var bar = $('.readbar i'), body = $('.post-body');
  if (bar && body) {
    var heads = $$('.post-body h2[id]'), links = $$('.ptoc a'), ticking = false;
    var paint = function () {
      ticking = false;
      var r = body.getBoundingClientRect(), h = r.height - innerHeight * 0.6;
      var p = Math.min(1, Math.max(0, -r.top / (h > 0 ? h : 1)));
      bar.style.setProperty('--p', p.toFixed(4));
      if (links.length) {
        var cur = null;
        heads.forEach(function (hh) { if (hh.getBoundingClientRect().top < 140) cur = hh.id; });
        links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + cur); });
      }
    };
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
    addEventListener('resize', paint);
    paint();
  }

  /* count up numbers */
  var countUp = function (el) {
    var to = parseFloat(el.getAttribute('data-to'));
    if (isNaN(to)) return;
    var pre = el.getAttribute('data-pre') || '', unit = el.getAttribute('data-unit') || '';
    var dec = (String(el.getAttribute('data-to')).split('.')[1] || '').length;
    if (still) return;
    var t0 = null, dur = 1100;
    var step = function (t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), v = to * (1 - Math.pow(1 - k, 3));
      el.textContent = pre + fmt(v, dec) + unit;
      if (k < 1) requestAnimationFrame(step); else el.textContent = pre + fmt(to, dec) + unit;
    };
    requestAnimationFrame(step);
  };
  var seen = $$('.chart, .stat');
  if ('IntersectionObserver' in window && seen.length) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        en.target.classList.add('in');
        $$('.ch-val, .st-num', en.target).forEach(countUp);
      });
    }, { threshold: 0.35 });
    seen.forEach(function (el) { io.observe(el); });
  } else {
    seen.forEach(function (el) { el.classList.add('in'); });
  }

  /* calculators */
  var val = function (box, k) { var i = $('[data-k="' + k + '"]', box); var v = parseFloat(i && i.value); return isNaN(v) || v < 0 ? 0 : v; };
  var calcs = {
    instalments: function (box) {
      var inc = val(box, 'income'), due = val(box, 'due'), pct = val(box, 'pct');
      var cap = inc * pct / 100, room = cap - due, b = $('[data-bar]', box), out = $('[data-out]', box);
      var share = inc ? due / inc * 100 : 0;
      b.style.width = (cap ? Math.min(100, due / cap * 100) : (due ? 100 : 0)) + '%';
      b.classList.toggle('over', room < 0);
      out.classList.toggle('warn', room < 0);
      if (!inc) { out.textContent = 'Type your monthly income to see your room.'; return; }
      out.innerHTML = room >= 0
        ? 'Your instalments take <strong>' + fmt(share, 1) + '%</strong> of your income. You have <strong>' + money(room) + '</strong> of room left before you reach your ceiling of ' + money(cap) + ' a month.'
        : 'Your instalments take <strong>' + fmt(share, 1) + '%</strong> of your income, which is <strong>' + money(-room) + '</strong> over your ceiling of ' + money(cap) + '. Hold off on new pay-later plans until some of these are paid off.';
    },
    latepay: function (box) {
      var owed = val(box, 'owed'), rate = val(box, 'rate'), days = val(box, 'days');
      var cost = owed * rate / 100 * days / 365, b = $('[data-bar]', box), out = $('[data-out]', box);
      b.style.width = Math.min(100, days / 120 * 100) + '%';
      b.classList.toggle('over', days > 30);
      out.classList.toggle('warn', days > 30);
      out.innerHTML = 'Waiting ' + fmt(days) + ' days for ' + money(owed) + ' costs you about <strong>' + money(cost) +
        '</strong> in interest if you cover the gap with credit at ' + fmt(rate, 1) + '% a year. That is <strong>' + money(cost / Math.max(days, 1) * 30) + '</strong> for every month of waiting.';
    },
    savings: function (box) {
      var inc = val(box, 'income'), start = val(box, 'start'), pct = val(box, 'pct');
      var m = inc * pct / 100, end = start + m * 12, top = start + m * 12 || 1, wrap = $('[data-months]', box), out = $('[data-out]', box);
      if (wrap.children.length !== 12) { wrap.innerHTML = ''; for (var i = 0; i < 12; i++) wrap.appendChild(doc.createElement('i')); }
      $$('i', wrap).forEach(function (el, i) { el.style.height = Math.max(4, (start + m * (i + 1)) / top * 100) + '%'; });
      out.innerHTML = 'Saving <strong>' + money(m) + '</strong> a month takes you to <strong>' + money(end) + '</strong> in a year, and ' + money(start + m * 24) + ' in two years.';
    },
    transfer: function (box) {
      var amt = val(box, 'amount'), times = val(box, 'times'), pct = val(box, 'pct');
      var sent = amt * times, cost = sent * pct / 100, at46 = sent * 4.6 / 100, b = $('[data-bar]', box), out = $('[data-out]', box);
      b.style.width = Math.min(100, pct / 12 * 100) + '%';
      b.classList.toggle('over', pct > 4.6);
      out.classList.toggle('warn', pct > 4.6);
      if (!sent) { out.textContent = 'Type what you send to see the yearly cost.'; return; }
      out.innerHTML = 'Sending ' + money(sent) + ' a year costs about <strong>' + money(cost) + '</strong> in fees and exchange rate gaps.' +
        (pct > 4.6 ? ' At the 4.6% average for digital transfers it would be ' + money(at46) + ', so <strong>' + money(cost - at46) + '</strong> more would reach your family.' : ' That is at or below the 4.6% average for digital transfers.');
    },
    sidehustle: function (box) {
      var inc = val(box, 'income'), costs = val(box, 'costs'), hrs = val(box, 'hours'), tax = val(box, 'tax');
      var profit = inc - costs, keep = profit > 0 ? profit * (1 - tax / 100) : profit, monthHrs = hrs * 52 / 12;
      var b = $('[data-bar]', box), out = $('[data-out]', box);
      b.style.width = (inc > 0 ? Math.max(0, Math.min(100, keep / inc * 100)) : 0) + '%';
      b.classList.toggle('over', keep <= 0);
      out.classList.toggle('warn', keep <= 0);
      if (!inc) { out.textContent = 'Type what came in this month to see what is really yours.'; return; }
      if (keep <= 0) { out.innerHTML = 'Your costs are higher than what came in, so this month the side hustle <strong>lost ' + money(-keep) + '</strong>. Check your prices and your biggest costs.'; return; }
      out.innerHTML = 'About <strong>' + money(keep) + '</strong> a month is really yours after costs and tax' +
        (monthHrs ? ', or <strong>' + money(keep / monthHrs) + '</strong> for each hour you put in.' : '.') +
        ' Costs and tax take ' + fmt((inc - keep) / inc * 100, 0) + '% of what comes in.';
    },
    fairshare: function (box) {
      var total = val(box, 'total'), paid = val(box, 'paid'), homes = Math.max(1, val(box, 'homes'));
      var share = total / homes, diff = paid - share, b = $('[data-bar]', box), out = $('[data-out]', box);
      b.style.width = (total ? Math.min(100, paid / total * 100) : 0) + '%';
      b.classList.toggle('over', paid > share);
      out.classList.toggle('warn', false);
      if (!total) { out.textContent = 'Type the total cost to see each fair share.'; return; }
      out.innerHTML = 'Each household\'s fair share is <strong>' + money(share) + '</strong>. ' +
        (Math.abs(diff) < 0.005 ? 'You have paid exactly your share.' :
         diff > 0 ? 'You have paid ' + money(paid) + ', so the others owe you <strong>' + money(diff) + '</strong> between them.' :
         'You have paid ' + money(paid) + ', so you still owe <strong>' + money(-diff) + '</strong>.');
    },
    pots: function (box) {
      var names = ['car upkeep', 'insurance', 'gifts', 'school costs', 'home repairs'], year = 0, top = 0, topName = '';
      for (var n = 1; n <= 5; n++) {
        var v = val(box, 'p' + n); year += v;
        if (v > top) { top = v; topName = names[n - 1]; }
      }
      var b = $('[data-bar]', box), out = $('[data-out]', box);
      b.style.width = (year ? top / year * 100 : 0) + '%';
      b.classList.toggle('over', false);
      out.classList.toggle('warn', false);
      if (!year) { out.textContent = 'Type a yearly cost in any box to see what to set aside.'; return; }
      out.innerHTML = 'Set aside about <strong>' + money(year / 12) + '</strong> a month in total, which covers <strong>' + money(year) + '</strong> of bills a year.' +
        ' Your biggest pot is ' + topName + ', at ' + money(top / 12) + ' a month.';
    }
  };
  $$('.calc[data-calc]').forEach(function (box) {
    var run = calcs[box.getAttribute('data-calc')];
    if (!run) return;
    var go = function () {
      $$('[data-show]', box).forEach(function (s) { var i = $('[data-k="' + s.getAttribute('data-show') + '"]', box); if (i) s.textContent = i.value; });
      run(box);
    };
    $$('input', box).forEach(function (i) { i.addEventListener('input', go); });
    go();
  });

  /* blog home: topic filter, search, show more */
  var grid = $('[data-grid]');
  if (!grid) return;
  var seg = $('.seg'), pill = $('.seg-pill'), search = $('[data-search]'), more = $('[data-more]'), empty = $('[data-empty]');
  var cat = 'all', q = '', shown = 9, STEP = 9, loaded = false;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var okUrl = /^\/blog\/[a-z0-9-]+\/$/, okImg = /^\/img\/(blog|scenes)\/[a-z0-9-]+\.webp$/;
  var okSet = function (s) { return String(s).split(',').every(function (p) { var b = p.trim().split(' '); return b.length === 2 && okImg.test(b[0]) && /^\d+w$/.test(b[1]); }); };
  var cards = function () { return $$('.pcard[data-q]'); };

  var place = function () {
    if (!seg || !pill) return;
    var on = $('.seg-btn.on', seg);
    if (!on) return;
    pill.style.width = on.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    seg.classList.add('ready');
  };
  var hasPager = !!$('.pager');
  var apply = function () {
    var filtering = cat !== 'all' || !!q, n = 0, total = 0;
    cards().forEach(function (c) {
      var match = (cat === 'all' || c.getAttribute('data-cat') === cat) && (!q || c.getAttribute('data-q').indexOf(q) > -1);
      if (c.classList.contains('pcard-big')) { c.hidden = !match; if (match) n++; return; }
      total++;
      c.hidden = !(match && (filtering || total <= shown));
      if (match) n++;
    });
    if (empty) empty.hidden = n > 0;
    if (more) more.hidden = filtering || (loaded ? shown >= total : (shown >= total && !hasPager));
  };
  var load = function () {
    if (loaded) return Promise.resolve();
    loaded = true;
    return fetch('/blog/posts.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
      var have = {};
      cards().forEach(function (c) { have[c.getAttribute('href')] = 1; });
      (Array.isArray(list) ? list : []).forEach(function (p) {
        if (!p || !okUrl.test(p.url) || have[p.url] || !okImg.test(p.img) || !okSet(p.srcset)) return;
        var tone = /^[a-z]+$/.test(p.tone) ? p.tone : 'jade';
        var a = doc.createElement('a');
        a.className = 'pcard tone-' + tone; a.href = p.url;
        a.setAttribute('data-cat', p.category || '');
        a.setAttribute('data-q', String(p.title + ' ' + p.excerpt + ' ' + p.category).toLowerCase());
        a.innerHTML = '<span class="pcard-img"><img src="' + esc(p.img) + '" srcset="' + esc(p.srcset) + '" sizes="(min-width:1100px) 340px, (min-width:700px) 46vw, 100vw" width="1600" height="900" alt="' + esc(p.alt || '') + '" loading="lazy" decoding="async"></span>' +
          '<span class="pcard-body"><span class="pill pill-' + tone + '">' + esc(p.category) + '</span><span class="pcard-title">' + esc(p.title) + '</span>' +
          '<span class="pcard-ex">' + esc(p.excerpt) + '</span><span class="pcard-meta">' + esc(p.date) + ' · ' + esc(p.mins) + ' min read</span></span>';
        grid.appendChild(a);
      });
    }).catch(function () {});
  };
  var refresh = function () { apply(); };

  if (seg) {
    $$('.seg-btn', seg).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.seg-btn', seg).forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
        cat = b.getAttribute('data-cat'); place();
        load().then(refresh);
      });
    });
    addEventListener('resize', place);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(place);
    place();
  }
  if (search) {
    var timer;
    search.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { q = search.value.trim().toLowerCase(); load().then(refresh); }, 160);
    });
  }
  if (more) more.addEventListener('click', function () { load().then(function () { shown += STEP; refresh(); }); });
  apply();
})();
