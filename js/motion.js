/* Arhitekting — animacije (GSAP + ScrollTrigger + ScrollSmoother).
   Hero „panorama“: prebačen iz 21st.dev Panoramic Spread Hero (React/motion) u vanilla GSAP —
   kartice složene u špil se na skrol razvlače u 3D luk; posle razvlačenja galerija prati miš. */
(function () {
  var html = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger) { html.classList.remove('mo', 'ptr-in'); return; }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { html.classList.remove('mo', 'ptr-in'); return; }

  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  gsap.registerPlugin(ScrollTrigger);

  /* --- glatki skrol (samo miš/trackpad; telefon ostaje na prirodnom skrolu) --- */
  var smoother = null;
  if (fine && window.ScrollSmoother) {
    gsap.registerPlugin(ScrollSmoother);
    smoother = ScrollSmoother.create({ wrapper: '#smooth-wrapper', content: '#smooth-content', smooth: 1.1, effects: false });
    window.__smoother = smoother;
  }

  /* --- ulaz na stranicu: lamele se otvaraju --- */
  var ptrSpans = document.querySelectorAll('.ptr span');
  if (html.classList.contains('ptr-in')) {
    gsap.set(ptrSpans, { scaleY: 1, transformOrigin: '50% 100%' });
    html.classList.remove('ptr-in');
    gsap.to(ptrSpans, { scaleY: 0, duration: .7, ease: 'power3.inOut', stagger: .04, delay: .05 });
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted) gsap.set(ptrSpans, { scaleY: 0 }); });

  /* --- reči naslova u maske --- */
  function splitWords(el) {
    var nodes = Array.prototype.slice.call(el.childNodes);
    el.textContent = '';
    nodes.forEach(function (n) {
      if (n.nodeType !== 3) { el.appendChild(n); return; }
      n.textContent.split(/(\s+)/).forEach(function (t) {
        if (!t) return;
        if (/^\s+$/.test(t)) { el.appendChild(document.createTextNode(' ')); return; }
        var w = document.createElement('span'), i = document.createElement('span');
        w.className = 'w'; i.textContent = t; w.appendChild(i); el.appendChild(w);
      });
    });
  }
  var splits = gsap.utils.toArray('.split');
  splits.forEach(splitWords);

  /* --- početna stanja, pa tek onda skidamo .mo --- */
  gsap.set('[data-rv]', { autoAlpha: 0, y: 28 });
  gsap.set('.split .w > span', { yPercent: 110 });
  gsap.set('.rv-img', { clipPath: 'inset(100% 0% 0% 0%)' });
  gsap.set('.rv-img img', { scale: 1.14 });
  gsap.set('.eyebrow', { '--ln': 0 });
  gsap.set('.lam span', { '--ly': 0 });
  html.classList.remove('mo');

  /* --- HERO: panorama (sekcija se zakači, kartice se razvlače) --- */
  var pano = document.querySelector('[data-pano]');
  if (pano) {
    var mm = gsap.matchMedia();
    mm.add({ desk: '(min-width: 768px)', mob: '(max-width: 767px)' }, function (ctx) {
      var desk = ctx.conditions.desk;
      pano.classList.add('pano--live');
      var cards = gsap.utils.toArray('.pano__card', pano);
      var scene = pano.querySelector('.pano__scene');
      var copy = pano.querySelector('.pano__copy');
      var more = pano.querySelector('.pano__more');
      var hint = pano.querySelector('.pano__hint');
      var K = desk
        ? { sx: 2, sy: -2, sz: 2.5, px: 18, py: 3, pz: 1.5, pr: -12, ps: .05 }
        : { sx: 1.5, sy: -1.5, sz: 3, px: 16, py: 5, pz: 2, pr: -15, ps: .04 };
      var vw = function (v) { return v * window.innerWidth / 100; };
      var vh = function (v) { return v * window.innerHeight / 100; };

      /* svaka kartica ima svoju perspektivu: nema zajedničkog 3D prostora,
         pa se kartice ne seku i redosled (z-index) ostaje stabilan tokom razvlačenja */
      gsap.set(cards, { transformPerspective: 1200, force3D: true });

      var tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: pano, start: 'top top', end: '+=200%', pin: true, scrub: smoother ? true : .8, invalidateOnRefresh: true }
      });
      cards.forEach(function (c) {
        var o = parseFloat(c.getAttribute('data-o')), a = Math.abs(o);
        tl.fromTo(c,
          { x: function () { return vw(o * K.sx); }, y: function () { return vh(o * K.sy); }, rotationZ: o * K.sz, rotationY: 0, scale: .75 },
          { x: function () { return vw(o * K.px); }, y: function () { return vh(a * K.py); }, rotationZ: o * K.pz, rotationY: o * K.pr, scale: 1 - a * K.ps, ease: 'power3.inOut', duration: .7 },
          .15);
      });
      tl.fromTo(copy, { y: function () { return vh(7); }, scale: .9 }, { y: 0, scale: 1, duration: .56 }, .29)
        .fromTo(more, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .35 }, .43)
        .to(hint, { autoAlpha: 0, duration: .08 }, .04)
        .to({}, { duration: .15 }, .85);

      var stopTilt = function () {};
      if (desk && fine) {
        var rx = gsap.quickTo(scene, 'rotationX', { duration: .9, ease: 'power3' });
        var ry = gsap.quickTo(scene, 'rotationY', { duration: .9, ease: 'power3' });
        var onMove = function (e) {
          if (tl.scrollTrigger.progress < .85) { rx(0); ry(0); return; }
          rx((e.clientY / window.innerHeight - .5) * -8);
          ry((e.clientX / window.innerWidth - .5) * 8);
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        stopTilt = function () { window.removeEventListener('pointermove', onMove); };
      }
      return function () { stopTilt(); pano.classList.remove('pano--live'); };
    });
  }

  /* --- naslovi: reči izlaze iz maske --- */
  splits.forEach(function (el) {
    gsap.to(el.querySelectorAll('.w > span'), {
      yPercent: 0, duration: 1.05, ease: 'power4.out', stagger: .045,
      scrollTrigger: { trigger: el, start: 'top 90%', once: true }
    });
  });

  ScrollTrigger.batch('.eyebrow', {
    start: 'top 92%', once: true,
    onEnter: function (b) { gsap.to(b, { '--ln': 1, duration: 1, ease: 'power3.inOut', stagger: .08 }); }
  });
  ScrollTrigger.batch('[data-rv]', {
    start: 'top 90%', once: true,
    onEnter: function (b) { gsap.to(b, { autoAlpha: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .08, overwrite: true }); }
  });
  ScrollTrigger.batch('.rv-img', {
    start: 'top 88%', once: true,
    onEnter: function (b) {
      gsap.to(b, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.25, ease: 'power3.inOut', stagger: .12 });
      gsap.to(b.map(function (f) { return f.querySelector('img'); }), { scale: 1, duration: 1.7, ease: 'power3.out', stagger: .12 });
    }
  });
  gsap.utils.toArray('.lam').forEach(function (l) {
    gsap.to(l.children, { '--ly': 1, duration: 1.4, ease: 'power2.inOut', stagger: .035, scrollTrigger: { trigger: l.parentNode, start: 'top 85%', once: true } });
  });

  /* --- mapa: tačke se pojavljuju, reke se „crtaju“ --- */
  gsap.utils.toArray('[data-map]').forEach(function (m) {
    var rivers = m.querySelectorAll('.rmap__river');
    rivers.forEach(function (p) { var L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); });
    gsap.set(m.querySelectorAll('.rmap__pt'), { autoAlpha: 0, y: 8 });
    ScrollTrigger.create({ trigger: m, start: 'top 80%', once: true, onEnter: function () {
      gsap.to(rivers, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', stagger: .2 });
      gsap.to(m.querySelectorAll('.rmap__pt'), { autoAlpha: 1, y: 0, duration: .6, ease: 'back.out(2)', stagger: .07, delay: .5 });
    } });
  });

  /* --- slajder skica → render: kratak „pokaz“ pri ulasku --- */
  gsap.utils.toArray('[data-cmp]').forEach(function (c) {
    var range = c.querySelector('.cmp__range'), o = { v: 82 };
    c.style.setProperty('--pos', '82%'); range.value = 82;
    ScrollTrigger.create({ trigger: c, start: 'top 75%', once: true, onEnter: function () {
      gsap.to(o, { v: 50, duration: 1.6, ease: 'power3.inOut', delay: .3, onUpdate: function () {
        if (c.dataset.touched) return;
        c.style.setProperty('--pos', o.v + '%'); range.value = Math.round(o.v);
      } });
    } });
  });

  var mmD = gsap.matchMedia();
  mmD.add('(min-width: 961px)', function () {
    /* paralaks velike fotografije */
    gsap.utils.toArray('.quote__media img').forEach(function (im) {
      gsap.fromTo(im, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: im.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    /* sa glatkim skrolom CSS sticky ne radi — zakačinjemo ScrollTrigger-om */
    if (smoother) {
      gsap.utils.toArray('[data-pin]').forEach(function (el) {
        ScrollTrigger.create({ trigger: el, pin: true, pinSpacing: false, start: 'top top+=96', endTrigger: el.parentNode, end: function () { return 'bottom top+=' + (96 + el.offsetHeight); } });
      });
    }
  });

  if (fine) {
    /* --- usluge: velika fotografija prati miš --- */
    gsap.utils.toArray('.svc').forEach(function (sec) {
      var fl = sec.querySelector('.svc__float'); if (!fl) return;
      var imgs = fl.querySelectorAll('img');
      gsap.set(fl, { xPercent: -50, yPercent: -50 });
      var qx = gsap.quickTo(fl, 'x', { duration: .55, ease: 'power3' }), qy = gsap.quickTo(fl, 'y', { duration: .55, ease: 'power3' });
      var list = sec.querySelector('.svc__list');
      var pos = function (e) { var r = sec.getBoundingClientRect(); qx(e.clientX - r.left); qy(e.clientY - r.top); };
      sec.addEventListener('pointermove', pos);
      list.querySelectorAll('a[data-i]').forEach(function (a) {
        a.addEventListener('pointerenter', function (e) {
          imgs.forEach(function (im) { im.classList.toggle('is-on', im.getAttribute('data-i') === a.getAttribute('data-i')); });
          var r = sec.getBoundingClientRect(); gsap.set(fl, { x: e.clientX - r.left, y: e.clientY - r.top });
          gsap.to(fl, { autoAlpha: 1, scale: 1, rotation: (Math.random() - .5) * 6, duration: .45, ease: 'power3.out', overwrite: 'auto' });
        });
      });
      list.addEventListener('pointerleave', function () { gsap.to(fl, { autoAlpha: 0, scale: .6, duration: .35, ease: 'power2.in', overwrite: 'auto' }); });
    });

    /* --- kursor „Pogledaj“ preko fotografija --- */
    var views = document.querySelectorAll('[data-view]');
    if (views.length) {
      var cur = document.createElement('div');
      cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true');
      cur.textContent = document.body.getAttribute('data-view-label') || 'Pogledaj';
      document.body.appendChild(cur); html.classList.add('has-cur');
      var cx = gsap.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
      window.addEventListener('pointermove', function (e) { cx(e.clientX); cy(e.clientY); }, { passive: true });
      views.forEach(function (v) {
        v.addEventListener('pointerenter', function (e) { gsap.set(cur, { x: e.clientX, y: e.clientY }); gsap.to(cur, { scale: 1, duration: .35, ease: 'back.out(1.8)', overwrite: 'auto' }); });
        v.addEventListener('pointerleave', function () { gsap.to(cur, { scale: 0, duration: .25, ease: 'power2.in', overwrite: 'auto' }); });
      });
      document.addEventListener('lbox:open', function () { gsap.to(cur, { scale: 0, duration: .2 }); });
    }
  }

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
