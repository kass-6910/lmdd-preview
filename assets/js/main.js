/* =====================================================================
   LA MAISON DES DÉLICES — animations & interactions
   GSAP 3 + ScrollTrigger + Lenis (chargés avant ce fichier, en local).
   Tout est optionnel : chaque module ne s'active que si ses éléments
   existent, et tout se dégrade proprement avec prefers-reduced-motion.
   ===================================================================== */
(function () {
  'use strict';

  const html = document.documentElement;
  html.classList.remove('no-js');
  html.classList.add('js');

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || html.classList.contains('reduced-motion');
  const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  if (prefersReduced) html.classList.add('reduced-motion');

  const hasGSAP = typeof gsap !== 'undefined';
  if (hasGSAP && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const EASE = 'power3.out';
  const EASE_EXPO = 'expo.out';

  /* -------------------------------------------------------------------
     0. Smooth scroll (Lenis)
  ------------------------------------------------------------------- */
  let lenis = null;
  if (!prefersReduced && typeof Lenis !== 'undefined' && hasGSAP) {
    lenis = new Lenis({ lerp: 0.14, wheelMultiplier: 1, smoothWheel: true, touchMultiplier: 1.4 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    // Ancres internes : défilement fluide avec décalage du header
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      lenis.scrollTo(target, { offset: -20, duration: 1.4, easing: (x) => 1 - Math.pow(1 - x, 4) });
      history.replaceState(null, '', id);
    });
  }
  const stopScroll = () => { if (lenis) lenis.stop(); else document.body.style.overflow = 'hidden'; };
  const startScroll = () => { if (lenis) lenis.start(); else document.body.style.overflow = ''; };

  /* -------------------------------------------------------------------
     1. Découpe de texte (mots / caractères) en conservant <em>, <br>…
  ------------------------------------------------------------------- */
  function splitWords(el, mode) {
    if (el.dataset.split === 'done') return $$('.split-word > span', el);
    if (!el.hasAttribute('aria-label')) {
      const clone = el.cloneNode(true);
      $$('.rotate__word:not(:first-child)', clone).forEach((n) => n.remove());
      el.setAttribute('aria-label', clone.textContent.replace(/\s+/g, ' ').trim());
    }
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach((node) => {
      const text = node.nodeValue;
      if (!text.trim()) return;
      const frag = document.createDocumentFragment();
      const parts = text.split(/(\s+)/);
      parts.forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        if (mode === 'chars') {
          Array.from(part).forEach((ch) => {
            const w = document.createElement('span'); w.className = 'split-word'; w.setAttribute('aria-hidden', 'true');
            const inner = document.createElement('span'); inner.textContent = ch;
            w.appendChild(inner); frag.appendChild(w);
          });
          return;
        }
        const w = document.createElement('span'); w.className = 'split-word'; w.setAttribute('aria-hidden', 'true');
        const inner = document.createElement('span'); inner.textContent = part;
        w.appendChild(inner); frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
    el.dataset.split = 'done';
    return $$('.split-word > span', el);
  }

  /* -------------------------------------------------------------------
     2. Morsures & miettes : la grammaire du logo (une gaufre croquée)
     bite(group, on)  : fait grossir (ou rétrécir) les cercles noirs d'un
                        <g data-r> placé dans un <mask> SVG → une morsure.
     crumbs(layer,x,y): petites miettes qui s'échappent d'un point.
  ------------------------------------------------------------------- */
  function bite(group, on, opts) {
    if (!group) return;
    const circles = $$('circle', group);
    const r = parseFloat(group.dataset.r || 9);
    if (!hasGSAP || prefersReduced) { circles.forEach((c) => c.setAttribute('r', on ? r : 0)); return; }
    gsap.to(circles, Object.assign({ attr: { r: on ? r : 0 }, duration: on ? 0.5 : 0.35, ease: on ? 'back.out(2.2)' : 'power2.in', stagger: on ? 0.05 : 0.02, overwrite: true }, opts || {}));
  }
  function crumbs(layer, x, y, opts) {
    if (!hasGSAP || prefersReduced || !layer) return;
    const o = Object.assign({ count: 8, colors: ['#DEC9A7', '#CB8047', '#92621D'], spread: 90, size: [4, 9] }, opts || {});
    for (let i = 0; i < o.count; i++) {
      const c = document.createElement('i');
      c.className = 'crumb';
      const s = o.size[0] + Math.random() * (o.size[1] - o.size[0]);
      c.style.cssText = `width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;left:${x}px;top:${y}px;background:${o.colors[i % o.colors.length]}`;
      layer.appendChild(c);
      const ang = Math.random() * Math.PI * 2;
      const dist = o.spread * (0.4 + Math.random() * 0.6);
      gsap.timeline({ onComplete: () => c.remove() })
        .to(c, { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist * 0.6 - 20, rotation: Math.random() * 360, duration: 0.45, ease: 'power2.out' })
        .to(c, { y: '+=' + (70 + Math.random() * 90), opacity: 0, duration: 0.65, ease: 'power1.in' }, '-=0.05');
    }
  }
  // Coordonnées (en px, dans `layer`) d'un groupe de morsure défini en % du viewBox de `svg`
  function bitePoint(group, svg, layer) {
    const sr = svg.getBoundingClientRect(); const lr = layer.getBoundingClientRect();
    return { x: (parseFloat(group.dataset.cx) / 100) * sr.width + sr.left - lr.left, y: (parseFloat(group.dataset.cy) / 100) * sr.height + sr.top - lr.top };
  }

  /* -------------------------------------------------------------------
     2 bis. Préloader : le cookie LMDD se fait croquer à 33, 66 et 100 %
  ------------------------------------------------------------------- */
  const preloader = $('.preloader');
  const heroIntro = [];
  let introDone = false;
  function runIntro() {
    if (introDone) return;
    introDone = true;
    heroIntro.forEach((fn) => fn());
    heroIntro.length = 0;
    document.dispatchEvent(new CustomEvent('lmdd:ready'));
  }

  // Préloader seulement à la première page vue de la visite (voir le script en tête de page)
  const skipPreloader = document.documentElement.classList.contains('no-preloader');
  if (preloader && hasGSAP && !prefersReduced && !skipPreloader) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    stopScroll();
    const count = $('.preloader__count', preloader);
    const cookieEl = $('.preloader__cookie', preloader);
    const tag = $('.preloader__tag', preloader);
    const layer = $('.preloader__crumbs', preloader);
    const pbites = $$('.pbite', preloader);
    const steps = [33, 66, 100];
    const state = { n: 0 };
    let bitten = 0;
    const biteAt = (k) => {
      bite(pbites[k], true);
      gsap.fromTo(cookieEl, { rotation: 0 }, { rotation: k % 2 ? -6 : 6, duration: 0.11, yoyo: true, repeat: 1, ease: 'power1.inOut' });
      const pt = bitePoint(pbites[k], cookieEl, layer);
      crumbs(layer, pt.x, pt.y, { colors: ['#F3F1E5', '#DEC9A7', '#CB8047'], count: 9 });
    };
    gsap.timeline({ defaults: { ease: EASE } })
      .fromTo(cookieEl, { scale: 0, rotation: -40 }, { scale: 1, rotation: 0, duration: 0.8, ease: 'back.out(1.5)' }, 0)
      .fromTo(tag, { autoAlpha: 0, y: 10 }, { autoAlpha: 0.85, y: 0, duration: 0.6 }, 0.3)
      .fromTo(count, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.3);
    // Scripts arrivés tard (réseau lent) : version express, on ne fait pas attendre le visiteur
    const late = performance.now() > 1800;
    const counter = gsap.to(state, {
      n: 100, duration: late ? 0.5 : 1.15, delay: late ? 0 : 0.15, ease: 'power1.inOut',
      onUpdate: () => {
        const v = Math.round(state.n);
        if (count) count.textContent = v;
        while (bitten < steps.length && v >= steps[bitten]) { biteAt(bitten); bitten++; }
      },
    });
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      counter.progress(1);
      gsap.timeline({ onComplete: () => { preloader.remove(); startScroll(); ScrollTrigger.refresh(); } })
        .to([count, tag], { autoAlpha: 0, y: -12, duration: 0.3, ease: 'power2.in' }, 0.12)
        .to(cookieEl, { scale: 0.55, rotation: 25, autoAlpha: 0, duration: 0.4, ease: 'back.in(1.7)' }, 0.12)
        .fromTo(preloader, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.75, ease: 'expo.inOut' }, 0.28)
        .add(runIntro, 0.48);
    };
    // On attend les polices et la photo du hero (pas toutes les images), avec un plafond
    const heroImg = $('.hero__main img');
    const heroReady = !heroImg || heroImg.complete ? Promise.resolve() : new Promise((r) => { heroImg.addEventListener('load', r, { once: true }); heroImg.addEventListener('error', r, { once: true }); });
    const ready = Promise.race([
      Promise.all([document.fonts ? document.fonts.ready : Promise.resolve(), heroReady]),
      new Promise((r) => setTimeout(r, late ? 0 : 1400)),
    ]);
    Promise.all([ready, new Promise((r) => counter.eventCallback('onComplete', r))]).then(() => setTimeout(finish, 120));
    // Plafond compté depuis l'arrivée sur la page : jamais plus de ~2,6 s d'attente
    setTimeout(finish, Math.max(400, 2600 - performance.now()));
  } else {
    if (preloader) preloader.remove();
    // Pas de préloader : on lance l'intro dès que les polices sont prêtes (ou après 0,6 s), sans attendre toutes les images
    if (document.fonts && !prefersReduced) Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 600))]).then(runIntro);
    else runIntro();
  }

  /* -------------------------------------------------------------------
     3. Header : état scrollé (toujours visible), thème par section
  ------------------------------------------------------------------- */
  const header = $('.header');
  if (header) {
    let ticking = false;
    const onScroll = () => {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 40);
      // Bande statique (demande client) : le header ne se cache plus au défilement
      ticking = false;
      syncTheme();
    };
    window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
    // Thème initial sans attendre ScrollTrigger (évite le flash de couleur du header)
    const themed = $$('[data-theme]');
    const syncTheme = () => {
      if (document.body.classList.contains('menu-open')) return;
      const probe = header.offsetHeight / 2;
      const sec = themed.find((s) => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom >= probe; });
      header.classList.toggle('is-dark', !!sec && sec.dataset.theme === 'dark');
    };
    syncTheme();
    onScroll();
    if (hasGSAP) {
      // lien actif
      $$('.header__nav a[href^="#"]').forEach((a) => {
        const sec = document.querySelector(a.getAttribute('href'));
        if (!sec) return;
        ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-active', s.isActive) });
      });
    }
  }

  /* -------------------------------------------------------------------
     4. Menu mobile
  ------------------------------------------------------------------- */
  const burger = $('.burger');
  const overlay = $('.menu-overlay');
  const setInert = (on) => $$('main, footer').forEach((el) => { el.inert = on; });
  function closeMenu() {
    if (!overlay || !overlay.classList.contains('is-open')) return;
    overlay.classList.remove('is-open');
    burger && burger.setAttribute('aria-expanded', 'false');
    burger && burger.setAttribute('aria-label', 'Ouvrir le menu');
    document.body.classList.remove('menu-open');
    setInert(false);
    if (overlay.contains(document.activeElement) && burger) burger.focus({ preventScroll: true });
    startScroll();
  }
  function openMenu() {
    overlay.classList.add('is-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Fermer le menu');
    document.body.classList.add('menu-open');
    header && header.classList.remove('is-hidden');
    setInert(true);
    stopScroll();
    setTimeout(() => { const first = $('a', overlay); if (first) first.focus({ preventScroll: true }); }, 450);
  }
  if (burger && overlay) {
    burger.addEventListener('click', () => (overlay.classList.contains('is-open') ? closeMenu() : openMenu()));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
    $$('a', overlay).forEach((a) => a.addEventListener('click', () => setTimeout(closeMenu, 50)));
  }

  /* -------------------------------------------------------------------
     5. Révélations au scroll  (data-reveal="up|fade|words|chars|clip|scale")
  ------------------------------------------------------------------- */
  if (hasGSAP && !prefersReduced) {
    $$('[data-reveal]').forEach((el) => {
      const type = el.dataset.reveal || 'up';
      const delay = parseFloat(el.dataset.delay || 0);
      const stagger = parseFloat(el.dataset.stagger || (type === 'chars' ? 0.025 : 0.045));
      const inHero = !!el.closest('[data-intro]');
      let tween;
      const common = { paused: true, delay };
      if (type === 'words' || type === 'chars') {
        const spans = splitWords(el, type);
        gsap.set(el, { opacity: 1 });
        tween = gsap.fromTo(spans, { yPercent: 115, rotate: 2 }, { yPercent: 0, rotate: 0, duration: 1.1, ease: EASE_EXPO, stagger: { each: stagger, from: 'start' }, ...common });
      } else if (type === 'fade') {
        tween = gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power2.out', ...common });
      } else if (type === 'clip') {
        const img = el.querySelector('img');
        gsap.set(el, { opacity: 1 });
        tween = gsap.timeline(common)
          .fromTo(el, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.3, ease: EASE_EXPO })
          .fromTo(img || el, { scale: 1.25 }, { scale: 1, duration: 1.6, ease: EASE_EXPO }, 0);
      } else if (type === 'draw' || type === 'draw-center') {
        gsap.set(el, { opacity: 1 });
        const from = type === 'draw' ? 'inset(0% 100% 0% 0%)' : 'inset(0% 50% 0% 50%)';
        tween = gsap.fromTo(el, { clipPath: from }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'power2.inOut', ...common });
      } else if (type === 'scale') {
        tween = gsap.fromTo(el, { opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1, duration: 1.1, ease: 'back.out(1.4)', ...common });
      } else if (type === 'stagger') {
        const kids = Array.from(el.children);
        gsap.set(el, { opacity: 1 });
        tween = gsap.fromTo(kids, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, ease: EASE, stagger: 0.09, ...common });
      } else {
        tween = gsap.fromTo(el, { opacity: 0, y: 48 }, { opacity: 1, y: 0, duration: 1.1, ease: EASE, ...common });
      }
      if (inHero) { heroIntro.push(() => tween.play()); return; }
      ScrollTrigger.create({ trigger: el, start: el.dataset.start || 'top 88%', once: true, onEnter: () => tween.play() });
    });
  } else {
    $$('[data-reveal]').forEach((el) => (el.style.opacity = 1));
  }

  /* -------------------------------------------------------------------
     6. Parallax images  (data-parallax="0.18")
  ------------------------------------------------------------------- */
  if (hasGSAP && !prefersReduced) {
    $$('[data-parallax]').forEach((wrap) => {
      const amt = parseFloat(wrap.dataset.parallax || 0.15) * 100;
      const img = wrap.querySelector('img') || wrap;
      gsap.fromTo(img, { yPercent: -amt / 2 }, { yPercent: amt / 2, ease: 'none', scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    });
    $$('[data-float]').forEach((el, i) => {
      const amp = parseFloat(el.dataset.float || 14);
      gsap.to(el, { y: amp, rotate: (i % 2 ? -1 : 1) * 4, duration: 2.6 + (i % 3) * 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    });
    $$('[data-speed]').forEach((el) => {
      const sp = parseFloat(el.dataset.speed || 1);
      gsap.to(el, { y: () => (1 - sp) * ScrollTrigger.maxScroll(window) * 0.08 * -1, ease: 'none', scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
    });
  }

  /* -------------------------------------------------------------------
     7. Marquee : duplication du contenu + inclinaison selon la vitesse
  ------------------------------------------------------------------- */
  $$('.marquee').forEach((m) => {
    const track = $('.marquee__track', m);
    if (!track) return;
    const group = $('.marquee__group', track);
    if (!group) return;
    // Remplir au moins 2× la largeur de l'écran puis dupliquer pour la boucle -50 %
    const fill = () => {
      $$('.marquee__group', track).slice(1).forEach((g) => g.remove());
      const need = Math.ceil((window.innerWidth * 1.2) / Math.max(group.offsetWidth, 1));
      for (let i = 0; i < need - 1; i++) track.appendChild(group.cloneNode(true));
      const half = track.innerHTML;
      track.innerHTML = half + half;
      $$('.marquee__group', track).forEach((g, i) => {
        if (!i) return;
        g.setAttribute('aria-hidden', 'true');
        $$('[tabindex], a, button', g).forEach((n) => n.setAttribute('tabindex', '-1'));
      });
      document.dispatchEvent(new CustomEvent('lmdd:marquee', { detail: { marquee: m } }));
    };
    fill();
    if (m.dataset.marqueeSpeed) m.style.setProperty('--marquee-speed', m.dataset.marqueeSpeed + 's');
    let rw; window.addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(fill, 250); });
    // Bandeau hors écran : on met l'animation en pause (économise le processeur)
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => es.forEach((e) => m.classList.toggle('is-off', !e.isIntersecting)), { rootMargin: '150px 0px' }).observe(m);
    }
    // Inclinaison au défilement : seulement pour les bandeaux de texte (pas les rangées de photos, trop lourdes)
    if (hasGSAP && !prefersReduced && lenis && !m.querySelector('img')) {
      const skew = gsap.quickTo(m, 'skewX', { duration: 0.5, ease: 'power3' });
      lenis.on('scroll', ({ velocity }) => skew(clamp(-velocity * 0.12, -9, 9)));
    }
  });

  /* -------------------------------------------------------------------
     8. Mot tournant (data-rotate)
  ------------------------------------------------------------------- */
  $$('[data-rotate]').forEach((box) => {
    const words = $$('.rotate__word', box);
    if (words.length < 2) return;
    let i = 0;
    const show = (idx) => words.forEach((w, k) => w.classList.toggle('is-active', k === idx));
    show(0);
    if (!hasGSAP || prefersReduced) { setInterval(() => { i = (i + 1) % words.length; show(i); }, 2200); return; }
    const period = parseFloat(box.dataset.rotate) || 2.4;
    gsap.set(words, { yPercent: 110, opacity: 0 });
    gsap.set(words[0], { yPercent: 0, opacity: 1 });
    const step = () => {
      const cur = words[i]; i = (i + 1) % words.length; const next = words[i];
      gsap.to(cur, { yPercent: -110, opacity: 0, duration: 0.7, ease: 'power3.in' });
      gsap.fromTo(next, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, ease: 'back.out(1.4)', delay: 0.35 });
      show(i);
    };
    gsap.delayedCall(period, function loop() { step(); gsap.delayedCall(period, loop); });
  });

  /* -------------------------------------------------------------------
     9. Compteurs (data-count="4.8" data-decimals="1" data-suffix="/5")
  ------------------------------------------------------------------- */
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || 0, 10);
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    const fmt = (v) => prefix + v.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suffix;
    if (!hasGSAP || prefersReduced) { el.textContent = fmt(end); return; }
    const o = { v: 0 };
    el.textContent = fmt(0);
    ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', onUpdate: () => (el.textContent = fmt(o.v)) }) });
  });

  /* -------------------------------------------------------------------
     10. Boutons magnétiques
  ------------------------------------------------------------------- */
  if (hasGSAP && !isTouch && !prefersReduced) {
    $$('.magnetic').forEach((el) => {
      const strength = parseFloat(el.dataset.magnetic || 0.35);
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * strength);
        yTo((e.clientY - (r.top + r.height / 2)) * strength);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* -------------------------------------------------------------------
     11. Curseur « croquer » sur les zones data-cursor
  ------------------------------------------------------------------- */
  if (hasGSAP && !isTouch && !prefersReduced) {
    const cur = $('.cursor-bite');
    if (cur) {
      const label = $('span', cur);
      const xTo = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
      const yTo = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
      window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
      $$('[data-cursor]').forEach((zone) => {
        zone.addEventListener('pointerenter', () => { if (label) label.textContent = zone.dataset.cursor || 'Voir'; gsap.to(cur, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(1.6)' }); });
        zone.addEventListener('pointerleave', () => gsap.to(cur, { scale: 0, opacity: 0, duration: 0.3, ease: 'power2.in' }));
        zone.addEventListener('pointerdown', () => gsap.fromTo($('svg', cur), { scale: 1 }, { scale: 0.72, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.inOut', overwrite: true }));
      });
    }
  }

  /* -------------------------------------------------------------------
     12. Défilement horizontal épinglé  (data-hscroll)
  ------------------------------------------------------------------- */
  if (hasGSAP && !prefersReduced) {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      $$('[data-hscroll]').forEach((sec) => {
        const track = $('.hscroll__track', sec);
        if (!track) return;
        const getX = () => -(track.scrollWidth - window.innerWidth + 0);
        const tween = gsap.to(track, { x: getX, ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: () => '+=' + (track.scrollWidth - window.innerWidth + window.innerHeight * 0.4), pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 } });
        const prog = $('.hscroll__progress span', sec);
        if (prog) ScrollTrigger.create({ trigger: sec, start: 'top top', end: () => '+=' + (track.scrollWidth - window.innerWidth + window.innerHeight * 0.4), onUpdate: (s) => (prog.style.transform = `scaleX(${s.progress})`) });
        // parallax interne des images pendant le défilement horizontal
        $$('.hscroll__card img', track).forEach((img) => {
          gsap.fromTo(img, { xPercent: -8 }, { xPercent: 8, ease: 'none', scrollTrigger: { trigger: img.closest('.hscroll__card'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
        });
      });
    });
  }

  /* -------------------------------------------------------------------
     13. Masque « morsure » : révèle une image au scroll (data-bite-reveal)
  ------------------------------------------------------------------- */
  if (hasGSAP && !prefersReduced) {
    $$('[data-bite-reveal]').forEach((el) => {
      gsap.fromTo(el, { '--bite': '18%' }, { '--bite': '175%', ease: 'none', scrollTrigger: { trigger: el, start: 'top 85%', end: 'center 35%', scrub: 0.5 } });
    });
  }

  /* -------------------------------------------------------------------
     14. Fond de page qui change au scroll (data-bg="#hex")
  ------------------------------------------------------------------- */
  if (hasGSAP && !prefersReduced) {
    const sections = $$('[data-bg]');
    if (sections.length) {
      const base = getComputedStyle(document.body).backgroundColor;
      sections.forEach((sec) => {
        const color = sec.dataset.bg;
        ScrollTrigger.create({
          trigger: sec, start: 'top 55%', end: 'bottom 55%',
          onEnter: () => gsap.to('body', { backgroundColor: color, duration: 0.9, overwrite: 'auto' }),
          onEnterBack: () => gsap.to('body', { backgroundColor: color, duration: 0.9, overwrite: 'auto' }),
          onLeaveBack: () => { const prev = sec.previousElementSibling && sec.previousElementSibling.closest('[data-bg]'); gsap.to('body', { backgroundColor: prev ? prev.dataset.bg : base, duration: 0.9, overwrite: 'auto' }); },
        });
      });
    }
  }

  /* -------------------------------------------------------------------
     15. Cartes inclinées au survol (data-tilt)
  ------------------------------------------------------------------- */
  if (hasGSAP && !isTouch && !prefersReduced) {
    $$('[data-tilt]').forEach((card) => {
      const max = parseFloat(card.dataset.tilt || 6);
      const rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
      gsap.set(card, { transformPerspective: 900, transformStyle: 'preserve-3d' });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        rx(-py * max * 2); ry(px * max * 2);
      });
      card.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }

  /* -------------------------------------------------------------------
     16. Accordéon / onglets génériques (data-tabs)
  ------------------------------------------------------------------- */
  $$('[data-tabs]').forEach((root) => {
    const tabs = $$('[role="tab"]', root);
    const panels = $$('[role="tabpanel"]', root);
    const activate = (tab) => {
      tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
      panels.forEach((p) => { const on = p.id === tab.getAttribute('aria-controls'); p.hidden = !on; if (on && hasGSAP && !prefersReduced) gsap.fromTo(p.children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, ease: EASE, overwrite: true }); });
      if (hasGSAP) ScrollTrigger.refresh();
    };
    tabs.forEach((t) => {
      t.addEventListener('click', () => activate(t));
      t.addEventListener('keydown', (e) => {
        const i = tabs.indexOf(t);
        if (e.key === 'ArrowRight') { tabs[(i + 1) % tabs.length].focus(); activate(tabs[(i + 1) % tabs.length]); }
        if (e.key === 'ArrowLeft') { tabs[(i - 1 + tabs.length) % tabs.length].focus(); activate(tabs[(i - 1 + tabs.length) % tabs.length]); }
      });
    });
  });

  /* -------------------------------------------------------------------
     16 bis. Cookie de progression : il se fait croquer à mesure qu'on lit ;
     un clic ramène en haut (et les morsures se referment en remontant)
  ------------------------------------------------------------------- */
  const cookieBtn = $('.cookie-progress');
  if (cookieBtn) {
    const cbites = $$('.cbite', cookieBtn);
    const thresholds = [0.1, 0.3, 0.5, 0.7, 0.9];
    let eaten = 0;
    const setEaten = (p) => {
      const n = thresholds.filter((v) => p >= v).length;
      if (n === eaten) return;
      cbites.forEach((b, i) => { const on = i < n; if ((i < eaten) !== on) bite(b, on, { duration: on ? 0.4 : 0.3 }); });
      eaten = n;
    };
    if (hasGSAP) ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => setEaten(s.progress) });
    cookieBtn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (lenis) lenis.scrollTo(0, { duration: 1.6, easing: (x) => 1 - Math.pow(1 - x, 4) });
      else window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    });
  }

  /* -------------------------------------------------------------------
     16 ter. Pied de page : « À croquer » se dessine, puis se fait croquer
  ------------------------------------------------------------------- */
  const finale = $('.footer__finale');
  if (finale && hasGSAP && !prefersReduced) {
    const ftext = $('.footer__finale-text', finale);
    gsap.set(ftext, { clipPath: 'inset(-10% 100% -10% 0%)' });
    ScrollTrigger.create({
      trigger: finale, start: 'top 88%', once: true,
      onEnter: () => gsap.timeline()
        .to(ftext, { clipPath: 'inset(-10% -5% -10% 0%)', duration: 1.4, ease: 'expo.inOut' })
        .add(() => {
          // quelques miettes s'échappent de la fin du mot (le r n'est plus « mordu » : l'effet passait pour un bug)
          const fr = finale.getBoundingClientRect(); const tr = ftext.getBoundingClientRect();
          crumbs(finale, tr.right - fr.left - tr.height * 0.1, tr.top - fr.top + tr.height * 0.45, { colors: ['#92621D', '#CB8047', '#DEC9A7'], count: 10, spread: 110 });
        }, '-=0.2'),
    });
  }


  /* -------------------------------------------------------------------
     12 bis. Carrousel horizontal (data-carousel) : défilement natif
     (tactile, molette horizontale, glisser à la souris) + flèches + jauge.
     Remplace l'ancienne section épinglée, jugée trop longue à parcourir.
  ------------------------------------------------------------------- */
  $$('[data-carousel]').forEach((root) => {
    const track = $('[data-carousel-track]', root);
    if (!track) return;
    const prev = $('[data-carousel-prev]', root);
    const next = $('[data-carousel-next]', root);
    const prog = $('[data-carousel-progress] span', root);
    const behavior = prefersReduced ? 'auto' : 'smooth';
    const step = () => {
      const card = track.firstElementChild;
      const cs = getComputedStyle(track);
      const gap = parseFloat(cs.columnGap) || parseFloat(cs.gap) || 0;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const p = max > 0 ? track.scrollLeft / max : 1;
      if (prog) prog.style.transform = `scaleX(${Math.max(p, 0.06).toFixed(4)})`;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max - 2;
    };
    const go = (dir) => track.scrollBy({ left: dir * step() * (window.innerWidth >= 1280 ? 2 : 1), behavior });
    if (prev) prev.addEventListener('click', () => go(-1));
    if (next) next.addEventListener('click', () => go(1));
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('load', update);
    update();
    // Défilement automatique (data-carousel-auto="4500" : délai en ms) : une carte à la fois,
    // retour au début après la dernière. En pause au survol et au clavier (ordinateur), après
    // toute interaction (flèches, glisser, molette, toucher), hors écran ou onglet caché.
    // Jamais si le visiteur préfère réduire les animations.
    const autoDelay = parseInt(root.dataset.carouselAuto, 10);
    if (autoDelay > 0 && !prefersReduced) {
      let hover = false; let visible = false; let resumeAt = 0;
      const pause = () => { resumeAt = Date.now() + autoDelay * 2; };
      const tick = () => {
        if (hover || document.hidden || !visible || Date.now() < resumeAt) return;
        const max = track.scrollWidth - track.clientWidth;
        if (track.scrollLeft >= max - 2) track.scrollTo({ left: 0, behavior }); else track.scrollBy({ left: step(), behavior });
      };
      if (!isTouch) {
        root.addEventListener('pointerenter', () => { hover = true; });
        root.addEventListener('pointerleave', () => { hover = false; });
        root.addEventListener('focusin', () => { hover = true; });
        root.addEventListener('focusout', () => { hover = false; });
      }
      ['pointerdown', 'touchstart', 'wheel'].forEach((ev) => track.addEventListener(ev, pause, { passive: true }));
      if (prev) prev.addEventListener('click', pause);
      if (next) next.addEventListener('click', pause);
      if ('IntersectionObserver' in window) new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }, { threshold: 0.3 }).observe(track);
      else visible = true;
      setInterval(tick, autoDelay);
    }
    // Glisser à la souris (ordinateur) ; un clic sans mouvement reste un clic
    if (!isTouch) {
      let down = false; let moved = false; let startX = 0; let startLeft = 0;
      track.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft; });
      window.addEventListener('pointermove', (e) => {
        if (!down) return;
        const dx = e.clientX - startX;
        if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add('is-grabbing'); }
        if (moved) track.scrollLeft = startLeft - dx;
      });
      const release = () => { if (!down) return; down = false; track.classList.remove('is-grabbing'); };
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
      track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
      track.addEventListener('dragstart', (e) => e.preventDefault());
    }
  });

  /* -------------------------------------------------------------------
     16 quater. Les deux maisons (config : sites.js)
     - [data-sitepicker] > [data-site="lyon|villeurbanne"] : la bulle « votre maison »
     - [data-sites="lyon villeurbanne"] : élément servi dans une seule maison
     - data-price-lyon="9,50 €" sur un .dish : prix propre à une maison
     - [data-site-link="uber|deliveroo|tel|instagram|maps|page"] : lien par maison (page = sa fiche)
     - [data-order] : bouton « Commander en ligne » (sites.js → order) ; sans lien, un clic affiche « Manageo pas encore connecté »
     - [data-site-text="label|kicker|name|address|addressShort|telDisplay"]
     - [data-site-only] / [data-site-none] : visible avec / sans maison choisie
     - [data-open-status] (maison choisie) ou [data-open-status="lyon"] :
       « Ouvert · ferme à 00h » / « Fermé · ouvre à 15h30 », mis à jour chaque minute
  ------------------------------------------------------------------- */
  const SITES = window.LMDD_SITES || {};
  const SITE_KEY = 'lmdd-site';
  const siteState = { current: '' };
  try { siteState.current = localStorage.getItem(SITE_KEY) || ''; } catch (e) { /* stockage indisponible */ }
  const siteParam = new URLSearchParams(location.search).get('site');
  if (siteParam && SITES[siteParam]) siteState.current = siteParam;
  if (!SITES[siteState.current]) siteState.current = '';

  const toMin = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + (m || 0); };
  const fmtH = (hm) => { const [h, m] = hm.split(':'); return m === '00' ? `${h}h` : `${h}h${m}`; };
  function openStatus(cfg, now) {
    if (!cfg || !cfg.hours) return null;
    const d = now.getDay();
    const t = now.getHours() * 60 + now.getMinutes();
    const today = cfg.hours[d];
    const yest = cfg.hours[(d + 6) % 7];
    // Encore ouvert depuis la veille (fermeture après minuit)
    if (yest && toMin(yest[1]) <= toMin(yest[0]) && t < toMin(yest[1])) return { open: true, text: `Ouvert · ferme à ${fmtH(yest[1])}` };
    if (today) {
      const o = toMin(today[0]); const c = toMin(today[1]); const late = c <= o;
      if (t >= o && (late || t < c)) return { open: true, text: `Ouvert · ferme à ${fmtH(today[1])}` };
      if (t < o) return { open: false, text: `Fermé · ouvre à ${fmtH(today[0])}` };
    }
    for (let i = 1; i <= 7; i++) {
      const nx = cfg.hours[(d + i) % 7];
      if (nx) return { open: false, text: `Fermé · ouvre ${i === 1 ? 'demain' : 'bientôt'} à ${fmtH(nx[0])}` };
    }
    return { open: false, text: 'Fermé' };
  }
  function renderStatus() {
    const now = new Date();
    $$('[data-open-status]').forEach((el) => {
      const st = openStatus(SITES[el.dataset.openStatus || siteState.current], now);
      if (!st) return;
      el.textContent = st.text;
      el.classList.toggle('is-open', st.open);
      el.classList.toggle('is-closed', !st.open);
    });
  }
  function applySite(id, persist) {
    const cfg = SITES[id] || null;
    siteState.current = cfg ? id : '';
    if (persist) { try { if (cfg) localStorage.setItem(SITE_KEY, id); else localStorage.removeItem(SITE_KEY); } catch (e) { /* ignore */ } }
    html.dataset.site = siteState.current || 'all';
    $$('[data-sitepicker] [data-site]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.site === siteState.current)));
    $$('[data-sites]').forEach((el) => el.classList.toggle('is-elsewhere', !!cfg && !el.dataset.sites.split(/\s+/).includes(siteState.current)));
    const priceKey = 'price' + siteState.current.charAt(0).toUpperCase() + siteState.current.slice(1);
    $$('.dish .price').forEach((p) => {
      if (p.dataset.default === undefined) p.dataset.default = p.innerHTML;
      const dish = p.closest('.dish');
      const over = cfg && dish ? dish.dataset[priceKey] : '';
      p.innerHTML = over || p.dataset.default;
    });
    $$('[data-site-link]').forEach((a) => {
      if (a.dataset.default === undefined) a.dataset.default = a.getAttribute('href') || '';
      const v = cfg ? cfg[a.dataset.siteLink] : '';
      a.setAttribute('href', v || a.dataset.default);
    });
    // Commande en ligne (Manageo) : lien de la maison choisie, sinon le premier renseigné dans sites.js.
    // Sans aucun lien, le bouton reste visible et un clic affiche « Manageo pas encore connecté ».
    const orderUrl = (cfg && cfg.order) || (Object.values(SITES).find((c) => c.order) || {}).order || '';
    $$('[data-order]').forEach((a) => {
      a.hidden = false;
      if (a.dataset.target === undefined) a.dataset.target = a.getAttribute('target') || '';
      if (orderUrl) {
        a.setAttribute('href', orderUrl); a.removeAttribute('data-order-pending');
        if (a.dataset.target) a.setAttribute('target', a.dataset.target);
      } else {
        a.setAttribute('href', '#'); a.setAttribute('data-order-pending', ''); a.removeAttribute('target');
      }
    });
    $$('[data-site-text]').forEach((el) => {
      if (el.dataset.default === undefined) el.dataset.default = el.textContent;
      const v = cfg ? cfg[el.dataset.siteText] : '';
      el.textContent = v || el.dataset.default;
    });
    $$('[data-site-only]').forEach((el) => { el.hidden = !cfg; });
    $$('[data-site-none]').forEach((el) => { el.hidden = !!cfg; });
    $$('[data-place]').forEach((p) => p.classList.toggle('is-mine', !!cfg && p.dataset.place === siteState.current));
    renderStatus();
    document.dispatchEvent(new CustomEvent('lmdd:site', { detail: { site: siteState.current, cfg } }));
    if (persist && hasGSAP && typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  }
  // Bouton « Commander en ligne » sans lien : message en grand, en attendant le branchement Manageo
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-order-pending]');
    if (!a) return;
    e.preventDefault();
    let dlg = document.querySelector('.notice');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'notice';
      dlg.setAttribute('aria-label', 'Commande en ligne');
      dlg.innerHTML = '<p class="notice__title">Manageo<br>pas encore connecté</p>'
        + '<p class="notice__text">La commande en ligne arrive bientôt. En attendant : Uber Eats, Deliveroo, ou un coup de fil.</p>'
        + '<button type="button" class="btn btn--sm btn--ink notice__close"><span>Fermer</span></button>';
      document.body.appendChild(dlg);
      dlg.querySelector('.notice__close').addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', (ev) => { if (ev.target === dlg) dlg.close(); });
    }
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
  });
  $$('[data-sitepicker]').forEach((picker) => {
    picker.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-site]');
      if (!btn || !picker.contains(btn)) return;
      // Re-cliquer la maison déjà choisie revient à « toute la carte »
      applySite(btn.dataset.site === siteState.current ? '' : btn.dataset.site, true);
      if (hasGSAP && !prefersReduced) gsap.fromTo(picker, { scale: 0.95 }, { scale: 1, duration: 0.55, ease: 'back.out(2.5)', overwrite: true });
    });
  });
  // Un lien partagé avec ?site=lyon mémorise la maison comme un clic sur la bulle
  applySite(siteState.current, !!(siteParam && SITES[siteParam]));
  setInterval(renderStatus, 60000);

  /* -------------------------------------------------------------------
     17. Divers : année, rafraîchissement ScrollTrigger après chargement
  ------------------------------------------------------------------- */
  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
  if (hasGSAP) {
    // Recalcul dans l'ordre de la page (haut → bas) : les déclencheurs situés sous la section
    // épinglée tiennent ainsi compte de l'espace qu'elle ajoute.
    const refresh = () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); };
    ScrollTrigger.addEventListener('refreshInit', () => ScrollTrigger.sort());
    window.addEventListener('load', refresh);
    if (document.fonts) document.fonts.ready.then(refresh);
    $$('img').forEach((img) => { if (!img.complete) img.addEventListener('load', refresh, { once: true }); });
  }

  // API minimale exposée pour les scripts de page (configurateur, carte…)
  window.LMDD = { lenis, splitWords, prefersReduced, isTouch, stopScroll, startScroll, bite, crumbs, bitePoint, sites: SITES, getSite: () => siteState.current, setSite: (id) => applySite(id, true), openStatus };
})();
