/* Arhitekting — zaglavlje, meni preko celog ekrana, prelazi, lightbox, mapa, slajder, forma */
(function () {
  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var G = !reduce && window.gsap ? window.gsap : null;
  var sm = function () { return window.__smoother || null; };
  var wrap = document.getElementById('smooth-wrapper');

  var lockScroll = function (on) {
    if (sm()) sm().paused(on); else document.body.style.overflow = on ? 'hidden' : '';
    if (wrap) wrap.inert = on;
  };

  /* zaglavlje dobija liniju posle skrola */
  var head = document.querySelector('.head');
  var onScroll = function () { head.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- meni preko celog ekrana ---------- */
  var mbtn = document.querySelector('.mbtn'), fm = document.getElementById('fmenu');
  var fmLam = fm.querySelectorAll('.fmenu__lam span'), fmItems = fm.querySelectorAll('.fmenu__l, .fmenu__media, .fmenu__foot');
  var mLabel = mbtn.querySelector('.mbtn__t'), menuOpen = false, mtl = null;
  var setMenu = function (open) {
    if (open === menuOpen) return;
    menuOpen = open;
    mbtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    mLabel.textContent = mbtn.getAttribute(open ? 'data-close' : 'data-open');
    if (mtl) mtl.kill();
    if (open) {
      fm.hidden = false; html.classList.add('menu-open'); lockScroll(true);
      if (G) {
        mtl = G.timeline()
          .fromTo(fmLam, { scaleY: 0, transformOrigin: '50% 0%' }, { scaleY: 1, duration: .6, ease: 'power3.inOut', stagger: .035 })
          .fromTo(fmItems, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', stagger: .04 }, '-=.25');
      }
      var first = fm.querySelector('.fmenu__l'); if (first) first.focus({ preventScroll: true });
    } else {
      var done = function () { fm.hidden = true; html.classList.remove('menu-open'); lockScroll(false); };
      if (G) {
        mtl = G.timeline({ onComplete: done })
          .to(fmItems, { opacity: 0, y: -16, duration: .25, ease: 'power2.in', stagger: .015 })
          .to(fmLam, { scaleY: 0, transformOrigin: '50% 100%', duration: .5, ease: 'power3.inOut', stagger: .03 }, '-=.05');
      } else done();
      mbtn.focus({ preventScroll: true });
    }
  };
  mbtn.addEventListener('click', function () { setMenu(!menuOpen); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuOpen) setMenu(false);
    if (e.key === 'Tab' && menuOpen) { // fokus ostaje u meniju + dugmetu
      var f = [mbtn].concat(Array.prototype.slice.call(fm.querySelectorAll('a')));
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  var fmImgs = fm.querySelectorAll('.fmenu__media img');
  fm.querySelectorAll('.fmenu__l').forEach(function (a) {
    var show = function () { fmImgs.forEach(function (im) { im.classList.toggle('is-on', im.getAttribute('data-i') === a.getAttribute('data-i')); }); };
    a.addEventListener('pointerenter', show); a.addEventListener('focus', show);
  });

  /* ---------- prelaz između stranica (lamele se zatvore) ---------- */
  var ptr = document.querySelectorAll('.ptr span');
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || !G || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target || a.hasAttribute('download')) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/(\.html|\/)$/.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.hash) {
      // sidro na istoj stranici: glatko do cilja
      var t = document.querySelector(url.hash);
      if (t) { e.preventDefault(); if (menuOpen) setMenu(false); if (sm()) sm().scrollTo(t, true, 'top 88px'); else t.scrollIntoView({ behavior: 'smooth' }); history.replaceState(null, '', url.hash); }
      return;
    }
    e.preventDefault();
    try { sessionStorage.setItem('ptr', '1'); } catch (err) {}
    G.fromTo(ptr, { scaleY: 0, transformOrigin: '50% 0%' }, { scaleY: 1, duration: .5, ease: 'power3.inOut', stagger: .035, onComplete: function () { location.href = url.href; } });
  });
  if (location.hash && sm()) { var h = document.querySelector(location.hash); if (h) setTimeout(function () { sm().scrollTo(h, false, 'top 88px'); }, 60); }

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- fotografija preko celog ekrana ---------- */
  var lb = document.getElementById('lbox'), views = Array.prototype.slice.call(document.querySelectorAll('[data-view]'));
  if (lb && views.length) {
    var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('.lbox__cap'), lbN = lb.querySelector('.lbox__n');
    var idx = 0, opener = null;
    var show = function (i) {
      idx = (i + views.length) % views.length;
      var im = views[idx].querySelector('img');
      lbImg.src = im.currentSrc || im.src; lbImg.alt = im.alt; lbCap.textContent = im.alt; lbN.textContent = (idx + 1) + ' / ' + views.length;
      if (G) G.fromTo(lbImg, { opacity: 0, scale: .97 }, { opacity: 1, scale: 1, duration: .4, ease: 'power3.out' });
    };
    var open = function (i, from) {
      opener = from; lb.hidden = false; lockScroll(true); show(i);
      document.dispatchEvent(new Event('lbox:open'));
      if (G) G.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: .3 });
      lb.querySelector('.lbox__x').focus();
    };
    var close = function () { lb.hidden = true; lockScroll(false); if (opener) opener.focus({ preventScroll: true }); };
    views.forEach(function (v, i) {
      v.setAttribute('tabindex', '0'); v.setAttribute('role', 'button');
      var alt = (v.querySelector('img') || {}).alt || '';
      v.setAttribute('aria-label', (html.lang === 'sr' ? 'Uvećaj fotografiju: ' : 'Enlarge photo: ') + alt);
      v.addEventListener('click', function () { open(i, v); });
      v.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i, v); } });
    });
    lb.querySelector('.lbox__x').addEventListener('click', close);
    lb.querySelector('.lbox__prev').addEventListener('click', function () { show(idx - 1); });
    lb.querySelector('.lbox__next').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
      else if (e.key === 'Tab') { // fokus ostaje u prozoru
        var f = lb.querySelectorAll('button'), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- mapa referenci ---------- */
  document.querySelectorAll('[data-map]').forEach(function (m) {
    m.classList.add('js-map');
    var pts = m.querySelectorAll('.rmap__pt'), locs = m.querySelectorAll('.rmap__loc');
    pts.forEach(function (p) {
      p.addEventListener('click', function () {
        var id = p.getAttribute('data-loc');
        pts.forEach(function (q) { q.setAttribute('aria-pressed', q === p ? 'true' : 'false'); });
        locs.forEach(function (l) {
          var on = l.getAttribute('data-loc') === id;
          if (on) { l.setAttribute('data-on', ''); if (G) G.fromTo(l.querySelectorAll('.rmap__city, li'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .45, ease: 'power3.out', stagger: .05 }); }
          else l.removeAttribute('data-on');
        });
      });
    });
  });

  /* ---------- slajder skica → render ---------- */
  document.querySelectorAll('[data-cmp]').forEach(function (c) {
    var r = c.querySelector('.cmp__range');
    r.addEventListener('input', function () { c.dataset.touched = '1'; c.style.setProperty('--pos', r.value + '%'); });
  });

  /* ---------- forma: e-mail na pravu adresu prema oblasti ---------- */
  var form = document.getElementById('forma');
  if (!form) return;
  var sr = html.lang === 'sr';
  var q = new URLSearchParams(location.search).get('oblast');
  if (q) { var rq = form.querySelector('input[name="oblast"][value="' + q + '"]'); if (rq) rq.checked = true; }
  var err = form.querySelector('.form__err');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = [];
    ['ime', 'tel', 'poruka'].forEach(function (n) {
      var f = form.elements[n], ok = f.value.trim() !== '';
      f.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok) bad.push(f);
    });
    if (bad.length) { err.hidden = false; bad[0].focus(); return; }
    err.hidden = true;
    var area = form.querySelector('input[name="oblast"]:checked');
    var label = area.nextElementSibling.textContent;
    var to = area.value === 'profili' ? form.getAttribute('data-mail-prof') : form.getAttribute('data-mail');
    var v = function (n) { return form.elements[n].value.trim(); };
    var lines = [
      (sr ? 'Oblast: ' : 'Area: ') + label,
      (sr ? 'Ime: ' : 'Name: ') + v('ime'),
      (sr ? 'Telefon: ' : 'Phone: ') + v('tel'),
      v('email') ? 'E-mail: ' + v('email') : '',
      v('lokacija') ? (sr ? 'Lokacija: ' : 'Location: ') + v('lokacija') : '',
      '',
      v('poruka')
    ].filter(function (l, i) { return l !== '' || i === 5; });
    var subject = (sr ? 'Upit sa sajta – ' : 'Website inquiry – ') + label;
    location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
  });
  form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true' && e.target.value.trim()) e.target.setAttribute('aria-invalid', 'false'); });
})();
