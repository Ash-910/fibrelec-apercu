// Fibrelec: behaviour shared by every page
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];

  // smooth scroll
  addEventListener('load', () => {
    if (reduce || !window.Lenis || window.__lenis) return;
    document.documentElement.style.scrollBehavior = 'auto';
    const lenis = new Lenis({ lerp: .09, anchors: { offset: -90 } });
    const loop = t => { lenis.raf(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    window.__lenis = lenis;
  });

  // navigation
  const nav = $('#nav');
  if (nav) {
    addEventListener('scroll', () => nav.classList.toggle('is-scrolled', scrollY > 20), { passive: true });
    const tog = $('.nav__toggle', nav);
    const close = () => { nav.classList.remove('open'); tog.setAttribute('aria-expanded', 'false'); };
    tog.addEventListener('click', () => { const o = nav.classList.toggle('open'); tog.setAttribute('aria-expanded', o); });
    $$('.nav__links a', nav).forEach(a => a.addEventListener('click', close));
    addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); tog.focus(); } });
  }

  // headings rise word by word
  $$('[data-split]').forEach(h => {
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 1) { if (n.tagName !== 'BR') walk(n); return; }
      if (n.nodeType !== 3) return;
      const out = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return;
        if (/^\s+$/.test(t)) { out.append(' '); return; }
        const w = document.createElement('span'), inner = document.createElement('span');
        w.className = 'w'; inner.textContent = t; inner.style.setProperty('--i', i++); w.append(inner); out.append(w);
      });
      n.replaceWith(out);
    });
    walk(h); h.classList.add('split'); h.setAttribute('data-reveal', '');
  });
  $$('.foot__big span').forEach((s, i) => s.style.setProperty('--i', i));

  const count = el => {
    const end = +el.dataset.count, start = end > 1000 ? end - 40 : 0, plus = 'plus' in el.dataset ? '+' : '', t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 1600); el.textContent = Math.round(start + (end - start) * (1 - Math.pow(1 - k, 3))) + plus; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; e.target.classList.add('in'); io.unobserve(e.target);
    if (!reduce) $$('[data-count]', e.target).concat(e.target.matches('[data-count]') ? [e.target] : []).forEach(count);
  }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal],[data-wipe],.foot__big,.tl li').forEach(el => io.observe(el));

  // the globe line drawings turn with the scroll
  const globes = $$('.ph__globe, .band');
  if (globes.length && !reduce) {
    let tk = false;
    const turn = () => { tk = false; globes.forEach(g => { const r = g.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; g.style.setProperty('--rot', ((innerHeight - r.top) * .06).toFixed(1) + 'deg'); }); };
    addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(turn); } }, { passive: true }); turn();
  }

  // expertises: each service shows its photo; the sub-navigation follows the sections
  $$('.xp').forEach(x => {
    const imgs = $$('.xp__stage img', x), cap = $('.xp__stage figcaption', x), items = $$('.svc li', x);
    const pick = k => {
      items.forEach((li, i) => li.classList.toggle('on', i === k));
      imgs.forEach((im, i) => im.classList.toggle('on', i === k));
      if (cap) cap.textContent = $('b', items[k]).textContent;
    };
    items.forEach((li, i) => { const b = $('button', li); b.addEventListener('mouseenter', () => pick(i)); b.addEventListener('focus', () => pick(i)); b.addEventListener('click', () => pick(i)); });
    if (items.length) pick(0);
  });
  const xnav = $$('.xp-nav a');
  if (xnav.length) {
    const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) xnav.forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
    xnav.forEach(a => { const t = document.querySelector(a.hash); if (t) spy.observe(t); });
  }

  // project gallery: full-screen viewer
  const gal = $('.gal'), lb = $('#lb');
  if (gal && lb) {
    const btns = $$('button', gal), img = $('.lb__stage img', lb), num = $('.lb__n', lb);
    let k = 0, opener = null;
    const show = i => {
      k = (i + btns.length) % btns.length; const s = $('img', btns[k]);
      img.src = s.dataset.full || s.src; img.alt = s.alt; img.width = s.width; img.height = s.height;
      num.textContent = String(k + 1).padStart(2, '0') + ' / ' + String(btns.length).padStart(2, '0');
    };
    btns.forEach((b, i) => b.addEventListener('click', () => { opener = b; show(i); lb.showModal(); window.__lenis && __lenis.stop(); }));
    $('.lb__prev', lb).addEventListener('click', () => show(k - 1));
    $('.lb__next', lb).addEventListener('click', () => show(k + 1));
    $('.lb__close', lb).addEventListener('click', () => lb.close());
    lb.addEventListener('close', () => { window.__lenis && __lenis.start(); opener && opener.focus({ preventScroll: true }); });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(k + 1); if (e.key === 'ArrowLeft') show(k - 1); });
    let tx = null;
    lb.addEventListener('pointerdown', e => { tx = e.clientX; });
    lb.addEventListener('pointerup', e => { if (tx === null) return; const dx = e.clientX - tx; tx = null; if (Math.abs(dx) > 40) show(k + (dx < 0 ? 1 : -1)); });
    lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb__stage')) lb.close(); });
  }

  // quote form: send without leaving the page
  const form = $('#devis-form');
  if (form && window.fetch) form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('.btn', form), err = $('.form__err', form), label = $('span', btn), txt = label.textContent;
    err.hidden = true; btn.classList.add('is-busy'); label.textContent = 'Envoi…';
    try {
      const r = await fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || String(j.success) !== 'true') throw new Error(j.message || r.status);
      $('.form__done', form).hidden = false; form.reset();
    } catch (x) { err.hidden = false; }
    finally { btn.classList.remove('is-busy'); label.textContent = txt; }
  });
})();
