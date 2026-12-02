/* Slates to States — shared script (~2 KB). Theme, menu, tabs, filters, reveal, demo playback, video carousel. */
(function () {
  var d = document, root = d.documentElement, $ = function (s, c) { return (c || d).querySelector(s); }, $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  d.body.classList.remove('no-js');
  var y = $('#y, .year'); if (y) y.textContent = new Date().getFullYear();
  var topBtn = $('#top-btn');
  if (topBtn) {
    topBtn.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
  }

  /* Theme toggle */
  var tb = $('#theme');
  if (tb) tb.onclick = function () { var t = root.dataset.theme === 'dark' ? 'light' : 'dark'; root.dataset.theme = t; try { localStorage.setItem('theme', t); } catch (e) {} };

  /* Mobile menu */
  var nav = $('#nav'), mb = $('#menu');
  if (nav && mb) {
    mb.onclick = function () { var o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', o); };
    $$('.mobile a', nav).forEach(function (a) { a.onclick = function () { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); }; });
    $$('ul a', nav).forEach(function (a) { a.onclick = function () { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); }; });
  }

  /* Tabs (component library) */
  var tabs = $$('[role=tab]');
  tabs.forEach(function (t) { t.onclick = function () { tabs.forEach(function (x) { x.setAttribute('aria-selected', x === t); d.getElementById(x.getAttribute('aria-controls')).hidden = x !== t; }); }; });

  /* Work filters */
  var fbtns = $$('[data-filter]');
  function filter(f) {
    fbtns.forEach(function (b) { b.setAttribute('aria-selected', b.dataset.filter === f); });
    $$('.work[data-cat]').forEach(function (c) { c.hidden = f !== 'all' && c.dataset.cat.indexOf(f) < 0; });
  }
  if (fbtns.length) {
    fbtns.forEach(function (b) { b.onclick = function () { filter(b.dataset.filter); }; });
    var h = location.hash.slice(1); if (h === 'shopify' || h === 'react') filter(h);
  }

  /* Reveal on scroll + play demos only while visible */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    $$('.rv,.reveal').forEach(function (el) { io.observe(el); });
    var so = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('on', e.isIntersecting); }); }, { threshold: .25 });
    $$('.stage').forEach(function (el) { so.observe(el); });
  } else {
    $$('.rv,.reveal').forEach(function (el) { el.classList.add('in'); });
    $$('.stage').forEach(function (el) { el.classList.add('on'); });
  }

  /* Contact form: post to the Resend worker; fall back to the visitor's email app */
  var cf = $('#contact-form');
  if (cf) cf.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var st = $('.form-status', cf), btn = $('button[type=submit]', cf), url = cf.dataset.endpoint;
    var data = { page: location.href };
    $$('input,select,textarea', cf).forEach(function (el) { if (el.name) data[el.name] = el.value; });
    function show(msg, ok) { st.textContent = msg; st.className = 'form-status ' + (ok ? 'ok' : 'err'); }
    if (!url) {
      location.href = 'mailto:slatestostates@gmail.com?subject=' + encodeURIComponent('Enquiry: ' + data.type + ' from ' + data.name) +
        '&body=' + encodeURIComponent(data.message + '\n\n' + data.name + ' (' + data.email + ')');
      return;
    }
    btn.disabled = true; btn.textContent = 'Sending…'; show('', true);
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || 'Send failed'); }); })
      .then(function () { cf.reset(); show("Thanks! Your message is on its way. We'll reply within one business day.", true); })
      .catch(function (e) { show((e.message && e.message !== 'Failed to fetch' ? e.message : 'Could not send.') + ' Please email slatestostates@gmail.com instead.', false); })
      .then(function () { btn.disabled = false; btn.textContent = 'Send message'; });
  });

  /* Rate calculator: platform (web / android / ios) sets prices and range; reference APRF-<MON>-<COUNTRY>-<NAME>-<TOTAL> */
  var rc = $('#rate-calc');
  if (rc) {
    var pages = $('#calc-pages', rc), lines = $('.calc-lines', rc), totalEl = $('#calc-total', rc), refBox = $('.calc-ref', rc), cst = $('.form-status', rc), capEl = $('.calc-cap', rc);
    var money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
    var esc = function (t) { var x = d.createElement('span'); x.textContent = t; return x.innerHTML; };
    var clampPages = function (v) { return Math.max(0, Math.min(50, parseInt(v, 10) || 0)); };
    var chk = $('.calc-check', rc), chkSt = $('.calc-check-status', rc), last = null;
    var plat = function () { return $('input[name=platform]:checked', rc); };
    var label = function (f, p) { return p !== 'web' && f.dataset.app ? f.dataset.app : f.value; };
    /* Show the chosen platform's sizes and prices */
    var setPlatform = function () {
      var p = plat(), k = p.value, unit = p.dataset.unit;
      $$('[data-for]', rc).forEach(function (g) { g.hidden = g.dataset.for !== k; });
      $('.calc-unit-title', rc).textContent = 'Extra ' + unit + 's';
      $('.calc-unit-note', rc).textContent = money(+pages.dataset[k]) + ' per extra ' + unit;
      $$('input[name=feat]', rc).forEach(function (f) {
        $('em', f.parentNode).textContent = '+' + money(+f.dataset[k]);
        var i = $('i', f.parentNode); if (i) i.textContent = label(f, k);
      });
      $$('option', rc.support).forEach(function (o, n) { o.textContent = o.value + (n ? ' (+' + money(+o.dataset[k]) + ')' : ' (included)'); });
      $('.calc-range', rc).textContent = p.dataset.name + ' range: ' + money(p.dataset.min) + ' – ' + money(p.dataset.max) + (p.dataset.plus === '1' ? '+' : '');
    };
    var quote = function () {
      var p = plat(), k = p.value, rows = [], sum = 0;
      var base = $('input[name=base-' + k + ']:checked', rc); rows.push([base.value, +base.dataset.price]);
      var n = clampPages(pages.value);
      if (n) rows.push([n + ' extra ' + p.dataset.unit + (n > 1 ? 's' : ''), n * +pages.dataset[k]]);
      $$('input[name=feat]:checked', rc).forEach(function (f) { rows.push([label(f, k), +f.dataset[k]]); });
      var sup = rc.support.options[rc.support.selectedIndex]; if (+sup.dataset[k]) rows.push([sup.value, +sup.dataset[k]]);
      rows.forEach(function (r) { sum += r[1]; });
      var sp = rc.speed.options[rc.speed.selectedIndex], pct = +sp.dataset.pct;
      if (pct) { rows.push([sp.value + ' timeline (+' + pct + '%)', sum * pct / 100]); sum += sum * pct / 100; }
      var min = +p.dataset.min, max = +p.dataset.max, plus = p.dataset.plus === '1';
      sum = Math.max(min, Math.round(sum));
      var over = sum >= max, total = Math.min(sum, max);
      return { p: p, rows: rows, total: total, over: over, plus: plus, shown: money(total) + (over && plus ? '+' : '') };
    };
    var render = function () {
      var q = quote();
      lines.innerHTML = q.rows.map(function (r) { return '<li><span>' + esc(r[0]) + '</span><b>' + money(r[1]) + '</b></li>'; }).join('');
      totalEl.textContent = q.shown;
      capEl.hidden = !q.over;
      capEl.textContent = q.plus ? 'This is at the top of our ' + q.p.dataset.name + ' range, so we\'ll send a custom quote.' : 'Capped at our ' + q.p.dataset.name + ' maximum of ' + money(q.total) + '.';
      refBox.hidden = true; cst.textContent = '';
      return q;
    };
    /* After Calculate the quote is locked: touching any option starts a fresh quote (keeping that one tap),
       so the reference, Check and email always match what was calculated. */
    var calcBtn = $('button[type=submit]', rc), locked = false;
    var unlock = function () {
      locked = false; last = null; rc.classList.remove('calc-locked');
      calcBtn.disabled = false; calcBtn.textContent = 'Calculate & get reference';
    };
    var resetOptions = function (keep) {
      var saved = keep && (keep.type === 'checkbox' || keep.type === 'radio' ? keep.checked : keep.tagName === 'SELECT' ? keep.selectedIndex : keep.value);
      $$('input[type=radio]', rc).forEach(function (r) { r.checked = r.defaultChecked; });
      $$('input[name=feat]', rc).forEach(function (f) { f.checked = false; });
      pages.value = 0; rc.speed.selectedIndex = 0; rc.support.selectedIndex = 0;
      if (keep) { if (keep.type === 'checkbox' || keep.type === 'radio') keep.checked = saved; else if (keep.tagName === 'SELECT') keep.selectedIndex = saved; else keep.value = saved; }
      if (keep && /^base-/.test(keep.name)) $('input[name=platform][value=' + keep.name.slice(5) + ']', rc).checked = true;
      setPlatform();
    };
    var optionChanged = function (el) {
      var wasLocked = locked;
      if (locked) { unlock(); resetOptions(el); }
      else if (el && el.name === 'platform') setPlatform();
      render();
      if (wasLocked) { cst.className = 'form-status ok'; cst.textContent = 'Calculator reset for a new quote. Choose your options and calculate again.'; }
    };
    $$('[data-step]', rc).forEach(function (b) { b.onclick = function () {
      var next = clampPages((parseInt(pages.value, 10) || 0) + +b.dataset.step);
      if (locked) next = clampPages(+b.dataset.step);
      pages.value = next; optionChanged(pages);
    }; });
    rc.addEventListener('change', function (e) {
      var n = e.target.name;
      if (n === 'cemail' || n === 'pages') return;
      if (n === 'cname' || n === 'country') { if (locked) { unlock(); refBox.hidden = true; cst.className = 'form-status ok'; cst.textContent = 'Details changed. Calculate again to get your reference.'; } return; }
      optionChanged(e.target);
    });
    pages.addEventListener('input', function () { optionChanged(pages); });
    rc.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = rc.cname.value.trim(), cc = rc.country.value;
      if (!name || !cc) { cst.className = 'form-status err'; cst.textContent = 'Please add your name and country to get a reference number.'; (name ? rc.country : rc.cname).focus(); return; }
      var q = render();
      var mon = new Date().toLocaleString('en-US', { month: 'short' }).toUpperCase();
      var first = name.split(/\s+/)[0];
      var nm = (first.normalize ? first.normalize('NFD') : first).replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 12) || 'CLIENT';
      var ref = ['APRF', mon, cc, nm, q.total].join('-');
      $('#calc-ref', rc).textContent = ref;
      var body = 'Hi Slates to States,\n\nMy reference number is ' + ref + '.\nPlease let me know what\'s new on offer.\n\nPlatform: ' + q.p.dataset.name + '\nMy selection:\n' +
        q.rows.map(function (r) { return '- ' + r[0] + ': ' + money(r[1]); }).join('\n') + '\nEstimated total: ' + q.shown + '\n\n' + name;
      var mailto = 'mailto:slatestostates@gmail.com?subject=' + encodeURIComponent('Quote reference ' + ref) + '&body=' + encodeURIComponent(body);
      $('#calc-mail', rc).href = mailto;
      last = { ref: ref, name: name, body: body, mailto: mailto, quote: {
        ref: ref, platform: q.p.dataset.name, country: rc.country.options[rc.country.selectedIndex].text,
        items: q.rows.map(function (r) { return { item: r[0], price: money(r[1]) }; }),
        total: q.shown, timeline: rc.speed.value, support: rc.support.value } };
      chk.textContent = 'Check'; chk.disabled = false; chkSt.textContent = '';
      refBox.hidden = false;
      locked = true; rc.classList.add('calc-locked');
      calcBtn.disabled = true; calcBtn.textContent = 'Calculated ✓';
      cst.className = 'form-status ok'; cst.textContent = 'Your estimate is ready and locked. Changing any option starts a new quote.';
    });
    /* Check: send the quote to us through the same worker as the contact form; fall back to a mail draft */
    chk.onclick = function () {
      if (!last) return;
      var email = rc.cemail.value.trim(), cf = $('#contact-form'), url = cf && cf.dataset.endpoint;
      var say = function (msg, ok) { chkSt.textContent = msg; chkSt.style.color = ok ? '' : '#ffd5d5'; };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say('Add your email above so we can reply with offers.', false); rc.cemail.focus(); return; }
      if (!url) { location.href = last.mailto; return; }
      chk.disabled = true; chk.textContent = 'Sending…'; say('', true);
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        name: last.name, email: email, type: 'Quote ' + last.ref, message: last.body, quote: last.quote, page: location.href, company_website: '' }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || 'Send failed'); }); })
        .then(function () { chk.textContent = 'Sent ✓'; say("Sent! We'll email you what's new on offer within one business day.", true); })
        .catch(function () { chk.disabled = false; chk.textContent = 'Check'; say('Could not send, so we opened an email draft instead.', false); location.href = last.mailto; });
    };
    $('.calc-copy', rc).onclick = function () {
      var b = this, t = $('#calc-ref', rc).textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1500); }, function () {});
    };
    setPlatform();
    render();
  }

  /* Live client work: count-up stat, ClassScribe language demo, Madhumohni oil picker */
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function whenVisible(el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }, { threshold: .35 }).observe(el);
  }
  $$('[data-count]').forEach(function (el) {
    var end = +el.dataset.count, pre = el.dataset.prefix || '', done = false;
    function fmt(n) { return pre + Math.round(n).toLocaleString('en-US'); }
    if (still) return;
    whenVisible(el, function (v) {
      if (!v || done) return; done = true;
      var t0 = performance.now(), dur = 1600;
      (function step(t) { var p = Math.min(1, (t - t0) / dur); el.textContent = fmt(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
    });
  });

  $$('[data-cs]').forEach(function (cs) {
    var btns = $$('[data-phrase]', cs), ph = $('.cs-phrase span', cs), out = $('.cs-out', cs), rec = $('.cs-rec b', cs);
    var i = 0, secs = 42, visible = false, auto = !still, timer, clock;
    function show(n) {
      i = n;
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === n); });
      ph.classList.add('out');
      setTimeout(function () { ph.textContent = btns[n].dataset.phrase; ph.classList.remove('out'); }, still ? 0 : 280);
      out.classList.remove('go'); void out.offsetWidth; out.classList.add('go');
    }
    btns.forEach(function (b, k) { b.onclick = function () { auto = false; show(k); }; });
    function tick() { clearInterval(timer); clearInterval(clock); if (!visible) return;
      if (auto) timer = setInterval(function () { if (auto) show((i + 1) % btns.length); }, 2600);
      if (!still) clock = setInterval(function () { secs++; rec.textContent = String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0'); }, 1000);
    }
    whenVisible(cs, function (v) { visible = v; tick(); });
    out.classList.add('go');
  });

  $$('[data-mm]').forEach(function (mm) {
    var btns = $$('.mm-swatches button', mm), oil = $('.mm-oil', mm), i = 0, auto = !still, visible = false, timer;
    function show(n) {
      var b = btns[n]; i = n;
      btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      mm.style.setProperty('--oil', b.dataset.color);
      oil.style.fill = b.dataset.color;
      if (!still) { // empty the bottle instantly, then let it refill with the new oil
        oil.style.transition = 'none'; oil.style.transform = 'translateY(150px)'; oil.getBoundingClientRect();
        oil.style.transition = ''; oil.style.transform = 'translateY(0)';
      }
      $('.mm-kicker', mm).textContent = b.dataset.kicker;
      $('.mm-info h4', mm).textContent = b.dataset.name;
      $('.mm-info p', mm).textContent = b.dataset.desc;
      $('.mm-uses', mm).innerHTML = b.dataset.uses.split('|').map(function (u) { return '<span>' + u + '</span>'; }).join('');
    }
    btns.forEach(function (b, k) { b.onclick = function () { auto = false; show(k); }; });
    whenVisible(mm, function (v) { visible = v; clearInterval(timer); if (v && auto) timer = setInterval(function () { if (auto && visible) show((i + 1) % btns.length); }, 3200); });
  });

  /* Video carousel: only the active slide "plays"; autoplay pauses off-screen, on hover and on touch */
  $$('[data-carousel]').forEach(function (vc) {
    var track = $('.vc-track', vc), slides = $$('.vc-slide', vc), dots = $('.vc-dots', vc), stat = $('[data-stat]', vc.parentNode), i = 0, timer, visible = false, hover = false;
    slides.forEach(function (s, n) {
      var b = d.createElement('button'); b.setAttribute('aria-label', 'Go to video ' + (n + 1)); b.onclick = function () { go(n); }; dots.appendChild(b);
    });
    var dbs = $$('button', dots);
    function mark(n) {
      i = n;
      slides.forEach(function (s, k) { s.classList.toggle('active', k === n); $('.state', s).textContent = k === n ? '▶ Playing' : 'Poster only'; });
      dbs.forEach(function (b, k) { b.setAttribute('aria-current', k === n); });
      if (stat) stat.textContent = '1 video loaded · ~1.2 MB';
    }
    function go(n) { n = (n + slides.length) % slides.length; var s = slides[n]; track.scrollTo({ left: s.offsetLeft - (track.clientWidth - s.clientWidth) / 2, behavior: 'smooth' }); mark(n); restart(); }
    function restart() { clearInterval(timer); if (visible && !hover) timer = setInterval(function () { go(i + 1); }, 4000); vc.classList.toggle('paused', !visible || hover); }
    $('[data-prev]', vc).onclick = function () { go(i - 1); };
    $('[data-next]', vc).onclick = function () { go(i + 1); };
    var st; track.addEventListener('scroll', function () {
      clearTimeout(st); st = setTimeout(function () {
        var c = track.scrollLeft + track.clientWidth / 2, best = 0, bd = 1e9;
        slides.forEach(function (s, k) { var m = Math.abs(s.offsetLeft + s.clientWidth / 2 - c); if (m < bd) { bd = m; best = k; } });
        if (best !== i) { mark(best); restart(); }
      }, 90);
    }, { passive: true });
    vc.addEventListener('mouseenter', function () { hover = true; restart(); });
    vc.addEventListener('mouseleave', function () { hover = false; restart(); });
    vc.addEventListener('touchstart', function () { hover = true; restart(); setTimeout(function () { hover = false; restart(); }, 6000); }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; restart(); }, { threshold: .3 }).observe(vc);
    else visible = true;
    mark(0); restart();
  });
})();