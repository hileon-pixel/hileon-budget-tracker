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
    },
    payoff: function (box) {
      var owed = val(box, 'owed'), rate = val(box, 'rate'), pay = val(box, 'pay'), r = rate / 1200;
      var b = $('[data-bar]', box), out = $('[data-out]', box);
      var run = function (p) { var bal = owed, m = 0, i = 0; while (bal > 0.005 && m < 600) { var it = bal * r; if (p <= it) return null; i += it; bal = bal + it - p; m++; } return { m: m, i: i }; };
      if (!owed) { b.style.width = '0%'; out.classList.toggle('warn', false); out.textContent = 'Type what you owe to see how long it takes.'; return; }
      var a = run(pay), dbl = run(pay * 2);
      out.classList.toggle('warn', !a);
      b.classList.toggle('over', !a);
      if (!a) { b.style.width = '100%'; out.innerHTML = 'At ' + money(pay) + ' a month the interest grows faster than you pay, so the balance <strong>never clears</strong>. Raise the monthly amount.'; return; }
      b.style.width = Math.min(100, a.i / owed * 100) + '%';
      var yrs = a.m >= 12 ? ' (about ' + fmt(a.m / 12, 1) + ' years)' : '';
      out.innerHTML = 'Paying ' + money(pay) + ' a month clears it in <strong>' + a.m + ' months</strong>' + yrs + ', with about <strong>' + money(a.i) + '</strong> in interest.' +
        (dbl ? ' Paying ' + money(pay * 2) + ' instead would take ' + dbl.m + ' months and save you ' + money(a.i - dbl.i) + '.' : '');
    },
    subs: function (box) {
      var all = val(box, 'all'), unused = Math.min(val(box, 'unused'), val(box, 'all')), yrs = Math.max(1, val(box, 'yrs'));
      var b = $('[data-bar]', box), out = $('[data-out]', box);
      b.style.width = (all ? unused / all * 100 : 0) + '%';
      b.classList.toggle('over', all > 0 && unused / all > 0.25);
      out.classList.toggle('warn', false);
      if (!all) { out.textContent = 'Type what your subscriptions cost each month.'; return; }
      out.innerHTML = 'Your subscriptions cost <strong>' + money(all * 12) + '</strong> a year. The ones you don\'t use take <strong>' + money(unused * 12) + '</strong> of that, which is ' +
        money(unused * 12 * yrs) + ' over ' + fmt(yrs) + (yrs === 1 ? ' year' : ' years') + ' if nothing changes.';
    },
    saleslist: function (box) {
      var limit = val(box, 'limit'), spend = 0, full = 0;
      for (var n = 1; n <= 4; n++) { var nn = val(box, 'n' + n), ss = val(box, 's' + n); if (ss > 0 || nn > 0) { spend += ss > 0 ? ss : nn; full += nn > 0 ? nn : ss; } }
      var bar = $('[data-bar]', box), out = $('[data-out]', box), left = limit - spend, saved = Math.max(0, full - spend);
      bar.style.width = (limit ? Math.min(100, spend / limit * 100) : 0) + '%';
      bar.classList.toggle('over', limit > 0 && spend > limit);
      out.classList.toggle('warn', limit > 0 && spend > limit);
      if (!spend) { out.textContent = 'Type a price for at least one item.'; return; }
      if (!limit) { out.innerHTML = 'Your list comes to <strong>' + money(spend) + '</strong>, saving ' + money(saved) + ' on full price. Set a limit to see whether it fits.'; return; }
      out.innerHTML = 'You spend <strong>' + money(spend) + '</strong> and save ' + money(saved) + ' on full price. ' +
        (left >= 0 ? 'That leaves <strong>' + money(left) + '</strong> of your limit.' : 'That is <strong>' + money(-left) + '</strong> over your limit, so something on the list has to wait.');
    },
    loanrate: function (box) {
      var owed = val(box, 'owed'), years = val(box, 'years'), r1 = val(box, 'r1'), r2 = val(box, 'r2');
      var bar = $('[data-bar]', box), out = $('[data-out]', box), months = Math.round(years * 12);
      var pay = function (r) { var i = r / 1200; return i ? owed * i / (1 - Math.pow(1 + i, -months)) : owed / months; };
      if (!owed || !months) { bar.style.width = '0%'; out.classList.toggle('warn', false); out.textContent = 'Type what you owe and the years left.'; return; }
      var a = pay(r1), b = pay(r2), diff = b - a, yr = diff * 12;
      bar.style.width = Math.min(100, Math.abs(diff) / a * 1000) + '%';
      bar.classList.toggle('over', yr > a);
      out.classList.toggle('warn', yr > a);
      out.innerHTML = 'Your repayment goes from <strong>' + money(a) + '</strong> to <strong>' + money(b) + '</strong> a month. ' +
        (diff >= 0 ? 'That is ' + money(diff) + ' more each month, or <strong>' + money(yr) + '</strong> a year.' : 'That is ' + money(-diff) + ' less each month, or ' + money(-yr) + ' a year.') +
        (yr > a ? ' The extra in a year is more than one month\'s repayment, so put the new amount in your budget now.' : '');
    },
    bonussplit: function (box) {
      var bonus = val(box, 'bonus'), need = val(box, 'need'), debt = val(box, 'debt');
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      if (!bonus) { bar.style.width = '0%'; out.classList.toggle('warn', false); out.textContent = 'Type your bonus to see a split.'; return; }
      var jan = Math.min(need, bonus), rest = bonus - jan, d = Math.min(debt, rest / 2); rest -= d;
      var each = rest / 3;
      bar.style.width = Math.min(100, (jan + d) / bonus * 100) + '%';
      bar.classList.toggle('over', need > bonus);
      out.classList.toggle('warn', need > bonus);
      if (need >= bonus) { out.innerHTML = 'All of it, <strong>' + money(bonus) + '</strong>, goes to what January needs' + (need > bonus ? ', and you are still ' + money(need - bonus) + ' short, so look at those bills first.' : '.'); return; }
      out.innerHTML = 'Put <strong>' + money(jan) + '</strong> aside for January' + (d > 0 ? ', <strong>' + money(d) + '</strong> against the debt' : '') +
        ', then about <strong>' + money(each) + '</strong> each to your safety net, one goal and something to enjoy. Change the split to suit you.';
    },
    paygap: function (box) {
      var now = val(box, 'now'), bills = val(box, 'bills'), fest = val(box, 'fest'), days = Math.max(1, val(box, 'days'));
      var bar = $('[data-bar]', box), out = $('[data-out]', box), left = now - bills - fest;
      if (!now) { bar.style.width = '0%'; out.classList.toggle('warn', false); out.textContent = 'Type the money you have now.'; return; }
      bar.style.width = Math.max(0, Math.min(100, left / now * 100)) + '%';
      bar.classList.toggle('over', left < 0);
      out.classList.toggle('warn', left < 0);
      out.innerHTML = left >= 0 ? 'You have <strong>' + money(left) + '</strong> for everyday spending, about <strong>' + money(left / days) + '</strong> a day for ' + fmt(days) + ' days.' :
        'Your bills and festive amount come to <strong>' + money(-left) + '</strong> more than you have. Trim the festive amount first.';
    },
    schoolyear: function (box) {
      var fees = val(box, 'fees'), terms = Math.max(1, val(box, 'terms')), uni = val(box, 'uni'), books = val(box, 'books'),
        bus = val(box, 'bus'), months = val(box, 'months'), other = val(box, 'other'), kids = Math.max(1, val(box, 'kids'));
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      var total = (fees + uni + books + bus * months + other) * kids, first = (fees / terms + uni + books + (months > 0 ? bus : 0)) * kids, rest = total - first;
      out.classList.toggle('warn', false);
      if (!total) { bar.style.width = '0%'; out.textContent = 'Type the school costs for one child.'; return; }
      bar.style.width = Math.min(100, first / total * 100) + '%';
      bar.classList.toggle('over', false);
      out.innerHTML = 'The school year costs <strong>' + money(total) + '</strong>. About <strong>' + money(first) + '</strong> is due before the first day, and the other ' +
        money(rest) + ' works out to <strong>' + money(rest / 12) + '</strong> a month if you start setting it aside now.';
    },
    raisecheck: function (box) {
      var pay = val(box, 'pay'), pct = val(box, 'pct'), up = pay * pct / 100, rise = 0;
      for (var n = 1; n <= 4; n++) { rise += val(box, 'n' + n) - val(box, 'o' + n); }
      var left = up - rise, bar = $('[data-bar]', box), out = $('[data-out]', box);
      if (!pay) { bar.style.width = '0%'; out.classList.toggle('warn', false); out.textContent = 'Type your take-home pay to see what the raise is worth.'; return; }
      bar.style.width = (up > 0 ? Math.max(0, Math.min(100, rise / up * 100)) : (rise > 0 ? 100 : 0)) + '%';
      bar.classList.toggle('over', left < 0);
      out.classList.toggle('warn', left < 0);
      out.innerHTML = 'Your raise adds <strong>' + money(up) + '</strong> a month and your bills go up by <strong>' + money(rise) + '</strong>. ' +
        (left >= 0 ? 'That leaves <strong>' + money(left) + '</strong> a month, or ' + money(left * 12) + ' a year, to give a job.' :
          'That is <strong>' + money(-left) + '</strong> less a month, or ' + money(-left * 12) + ' over the year, before tax takes its share of the raise.');
    },
    perguest: function (box) {
      var budget = val(box, 'budget'), guests = Math.max(1, val(box, 'guests')), hold = Math.min(50, val(box, 'hold'));
      var bar = $('[data-bar]', box), out = $('[data-out]', box), plan = budget * (1 - hold / 100), food = plan / 2;
      out.classList.toggle('warn', false);
      if (!budget) { bar.style.width = '0%'; out.textContent = 'Type your total budget to see what each guest can cost.'; return; }
      bar.style.width = (100 - hold) + '%';
      bar.classList.toggle('over', hold < 5);
      out.innerHTML = 'You have <strong>' + money(plan) + '</strong> to plan with and ' + money(budget - plan) + ' held back. About ' + money(food) +
        ' goes to venue and food, which is <strong>' + money(food / guests) + '</strong> a guest for ' + fmt(guests) + ' guests.';
    },
    nospend: function (box) {
      var spend = val(box, 'spend'), cut = Math.min(100, val(box, 'cut')), move = Math.min(100, val(box, 'move')), goal = val(box, 'goal');
      var bar = $('[data-bar]', box), out = $('[data-out]', box), saved = spend * cut / 100, kept = saved * move / 100, loose = saved - kept;
      out.classList.toggle('warn', false);
      if (!saved) { bar.style.width = '0%'; bar.classList.toggle('over', false); out.textContent = 'Type what you usually spend on the things you plan to cut.'; return; }
      bar.style.width = (goal > 0 ? Math.min(100, kept / goal * 100) : move) + '%';
      bar.classList.toggle('over', move < 50);
      out.innerHTML = 'You should hold on to about <strong>' + money(saved) + '</strong> in January. Moving ' + fmt(move) + '% on payday puts <strong>' + money(kept) + '</strong> into your goal' +
        (goal > 0 ? (kept > 0 ? ', and at that pace the goal is reached in about <strong>' + fmt(Math.ceil(goal / kept)) + (Math.ceil(goal / kept) === 1 ? ' month' : ' months') + '</strong>.' : '.') : '.') +
        (loose > 0 ? ' The other ' + money(loose) + ' stays in your everyday account, where it is easy to spend.' : '');
    },
    pricing: function (box) {
      var price = val(box, 'price'), cost = val(box, 'cost'), m = Math.min(95, val(box, 'margin'));
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      out.classList.toggle('warn', false);
      if (!cost) { bar.style.width = '0%'; bar.classList.toggle('over', false); out.textContent = 'Type what one sale costs you to see the price you need.'; return; }
      var need = cost / (1 - m / 100), now = price > 0 ? (price - cost) / price * 100 : 0, rise = price > 0 ? (need / price - 1) * 100 : 0;
      bar.style.width = Math.max(0, Math.min(100, now)) + '%';
      bar.classList.toggle('over', now < m);
      out.classList.toggle('warn', price > 0 && price <= cost);
      out.innerHTML = (price > 0 ? 'At ' + money(price) + ' your margin is <strong>' + fmt(now, 1) + '%</strong>. ' : '') +
        'To keep ' + fmt(m) + '%, charge about <strong>' + money(need) + '</strong>' +
        (price > 0 ? (rise > 0 ? ', a rise of about <strong>' + fmt(rise) + '%</strong>.' : ', so your current price already covers it.') : '.');
    },
    rent: function (box) {
      var rent = val(box, 'rent'), pct = val(box, 'pct'), pay = val(box, 'pay'), n = Math.max(1, Math.round(val(box, 'people')));
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      if (!rent) { bar.style.width = '0%'; bar.classList.toggle('over', false); out.classList.toggle('warn', false); out.textContent = 'Type your rent to see what the rise costs.'; return; }
      var nr = rent * (1 + pct / 100), extra = nr - rent, mine = nr / n, before = pay > 0 ? rent / n / pay * 100 : 0, after = pay > 0 ? mine / pay * 100 : 0;
      bar.style.width = Math.min(100, after) + '%';
      bar.classList.toggle('over', after > 33.4);
      out.classList.toggle('warn', after > 50);
      out.innerHTML = 'The new rent is <strong>' + money(nr) + '</strong>, ' + money(extra) + ' more a month and <strong>' + money(extra * 12) + '</strong> a year' +
        (n > 1 ? ', or ' + money(extra / n) + ' a month and <strong>' + money(extra * 12 / n) + '</strong> a year for each of ' + fmt(n) + ' people.' : '.') +
        (pay > 0 ? ' Your share moves from ' + fmt(before, 1) + '% to <strong>' + fmt(after, 1) + '%</strong> of your take-home pay.' : '');
    },
    energy: function (box) {
      var bill = val(box, 'bill'), pct = parseFloat(($('[data-k="pct"]', box) || {}).value) || 0;
      var bar = $('[data-bar]', box), out = $('[data-out]', box), nb = bill * (1 + pct / 100), d = nb - bill;
      out.classList.toggle('warn', false);
      if (!bill) { bar.style.width = '0%'; bar.classList.toggle('over', false); out.textContent = 'Type your monthly energy bill to see the new cost.'; return; }
      bar.style.width = Math.min(100, Math.abs(pct) / 30 * 100) + '%';
      bar.classList.toggle('over', d > 0);
      out.innerHTML = 'Your new monthly bill is about <strong>' + money(nb) + '</strong>. ' +
        (d >= 0 ? 'That is ' + money(d) + ' more a month, or <strong>' + money(d * 12) + '</strong> over a year, to find in your budget.' :
          'That is ' + money(-d) + ' less a month, or <strong>' + money(-d * 12) + '</strong> over a year, to give a job.');
    },
    incomesplit: function (box) {
      var a = val(box, 'a'), b = val(box, 'b'), c = val(box, 'shared'), t = a + b;
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      out.classList.toggle('warn', false); bar.classList.toggle('over', false);
      if (!t || !c) { bar.style.width = '0%'; out.textContent = 'Type both incomes and your shared costs to see the split.'; return; }
      var pa = c * a / t, pb = c * b / t, share = c / t * 100;
      bar.style.width = Math.min(100, a / t * 100) + '%';
      out.classList.toggle('warn', share > 100);
      out.innerHTML = 'By income, partner 1 pays <strong>' + money(pa) + '</strong> and partner 2 pays <strong>' + money(pb) + '</strong>, so each puts in ' + fmt(share) + '% of what they earn. Fifty-fifty would be ' + money(c / 2) + ' each.';
    },
    turnorder: function (box) {
      var n = Math.max(2, Math.round(val(box, 'members'))), a = val(box, 'amt'), k = Math.min(n, Math.max(1, Math.round(val(box, 'turn'))));
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      out.classList.toggle('warn', false); bar.classList.toggle('over', false);
      if (!a) { bar.style.width = '0%'; out.textContent = 'Type the monthly contribution to see what your turn means.'; return; }
      var pot = n * a, before = (k - 1) * a, after = (n - k) * a;
      bar.style.width = (k / n * 100) + '%';
      out.innerHTML = 'The pot is <strong>' + money(pot) + '</strong>. You pay ' + money(before) + ' before your turn and ' + money(after) + ' after it. ' +
        (after > before ? 'You get <strong>' + money(after - before) + '</strong> early from the group, like an interest-free loan.' :
          before > after ? 'You lend the group <strong>' + money(before - after) + '</strong> until your turn comes.' : 'You are right in the middle: you pay in as much before as after.');
    },
    yearcat: function (box) {
      var m = val(box, 'month'), c = Math.min(100, val(box, 'cut'));
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      out.classList.toggle('warn', false); bar.classList.toggle('over', false);
      if (!m) { bar.style.width = '0%'; out.textContent = 'Type your monthly spend to see what it comes to in a year.'; return; }
      var yr = m * 12, save = yr * c / 100;
      bar.style.width = c + '%';
      out.innerHTML = 'That is <strong>' + money(yr) + '</strong> a year. ' +
        (save > 0 ? 'Spending ' + fmt(c) + '% less would free about <strong>' + money(save) + '</strong> in 2027, or ' + money(save / 12) + ' a month to give a new job.' : 'Type a percentage to see what a smaller figure would free up.');
    },
    giftpile: function (box) {
      var n = Math.round(val(box, 'items')), e = val(box, 'each'), g = Math.min(100, val(box, 'go')), f = Math.min(100, val(box, 'fees'));
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      out.classList.toggle('warn', false); bar.classList.toggle('over', false);
      if (!n || !e) { bar.style.width = '0%'; out.textContent = 'Type how many items and what each might bring.'; return; }
      var sold = n * g / 100, gross = n * e * g / 100, net = gross * (1 - f / 100);
      bar.style.width = g + '%';
      var k = Math.round(sold);
      out.innerHTML = 'About <strong>' + money(net) + '</strong> after costs, from roughly ' + fmt(k) + (k === 1 ? ' item' : ' items') + '.' + (k > 1 ? ' Send all of it to one goal and it adds up as one amount, not ' + fmt(k) + ' small ones.' : '');
    },
    wagebill: function (box) {
      var st = Math.round(val(box, 'staff')), h = Math.min(168, val(box, 'hours')), o = val(box, 'old'), n = val(box, 'new'), oc = Math.min(100, val(box, 'oncost')), mg = Math.max(1, Math.min(100, val(box, 'margin')));
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      out.classList.toggle('warn', false); bar.classList.toggle('over', false);
      if (!st || !h || n <= o) { bar.style.width = '0%'; out.textContent = 'Type your staff, hours and a January rate higher than today\'s to see the extra cost.'; return; }
      var month = (n - o) * h * st * 52 / 12 * (1 + oc / 100), sales = month / (mg / 100);
      bar.style.width = Math.min(100, (n - o) / o * 100 * 5) + '%';
      out.innerHTML = 'About <strong>' + money(month) + '</strong> more a month, or ' + money(month * 12) + ' a year, including employer costs. To cover it from sales alone, you would need roughly <strong>' + money(sales) + '</strong> more in sales each month.';
    },
    launchcash: function (box) {
      var lc = val(box, 'launch'), rc = val(box, 'run'), pc = val(box, 'live'), mo = Math.min(60, Math.round(val(box, 'months'))), cu = Math.min(100, val(box, 'cushion')), sv = val(box, 'savings');
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      var base = lc + (rc + pc) * mo, total = base * (1 + cu / 100), gap = total - sv, monthly = rc + pc;
      if (!total) { bar.style.width = '0%'; out.classList.toggle('warn', false); out.textContent = 'Type your launch and running costs to see the real number.'; return; }
      bar.style.width = Math.min(100, sv / total * 100) + '%';
      bar.classList.toggle('over', gap > 0); out.classList.toggle('warn', gap > 0);
      var s = 'You need about <strong>' + money(total) + '</strong> before you start: ' + money(lc) + ' to open, ' + money((rc + pc) * mo) + ' to carry you for ' + fmt(mo) + (mo === 1 ? ' month' : ' months') + ' and ' + money(total - base) + ' as a cushion. ';
      s += gap > 0 ? 'Your savings leave you about <strong>' + money(gap) + '</strong> short. Start smaller, delay a cost or keep some income for longer.'
        : 'Your savings cover it, with about ' + money(-gap) + ' left over' + (monthly > 0 ? ', roughly ' + fmt(-gap / monthly, 1) + ' extra months of runway.' : '.');
      out.innerHTML = s;
    },
    challenge: function (box) {
      var st = val(box, 'step'), g = val(box, 'goal'), w = Math.max(1, Math.min(104, Math.round(val(box, 'weeks')) || 52));
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      out.classList.toggle('warn', false); bar.classList.toggle('over', false);
      if (!st && !g) { bar.style.width = '0%'; out.textContent = 'Type a week one amount or a goal to see the plan.'; return; }
      var s = '';
      if (st) {
        var total = st * 1378, last = st * 598, four = st * 202;
        bar.style.width = (last / total * 100) + '%'; bar.classList.toggle('over', true);
        s = 'The rising chart saves <strong>' + money(total) + '</strong> in a year, but ' + money(last) + ' of it, about 43%, falls in the last 13 weeks, and the final four weeks alone ask for ' + money(four) + '. A flat <strong>' + money(total / 52) + '</strong> a week reaches the same total. ';
      } else { bar.style.width = '0%'; }
      if (g) s += 'To reach your goal of ' + money(g) + ' in ' + fmt(w) + (w === 1 ? ' week' : ' weeks') + ', save about <strong>' + money(g / w) + '</strong> a week, or ' + money(g / w * 52 / 12) + ' a month on payday.';
      out.innerHTML = s;
    },
    gympass: function (box) {
      var f = val(box, 'fee'), jn = val(box, 'join'), ex = val(box, 'extras'), v = val(box, 'visits'), p = val(box, 'pass');
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      var year = f * 12 + jn + ex, n = v * 12;
      if (!year || !v) { bar.style.width = '0%'; out.classList.toggle('warn', false); bar.classList.toggle('over', false); out.textContent = 'Type the fees and how often you expect to go to see the price of each visit.'; return; }
      var per = year / n, s = 'A year costs about <strong>' + money(year) + '</strong>. At ' + fmt(v, 1) + ' visits a month, each visit costs about <strong>' + money(per) + '</strong>. ';
      if (p > 0) {
        var even = Math.ceil(year / p / 12 * 10) / 10, worse = per > p;
        bar.style.width = Math.min(100, per / p * 50) + '%'; bar.classList.toggle('over', worse); out.classList.toggle('warn', worse);
        s += worse ? 'That is more than the day pass, so paying per visit would be cheaper unless you go more than about ' + fmt(even, 1) + ' times a month.'
          : 'That is less than the day pass, so the membership wins as long as you keep going at least about ' + fmt(even, 1) + ' times a month.';
      } else { bar.style.width = '0%'; bar.classList.toggle('over', false); out.classList.toggle('warn', false); }
      out.innerHTML = s;
    },
    incomefloor: function (box) {
      var got = [], must = val(box, 'must'), bar = $('[data-bar]', box), out = $('[data-out]', box);
      for (var n = 1; n <= 6; n++) { var v = parseFloat($('[data-k="m' + n + '"]', box).value); if (!isNaN(v) && v >= 0) got.push(v); }
      if (!got.length) { bar.style.width = '0%'; bar.classList.toggle('over', false); out.classList.toggle('warn', false); out.textContent = 'Type at least one month of income to find your floor.'; return; }
      var low = Math.min.apply(null, got), sum = got.reduce(function (a, b) { return a + b; }, 0), avg = sum / got.length;
      var gap = must - low, short = got.reduce(function (a, b) { return a + Math.max(0, must - b); }, 0), over = gap > 0;
      bar.style.width = (must ? Math.min(100, low ? must / low * 100 : 100) : 0) + '%'; bar.classList.toggle('over', over); out.classList.toggle('warn', over);
      var s = 'Your floor is <strong>' + money(low) + '</strong> and your average is ' + money(avg) + '. ';
      if (over) {
        s += 'Your must-pay costs are <strong>' + money(gap) + '</strong> above the floor. ' + (avg >= must ?
          'You earned enough overall, so a holding pot of about <strong>' + money(short) + '</strong> would have covered the months that fell short.' :
          'Your average doesn\'t cover them either, so start by cutting a cost or finding steadier work.');
      } else {
        s += (must ? 'Your must-pay costs fit inside it, with ' + money(-gap) + ' to spare. ' : '') + 'Pay yourself about <strong>' + money(low) + '</strong> a month' +
          (sum > low * got.length ? ', and the better months would have put <strong>' + money(sum - low * got.length) + '</strong> in your holding pot.' : '.');
      }
      out.innerHTML = s;
    },
    dailyspend: function (box) {
      var year = val(box, 'daily') * Math.min(7, val(box, 'days')) * 52;
      $('[data-out]', box).innerHTML = 'That comes to about <strong>' + money(year / 12) + '</strong> a month, or <strong>' + money(year) + '</strong> a year.';
    },
    apploan: function (box) {
      var got = val(box, 'amt') * (1 - Math.min(99, val(box, 'fee')) / 100), back = val(box, 'back'), days = val(box, 'days'), out = $('[data-out]', box);
      if (!got || !days || back < got) { out.textContent = 'Type the amount, the fee, what you pay back and the days to see the cost.'; return; }
      var cost = back - got, per = cost / got * 100;
      out.innerHTML = 'You actually received <strong>' + money(got) + '</strong> and pay <strong>' + money(cost) + '</strong> for it. That is about <strong>' + fmt(per) + '</strong> for every 100 you got, or roughly <strong>' + fmt(per * 365 / days) + '%</strong> a year.';
    },
    needsplit: function (box) {
      var pay = val(box, 'pay'), rent = val(box, 'rent'), needs = rent + val(box, 'other'), out = $('[data-out]', box);
      out.classList.toggle('warn', pay > 0 && needs >= pay);
      if (!pay || !needs) { out.textContent = 'Type your take-home pay, your rent and your other needs to see a split.'; return; }
      var left = pay - needs, room = left / pay, part = function (n) { return '<strong>' + money(n) + '</strong> (' + fmt(n / pay * 100) + '%)'; };
      var top = 'Rent is <strong>' + fmt(rent / pay * 100) + '%</strong> of your pay, and all your needs come to <strong>' + fmt(needs / pay * 100) + '%</strong>. ';
      if (left <= 0) { out.innerHTML = top + (left < 0 ? 'That is <strong>' + money(-left) + '</strong> more than you bring home, so closing that gap comes first.' : 'That uses all of it, so finding a little room in your needs comes first.'); return; }
      var save = room >= 0.5 ? pay * 0.2 : room >= 0.35 ? pay * 0.15 : room >= 0.2 ? pay * 0.1 : room >= 0.1 ? pay * 0.05 : left / 2;
      out.innerHTML = top + (room >= 0.5 ? 'The classic 50/30/20 fits. Save ' : 'That is over the 50% in the classic rule, so try your own split: save ') + part(save) + ' on payday and keep ' + part(left - save) + ' for wants.';
    },
    roomsplit: function (box) {
      var rent = val(box, 'rent'), bills = val(box, 'bills'), out = $('[data-out]', box), total = 0;
      var rooms = [1, 2, 3].map(function (i) { return { n: i, size: val(box, 'r' + i) }; }).filter(function (r) { total += r.size; return r.size > 0; });
      if (!rent || rooms.length < 2) { out.textContent = 'Type the rent and at least two room sizes to see the split.'; return; }
      var each = bills / rooms.length;
      out.innerHTML = rooms.map(function (r) {
        var share = rent * r.size / total;
        return 'Room ' + r.n + ': ' + money(share) + ' rent' + (bills ? ' and ' + money(each) + ' bills, <strong>' + money(share + each) + '</strong> a month.' : ', <strong>' + money(share) + '</strong> a month.');
      }).join('<br>') + '<br>An equal split would be ' + money((rent + bills) / rooms.length) + ' each.';
    },
    giftcards: function (box) {
      var cards = [], total = 0, soon = 0;
      for (var n = 1; n <= 3; n++) { var b = val(box, 'b' + n), m = val(box, 'm' + n); if (b > 0) { cards.push({ n: n, b: b, m: m }); total += b; if (m > 0 && m <= 3) soon += b; } }
      var bar = $('[data-bar]', box), out = $('[data-out]', box);
      bar.style.width = (total ? soon / total * 100 : 0) + '%';
      bar.classList.toggle('over', soon > 0);
      out.classList.toggle('warn', false);
      if (!total) { out.textContent = 'Type a balance in any card to see what they are worth.'; return; }
      cards.sort(function (a, c) { return (a.m > 0 ? a.m : 999) - (c.m > 0 ? c.m : 999); });
      var first = cards[0];
      out.innerHTML = 'Your cards are worth <strong>' + money(total) + '</strong>. Use <strong>card ' + first.n + '</strong> first' +
        (first.m > 0 ? ', since it expires in ' + fmt(first.m) + (first.m === 1 ? ' month' : ' months') + '.' : '. None of them expire, so give each a spend-by date anyway.') +
        (soon > 0 ? ' ' + money(soon) + ' of it expires within three months.' : '');
    },
    runway: function (box) {
      var cash = val(box, 'cash'), costs = val(box, 'costs'), target = Math.max(1, val(box, 'target'));
      var b = $('[data-bar]', box), out = $('[data-out]', box);
      if (!costs) { b.style.width = '0%'; out.classList.toggle('warn', false); out.textContent = 'Type your monthly costs to see how long your cash lasts.'; return; }
      var week = costs * 12 / 52, weeks = cash / week, gap = target * week - cash;
      b.style.width = Math.min(100, weeks / target * 100) + '%';
      b.classList.toggle('over', weeks < 4);
      out.classList.toggle('warn', weeks < 4);
      out.innerHTML = 'Your cash covers about <strong>' + fmt(weeks, 1) + ' weeks</strong> of costs. ' +
        (gap > 0 ? 'To reach ' + fmt(target) + ' weeks you need <strong>' + money(gap) + '</strong> more, or ' + money(gap / 12) + ' a month put aside for a year.' : 'That already meets your target of ' + fmt(target) + ' weeks.');
    },
    buffer: function (box) {
      var total = val(box, 'total'), pct = val(box, 'pct'), b = $('[data-bar]', box), out = $('[data-out]', box);
      var hold = total * pct / 100, plan = total - hold;
      b.style.width = Math.min(100, pct / 30 * 100) + '%';
      b.classList.toggle('over', pct < 10);
      out.classList.toggle('warn', false);
      if (!total) { out.textContent = 'Type what you can spend to see the split.'; return; }
      out.innerHTML = 'Plan the work around <strong>' + money(plan) + '</strong> and keep <strong>' + money(hold) + '</strong> untouched for surprises. If nothing goes wrong, that money is yours to keep or put toward finishing touches.';
    },
    shop: function (box) {
      var week = val(box, 'week'), pct = val(box, 'pct'), b = $('[data-bar]', box), out = $('[data-out]', box);
      var save = week * pct / 100;
      b.style.width = Math.min(100, pct / 30 * 100) + '%';
      b.classList.toggle('over', false);
      out.classList.toggle('warn', false);
      if (!week) { out.textContent = 'Type a normal week of food shopping to see the yearly saving.'; return; }
      out.innerHTML = 'Spending ' + money(save) + ' less each week saves about <strong>' + money(save * 52) + '</strong> a year. A 2.4% price rise would add about ' + money(week * 52 * 0.024) + ' to the same shop' + (pct > 2.4 ? ', so the cut more than covers it.' : '.');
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
