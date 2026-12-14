/* ===== Accueil : notre histoire, barre de commande, visionneuse, candidature ===== */
(function () {
  'use strict';
  const hasGSAP = typeof gsap !== 'undefined';
  const reduced = window.LMDD && window.LMDD.prefersReduced;

  const L = window.LMDD || {};

  /* ---------------------------------------------------------------
     Notre histoire : la gaufre se fait croquer à chaque chapitre
     (desktop : chapitres qui défilent à côté de la photo épinglée ;
      mobile : trois morsures pendant que la photo traverse l'écran)
  --------------------------------------------------------------- */
  const story = document.querySelector('[data-story]');
  if (story) {
    const groups = Array.from(story.querySelectorAll('#storyMask .bite'));
    const chapters = Array.from(story.querySelectorAll('.story__chapter'));
    const counter = story.querySelector('[data-story-count]');
    const layer = story.querySelector('.story__crumbs');
    const svg = story.querySelector('.story__svg');
    const baseBg = getComputedStyle(story).backgroundColor;
    let current = 0;
    const setBites = (n, withCrumbs) => {
      if (n === current) return;
      groups.forEach((g, i) => {
        const on = i < n; const was = i < current;
        if (on === was) return;
        if (L.bite) L.bite(g, on);
        if (on && withCrumbs && L.crumbs && L.bitePoint) { const pt = L.bitePoint(g, svg, layer); L.crumbs(layer, pt.x, pt.y, { count: 10, spread: 120 }); }
        if (on && hasGSAP && !reduced) gsap.fromTo(svg, { rotation: 0 }, { rotation: i % 2 ? -3 : 3, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.inOut', transformOrigin: '50% 50%' });
      });
      current = n;
      if (counter) counter.textContent = n;
    };
    const paint = (color) => { if (hasGSAP && !reduced) gsap.to(story, { backgroundColor: color || baseBg, duration: 0.9, ease: 'power2.out', overwrite: 'auto' }); };
    if (!hasGSAP || reduced || typeof ScrollTrigger === 'undefined') {
      setBites(3, false);
    } else {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        chapters.forEach((ch, i) => {
          ScrollTrigger.create({
            trigger: ch, start: 'top 62%', end: 'bottom 62%',
            onEnter: () => { setBites(i + 1, true); paint(ch.dataset.bg); },
            onEnterBack: () => { setBites(i + 1, false); paint(ch.dataset.bg); },
            onLeaveBack: () => { if (i === 0) { setBites(0, false); paint(null); } },
          });
        });
        return () => { setBites(0, false); gsap.set(story, { clearProps: 'backgroundColor' }); };
      });
      mm.add('(max-width: 1023px)', () => {
        [72, 50, 28].forEach((pos, i) => {
          ScrollTrigger.create({ trigger: svg, start: `top ${pos}%`, onEnter: () => setBites(i + 1, true), onLeaveBack: () => setBites(i, false) });
        });
        return () => setBites(0, false);
      });
    }
  }

  /* ---------------------------------------------------------------
     Étoiles croquées : 4,8 / 5 → quatre cercles pleins, le cinquième à 80 %
  --------------------------------------------------------------- */
  document.querySelectorAll('[data-bstars]').forEach((wrap) => {
    const rating = parseFloat(wrap.dataset.bstars) || 0;
    const fills = Array.from(wrap.querySelectorAll('.bstar__fill'));
    const target = (i) => `inset(0% ${(100 - Math.max(0, Math.min(1, rating - i)) * 100).toFixed(1)}% 0% 0%)`;
    if (!hasGSAP || reduced || typeof ScrollTrigger === 'undefined') { fills.forEach((f, i) => { f.style.clipPath = target(i); }); return; }
    fills.forEach((f) => { f.style.clipPath = 'inset(0% 100% 0% 0%)'; });
    ScrollTrigger.create({
      trigger: wrap, start: 'top 85%', once: true,
      onEnter: () => fills.forEach((f, i) => gsap.to(f, { clipPath: target(i), duration: 0.55, delay: 0.15 + i * 0.12, ease: 'power2.out' })),
    });
  });

  /* ---------------------------------------------------------------
     Barre de commande mobile (du hero jusqu'aux adresses) ;
     elle devient le récapitulatif de la Super Gaufre dans sa section
  --------------------------------------------------------------- */
  const bar = document.querySelector('[data-orderbar]');
  if (bar) {
    const callBtn = bar.querySelector('[data-orderbar-call]');
    const callPanel = bar.querySelector('#orderbar-call');
    const closeCall = () => { if (callPanel) callPanel.hidden = true; if (callBtn) callBtn.setAttribute('aria-expanded', 'false'); };
    if (callBtn && callPanel) callBtn.addEventListener('click', () => { const open = callPanel.hidden; callPanel.hidden = !open; callBtn.setAttribute('aria-expanded', String(open)); });
    if (hasGSAP && typeof ScrollTrigger !== 'undefined' && document.querySelector('#carte') && document.querySelector('#adresses')) {
      // visible dès que la bande d'infos du hero est sortie de l'écran, jusqu'aux adresses
      const startEl = document.querySelector('.hero') || document.querySelector('#galerie');
      ScrollTrigger.create({ trigger: startEl, start: 'bottom 60%', endTrigger: '#adresses', end: 'top 85%', refreshPriority: -1, onToggle: (s) => { bar.classList.toggle('is-visible', s.isActive); if (!s.isActive) closeCall(); } });
    }
  }

  /* ---------------------------------------------------------------
     Visionneuse photo (<dialog> natif : flèches, Échap, focus rendu)
  --------------------------------------------------------------- */
  const dlg = document.querySelector('.lightbox');
  if (dlg && typeof dlg.showModal === 'function') {
    const img = dlg.querySelector('img');
    const cap = dlg.querySelector('.lightbox__cap');
    const cnt = dlg.querySelector('.lightbox__count');
    let list = []; let idx = 0; let opener = null;
    const collect = (zone) => {
      const seen = new Set(); const arr = [];
      zone.querySelectorAll('figure img').forEach((im) => {
        const key = im.getAttribute('src');
        if (seen.has(key)) return;
        seen.add(key);
        const fig = im.closest('figure');
        arr.push({ key, src: (fig && fig.dataset.full) || key, alt: im.alt || '' });
      });
      return arr;
    };
    const show = (i) => {
      if (!list.length) return;
      idx = (i + list.length) % list.length;
      const it = list[idx];
      img.src = it.src; img.alt = it.alt;
      cap.textContent = it.alt;
      cnt.textContent = `${idx + 1} / ${list.length}`;
      if (hasGSAP && !reduced) gsap.fromTo(img, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'power3.out', overwrite: true });
    };
    const open = (zone, fig) => {
      list = collect(zone);
      const key = fig.querySelector('img').getAttribute('src');
      opener = fig;
      show(Math.max(0, list.findIndex((x) => x.key === key)));
      dlg.showModal();
      if (L.stopScroll) L.stopScroll();
    };
    dlg.addEventListener('close', () => { if (L.startScroll) L.startScroll(); if (opener && opener.focus) opener.focus({ preventScroll: true }); });
    dlg.querySelector('.lightbox__close').addEventListener('click', () => dlg.close());
    dlg.querySelector('.lightbox__prev').addEventListener('click', () => show(idx - 1));
    dlg.querySelector('.lightbox__next').addEventListener('click', () => show(idx + 1));
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(idx + 1); if (e.key === 'ArrowLeft') show(idx - 1); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    let touchX = null;
    dlg.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', (e) => { if (touchX === null) return; const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); touchX = null; });
    document.querySelectorAll('[data-lightbox]').forEach((zone) => {
      const prep = () => zone.querySelectorAll('figure').forEach((f) => {
        if (f.closest('[aria-hidden="true"]')) { f.setAttribute('tabindex', '-1'); f.removeAttribute('role'); return; }
        f.tabIndex = 0;
        f.setAttribute('role', 'button');
        f.setAttribute('aria-label', 'Agrandir la photo : ' + ((f.querySelector('img') || {}).alt || ''));
      });
      prep();
      document.addEventListener('lmdd:marquee', prep);
      zone.addEventListener('click', (e) => { const f = e.target.closest('figure'); if (f && zone.contains(f)) open(zone, f); });
      zone.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('figure')) { e.preventDefault(); open(zone, e.target); } });
    });
  }

  /* ---------------------------------------------------------------
     Cartes Google : rien n'est chargé (ni cookie) avant le clic
  --------------------------------------------------------------- */
  document.querySelectorAll('[data-map]').forEach((fig) => {
    const btn = fig.querySelector('[data-map-load]');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const ifr = document.createElement('iframe');
      ifr.src = fig.dataset.map;
      ifr.title = fig.dataset.mapTitle || 'Carte';
      ifr.loading = 'lazy';
      ifr.referrerPolicy = 'no-referrer-when-downgrade';
      ifr.allowFullscreen = true;
      fig.appendChild(ifr);
      fig.classList.add('is-loaded');
      ifr.addEventListener('load', () => ifr.focus({ preventScroll: true }), { once: true });
    });
  });

  /* ---------------------------------------------------------------
     Candidature (« Rejoindre l'équipe »)
     - sans réglage : ouvre la messagerie du visiteur avec le message
       prérempli (le CV est à joindre à la main) ;
     - data-endpoint="https://…" (Formspree, Getform, Basin…) : envoi en
       arrière-plan, CV compris ;
     - data-endpoint="netlify" : envoi natif pris en charge par Netlify Forms.
  --------------------------------------------------------------- */
  const applyForm = document.querySelector('[data-apply]');
  if (applyForm) {
    const status = applyForm.querySelector('[data-apply-status]');
    const fileInput = applyForm.querySelector('input[type="file"]');
    const fileName = applyForm.querySelector('[data-apply-filename]');
    const endpoint = (applyForm.dataset.endpoint || '').trim();
    const mailto = applyForm.dataset.mailto || 'contact@lmdd-lyon.fr';
    const say = (msg, ok) => { if (!status) return; status.textContent = msg; status.classList.toggle('is-ok', ok === true); status.classList.toggle('is-error', ok === false); };
    if (fileInput && fileName) fileInput.addEventListener('change', () => { fileName.textContent = fileInput.files[0] ? fileInput.files[0].name : fileName.dataset.empty || ''; });
    if (!endpoint) { applyForm.classList.add('is-mailto'); if (fileInput) fileInput.required = false; }
    // Tablette / mobile : le formulaire est replié derrière « Postuler en ligne »
    const toggle = document.querySelector('[data-apply-toggle]');
    if (toggle) toggle.addEventListener('click', () => {
      const open = !applyForm.classList.contains('is-open');
      applyForm.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      if (open) {
        applyForm.style.opacity = 1;
        if (hasGSAP && typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
        if (hasGSAP && !reduced) gsap.fromTo(applyForm, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' });
        const first = applyForm.querySelector('input[name="nom"]');
        setTimeout(() => { if (L.lenis) L.lenis.scrollTo(applyForm, { offset: -90, duration: 1 }); else applyForm.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); if (first) first.focus({ preventScroll: true }); }, 60);
      }
    });
    applyForm.addEventListener('submit', async (e) => {
      if (endpoint === 'netlify') return; // envoi natif
      e.preventDefault();
      const fd = new FormData(applyForm);
      const v = (k) => (fd.get(k) || '').toString().trim();
      const btn = applyForm.querySelector('[type="submit"]');
      if (endpoint) {
        if (btn) btn.disabled = true;
        say('Envoi en cours…');
        try {
          const r = await fetch(endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
          if (!r.ok) throw new Error(String(r.status));
          applyForm.reset();
          if (fileName) fileName.textContent = fileName.dataset.empty || '';
          say('Merci ! Votre candidature est bien envoyée, on vous répond très vite.', true);
        } catch (err) {
          say(`Oups, l'envoi a échoué. Écrivez-nous directement à ${mailto} avec votre CV.`, false);
        } finally { if (btn) btn.disabled = false; }
        return;
      }
      const poste = v('poste') || 'candidature spontanée';
      const nom = v('nom');
      const lines = ['Bonjour,', '', `Je souhaite rejoindre La Maison des Délices (${poste}).`, '', `Nom : ${nom}`, `E-mail : ${v('email')}`, `Téléphone : ${v('tel') || '—'}`, `Maison souhaitée : ${v('maison') || 'indifférent'}`, '', v('message'), '', 'Mon CV est joint à cet e-mail.'];
      window.location.href = `mailto:${mailto}?subject=${encodeURIComponent(`Candidature – ${poste} – ${nom}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
      say(`Votre messagerie s'ouvre avec le message prérempli : joignez votre CV avant d'envoyer. Rien ne s'ouvre ? Écrivez à ${mailto}.`, true);
    });
  }
})();
