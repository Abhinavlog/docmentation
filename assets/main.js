/* Zemgeez — shared script (~2 KB). Theme, menu, tabs, filters, reveal, demo playback, video carousel. */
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
      location.href = 'mailto:zemgeez.works.contact@gmail.com?subject=' + encodeURIComponent('Enquiry: ' + data.type + ' from ' + data.name) +
        '&body=' + encodeURIComponent(data.message + '\n\n' + data.name + ' (' + data.email + ')');
      return;
    }
    btn.disabled = true; btn.textContent = 'Sending…'; show('', true);
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || 'Send failed'); }); })
      .then(function () { cf.reset(); show("Thanks! Your message is on its way. We'll reply within one business day.", true); })
      .catch(function (e) { show((e.message && e.message !== 'Failed to fetch' ? e.message : 'Could not send.') + ' Please email zemgeez.works.contact@gmail.com instead.', false); })
      .then(function () { btn.disabled = false; btn.textContent = 'Send message'; });
  });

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