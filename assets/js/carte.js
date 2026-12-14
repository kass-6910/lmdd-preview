/* ===== Page Carte : aperçu photo au survol + navigation catégories ===== */
(function () {
  'use strict';
  const hasGSAP = typeof gsap !== 'undefined';
  const reduced = window.LMDD && window.LMDD.prefersReduced;
  const touch = window.LMDD && window.LMDD.isTouch;

  // Aperçu flottant
  const preview = document.querySelector('.dish-preview');
  if (preview && hasGSAP && !reduced && !touch && window.matchMedia('(min-width: 1024px)').matches) {
    const img = preview.querySelector('img');
    const xTo = gsap.quickTo(preview, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(preview, 'y', { duration: 0.5, ease: 'power3' });
    const rTo = gsap.quickTo(preview, 'rotation', { duration: 0.8, ease: 'power3' });
    let lastX = 0;
    window.addEventListener('pointermove', (e) => {
      xTo(e.clientX + 28); yTo(e.clientY - 180);
      rTo(Math.max(-8, Math.min(8, (e.clientX - lastX) * 0.4)));
      lastX = e.clientX;
    }, { passive: true });
    document.querySelectorAll('.dish[data-photo]').forEach((row) => {
      row.addEventListener('pointerenter', () => {
        img.src = row.dataset.photo;
        gsap.to(preview, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)', overwrite: true });
      });
      row.addEventListener('pointerleave', () => gsap.to(preview, { opacity: 0, scale: 0.8, duration: 0.3, ease: 'power2.in', overwrite: true }));
    });
  }

  // Lien actif dans la nav des catégories + défilement horizontal de la nav
  const nav = document.querySelector('.carte-nav');
  if (nav && hasGSAP && typeof ScrollTrigger !== 'undefined') {
    const links = Array.from(nav.querySelectorAll('a[data-navcat]'));
    const scroller = nav.querySelector('.carte-nav__scroll');
    document.querySelectorAll('[data-cat]').forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec, start: 'top 45%', end: 'bottom 45%',
        onToggle: (s) => {
          if (!s.isActive) return;
          links.forEach((a) => {
            const on = a.dataset.navcat === sec.dataset.cat;
            a.classList.toggle('is-active', on);
            if (on && scroller) scroller.scrollTo({ left: a.offsetLeft - 16, behavior: reduced ? 'auto' : 'smooth' });
          });
        },
      });
    });
  }
})();

/* ===== Filtres rapides (Tout · Sucré · Salé · Boissons) × maison choisie (bulle) ===== */
(function () {
  'use strict';
  const buttons = Array.from(document.querySelectorAll('[data-filter]'));
  if (!buttons.length) return;
  const hasGSAP = typeof gsap !== 'undefined';
  const L = window.LMDD || {};
  let family = 'all';
  const shown = (d) => !d.hidden && !d.classList.contains('is-elsewhere');
  const refresh = (scroll, animate) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === family)));
    document.body.classList.toggle('is-filtered', family !== 'all');
    document.querySelectorAll('.dish').forEach((d) => { d.hidden = family !== 'all' && d.dataset.family !== family; });
    document.querySelectorAll('.dish-group').forEach((g) => { g.hidden = !Array.from(g.querySelectorAll('.dish')).some(shown); });
    document.querySelectorAll('[data-cat]').forEach((sec) => {
      const visible = Array.from(sec.querySelectorAll('.dish')).some(shown);
      sec.hidden = !visible;
      const link = document.querySelector(`[data-navcat="${sec.dataset.cat}"]`);
      if (link) link.hidden = !visible;
    });
    if (hasGSAP && typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    const nav = document.querySelector('.carte-nav');
    const first = document.querySelector('[data-cat]:not([hidden])');
    if (scroll && nav && first && window.scrollY > nav.offsetTop + 10) {
      const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 0;
      const y = first.getBoundingClientRect().top + window.scrollY - nav.offsetHeight - headerH + 1;
      if (L.lenis) L.lenis.scrollTo(y, { duration: 0.9 }); else window.scrollTo({ top: y });
    }
    if (animate && hasGSAP && !L.prefersReduced) gsap.fromTo('.dish:not([hidden]):not(.is-elsewhere)', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.012, ease: 'power2.out', overwrite: true });
  };
  buttons.forEach((b) => b.addEventListener('click', () => { family = b.dataset.filter; refresh(true, true); }));
  // La maison change (bulle) : on recalcule les catégories visibles
  document.addEventListener('lmdd:site', () => refresh(false, false));
  if (document.querySelector('[data-sites]')) refresh(false, false);
})();

/* ===== Bulle d'aide : « Choisissez votre maison » (une fois par visite, si aucune maison n'est choisie) ===== */
(function () {
  'use strict';
  const hint = document.querySelector('[data-site-hint]');
  if (!hint) return;
  const L = window.LMDD || {};
  let dismissed = false;
  try { dismissed = sessionStorage.getItem('lmdd-site-hint') === '1'; } catch (e) { /* ignore */ }
  if (dismissed || (L.getSite && L.getSite())) return;
  const hide = () => { hint.hidden = true; try { sessionStorage.setItem('lmdd-site-hint', '1'); } catch (e) { /* ignore */ } };
  const show = () => {
    if (L.getSite && L.getSite()) return;
    hint.hidden = false;
    if (typeof gsap !== 'undefined' && !L.prefersReduced) gsap.fromTo(hint, { y: -8, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.8)' });
  };
  setTimeout(show, 1600);
  setTimeout(() => { if (!hint.hidden) hide(); }, 11000); // se range toute seule
  const close = hint.querySelector('[data-site-hint-close]');
  if (close) close.addEventListener('click', hide);
  document.addEventListener('lmdd:site', (e) => { if (e.detail && e.detail.site) hide(); });
})();
