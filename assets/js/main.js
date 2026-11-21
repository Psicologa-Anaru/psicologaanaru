/* Anaru Martins Leite — LP | HING Assessoria */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('.hero');

  /* Header: vidro sobre a capa, sólido depois dela */
  if (header && !hero) header.classList.add('is-solid');
  if (header && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => header.classList.toggle('is-solid', !e.isIntersecting), {
      rootMargin: '-80px 0px 0px 0px', threshold: 0
    }).observe(hero);
  }

  /* Menu móvel */
  const toggle = document.querySelector('.nav-bar .menu-toggle');
  const menu = document.getElementById('menu-mobile');
  if (toggle && menu) {
    const closeBtn = menu.querySelector('[data-menu-close]');
    let last = null;
    const focusables = () => menu.querySelectorAll('a[href], button:not([disabled])');
    const onKey = (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); close(); return; }
      if (ev.key !== 'Tab') return;
      const f = focusables(), first = f[0], end = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); end.focus(); }
      else if (!ev.shiftKey && document.activeElement === end) { ev.preventDefault(); first.focus(); }
    };
    const open = () => {
      last = document.activeElement; menu.hidden = false; void menu.offsetWidth;
      menu.classList.add('is-open'); toggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('is-locked'); closeBtn && closeBtn.focus();
      document.addEventListener('keydown', onKey);
    };
    const close = (restore = true) => {
      menu.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('is-locked'); document.removeEventListener('keydown', onKey);
      const hide = () => { menu.hidden = true; };
      reduce ? hide() : setTimeout(hide, 300);
      if (restore && last) last.focus();
    };
    toggle.addEventListener('click', open);
    closeBtn && closeBtn.addEventListener('click', () => close());
    menu.addEventListener('click', (ev) => { if (ev.target.closest('a')) close(false); });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (m) => { if (m.matches && !menu.hidden) close(false); });
  }

  /* Revelação suave (só para quem rola até o elemento) */
  const reveal = document.querySelectorAll('[data-reveal]');
  if (reveal.length && !reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          if (e.target.classList.contains('is-armed')) {
            requestAnimationFrame(() => e.target.classList.add('is-revealing'));
          }
          obs.unobserve(e.target);
        } else if (e.boundingClientRect.top > 0) {
          e.target.classList.add('is-armed');
        }
      });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0 });
    reveal.forEach((el) => io.observe(el));
  }

  /* FAQ: um aberto por vez */
  const details = document.querySelectorAll('.faq__list details');
  details.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) details.forEach((o) => { if (o !== d) o.open = false; });
  }));

  /* Carrossel de avaliações */
  document.querySelectorAll('[data-carousel-nav]').forEach((nav) => {
    const track = document.getElementById(nav.dataset.carouselNav);
    if (!track) return;
    const prev = nav.querySelector('[data-prev]'), next = nav.querySelector('[data-next]'), count = nav.querySelector('.carousel-count');
    const items = () => [...track.children];
    const startX = () => track.getBoundingClientRect().left + (parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0);
    const current = () => {
      const x = startX(); let idx = 0, best = Infinity;
      items().forEach((it, i) => { const d = Math.abs(it.getBoundingClientRect().left - x); if (d < best) { best = d; idx = i; } });
      return idx;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 4, atEnd = track.scrollLeft >= max;
      if (count) count.textContent = `${atEnd ? items().length : current() + 1}/${items().length}`;
      if (prev) prev.disabled = track.scrollLeft <= 4;
      if (next) next.disabled = atEnd;
    };
    const go = (dir) => {
      const list = items(), i = Math.min(Math.max(current() + dir, 0), list.length - 1);
      track.scrollTo({ left: track.scrollLeft + list[i].getBoundingClientRect().left - startX(), behavior: reduce ? 'auto' : 'smooth' });
    };
    prev && prev.addEventListener('click', () => go(-1));
    next && next.addEventListener('click', () => go(1));
    track.addEventListener('scroll', debounce(update, 60), { passive: true });
    track.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); go(1); }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(-1); }
    });
    window.addEventListener('resize', debounce(update, 150), { passive: true });
    update();
  });

  /* Mapa do Google só após clique (privacidade) */
  const mapBtn = document.querySelector('[data-map-load]');
  if (mapBtn) mapBtn.addEventListener('click', () => {
    const box = document.getElementById('mapa');
    const f = document.createElement('iframe');
    f.className = 'map__frame';
    f.title = 'Mapa: R. Vilagram Cabrita, 1717 — Casa Preta, Ji-Paraná/RO';
    f.loading = 'lazy';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    f.src = 'https://www.google.com/maps?q=-10.8753719,-61.94234&z=17&hl=pt-BR&output=embed';
    box.querySelector('.map__static').replaceWith(f);
    f.focus({ preventScroll: true });
  }, { once: true });

  /* Barra fixa de WhatsApp no celular (some na capa e no rodapé) */
  const bar = document.getElementById('wa-bar'), footer = document.querySelector('.site-footer');
  if (bar && hero && footer && 'IntersectionObserver' in window) {
    const link = bar.querySelector('a'), mq = window.matchMedia('(max-width: 767px)'), st = { hero: true, footer: false };
    const sync = () => {
      const show = mq.matches && !st.hero && !st.footer;
      bar.classList.toggle('is-visible', show);
      bar.setAttribute('aria-hidden', show ? 'false' : 'true');
      if (link) link.tabIndex = show ? 0 : -1;
      document.body.classList.toggle('has-wa-bar', mq.matches && !st.hero);
    };
    new IntersectionObserver(([e]) => { st.hero = e.isIntersecting; sync(); }).observe(hero);
    new IntersectionObserver(([e]) => { st.footer = e.isIntersecting; sync(); }).observe(footer);
    mq.addEventListener('change', sync);
  }

  /* Ano no rodapé */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* Consentimento LGPD + GA4 (carrega só depois do "Aceitar") */
  const GA_ID = document.documentElement.dataset.ga || '';
  const KEY = 'anaru-consent';
  const banner = document.getElementById('cookie');
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const write = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* modo privado */ } };
  let gaLoaded = false;
  const loadGA = () => {
    if (gaLoaded || !/^G-[A-Z0-9]+$/.test(GA_ID)) return;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { anonymize_ip: true });
    const s = document.createElement('script');
    s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(s);
  };
  const choice = read();
  if (choice === 'accept') loadGA();
  if (banner && !choice && GA_ID) banner.hidden = false;
  if (banner) banner.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-cookie]'); if (!b) return;
    write(b.dataset.cookie); banner.hidden = true;
    if (b.dataset.cookie === 'accept') loadGA();
  });
  document.querySelectorAll('[data-cookie-open]').forEach((b) => b.addEventListener('click', () => {
    if (banner) { banner.hidden = false; banner.querySelector('button').focus(); }
  }));

  /* Evento de conversão: clique no WhatsApp (só registra se houve consentimento) */
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('a[data-wa]');
    if (a && gaLoaded && window.gtag) {
      window.gtag('event', 'whatsapp_click', { cta_local: a.dataset.wa, transport_type: 'beacon' });
    }
  });
})();
