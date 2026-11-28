/* UMM Industries — shared behaviour for the industry pages.
   Load after umm-blog.js (header, menus, reveal, back-to-top). */
(() => {
  'use strict';

  /* ---------------- "Pause motion" toggle ----------------
     Starts paused when the visitor asks for reduced motion. Broadcasts
     `umm:motion` so canvas visuals stop their render loops; CSS animations
     inside [data-motion-scope] pause through html.motion-paused. */
  const btn = document.querySelector('[data-motion-toggle]');
  const label = btn && btn.querySelector('[data-motion-label]');
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const set = p => {
    playing = p;
    document.documentElement.classList.toggle('motion-paused', !p);
    if (btn) {
      btn.setAttribute('aria-pressed', String(!p));
      if (label) label.textContent = p ? 'Pause motion' : 'Play motion';
    }
    window.dispatchEvent(new CustomEvent('umm:motion', { detail: { playing: p } }));
  };
  window.ummMotion = { get playing() { return playing; } };
  if (btn) btn.addEventListener('click', () => set(!playing));
  set(playing);
})();

/* ---------------- 3 · What we enable: pinned card deck ----------------
   Scroll motion after wix.com/symphony "How it actually works". The stage
   sticks while the track scrolls. Scroll position drives --rel on each card
   (card index minus progress), eased a little each frame:
   - the front card travels up and out of the frame;
   - the next one rises from the stack beneath it.
   The counter and title (left) and the points (right) are built
   from the cards and swap with a blur-fade. Without JS, with reduced motion
   or on very short screens the section stays a plain grid of cards. */
(() => {
  'use strict';
  const sec = document.querySelector('[data-caps]');
  if (!sec) return;
  const track = sec.querySelector('[data-caps-track]');
  const stage = sec.querySelector('[data-caps-stage]');
  const cards = [...sec.querySelectorAll('[data-caps-deck] > .cap-card')];
  const stepBox = sec.querySelector('[data-caps-step]');
  const descBox = sec.querySelector('[data-caps-desc]');
  const N = cards.length;
  if (!track || !stage || !N) return;

  const pad = n => String(n).padStart(2, '0');
  const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text != null) e.textContent = text; return e; };

  // Counter + names (left); points (right), one layer per card
  const count = el('div', 'caps__count');
  const nums = el('span', 'caps__nums');
  const names = el('div', 'caps__names');
  const swaps = [];
  cards.forEach((card, i) => {
    const n = el('span', 'caps__swap', pad(i + 1));
    const t = el('p', 'caps__name caps__swap', card.querySelector('.cap-card__title')?.textContent.trim());
    const d = el('div', 'caps__swap');                 // the card itself shows the line
    const pts = el('ul', 'caps__pts');
    card.querySelectorAll('.cap-card__list > li').forEach(li => pts.append(el('li', '', li.textContent.trim())));
    d.append(pts);
    nums.append(n); names.append(t); descBox.append(d);
    swaps.push([n, t, d]);
  });
  count.append(nums, el('span', 'caps__of', '/ ' + pad(N)));
  stepBox.append(count, names);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let pinned = false, active = -1, vh = 0, stageH = 0, stepLen = 1, hold = 0;
  let target = 0, pos = 0, raf = 0, ticking = false;

  function setActive(k) {
    if (k === active) return;
    active = k;
    swaps.forEach((layer, i) => layer.forEach(e => { e.dataset.pos = String(Math.max(-1, Math.min(1, i - k))); }));
    sec.classList.toggle('is-last', k === N - 1);
  }
  function apply() {
    cards.forEach((c, i) => c.style.setProperty('--rel', (i - pos).toFixed(4)));
    setActive(Math.max(0, Math.min(N - 1, Math.round(pos))));
  }
  function tick() {
    raf = 0;
    pos += (target - pos) * 0.14;
    if (Math.abs(target - pos) < 0.0006) pos = target; else raf = requestAnimationFrame(tick);
    apply();
  }
  function measure(jump) {
    ticking = false;
    if (!pinned) return;
    const pinTop = Math.min(0, vh - stageH);            // where the stage sits while pinned
    const scrolled = pinTop - track.getBoundingClientRect().top - hold;
    target = Math.max(0, Math.min(N - 1, scrolled / stepLen));
    if (jump) { pos = target; apply(); return; }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function layout() {
    const want = !reduce.matches && window.innerHeight >= 520;
    if (want !== pinned) {
      pinned = want;
      sec.classList.toggle('is-pinned', want);
      if (!want) {
        track.style.height = ''; stage.style.removeProperty('--stage-top');
        cards.forEach(c => { c.style.removeProperty('--rel'); c.style.zIndex = ''; });
        active = -1; setActive(0);
        return;
      }
    }
    if (!pinned) return;
    vh = window.innerHeight;
    stageH = stage.offsetHeight;
    stepLen = Math.round(vh * (window.innerWidth <= 900 ? 0.7 : 0.8));
    hold = Math.round(vh * 0.2);                         // a short pause before the first card moves
    cards.forEach((c, i) => { c.style.zIndex = String(N - i); });
    stage.style.setProperty('--stage-top', Math.min(0, vh - stageH) + 'px');
    track.style.height = (stageH + hold + (N - 1) * stepLen + Math.round(vh * 0.35)) + 'px';
    measure(true);
  }

  setActive(0);
  layout();
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => measure(false)); } }, { passive: true });
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 120); });
  window.addEventListener('load', layout);
  if (document.fonts?.ready) document.fonts.ready.then(layout);
  reduce.addEventListener?.('change', layout);

  // Blur-in when the section arrives
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { sec.classList.add('is-in'); io.disconnect(); }
    }, { threshold: 0.2 });
    io.observe(stage);
  } else sec.classList.add('is-in');
})();

/* ---------------- The next manufacturing model: sticky card stack ----------------
   Motion measured from digitalmakers.nl "How we make digital work". Each card
   sits in a sticky stack (CSS: sticky, 80px from the top). While a card rises
   from 80% of the screen height to its sticky point, its progress (eased as
   progress^2.4) moves it into its final shift and tilt, so the three end as an
   overlapping fan and then leave together. ≤991px the cards only tilt.
   With reduced motion the cards stack without tilting. */
(() => {
  'use strict';
  const list = document.querySelector('[data-ops-list]');
  if (!list) return;
  const cards = [...list.querySelectorAll('[data-ops-card]')];
  if (cards.length !== 3) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = v => Math.min(1, Math.max(0, v));
  // final poses: [x as × card width, y as × card height, rotation in deg]
  const FAN = [[-0.70, 0.053, -5], [0.03, 0, 2], [0.72, 0.106, 6]];
  const STACK = [[0, 0, 0], [0, 0, 4], [0, 0, -4]];
  let W = 0, H = 0, gap = 0, stick = 80, narrow = false, ticking = false;

  function measure() {
    W = cards[0].offsetWidth; H = cards[0].offsetHeight;
    const cs = getComputedStyle(list.children[1]);
    gap = parseFloat(cs.marginTop) || 0;
    stick = parseFloat(getComputedStyle(list.children[0]).top) || 80;
    narrow = window.innerWidth <= 991;
    update();
  }
  function update() {
    ticking = false;
    if (reduce.matches) { cards.forEach(c => ['--x', '--y', '--r'].forEach(v => c.style.removeProperty(v))); return; }
    const vh = window.innerHeight;
    const start = vh * 0.8;
    const listTop = list.getBoundingClientRect().top + parseFloat(getComputedStyle(list).paddingTop);
    const poses = narrow ? STACK : FAN;
    cards.forEach((card, i) => {
      const natural = listTop + i * (H + gap);          // where the card would be without sticking
      const e = Math.pow(clamp((start - natural) / (start - stick)), 2.4);
      const [px, py, pr] = poses[i];
      card.style.setProperty('--x', (px * W * e).toFixed(1) + 'px');
      card.style.setProperty('--y', (py * H * e).toFixed(1) + 'px');
      card.style.setProperty('--r', (pr * e).toFixed(2) + 'deg');
    });
  }
  measure();
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(measure, 120); });
  window.addEventListener('load', measure);
  if (document.fonts?.ready) document.fonts.ready.then(measure);
  reduce.addEventListener?.('change', measure);
})();
