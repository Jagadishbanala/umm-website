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
    cards.forEach((c, i) => { if (i <= k) c.classList.add('is-drawn'); });   // its line art draws in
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

/* ---------------- The manufacturing architecture: layers drop in on scroll ----------------
   Built like medusajs.com "What is Medusa?". The stage pins while the track
   scrolls. Progress p runs 0 → 6.4: layer k drops in over [k, k + .45]
   (--e on the plate), then its line draws to its info over [k + .45, k + .9]
   (--w on the line) and the info reveals. Layer 5 (AI) has no line of its
   own: when it lands, every line carries a glow up and down. On wide screens
   each layer's name is pinned to its slab (.has-pins), and data-cur on the
   section tints the stage with the current layer's colour. Everything is
   scrubbed, so scrolling up reverses it. With reduced motion (or a very
   short window) the section shows its final state, lines included. */
(() => {
  'use strict';
  const sec = document.querySelector('[data-arch]');
  if (!sec) return;
  const track = sec.querySelector('[data-arch-track]');
  const grid = sec.querySelector('[data-arch-grid]');
  const svg = sec.querySelector('[data-arch-svg]');
  const wiresSvg = sec.querySelector('[data-arch-wires]');
  if (!track || !grid || !svg || !wiresSvg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const plates = [...svg.querySelectorAll('[data-plate]')].sort((a, b) => a.dataset.plate - b.dataset.plate);
  const N = plates.length;                                   // 6: base … AI
  const byStep = sel => { const m = []; sec.querySelectorAll(sel).forEach(el => { const k = +el.dataset.step; (m[k] = m[k] || []).push(el); }); return m; };
  const listBy = byStep('.arch__list li[data-step]');
  const detailBy = byStep('.arch-detail[data-step]');
  const infoBy = byStep('.arch-col[data-step]');             // stage columns, the base bar, the phone-only AI card
  const kicker = sec.querySelector('.arch__kicker');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = v => Math.min(1, Math.max(0, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const pt = s => s.split(',').map(Number);
  const f1 = n => n.toFixed(1);
  let live = null, narrow = false, stepLen = 1, vh = 0, ticking = false;
  let wires = [];                                            // by step; in the desktop layout the AI layer (5) has none

  // a polyline with rounded corners
  function rounded(raw, r = 10) {
    const p = raw.filter((q, i) => i === 0 || Math.hypot(q[0] - raw[i - 1][0], q[1] - raw[i - 1][1]) > .5);
    let d = 'M' + f1(p[0][0]) + ' ' + f1(p[0][1]);
    for (let i = 1; i < p.length - 1; i++) {
      const [x0, y0] = p[i - 1], [x1, y1] = p[i], [x2, y2] = p[i + 1];
      const d1 = Math.hypot(x1 - x0, y1 - y0), d2 = Math.hypot(x2 - x1, y2 - y1), rr = Math.min(r, d1 / 2, d2 / 2);
      d += ' L' + f1(x1 - (x1 - x0) / d1 * rr) + ' ' + f1(y1 - (y1 - y0) / d1 * rr);
      d += ' Q' + f1(x1) + ' ' + f1(y1) + ' ' + f1(x1 + (x2 - x1) / d2 * rr) + ' ' + f1(y1 + (y2 - y1) / d2 * rr);
    }
    const l = p[p.length - 1];
    return d + ' L' + f1(l[0]) + ' ' + f1(l[1]);
  }

  // Each layer's name, as a pill pinned to the left corner of its slab
  function pin(map) {
    const on = !narrow;
    sec.classList.toggle('has-pins', on);
    const all = listBy.flat().filter(Boolean);
    if (!on) {
      all.concat(kicker || []).forEach(el => { el.style.top = el.style.right = ''; el.style.removeProperty('--ph'); el.style.removeProperty('--lead'); });
      return;
    }
    const g = grid.getBoundingClientRect();
    const at = plates.map(p => map(pt(p.dataset.c)));
    const gap = Math.abs(at[0][1] - at[1][1]);
    const ph = Math.round(Math.max(22, Math.min(34, gap - 6)));
    const lead = 26;
    listBy.forEach((els, k) => (els || []).forEach(li => {
      li.style.setProperty('--ph', ph + 'px');
      li.style.setProperty('--lead', lead + 'px');
      li.style.top = f1(at[k][1]) + 'px';
      li.style.right = f1(g.width - at[k][0] + lead) + 'px';
    }));
    if (kicker && at[5]) {
      kicker.style.top = f1(at[5][1] - ph / 2 - 14) + 'px';
      kicker.style.right = f1(g.width - at[5][0] + lead) + 'px';
    }
  }

  // Lines from each layer to its info, in grid pixels. They come out from
  // under the stack (the base slab's lower front edges), so none crosses the
  // slabs: the outer columns nearer the side corners, so no two lines cross.
  // Each drops to its bus and runs across to its card. The buses sit in the
  // gap between the stack and the cards, clear of both.
  function route() {
    wiresSvg.textContent = '';
    wires = [];
    const g = grid.getBoundingClientRect();
    const m = svg.getScreenCTM();
    if (!m || !g.width) return;
    const map = ([x, y]) => [m.a * x + m.c * y + m.e - g.left, m.b * x + m.d * y + m.f - g.top];
    wiresSvg.setAttribute('viewBox', '0 0 ' + f1(g.width) + ' ' + f1(g.height));
    pin(map);
    const corners = plates.map(p => ({ L: map(pt(p.dataset.l)), F: map(pt(p.dataset.f)), R: map(pt(p.dataset.r)) }));
    const box = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - g.left, top: r.top - g.top }; };
    const shown = k => (infoBy[k] || []).find(el => el.getClientRects().length);
    const paths = [];
    if (narrow) {
      // phones: one line from under the stack's front corner down to the active card
      const cards = [0, 1, 2, 3, 4, 5].map(shown).filter(Boolean).map(box);
      if (!cards.length) return;
      const top = Math.min(...cards.map(c => c.top)), F0 = corners[0].F;
      for (let k = 0; k < N; k++) paths[k] = [F0, [F0[0], top]];
    } else {
      const base = shown(0);
      const cols = [1, 2, 3, 4].map(shown).map(el => el && box(el));
      if (!base || cols.some(c => !c)) return;
      const stackBottom = corners[0].F[1] + 2 * m.d;         // the anchors sit on the slabs' bottom corners
      const gap = Math.min(...cols.map(c => c.top)) - stackBottom;
      const busOuter = stackBottom + gap * .25, busInner = stackBottom + gap * .5, busBase = stackBottom + gap * .75;
      const b = box(base);
      // base layer → the shared-context bar, through the middle gap between the columns
      paths[0] = [corners[0].F, [corners[0].F[0], busBase], [b.x, busBase], [b.x, b.top]];
      cols.forEach((c, i) => {
        const k = i + 1, { L, F, R } = corners[0], left = i < 2, outer = i === 0 || i === 3;
        const A = left ? L : R;
        const onEdge = left ? (c.x > L[0] + 12 && c.x < F[0] - 12) : (c.x < R[0] - 12 && c.x > F[0] + 12);
        const along = t => [A[0] + (F[0] - A[0]) * t, A[1] + (F[1] - A[1]) * t];
        if (onEdge) {                                        // straight down from the front edge
          const t = (c.x - A[0]) / (F[0] - A[0]);
          paths[k] = [along(t), [c.x, c.top]];
        } else {                                             // from the edge, down to its bus, across, down
          const s = along(outer ? .1 : .3), bus = outer ? busOuter : busInner;
          paths[k] = [s, [s[0], bus], [c.x, bus], [c.x, c.top]];
        }
      });
    }
    paths.forEach((p, k) => {
      if (!p) return;
      const d = rounded(p);
      const mk = (cls, tag) => {
        const e = document.createElementNS(NS, tag || 'path');
        e.setAttribute('class', cls);
        e.setAttribute('data-step', String(k));              // the line takes its layer's colour
        if (!tag) { e.setAttribute('d', d); e.setAttribute('pathLength', '1'); }
        wiresSvg.append(e);
        return e;
      };
      const dot = (q, cls) => { const e = mk(cls, 'circle'); e.setAttribute('cx', f1(q[0])); e.setAttribute('cy', f1(q[1])); e.setAttribute('r', '3.5'); return e; };
      const w = { line: mk('arch-wire'), down: mk('arch-pulse'), up: mk('arch-pulse arch-pulse--up') };
      w.a = dot(p[0], 'arch-wire__dot');
      if (narrow) w.z = dot(p[p.length - 1], 'arch-wire__dot');
      wires[k] = w;
    });
  }

  const set = (els, cls, on) => (els || []).forEach(el => el.classList.toggle(cls, on));

  function update() {
    ticking = false;
    const p = live ? (vh * .25 - track.getBoundingClientRect().top) / stepLen : N + .4;
    let cur = -1;
    for (let k = 0; k < N; k++) if (p >= k + .25) cur = k;
    const final = live && cur === N - 1;
    sec.classList.toggle('is-final', final);                 // the AI layer's orbit, data up the posts
    if (live && cur >= 0) sec.dataset.cur = String(cur); else delete sec.dataset.cur;
    for (let k = 0; k < N; k++) {
      plates[k].style.setProperty('--e', ease(clamp((p - k) / .45)).toFixed(3));
      plates[k].classList.toggle('is-current', live && k === cur);
      const drawn = clamp((p - k - .45) / .45);
      const w = wires[k];
      if (w) {
        const wv = (narrow && live ? (k === cur ? drawn : 0) : drawn).toFixed(3);
        [w.line, w.a, w.z].forEach(e => e && e.style.setProperty('--w', wv));
        const lit = live && drawn >= 1 && (narrow ? k === cur : (k === cur || final));
        w.line.classList.toggle('is-current', live && k === cur);
        w.a.classList.toggle('is-current', live && (k === cur || (final && !narrow)));
        if (w.z) w.z.classList.toggle('is-current', live && k === cur);
        w.down.classList.toggle('is-on', lit);
        w.up.classList.toggle('is-on', lit && final && !narrow);
      }
      set(listBy[k], 'is-on', live ? p >= k + .25 : true);
      set(listBy[k], 'is-current', live && k === cur);
      set(detailBy[k], 'is-current', live && k === cur);
      set(infoBy[k], 'is-on', live ? p >= k + .6 : true);
      set(infoBy[k], 'is-current', live && k === cur);
    }
  }

  function layout() {
    const want = !reduce.matches && window.innerHeight >= 520;
    narrow = window.innerWidth <= 900;
    if (want !== live) { live = want; sec.classList.toggle('is-live', want); if (!want) track.style.height = ''; }
    vh = window.innerHeight;
    stepLen = Math.round(vh * .5);
    if (live) track.style.height = Math.round(vh + (N + .4) * stepLen - vh * .25) + 'px';
    if (narrow && !live) { wiresSvg.textContent = ''; wires = []; sec.classList.remove('has-pins'); }
    else route();
    update();
  }

  layout();
  window.addEventListener('scroll', () => { if (live && !ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 120); });
  window.addEventListener('load', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  if (reduce.addEventListener) reduce.addEventListener('change', layout);
})();

/* ---------------- 6 · The digital twin loop: one strip, wires across the panels ----------------
   The heading sits on the left; on the right the three panels sit side by
   side like carousel slides laid out flat. This script
   draws what depends on the layout, from the cards' positions:
   - the canvas guides: lines through the panel joins and the strip edges,
     out to the section's edges, plus two diagonals, with a gap left around
     the heading;
   - the wires: plant → IoT → twin → plan → each machine (stacked, only the
     wires inside a panel); on wide screens also the "measure" line from the machines under the strip, through the
     loop badge, up the left side and back into the plant card.
   Each wire is drawn twice under masks: white over the violet panels, grey
   over the white panel and the canvas. CSS runs a pulse along the wires in
   order (--i). It stops with "Pause motion" and never runs with reduced
   motion. Without JS the cards stand on their own. */
(() => {
  'use strict';
  const sec = document.querySelector('[data-twin]');
  if (!sec) return;
  const canvas = sec.querySelector('[data-twin-canvas]');
  const strip = sec.querySelector('[data-twin-strip]');
  const wiresSvg = sec.querySelector('[data-twin-wires]');
  const guidesSvg = sec.querySelector('[data-twin-guides]');
  const loop = sec.querySelector('[data-twin-loop]');
  const head = sec.querySelector('[data-twin-head]');
  if (!canvas || !strip || !wiresSvg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const f1 = n => (Math.round(n * 10) / 10).toString();
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  };
  const box = (el, c) => {
    const r = el.getBoundingClientRect();
    return { l: r.left - c.left, t: r.top - c.top, r: r.right - c.left, b: r.bottom - c.top, cx: (r.left + r.right) / 2 - c.left, cy: (r.top + r.bottom) / 2 - c.top };
  };
  // a curve between two boxes: side to side when B lies to the right of A, else bottom to top
  function curve(a, b) {
    if (b.l >= a.r - 1) {
      const x1 = a.r, y1 = a.cy, x2 = b.l, y2 = b.cy, k = Math.max(24, (x2 - x1) * .5);
      return { d: `M${f1(x1)} ${f1(y1)}C${f1(x1 + k)} ${f1(y1)} ${f1(x2 - k)} ${f1(y2)} ${f1(x2)} ${f1(y2)}`, a: [x1, y1], z: [x2, y2] };
    }
    const x1 = a.cx, y1 = a.b, x2 = b.cx, y2 = b.t, k = Math.max(16, (y2 - y1) * .5);
    return { d: `M${f1(x1)} ${f1(y1)}C${f1(x1)} ${f1(y1 + k)} ${f1(x2)} ${f1(y2 - k)} ${f1(x2)} ${f1(y2)}`, a: [x1, y1], z: [x2, y2] };
  }
  // a polyline with rounded corners
  function rounded(p, r = 16) {
    let d = `M${f1(p[0][0])} ${f1(p[0][1])}`;
    for (let i = 1; i < p.length - 1; i++) {
      const [x0, y0] = p[i - 1], [x1, y1] = p[i], [x2, y2] = p[i + 1];
      const d1 = Math.hypot(x1 - x0, y1 - y0), d2 = Math.hypot(x2 - x1, y2 - y1), rr = Math.min(r, d1 / 2, d2 / 2);
      d += `L${f1(x1 - (x1 - x0) / d1 * rr)} ${f1(y1 - (y1 - y0) / d1 * rr)}Q${f1(x1)} ${f1(y1)} ${f1(x1 + (x2 - x1) / d2 * rr)} ${f1(y1 + (y2 - y1) / d2 * rr)}`;
    }
    const l = p[p.length - 1];
    return d + `L${f1(l[0])} ${f1(l[1])}`;
  }

  function draw() {
    const c = canvas.getBoundingClientRect();
    if (!c.width) return;
    const W = c.width, H = c.height, P = 400;
    const s = box(strip, c);
    const wide = getComputedStyle(strip).gridTemplateColumns.trim().split(/\s+/).length > 1;
    const panels = [...strip.children].map(p => ({ el: p, b: box(p, c) }));

    // the canvas guides, across the whole section (behind everything), stopping around the heading
    if (guidesSvg) {
      const sr = sec.getBoundingClientRect(), SW = sr.width, SH = sr.height;
      const gs = box(strip, sr), gp = panels.map(p => box(p.el, sr));
      guidesSvg.textContent = '';
      guidesSvg.setAttribute('viewBox', `0 0 ${f1(SW)} ${f1(SH)}`);
      let g = '';
      const xs = wide ? [gs.l, ...gp.slice(1).map(b => b.l), gs.r] : [gs.l, gs.r];
      xs.forEach(x => { g += `M${f1(x)} 0V${f1(SH)}`; });
      const y1 = gs.t + (gs.b - gs.t) * .32, y2 = gs.b - (gs.b - gs.t) * .3;
      [y1, y2].forEach(y => { g += `M0 ${f1(y)}H${f1(SW)}`; });
      const k = (gs.b - gs.t) * .55, x1 = gs.r - (gs.r - gs.l) / 6;
      g += `M${f1(x1)} ${f1(gs.t)}L${f1(x1 + k * 1.4)} ${f1(gs.t - k)}`;
      g += `M${f1(gs.l)} ${f1(y2)}L${f1(gs.l - k * 1.4)} ${f1(y2 + k)}`;
      const attrs = { d: g };
      if (head) {
        const hb = box(head, sr), pad = 24;
        const m = mk('mask', { id: 'tw-m-head', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: f1(SW), height: f1(SH) }, mk('defs', {}, guidesSvg));
        mk('rect', { x: 0, y: 0, width: f1(SW), height: f1(SH), fill: '#fff' }, m);
        mk('rect', { x: 0, y: f1(hb.t - pad), width: f1(hb.r + pad), height: f1(hb.b - hb.t + 2 * pad), rx: 14, fill: '#000' }, m);
        attrs.mask = 'url(#tw-m-head)';
      }
      mk('path', attrs, guidesSvg);
    }

    // masks: white wires over the violet panels, grey ones everywhere else
    wiresSvg.textContent = '';
    wiresSvg.setAttribute('viewBox', `0 0 ${f1(W)} ${f1(H)}`);
    const area = { x: -P, y: -P, width: W + 2 * P, height: H + 2 * P };
    const defs = mk('defs', {}, wiresSvg);
    const mDark = mk('mask', { id: 'tw-m-dark', maskUnits: 'userSpaceOnUse', ...area }, defs);
    const mLight = mk('mask', { id: 'tw-m-light', maskUnits: 'userSpaceOnUse', ...area }, defs);
    mk('rect', { ...area, fill: '#000' }, mDark);
    mk('rect', { ...area, fill: '#fff' }, mLight);
    panels.filter(p => p.el.classList.contains('tw-panel--dark')).forEach(({ b }) => {
      const r = { x: f1(b.l), y: f1(b.t), width: f1(b.r - b.l), height: f1(b.b - b.t) };
      mk('rect', { ...r, fill: '#fff' }, mDark);
      mk('rect', { ...r, fill: '#000' }, mLight);
    });

    // the wires, in pulse order
    const node = k => { const e = sec.querySelector(`[data-tw="${k}"]`); return e && box(e, c); };
    const plant = node('plant'), iot = node('iot'), twin = node('twin'), plan = node('plan');
    const machines = [...sec.querySelectorAll('[data-tw="machine"]')].map(m => box(m, c));
    const wires = [];
    const add = (w, i, dash) => wires.push({ ...w, i, dash });
    if (plant && iot) add(curve(plant, iot), 0);
    if (wide && iot && twin) add(curve(iot, twin), 1);     // across the panel joins: only while the panels sit side by side
    if (wide && twin && plan) add(curve(twin, plan), 2);
    if (plan) machines.forEach(m => add(curve(plan, m), 3, true));
    if (wide && loop && plant && machines.length) {
      const lb = box(loop, c);
      const mx = (machines[0].l + machines[machines.length - 1].r) / 2, my = Math.max(...machines.map(m => m.b));
      const left = s.l - 22;
      const pts = [[mx, my], [mx, lb.cy], [left, lb.cy], [left, plant.cy], [plant.l, plant.cy]];
      add({ d: rounded(pts), a: pts[0], z: pts[pts.length - 1] }, 4, true);
    }
    [['tw-on-dark', 'tw-m-dark'], ['tw-on-light', 'tw-m-light']].forEach(([cls, mask]) => {
      const g = mk('g', { class: cls, mask: `url(#${mask})` }, wiresSvg);
      wires.forEach(w => {
        mk('path', { d: w.d, class: 'tw-wire' + (w.dash ? ' tw-wire--dash' : '') }, g);
        mk('path', { d: w.d, class: 'tw-pulse', pathLength: '1', style: `--i:${w.i}` }, g);
        [w.a, w.z].forEach(p => mk('circle', { cx: f1(p[0]), cy: f1(p[1]), r: '3.5', class: 'tw-port' }, g));
      });
    });
  }

  draw();
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(draw, 120); });
  window.addEventListener('load', draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
})();

/* ---------------- 7 · See the architecture work: the workflow timeline ----------------
   Rows are the scenarios, pills are their steps. Picking a row (its name) makes it the
   one the step numbers and "Play workflow" walk through. The current step gets .is-on,
   which shows its sub-content: inside the pill, grown downward, with a mouse; the line
   under the board on touch screens and phones. Each step carries its pill's size as
   --pw / --ph so the grown box starts from the pill's exact shape. Pills fill in left
   to right when the section arrives. */
(() => {
  'use strict';
  const sec = document.querySelector('[data-flow]');
  if (!sec) return;
  const rows = [...sec.querySelectorAll('[data-flow-row]')];
  const nums = [...sec.querySelectorAll('[data-flow-num]')];
  const out = sec.querySelector('[data-flow-out]');
  const play = sec.querySelector('[data-flow-play]');
  if (!rows.length || !play) return;
  const steps = r => [...rows[r].querySelectorAll('.flow-step')];
  let row = 0, step = -1, timer = 0;

  function show(r, i) {
    row = r; step = i;
    rows.forEach((el, k) => {
      el.classList.toggle('is-active', k === r);
      el.querySelector('[data-flow-pick]').setAttribute('aria-pressed', String(k === r));
    });
    sec.querySelectorAll('.flow-step').forEach(el => el.classList.remove('is-on', 'is-done'));
    const st = steps(r);
    st.forEach((el, k) => { el.classList.toggle('is-done', i >= 0 && k < i); el.classList.toggle('is-on', k === i); });
    nums.forEach((b, k) => { b.setAttribute('aria-pressed', String(k === i)); b.disabled = k >= st.length; });
    if (!out) return;
    if (i < 0) { out.innerHTML = rows[r].querySelector('.flow-pop').innerHTML; return; }
    const pop = st[i].querySelector('.flow-pop');
    const title = st[i].querySelector('.flow-pill').lastChild.textContent;
    out.innerHTML = pop.querySelector('small').outerHTML + '<strong>' + title + '</strong>' + pop.querySelector('p').outerHTML;
  }
  function stop() {
    clearInterval(timer); timer = 0;
    rows.forEach(el => el.classList.remove('is-playing'));
    play.textContent = step >= 0 ? 'Replay workflow ↻' : 'Play workflow →';
  }

  rows.forEach((el, r) => {
    el.querySelector('[data-flow-pick]').addEventListener('click', () => { stop(); show(r, -1); play.textContent = 'Play workflow →'; });
    steps(r).forEach((s, k) => {
      s.style.setProperty('--d', (r * 140 + k * 90) + 'ms');
      s.querySelector('.flow-pill').addEventListener('click', () => { stop(); show(r, k); });
    });
  });
  nums.forEach((b, k) => b.addEventListener('click', () => { stop(); show(row, k); }));
  play.addEventListener('click', () => {
    if (timer) { stop(); return; }
    rows[row].classList.add('is-playing');
    show(row, 0);
    play.textContent = 'Pause workflow Ⅱ';
    timer = setInterval(() => {
      if (step >= steps(row).length - 1) { stop(); return; }
      show(row, step + 1);
    }, 1650);
  });
  show(0, -1);

  // each pill's size, for the box that grows out of it
  const fit = () => sec.querySelectorAll('.flow-step').forEach(s => {
    const p = s.querySelector('.flow-pill');
    s.style.setProperty('--pw', p.offsetWidth + 'px');
    s.style.setProperty('--ph', p.offsetHeight + 'px');
  });
  fit();
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(sec.querySelector('.flow__board') || sec);
  else addEventListener('resize', fit);

  // pills fill in when the section arrives
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { sec.classList.add('is-in'); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(sec.querySelector('.flow__card') || sec);
  } else sec.classList.add('is-in');
})();

/* ---------------- 7b · The architecture inspector (Section 7, bottom) ----------------
   The "Selected architecture component" readout laid out as a radial hub. On
   wide screens this draws the wires: "Reads" runs into the ring (solid, an ink
   dot travelling in), "Returns" comes back out of it (a violet dot travelling
   out), and dashed wires run from the ring to each governance card. The dots are
   CSS: they stop with "Pause motion" and never run with reduced motion. Hovering
   an item lights its wire. */
(() => {
  'use strict';
  const root = document.querySelector('[data-ain]');
  if (!root) return;
  const map = root.querySelector('[data-ain-map]');
  const svg = root.querySelector('[data-ain-wires]');
  const core = root.querySelector('[data-ain-core]');
  if (!map || !svg || !core) return;
  const NS = 'http://www.w3.org/2000/svg';
  const f1 = n => (Math.round(n * 10) / 10).toString();
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  };
  const wide = matchMedia('(min-width: 1100px)');
  const ios = [...root.querySelectorAll('.ain-io')];
  const govs = [...root.querySelectorAll('.ain-gov')];

  // hovering an item lights its wire
  let hot = null;
  const light = () => {
    [...ios, ...govs].forEach(el => el.classList.toggle('is-on', el === hot));
    svg.querySelectorAll('.ain-wires-g').forEach(g => g.classList.toggle('is-on', !!hot && g.dataset.i === hot.dataset.ainI));
  };
  [...ios, ...govs].forEach(el => {
    el.addEventListener('mouseenter', () => { hot = el; light(); });
    el.addEventListener('mouseleave', () => { if (hot === el) { hot = null; light(); } });
  });

  // where a wire meets the ring: the angle follows the item's height, kept off the poles
  const meet = (cx, cy, R, y, side) => {
    const s = Math.max(-.78, Math.min(.78, (y - cy) / R));
    const a = Math.asin(s);
    return [cx + side * R * Math.cos(a), cy + R * Math.sin(a)];
  };
  const curve = (a, z) => {
    const k = Math.max(30, Math.abs(z[0] - a[0]) * .5) * Math.sign(z[0] - a[0] || 1);
    return `M${f1(a[0])} ${f1(a[1])}C${f1(a[0] + k)} ${f1(a[1])} ${f1(z[0] - k)} ${f1(z[1])} ${f1(z[0])} ${f1(z[1])}`;
  };
  const wire = (g, d, cls, dot, delay) => {
    mk('path', { d, class: cls }, g);
    mk('path', { d, class: 'ain-dot ' + dot, pathLength: '1', style: `--d:${delay}s` }, g);
  };

  function draw() {
    svg.textContent = '';
    if (!wide.matches) return;
    const m = map.getBoundingClientRect();
    if (!m.width) return;
    svg.setAttribute('viewBox', `0 0 ${f1(m.width)} ${f1(m.height)}`);
    const c = core.getBoundingClientRect();
    const cx = (c.left + c.right) / 2 - m.left, cy = (c.top + c.bottom) / 2 - m.top, R = c.width / 2;

    ios.forEach((el, i) => {
      const p = el.querySelector('[data-ain-port]').getBoundingClientRect();
      const port = [p.right - m.left + 1, (p.top + p.bottom) / 2 - m.top];
      const ring = meet(cx, cy, R, cy + (port[1] - cy) * .6, -1);
      const g = mk('g', { class: 'ain-wires-g', 'data-i': el.dataset.ainI }, svg);
      if (el.dataset.ainIo === 'in') wire(g, curve(port, ring), 'ain-wire', 'ain-dot--in', -1.2);
      else wire(g, curve(ring, port), 'ain-wire', 'ain-dot--out', -3.6);
      mk('circle', { cx: f1(ring[0]), cy: f1(ring[1]), r: '5', class: 'ain-wport' }, g);
    });
    govs.forEach((el, i) => {
      const b = el.getBoundingClientRect();
      const end = [b.left - m.left - 12, (b.top + b.bottom) / 2 - m.top];
      const ring = meet(cx, cy, R, cy + (end[1] - cy) * .62, 1);
      const g = mk('g', { class: 'ain-wires-g', 'data-i': el.dataset.ainI }, svg);
      wire(g, curve(ring, end), 'ain-wire ain-wire--dash', 'ain-dot--out', -(.6 + i * 1.2).toFixed(1));
      mk('circle', { cx: f1(ring[0]), cy: f1(ring[1]), r: '3', class: 'ain-wport' }, g);
      mk('circle', { cx: f1(end[0]), cy: f1(end[1]), r: '4.5', class: 'ain-wport' }, g);
    });
    light();
  }

  draw();
  let rt;
  const later = () => { clearTimeout(rt); rt = setTimeout(draw, 120); };
  if ('ResizeObserver' in window) new ResizeObserver(later).observe(map);
  else window.addEventListener('resize', later);
  window.addEventListener('load', draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
})();

/* ---------------- 8 · Relevant work: the case-study stack ----------------
   The reference's scrubbed scroll timeline (novaform "Selected Work"). Progress runs from the
   stack's top meeting the bottom of the screen to its bottom leaving the top: card 1 scales
   1 → .7 over the first third, card 2 1 → .8 over the second, card 3 1 → .8 over the last.
   The value eases after the scroll position (like GSAP's scrub: .8) instead of jumping with
   it. The cards' sticky stacking itself is CSS, so without JS or with reduced motion they
   still stack, just without the scaling. Touch screens have no hover, so there the card at
   the front of the stack gets .is-front, which opens its text the way hover does. */
(() => {
  'use strict';
  const sec = document.querySelector('[data-work]');
  if (!sec) return;
  const stack = sec.querySelector('[data-work-stack]');
  const cards = [...sec.querySelectorAll('[data-work-card]')];
  if (!stack || !cards.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)');
  const ends = [0.7, 0.8, 0.8];
  const n = cards.length;
  let target = 0, cur = -1, raf = 0, last = 0, front = -2;

  const pickFront = () => {
    let f = -1;
    if (touch.matches) {
      const lim = innerHeight * 0.6;
      cards.forEach((c, i) => { if (c.getBoundingClientRect().top < lim) f = i; });
    }
    if (f !== front) { front = f; cards.forEach((c, i) => c.classList.toggle('is-front', i === f)); }
  };
  const measure = () => {
    const r = stack.getBoundingClientRect(), vh = innerHeight;
    target = Math.min(1, Math.max(0, (vh - r.top) / (r.height + vh)));
  };
  const paint = p => cards.forEach((c, i) => {
    const t = Math.min(1, Math.max(0, p * n - i));
    c.style.setProperty('--s', (1 - (1 - (ends[i] || 0.8)) * t).toFixed(4));
  });
  const tick = now => {
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    cur = cur < 0 ? target : cur + (target - cur) * (1 - Math.exp(-dt / 260));
    if (Math.abs(target - cur) < 0.0005) cur = target;
    paint(cur);
    if (cur !== target) raf = requestAnimationFrame(tick);
    else { raf = 0; last = 0; }
  };
  const kick = () => {
    pickFront();
    if (still) return;
    measure();
    if (!raf) raf = requestAnimationFrame(tick);
  };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  kick();
})();

/* ---------------- 9 · Who we work with: the operating contexts (Section 9) ----------------
   As in the reference: the open context's line fills over 5 seconds (CSS), and
   when it is full the next context opens; its photo and phone screen cross-fade
   in. Clicking a context opens it and starts its line again. The line only runs
   while the section is on screen (.is-live), stops with "Pause motion" (the
   animation is paused) and never runs with reduced motion, so then the contexts
   change only on click. The section floats in once, the first time it shows. */
(() => {
  'use strict';
  const root = document.querySelector('[data-aud]');
  if (!root) return;
  const items = [...root.querySelectorAll('[data-aud-item]')];
  const shots = [...root.querySelectorAll('[data-aud-shot]')];
  const scrs = [...root.querySelectorAll('[data-aud-scr]')];
  if (!items.length) return;
  let cur = 0;

  function open(i) {
    cur = (i + items.length) % items.length;
    items.forEach((it, k) => {
      const on = k === cur;
      it.classList.toggle('is-on', on);
      const b = it.querySelector('.aud-item__btn');
      if (b) b.setAttribute('aria-expanded', String(on));
    });
    shots.forEach((s, k) => {
      s.classList.toggle('is-on', k === cur);
      if (k === cur) s.loading = 'eager';
    });
    scrs.forEach((s, k) => s.classList.toggle('is-on', k === cur));
  }
  // restart the open context's line (clicking the open one again)
  function restart() {
    const f = items[cur].querySelector('[data-aud-fill]');
    if (!f) return;
    f.style.animation = 'none';
    void f.offsetWidth;
    f.style.animation = '';
  }

  items.forEach((it, k) => {
    const b = it.querySelector('.aud-item__btn');
    if (b) b.addEventListener('click', () => { if (k === cur) restart(); else open(k); });
    const f = it.querySelector('[data-aud-fill]');
    if (f) f.addEventListener('animationend', e => { if (e.animationName === 'aud-fill' && k === cur) open(cur + 1); });
  });

  // run only while on screen; float in the first time
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => {
      root.classList.toggle('is-live', e.isIntersecting);
      if (e.isIntersecting) root.classList.add('is-in');
    }), { threshold: .35 }).observe(root);
  } else root.classList.add('is-live', 'is-in');

  // warm the other photos once the section is near
  if ('IntersectionObserver' in window) {
    const warm = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { shots.forEach(s => { s.loading = 'eager'; }); warm.disconnect(); }
    }, { rootMargin: '800px 0px' });
    warm.observe(root);
  }
  open(0);
})();

/* ---------------- AI impact (#how): the heading's letters rise in; the sticky rows fit the window ----------------
   Built like the novaform-astro-theme services list. The heading is split
   into letters (words kept whole) that rise 40px and fade in, .4s each,
   staggered over .4s, once it scrolls into view. The rows are sticky in CSS;
   here they all get the tallest row's height (so, with the reference's
   spacing, the stack leaves together), and the step between them narrows
   when the window is too short for the last row's words to show whole. If
   even a small step can't fit them, the rows lie flat. Reduced motion: no
   letter animation. */
(() => {
  'use strict';
  const sec = document.querySelector('[data-impact]');
  if (!sec) return;
  const title = sec.querySelector('[data-impact-title]');
  const rows = [...sec.querySelectorAll('.impact-row')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // letters, as the reference's split text
  if (title && !reduce.matches && 'IntersectionObserver' in window) {
    title.setAttribute('aria-label', [...title.childNodes].map(n => n.nodeName === 'BR' ? ' ' : n.textContent).join('').replace(/\s+/g, ' ').trim());
    let n = 0;
    const split = node => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'impact-w'; w.setAttribute('aria-hidden', 'true');
            for (const c of part) {
              const s = document.createElement('span');
              s.className = 'impact-ch'; s.textContent = c; s.style.setProperty('--i', n++);
              w.append(s);
            }
            frag.append(w);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && ch.tagName !== 'BR') split(ch);
      });
    };
    split(title);
    title.style.setProperty('--st', (n > 1 ? .4 / (n - 1) : 0).toFixed(4) + 's');
    sec.classList.add('is-split');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { sec.classList.add('is-in'); io.disconnect(); }
    }), { rootMargin: '0px 0px -10% 0px' });
    io.observe(title);
  }

  // fit: the last row's words must show whole below the strips of the rows before it
  function fit() {
    sec.classList.remove('is-flat');
    sec.style.removeProperty('--step');
    sec.style.removeProperty('--row-h');
    if (!rows.length) return;
    const t0 = parseFloat(getComputedStyle(rows[0]).top) || 96;          // the sticky tops, resolved to px
    const step = rows[1] ? (parseFloat(getComputedStyle(rows[1]).top) || t0) - t0 : 0;
    const vh = window.innerHeight;
    const N = rows.length;
    // the height of each row's words (the image may run past the fold, as in the reference). The body
    // stretches to the image's height, so measure its parts, which keep their own height.
    const need = Math.max(...rows.map(r => {
      const card = r.querySelector('.impact-row__card'), body = r.querySelector('.impact-row__body');
      const top = card.getBoundingClientRect().top;
      return Math.max(...[...body.children].map(ch => ch.getBoundingClientRect().bottom)) - top;
    })) + 16;
    const same = () => sec.style.setProperty('--row-h', Math.ceil(Math.max(...rows.map(r => r.querySelector('.impact-row__card').offsetHeight))) + 'px');
    if (!step) {                                             // phones: every row at the same height
      if (t0 + rows.reduce((m, r) => Math.max(m, r.querySelector('.impact-row__card').offsetHeight), 0) > vh) sec.classList.add('is-flat');
      return;
    }
    if (t0 + (N - 1) * step + need > vh) {
      const s = Math.floor((vh - t0 - need) / (N - 1));
      if (s < 40) { sec.classList.add('is-flat'); return; }
      sec.style.setProperty('--step', s + 'px');
    }
    same();
  }
  let rt;
  const later = () => { clearTimeout(rt); rt = setTimeout(fit, 120); };
  fit();
  window.addEventListener('resize', later);
  window.addEventListener('load', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();

/* ---------------- From pilots to impact (#ai): the pinned steps on the circle ----------------
   Built like the novaform-astro-theme "Our process" section. The stage is
   sticky while the track scrolls, about 90% of a screen per step. Step f
   follows the scroll with the reference's smoothing (scrub ≈ .8s). For each
   card, d = f − index: past cards swing out to the right along the dashed
   circle (up to 40°, tilting a little) and fade; coming cards swing in from
   the left. The words drop 200px and fade out in the first half of a change,
   while the next words rise in over the whole change. The marquee's pace is
   set from its width. Reduced motion or a very short window: no pinning,
   the steps sit side by side (CSS). */
(() => {
  'use strict';
  const sec = document.querySelector('[data-pilot]');
  if (!sec) return;
  const track = sec.querySelector('[data-pilot-track]');
  const circle = sec.querySelector('[data-pilot-circle]');
  const run = sec.querySelector('[data-pilot-run]');
  const cards = [...sec.querySelectorAll('[data-pilot-card]')];
  const texts = [...sec.querySelectorAll('[data-pilot-text]')];
  const N = cards.length;
  if (!track || !circle || !N) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = v => Math.min(1, Math.max(0, v));
  let live = null, stepLen = 1, R = 0, f = 0, target = 0, raf = 0, last = 0;

  const want = () => !reduce.matches && window.innerHeight >= 560;
  const aim = () => Math.min(N - 1, Math.max(0, -track.getBoundingClientRect().top / stepLen - .2));

  function paint() {
    cards.forEach((c, i) => {
      const d = f - i;
      let deg, op;
      if (d >= 0) { const u = clamp((d - .3) / .4); deg = 40 * u; op = 1 - u; }
      else { const u = clamp((d + .7) / .4); deg = -40 * (1 - u); op = u; }
      const a = deg * Math.PI / 180;
      c.style.transform = `translate(${(R * Math.sin(a)).toFixed(1)}px, ${(R * (1 - Math.cos(a))).toFixed(1)}px) rotate(${(deg * .4).toFixed(2)}deg)`;
      c.style.opacity = op.toFixed(3);
    });
    const cur = Math.round(f);
    texts.forEach((t, i) => {
      const d = f - i;
      let y, op;
      if (d >= 0) { const u = clamp((d - .3) / .2); y = 200 * u; op = 1 - u; }
      else { const u = clamp((d + .7) / .4); y = 200 * (1 - u); op = u; }
      t.style.transform = `translateY(${y.toFixed(1)}px)`;
      t.style.opacity = op.toFixed(3);
      t.classList.toggle('is-current', i === cur);
    });
  }
  function clear() {
    [...cards, ...texts].forEach(el => { el.style.transform = el.style.opacity = ''; el.classList.remove('is-current'); });
  }
  function tick(now) {
    raf = 0;
    const dt = Math.min(.1, Math.max(.001, (now - last) / 1000)); last = now;
    f += (target - f) * (1 - Math.exp(-dt / .27));
    if (Math.abs(target - f) < .0015) f = target;
    paint();
    if (f !== target) raf = requestAnimationFrame(tick);
  }
  function onScroll() {
    if (!live) return;
    target = aim();
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function layout() {
    const w = want();
    if (w !== live) {
      live = w; sec.classList.toggle('is-live', w);
      if (!w) { track.style.height = ''; clear(); }
    }
    if (run) run.style.setProperty('--dur', Math.max(30, run.scrollWidth / 2 / 70).toFixed(1) + 's');   // ~70px a second
    if (!live) return;
    const vh = window.innerHeight;
    stepLen = Math.round(vh * .9);
    track.style.height = Math.round(vh + (N - 1 + .4) * stepLen) + 'px';
    R = circle.offsetWidth / 2;
    f = target = aim();
    paint();
  }
  layout();
  window.addEventListener('scroll', onScroll, { passive: true });
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 120); });
  window.addEventListener('load', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  if (reduce.addEventListener) reduce.addEventListener('change', layout);
})();

/* ---------------- 11 · Work with UMM (#contact): float in, the grooves drift with the scroll ----------------
   As in the reference: the whole block (heading, chips, copy and button) floats
   up 60px and fades in (.7s, CSS) the first time it shows, and the grooved
   background moves with the scroll, from -37% while the section enters to 0
   as it leaves. The chips bob on their own CSS loops. With reduced motion
   nothing floats in or drifts. */
(() => {
  'use strict';
  const root = document.querySelector('[data-cx]');
  if (!root) return;
  const inner = root.querySelector('[data-cx-in]');
  const tex = root.querySelector('[data-cx-tex]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hasIO = 'IntersectionObserver' in window;

  // float in once, the first time the block comes into view
  if (hasIO && inner && !reduce.matches) {
    root.classList.add('is-armed');
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { root.classList.add('is-in'); io.disconnect(); }
    }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(inner);
  }

  // the grooves drift: -37% → 0 over the whole time the section crosses the screen
  if (!tex) return;
  let near = !hasIO, raf = 0;
  function draw() {
    raf = 0;
    if (reduce.matches) { tex.style.transform = ''; return; }
    const r = root.getBoundingClientRect(), vh = window.innerHeight;
    const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
    tex.style.transform = `translate3d(0, ${(-37 * (1 - p)).toFixed(3)}%, 0)`;
  }
  const req = () => { if (!raf) raf = requestAnimationFrame(draw); };
  if (hasIO) new IntersectionObserver(es => { near = es[0].isIntersecting; if (near) req(); }, { rootMargin: '200px 0px' }).observe(root);
  window.addEventListener('scroll', () => { if (near) req(); }, { passive: true });
  window.addEventListener('resize', req);
  if (reduce.addEventListener) reduce.addEventListener('change', req);
  draw();
})();
