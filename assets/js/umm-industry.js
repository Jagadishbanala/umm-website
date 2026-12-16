/* ==========================================================================
   UMM Industries: shared behaviour for every industry page.
   UMMMFG (the base) marks the rise-ins and gives helpers; each section below
   starts itself on its own [data-mfg] block. The hero picture and the
   architecture differ per industry: assets/js/industry/<industry>.js
   ========================================================================== */
(function () {
  if (window.UMMMFG) return;
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* inside the Elementor editor the widget is re-run on every change: show still frames there
     (no 3D, no loops), so the editor stays responsive. The live page and Preview animate. */
  if (/[?&]elementor-preview=/.test(location.search) || (document.body && document.body.classList.contains('elementor-editor-active'))) reduced = true;
  var pending = [];
  function show(el) { el.classList.add('is-in'); if (io) io.unobserve(el); var i = pending.indexOf(el); if (i > -1) pending.splice(i, 1); }
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.bottom < 0) show(e.target); });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.06 }) : null;
  /* safety net: a fast fling or an anchor jump can carry a card past the screen between two
     observer checks, and the last items on a page may never reach the top 90% of the screen */
  var queued = false;
  function sweep() {
    queued = false;
    var h = window.innerHeight;
    pending.slice().forEach(function (el) { if (el.getBoundingClientRect().top < h) show(el); });
  }
  function queue() { if (!queued && pending.length) { queued = true; setTimeout(function () { requestAnimationFrame(sweep); }, 120); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('load', queue);
  /* rise-in for any element, including ones a section builds with script */
  function watch(el) { if (io && !reduced) { io.observe(el); pending.push(el); queue(); } else el.classList.add('is-in'); }
  window.UMMMFG = {
    reduced: reduced,
    watch: watch,
    /* every [data-mfg] section calls this once; it marks the cards that rise in */
    init: function (name, fn) {
      var run = function () {
        document.querySelectorAll('[data-mfg="' + name + '"]').forEach(function (root) {
          if (root.__mfg) return;
          root.__mfg = true;
          root.classList.add('mfg-js');
          root.querySelectorAll('.mfg-rv').forEach(function (el) {
            watch(el);
          });
          if (fn) fn(root);
        });
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
    },
    /* 0 → 1 as the element travels through its scroll track */
    progress: function (el, topOffset) {
      var r = el.getBoundingClientRect();
      var span = r.height - window.innerHeight + (topOffset || 0);
      if (span <= 0) return r.top < 0 ? 1 : 0;
      return Math.min(1, Math.max(0, (-r.top + (topOffset || 0)) / span));
    },
    clamp: function (v, a, b) { return Math.min(b, Math.max(a, v)); }
  };
})();

/* ---------- 2 · The reality ---------- */
UMMMFG.init('reality', function (root) {
  var track = root.querySelector('.re__track');
  var row = root.querySelector('.re__row');
  var pin = root.querySelector('.re__pin');
  var wide = window.matchMedia('(min-width: 1025px)');
  var ticking = false, manual = 0, over = 0, offset = 0;
  /* wide screens: the first card arrives centred; when the cards reach the middle of the screen they hold
     still (sticky) and the page scroll slides them left until all three are in view, centred.
     They can also be moved by hand (drag, trackpad swipe, Shift + wheel); the two add up, kept inside the ends.
     Narrow screens: the track is a normal swipe row (CSS). */
  function update() {
    ticking = false;
    if (!wide.matches) { row.style.transform = ''; row.style.removeProperty('--re-w'); pin.style.removeProperty('--re-pin'); manual = 0; return; }
    /* the cards shrink (from the Figma size) just enough that all three fit on screen with 40px either side */
    var cw = track.clientWidth, GAP = 34, EDGE = 40;
    var fit = Math.floor((cw - 2 * EDGE - 2 * GAP) / 3), natural = UMMMFG.clamp(window.innerWidth * .3245, 300, 623);
    var wn = Math.min(natural, fit), w = wn + 'px';
    if (row.style.getPropertyValue('--re-w') !== w) row.style.setProperty('--re-w', w);
    var first = row.firstElementChild.getBoundingClientRect(), rr = row.getBoundingClientRect();
    var x0 = first.left - rr.left;                     /* where the first card sits with no slide (row-local, so the slide cancels out) */
    var total = 3 * wn + 2 * GAP;
    var tS = (cw - wn) / 2 - x0;                       /* start: first card centred */
    var tE = (cw - total) / 2 - x0;                    /* end: all three cards centred */
    over = Math.max(0, tS - tE);
    /* pinned run: the cards stay put, vertically centred under the site header, for 1.6x the slide distance */
    var vh = window.innerHeight, th = track.offsetHeight;
    var top = Math.round(Math.max(96, (vh - th) / 2 + 30));
    var run = UMMMFG.reduced ? 0 : Math.round(over * 1.6);
    var hold = run ? Math.round(Math.max(250, vh * .3)) : 0;   /* once all three are in view they stay put for a couple more wheel turns */
    var pv = run ? (th + run + hold) + 'px' : '';
    if (pin.style.getPropertyValue('--re-pin') !== pv) { if (pv) pin.style.setProperty('--re-pin', pv); else pin.style.removeProperty('--re-pin'); }
    if (track.style.getPropertyValue('--re-top') !== top + 'px') track.style.setProperty('--re-top', top + 'px');
    var p = run ? UMMMFG.clamp((top - pin.getBoundingClientRect().top) / run, 0, 1) : 1;
    offset = UMMMFG.clamp(over * p + manual, 0, over);
    manual = offset - over * p;                        /* a push past either end is not stored up */
    var t = tS - offset;
    row.style.transform = Math.abs(t) > .05 ? 'translate3d(' + t.toFixed(1) + 'px,0,0)' : '';
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* trackpad sideways swipe or Shift + wheel */
  track.addEventListener('wheel', function (e) {
    if (!wide.matches) return;
    var dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!dx) return;
    var before = offset;
    manual += dx; update();
    if (offset !== before) e.preventDefault();        /* keep the browser's back/forward swipe out of it */
  }, { passive: false });

  /* drag with the mouse (or a finger on a large touch screen) */
  var drag = null;
  row.querySelectorAll('img').forEach(function (im) { im.draggable = false; });
  track.addEventListener('pointerdown', function (e) {
    if (!wide.matches || e.button !== 0) return;
    drag = { x: e.clientX, m: manual, id: e.pointerId, moved: false };
  });
  track.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 4) return;
    if (!drag.moved) { drag.moved = true; track.setPointerCapture(drag.id); track.classList.add('is-drag'); }
    manual = drag.m - dx; update();
  });
  function endDrag() { if (!drag) return; drag = null; track.classList.remove('is-drag'); }
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);
  update();
});

/* ---------- 3a · What we enable ---------- */
UMMMFG.init('enable', function (root) {
  var t = root.querySelector('.en__title');
  UMMMFG.watch(t);
});

/* ---------- 3b · Capabilities ---------- */
UMMMFG.init('capabilities', function (root) {
  /* build each card's rings and chips (chips sit on a circle, first one to the right) */
  root.querySelectorAll('.cap__card').forEach(function (card) {
    var chips = card.getAttribute('data-chips').split('|').filter(Boolean);
    var html = '<div class="blur"></div><div class="ring r1"></div><div class="ring r2"></div><div class="ring r3"></div>';
    /* the pills orbit the middle ring (160px of 553) and stay upright, as in the reference; they start where the design puts them */
    chips.forEach(function (c, k) {
      html += '<span class="chip" data-a="' + (k / chips.length * Math.PI * 2).toFixed(4) + '">' + c + '</span>';
    });
    var core = card.getAttribute('data-core');       /* cards 2–4: the reference's shape; card 1: the Figma icon (data-icon) */
    html += '<div class="core">' + (core ? '<svg viewBox="0 0 200 200" aria-hidden="true"><path d="' + core + '"' + (card.hasAttribute('data-evenodd') ? ' fill-rule="evenodd"' : '') + '/></svg>' : '<img decoding="async" src="' + card.getAttribute('data-icon') + '" alt="">') + '</div><div class="veil veil--a"></div><div class="veil veil--b"></div>';
    card.innerHTML = html;
  });

  if ('IntersectionObserver' in window) new IntersectionObserver(function (l) { live = l[0].isIntersecting; root.classList.toggle('is-live', live); }).observe(root);
  else { live = true; root.classList.add('is-live'); }
  /* the pills orbit slowly (one turn in 70 s, as in the reference) — only the card in front on desktop, every card on phones, only while on screen */
  var live = false, spin = 0, lastT = 0, TURN = 70000;
  var chipSets = [].slice.call(root.querySelectorAll('.cap__card')).map(function (card) { return { card: card, item: card.closest('.cap__item'), chips: [].slice.call(card.querySelectorAll('.chip')) }; });
  function placeChips(set) {
    var R = set.card.offsetWidth * 0.2893;
    set.chips.forEach(function (ch) {
      var a = +ch.getAttribute('data-a') + spin;
      ch.style.transform = 'translate3d(' + (Math.cos(a) * R).toFixed(2) + 'px,' + (Math.sin(a) * R).toFixed(2) + 'px,0)';
    });
  }
  function orbit(t) {
    if (!root.isConnected) return;                   /* section removed (e.g. Elementor re-render): stop */
    requestAnimationFrame(orbit);
    var dt = lastT ? Math.min(t - lastT, 100) : 0; lastT = t;
    if (!live || UMMMFG.reduced) return;
    spin += dt / TURN * Math.PI * 2;
    var phone = !window.matchMedia('(min-width: 1025px)').matches;
    chipSets.forEach(function (set) { if (phone || set.item.classList.contains('is-active')) placeChips(set); });
  }
  chipSets.forEach(placeChips);
  window.addEventListener('resize', function () { chipSets.forEach(placeChips); });
  requestAnimationFrame(orbit);
  var track = root.querySelector('.cap__track');
  var pin = root.querySelector('.cap__pin');
  var items = [].slice.call(root.querySelectorAll('.cap__item'));
  var cards = items.map(function (it) { return it.querySelector('.cap__card'); });
  var wide = window.matchMedia('(min-width: 1025px)');
  var STEP = 0.55;                                   /* screen heights of scroll per card */
  function size() {
    if (!wide.matches) { track.style.height = ''; return; }
    track.style.height = (pin.offsetHeight + window.innerHeight * (STEP * (items.length - 1) + 0.25)) + 'px';
  }
  var ticking = false, last = -1;
  function update() {
    ticking = false;
    var p = 0;
    if (wide.matches) {
      var top = parseFloat(getComputedStyle(pin).top) || 0;
      var scrolled = top - track.getBoundingClientRect().top;
      p = UMMMFG.clamp(scrolled / (window.innerHeight * STEP), 0, items.length - 1);
    }
    /* a short rest on each card, the change in between */
    var base = Math.floor(p), fr = p - base;
    fr = UMMMFG.clamp((fr - .12) / .76, 0, 1); fr = fr * fr * (3 - 2 * fr);
    p = Math.min(items.length - 1, base + fr);
    var active = Math.round(p);
    /* as in the reference: the next card rises from below and covers the one in front, which stays,
       stepping back a little (smaller, a touch higher), so the cards build up into a stack */
    var rise = window.innerHeight * 0.85;
    if (wide.matches) cards.forEach(function (c, k) {
      var d = k - p;
      if (d > 0) {                                     /* still to come: waits below, then slides up over the front card */
        c.style.transform = 'translate3d(0,' + (Math.min(d, 1) * rise).toFixed(1) + 'px,0)';
        c.style.opacity = d >= 1 ? 0 : 1;
      } else {                                         /* arrived: stays put, a little smaller and higher as the next ones cover it */
        var bk = Math.min(-d, 3);
        c.style.transform = 'translate3d(0,' + (-bk * 14).toFixed(1) + 'px,0) scale(' + (1 - bk * .04).toFixed(3) + ')';
        c.style.opacity = 1;
      }
      c.style.zIndex = 10 + k;
    });
    if (active !== last) {
      last = active;
      items.forEach(function (it, k) { it.classList.toggle('is-active', k === active); });
    }
  }
  /* phones/tablets: a stack held by the page itself (sticky). Each item stops once its bottom is on screen
     (or 20px under the top if it is short), the next slides up over it, and the covered one steps back and fades. */
  var stackVH = 0, stackW = 0;
  function stackSize() {
    var on = !wide.matches && !UMMMFG.reduced;
    root.classList.toggle('is-stack', on);
    if (!on) { items.forEach(function (it) { ['--st', '--cs', '--cf', '--co'].forEach(function (v) { it.style.removeProperty(v); }); }); return; }
    /* phone toolbars change the height a little while scrolling: ignore that, re-measure on real changes */
    if (window.innerWidth === stackW && Math.abs(window.innerHeight - stackVH) < 120) return;
    stackW = window.innerWidth; stackVH = window.innerHeight;
    items.forEach(function (it, k) {
      it._st = Math.min(20 + k * 12, stackVH - it.offsetHeight - 16);
      it.style.setProperty('--st', it._st + 'px');
      it.style.setProperty('--co', Math.max(0, 20 - it._st) + 'px');
    });
  }
  function stackUpdate() {
    if (!root.classList.contains('is-stack')) return;
    items.forEach(function (it, k) {
      var n = items[k + 1];
      if (!n) return;
      var cover = UMMMFG.clamp((stackVH - n.getBoundingClientRect().top) / (stackVH - n._st), 0, 1);
      it.style.setProperty('--cs', (1 - cover * .06).toFixed(4));
      it.style.setProperty('--cf', (1 - cover * .6).toFixed(3));
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function () { update(); stackUpdate(); }); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { size(); stackSize(); onScroll(); });
  size(); update(); stackSize(); stackUpdate();
  window.addEventListener('load', function () { stackW = 0; stackSize(); stackUpdate(); });   /* images and fonts in: heights final */
});

/* ---------- 4 · The next model ---------- */
UMMMFG.init('model');

/* ---------- 5 · Architecture: the lines of the diagram ----------
   Draws the lines from a row of boxes (tops) into the round AI hub and out to a row of cards (bottoms).
   o: { map, svg, hub, tops, bottoms, after }. Gives { wires: [{ path, len, kind: 'a' (in) | 's' (out), k }],
   pulses: [circle, circle], draw }. Each page's own script lights the lines and moves the pulses.
   o.across: [left element, right element] runs the flow left to right on wide screens: tops is then the column on
   the left, bottoms the column on the right, and the lines meet the hub at those two elements.
   o.more(add, box) can add a page's own lines (add(kind, k, points)). */
UMMMFG.flowLines = function (o) {
  var NS = 'http://www.w3.org/2000/svg', wideQ = window.matchMedia('(min-width: 1025px)');
  var f = { wires: [], pulses: [], draw: draw };
  function el(n, a) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); return e; }
  /* a line through the given points, with rounded corners */
  function route(pts, R) {
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      var p = pts[i], a = pts[i - 1], b = pts[i + 1];
      var l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]), r = Math.min(R || 14, l1 / 2, l2 / 2);
      d += ' L' + (p[0] - (p[0] - a[0]) / l1 * r).toFixed(1) + ' ' + (p[1] - (p[1] - a[1]) / l1 * r).toFixed(1)
        + ' Q' + p[0] + ' ' + p[1] + ' ' + (p[0] + (b[0] - p[0]) / l2 * r).toFixed(1) + ' ' + (p[1] + (b[1] - p[1]) / l2 * r).toFixed(1);
    }
    var z = pts[pts.length - 1];
    return d + ' L' + z[0] + ' ' + z[1];
  }
  /* wide screens: down, a level run, then down into the circle (or the card) */
  function curve(x1, y1, x2, y2) {
    if (Math.abs(x2 - x1) < 6) return 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2;
    var my = Math.round(y1 + (y2 - y1) * .5);
    return route([[x1, y1], [x1, my], [x2, my], [x2, y2]], 36);
  }
  function draw() {
    if (!o.svg.getBoundingClientRect().width) return;
    var M = o.map.getBoundingClientRect(), H = o.hub.getBoundingClientRect();
    var W = M.width, cx = H.left + H.width / 2 - M.left, top = H.top - M.top, bot = H.bottom - M.top;
    var wide = wideQ.matches, G = 10, R = wide ? 5 : 4, side = wide && o.across;
    o.svg.setAttribute('viewBox', '0 0 ' + W + ' ' + M.height);
    o.svg.innerHTML = ''; f.wires = [];
    var gIn = el('g', {}), gOut = el('g', {}), gEnd = el('g', {});
    o.svg.appendChild(gIn); o.svg.appendChild(gOut); o.svg.appendChild(gEnd);
    function add(g, kind, k, d, x, y) {
      var p = el('path', { d: d }), c = { cx: x, cy: y, r: R, 'class': 'end' };
      c['data-' + kind] = k;
      g.appendChild(p); gEnd.appendChild(el('circle', c));
      f.wires.push({ path: p, kind: kind, k: k });
    }
    var box = function (e) { var r = e.getBoundingClientRect(); return { l: r.left - M.left, r: r.right - M.left, t: r.top - M.top, b: r.bottom - M.top, y: r.top + r.height / 2 - M.top }; };
    if (side) {
      var i = box(side[0]), j = box(side[1]);
      o.tops.forEach(function (e, k) { var a = box(e), mx = (a.r + i.l) / 2; add(gIn, 'a', k, route([[a.r, a.y], [mx, a.y], [mx, i.y], [i.l, i.y]], 28), a.r, a.y); });
      o.bottoms.forEach(function (e, k) { var a = box(e), mx = (a.l + j.r) / 2; add(gOut, 's', k, route([[j.r, j.y], [mx, j.y], [mx, a.y], [a.l, a.y]], 28), a.l, a.y); });
      gEnd.appendChild(el('circle', { cx: i.l, cy: i.y, r: R, 'class': 'end on' }));
      gEnd.appendChild(el('circle', { cx: j.r, cy: j.y, r: R, 'class': 'end on' }));
      if (o.more) o.more(function (kind, k, pts) { var z = pts[pts.length - 1]; add(gOut, kind, k, route(pts, 22), z[0], z[1]); }, box);
      return finish();
    }
    /* phones/tablets: the boxes stack, so the lines go round them in the side margins (10px outside the boxes):
       from each top box's outer side down to the hub, and from the hub out to each card's side */
    o.tops.forEach(function (a, k) {
      var r = a.getBoundingClientRect(), mid = r.left + r.width / 2 - M.left, x, y;
      if (wide) { x = mid; y = r.bottom - M.top; add(gIn, 'a', k, curve(x, y, cx, top), x, y); return; }
      var left = mid < W / 2, gx = left ? -G : W + G;
      x = left ? r.left - M.left : r.right - M.left; y = r.top + r.height / 2 - M.top;
      add(gIn, 'a', k, route([[x, y], [gx, y], [gx, top - 22], [cx, top - 22], [cx, top]]), x, y);
    });
    o.bottoms.forEach(function (s, k) {
      var r = s.getBoundingClientRect(), mid = r.left + r.width / 2 - M.left, x, y;
      if (wide) { x = mid; y = r.top - M.top; add(gOut, 's', k, curve(cx, bot, x, y), x, y); return; }
      var left = mid < W / 2 || r.width > W * .7, gx = left ? -G : W + G;
      x = left ? r.left - M.left : r.right - M.left; y = r.top - M.top + Math.min(44, r.height / 2);
      add(gOut, 's', k, route([[cx, bot], [cx, bot + 15], [gx, bot + 15], [gx, y], [x, y]]), x, y);
    });
    gEnd.appendChild(el('circle', { cx: cx, cy: top, r: R, 'class': 'end on' }));
    gEnd.appendChild(el('circle', { cx: cx, cy: bot, r: R, 'class': 'end on' }));
    finish();
    function finish() {
      f.wires.forEach(function (w) { w.len = w.path.getTotalLength(); });
      f.pulses = [el('circle', { r: R, 'class': 'pulse' }), el('circle', { r: R, 'class': 'pulse' })];
      f.pulses.forEach(function (p) { p.style.opacity = 0; o.svg.appendChild(p); });
      o.after();
    }
  }
  return f;
};

/* ---------- 6 · Relevant work ---------- */
UMMMFG.init('work', function (root) {
  var track = root.querySelector('.wo__track');
  var pin = root.querySelector('.wo__pin');
  var cards = [].slice.call(root.querySelectorAll('.wo__card'));
  var wide = window.matchMedia('(min-width: 1025px)');
  var STEP = 0.6;
  var deck = root.querySelector('.wo__deck');
  function size() {
    cards.forEach(function (c) { c.style.height = ''; }); deck.style.height = '';
    if (!wide.matches) { track.style.height = ''; return; }
    /* the cards keep the design's shape; if one card's words would not fit with room under its button
       (small laptops), all three grow to the same height so the stack stays even */
    var h = cards[0].offsetHeight, need = 0;
    cards.forEach(function (c) { var t = c.querySelector('.wo__txt .mfg-btn'); need = Math.max(need, t.offsetTop + t.offsetHeight + c.offsetWidth * .05); });
    if (need > h) {
      cards.forEach(function (c) { c.style.height = Math.ceil(need) + 'px'; });
      deck.style.height = Math.ceil(need * 690 / 617) + 'px';
    }
    track.style.height = (pin.offsetHeight + window.innerHeight * (STEP * (cards.length - 1) + 0.2)) + 'px';
  }
  var ticking = false;
  function update() {
    ticking = false;
    if (!wide.matches) { cards.forEach(function (c, k) { c.style.transform = ''; c.style.opacity = ''; c.style.zIndex = ''; c.style.pointerEvents = ''; }); return; }
    var top = parseFloat(getComputedStyle(pin).top) || 0;
    var p = UMMMFG.clamp((top - track.getBoundingClientRect().top) / (window.innerHeight * STEP), 0, cards.length - 1);
    /* a short rest on each card, the change in between */
    var base = Math.floor(p), fr = p - base;
    fr = UMMMFG.clamp((fr - .12) / .76, 0, 1); fr = fr * fr * (3 - 2 * fr);
    p = Math.min(cards.length - 1, base + fr);
    /* the next card rises from below and covers the one in front; that one steps back DOWN into the
       Figma's layers under the front card (10.5% lower at 95.1%, then 21.6% lower at 89.7%), so the
       stack builds up under the card, as in the design. Nothing is stacked at the start. */
    var rise = window.innerHeight * 0.85;
    var SLOT = [[0, 1], [10.5, .951], [21.6, .897]];
    cards.forEach(function (c, k) {
      var d = k - p;
      if (d > 0) {
        c.style.transform = 'translate3d(0,' + (Math.min(d, 1) * rise).toFixed(1) + 'px,0)';
        c.style.opacity = d >= 1 ? 0 : 1;
      } else {
        var bk = Math.min(-d, 2), i = Math.min(1, Math.floor(bk)), t = bk - i, a = SLOT[i], b = SLOT[i + 1];
        c.style.transform = 'translate3d(0,' + (a[0] + (b[0] - a[0]) * t).toFixed(2) + '%,0) scale(' + (a[1] + (b[1] - a[1]) * t).toFixed(4) + ')';
        c.style.opacity = 1;
      }
      c.style.zIndex = 10 + k;
      c.style.pointerEvents = Math.abs(d) < .5 ? 'auto' : 'none';
    });
  }
  /* phones/tablets: a stack held by the page itself (sticky). Each card stops once its bottom is on screen
     (or 20px under the top if it is short), the next slides up over it, and the covered one steps back a little. */
  var stackVH = 0, stackW = 0;
  function stackSize() {
    var on = !wide.matches && !UMMMFG.reduced;
    root.classList.toggle('is-stack', on);
    if (!on) { cards.forEach(function (c) { c.style.removeProperty('--st'); c.style.removeProperty('--cs'); }); return; }
    /* phone toolbars change the height a little while scrolling: ignore that, re-measure on real changes */
    if (window.innerWidth === stackW && Math.abs(window.innerHeight - stackVH) < 120) return;
    stackW = window.innerWidth; stackVH = window.innerHeight;
    cards.forEach(function (c, k) {
      c._st = Math.min(20 + k * 12, stackVH - c.offsetHeight - 16);
      c.style.setProperty('--st', c._st + 'px');
      c.style.setProperty('--co', Math.max(0, 20 - c._st) + 'px');   /* step back towards the top of the screen */
    });
  }
  function stackUpdate() {
    if (!root.classList.contains('is-stack')) return;
    cards.forEach(function (c, k) {
      var n = cards[k + 1];
      if (!n) return;
      var cover = UMMMFG.clamp((stackVH - n.getBoundingClientRect().top) / (stackVH - n._st), 0, 1);
      c.style.setProperty('--cs', (1 - cover * .06).toFixed(4));
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function () { update(); stackUpdate(); }); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { size(); stackSize(); onScroll(); });
  size(); update(); stackSize(); stackUpdate();
  window.addEventListener('load', function () { size(); onScroll(); stackW = 0; stackSize(); stackUpdate(); });
  /* re-measure when the words change size (late fonts, resizes), so the even card height is always right */
  if (window.ResizeObserver) { var rsz; var ro = new ResizeObserver(function () { clearTimeout(rsz); rsz = setTimeout(function () { if (!root.isConnected) { ro.disconnect(); return; } size(); onScroll(); }, 80); });
    cards.forEach(function (c) { [].forEach.call(c.querySelectorAll('.wo__txt > *'), function (e) { ro.observe(e); }); }); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { size(); onScroll(); });   /* images loaded: heights final */
});

/* ---------- 7 · Who we work with ---------- */
UMMMFG.init('contexts', function (root) {
  var items = [].slice.call(root.querySelectorAll('.cx__item'));
  var pics = [].slice.call(root.querySelectorAll('.cx__pics img'));
  var bars = items.map(function (it) { return it.querySelector('.cx__line i'); });
  var DWELL = 5000, cur = 0, auto = true, start = 0, visible = false;
  function open(k) {
    cur = k; start = performance.now();
    items.forEach(function (it, j) { it.classList.toggle('is-open', j === k); it.querySelector('.cx__q').setAttribute('aria-expanded', j === k); });
    pics.forEach(function (p, j) { p.classList.toggle('is-on', j === k); });
    bars.forEach(function (b, j) { if (j !== k) b.style.width = '0%'; });   /* only the open title has a black line */
  }
  items.forEach(function (it, k) {
    it.querySelector('.cx__q').addEventListener('click', function () { auto = false; open(k); bars[k].style.width = '100%'; });
  });
  /* the black line fills while each context is on show, then the next one opens */
  function tick(now) {
    if (!root.isConnected) return;                   /* section removed (e.g. Elementor re-render): stop */
    requestAnimationFrame(tick);
    if (!auto || !visible || UMMMFG.reduced) return;
    var f = Math.min(1, (now - start) / DWELL);
    bars[cur].style.width = (f * 100).toFixed(2) + '%';      /* the line above the open title fills, then the next one opens */
    if (f >= 1) open((cur + 1) % items.length);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (l) { var v = l[0].isIntersecting; if (v && !visible) start = performance.now(); visible = v; }, { threshold: .4 }).observe(root.querySelector('.cx__grid'));
  }
  open(0);
  bars[0].style.width = UMMMFG.reduced ? '100%' : '0%';

  /* wide screens: the picture is as tall as the list with its longest context open, so it fits beside the words, centred */
  var list = root.querySelector('.cx__list'), wide = window.matchMedia('(min-width: 1025px)');
  function fitPic() {
    if (!root.isConnected) return;
    if (!wide.matches) { root.style.removeProperty('--cx-pic'); return; }
    var closed = list.offsetHeight, most = 0;
    items.forEach(function (it) { var a = it.querySelector('.cx__a'); closed -= a.offsetHeight; most = Math.max(most, a.firstElementChild.scrollHeight); });
    root.style.setProperty('--cx-pic', Math.round((closed + most) * .8 * 615 / 630) + 'px');   /* 80% of the list's height, centred on it */
  }
  var fz; function later() { clearTimeout(fz); fz = setTimeout(fitPic, 100); }
  window.addEventListener('resize', later);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPic);
  window.addEventListener('load', fitPic);
  fitPic();
  requestAnimationFrame(tick);
});

/* ---------- 8 · How AI is impacting the industry ---------- */
UMMMFG.init('ai-decisions', function (root) {
  var items = [].slice.call(root.querySelectorAll('.ad__item'));
  items.forEach(function (it) {
    it.querySelector('.ad__q').addEventListener('click', function () {
      var open = !it.classList.contains('is-open');
      items.forEach(function (o) { o.classList.remove('is-open'); o.querySelector('.ad__q').setAttribute('aria-expanded', 'false'); });
      if (open) { it.classList.add('is-open'); it.querySelector('.ad__q').setAttribute('aria-expanded', 'true'); }
    });
  });
});

/* ---------- 9 · From pilots to operating impact ---------- */
UMMMFG.init('make-ai', function (root) {
  /* The zoom, after the reference page (MfgRolloutZoom): one scale per step, from the pilot
     machine out to all five plants. Wide screens: the panel and steps hold while the page
     scroll moves the camera. Phones/tablets: it plays a step every few seconds while on screen.
     Tabs and steps can be picked. Reduced motion: it changes only when picked. */
  var track = root.querySelector('.mk__track');
  var pin = root.querySelector('.mk__pin');
  var panel = root.querySelector('.mk__panel');
  var stage = root.querySelector('.mk__stage');
  var fx = root.querySelector('.mk-fx');
  var tabs = [].slice.call(root.querySelectorAll('.mk__tabs button'));
  var dot = root.querySelector('.mk__track-dot i');
  var steps = [].slice.call(root.querySelectorAll('.mk__step'));
  var chipsEl = root.querySelector('.mk__chips');
  var CHIPS = steps.map(function (s) { return s.getAttribute('data-chips').split('|'); });   /* the words on the picture at each step, from the page */
  /* the camera's framings, in the drawing's own pixels: Machine is exactly the Figma view */
  var WIDE = [{ cx: 1453.5, cy: 623.5, w: 1361, h: 531 }, { cx: 1454, cy: 700, w: 1520, h: 600 }, { cx: 1454.5, cy: 864.5, w: 1300, h: 860 }, { cx: 1454.5, cy: 906.5, w: 3000, h: 1880 }];
  var TALL = [{ cx: 1454.5, cy: 700, w: 900, h: 420 }, { cx: 1454.5, cy: 730, w: 940, h: 520 }, { cx: 1454.5, cy: 864.5, w: 920, h: 720 }, { cx: 1454.5, cy: 906.5, w: 2909, h: 1813 }];
  /* a page with its own drawing brings its own framings: data-wide / data-tall = "cx,cy,w,h|..." for the four steps */
  var own = function (n, d) { var v = stage.getAttribute(n); return v ? v.split('|').map(function (s) { var q = s.split(',').map(Number); return { cx: q[0], cy: q[1], w: q[2], h: q[3] }; }) : d; };
  WIDE = own('data-wide', WIDE); TALL = own('data-tall', TALL);
  var STOPS = [[0, .1], [.28, .38], [.56, .66], [.84, 1]];   /* scroll → scale: a rest at each, the pull between */
  var wide = window.matchMedia('(min-width: 1025px)');
  var clamp = function (v) { return Math.min(1, Math.max(0, v)); };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var L = 0, target = 0, lvl = -1, pinned = false, live = false, auto = true, t0 = 0, DWELL = 3000;

  /* the progress line: step k's column fills by f (0..1); the earlier ones stay full */
  function bar(k, f) {
    f = clamp(f);
    root.style.setProperty('--bk', k); root.style.setProperty('--bf', f.toFixed(4));
    steps.forEach(function (s, j) { s.style.setProperty('--sf', j < k ? 1 : j > k ? 0 : f.toFixed(4)); });   /* phones/tablets: a line per step */
    if (k !== shown) { shown = k; slide(); }
  }
  /* phones: the step carousel shows step k; the hidden ones are skipped by keyboard and screen readers */
  var phone = window.matchMedia('(max-width: 600px)'), shown = 0;
  function slide() {
    root.style.setProperty('--mk-k', shown);
    steps.forEach(function (s, j) { if (phone.matches && j !== shown) s.setAttribute('inert', ''); else s.removeAttribute('inert'); });
  }
  /* where on the scroll each step hands over to the next (the middle of each pull), for the held version */
  var EDGE = [0, (STOPS[0][1] + STOPS[1][0]) / 2, (STOPS[1][1] + STOPS[2][0]) / 2, (STOPS[2][1] + STOPS[3][0]) / 2, 1];
  function level(p) {
    for (var k = 0; k < STOPS.length; k++) {
      if (p <= STOPS[k][1]) return k;
      var n = STOPS[k + 1];
      if (n && p < n[0]) return k + ease((p - STOPS[k][1]) / (n[0] - STOPS[k][1]));
    }
    return STOPS.length - 1;
  }
  function render() {
    var W = panel.clientWidth, H = panel.clientHeight;
    if (!W || !H) return;
    var aspect = W / H, F = aspect < 1.6 ? TALL : WIDE;
    var k = Math.min(F.length - 2, Math.floor(L)), t = L - k, a = F[k], b = F[k + 1];
    var lerp = function (x, y) { return x + (y - x) * t; };
    var loglerp = function (x, y) { return Math.exp(lerp(Math.log(x), Math.log(y))); };
    var w = loglerp(a.w, b.w), h = loglerp(a.h, b.h), cx = lerp(a.cx, b.cx), cy = lerp(a.cy, b.cy);
    var s = W / Math.max(w, h * aspect);
    var y0 = aspect < 1.6 ? 22 : 0;                       /* tall panels: keep the tabs off the drawing */
    stage.style.transform = 'translate(' + (W / 2 - cx * s).toFixed(1) + 'px,' + (H / 2 - cy * s + y0).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
    /* each scale's detail, only around its own framing */
    stage.style.setProperty('--o0', clamp(1 - (L - .5) * 1.6).toFixed(3));
    stage.style.setProperty('--o1', clamp(1 - Math.abs(L - 1) * 1.8).toFixed(3));
    stage.style.setProperty('--o2', clamp(1 - Math.abs(L - 2) * 1.8).toFixed(3));
    stage.style.setProperty('--o3', clamp((L - 1.6) / .8).toFixed(3));
    stage.style.setProperty('--pin', clamp(1.8 - L * 1.1).toFixed(3));
    root.style.setProperty('--L', L.toFixed(3));
    /* the dot under the tabs glides with the camera */
    var c = tabs.map(function (b) { return b.offsetLeft + b.offsetWidth / 2; }), kk = Math.min(2, Math.floor(L));
    dot.style.transform = 'translateX(' + (c[kk] + (c[kk + 1] - c[kk]) * (L - kk) - 14).toFixed(1) + 'px)';
    var i = Math.round(L);
    if (i !== lvl) {
      lvl = i;
      panel.setAttribute('data-level', i);
      tabs.forEach(function (b, j) { b.classList.toggle('is-on', j === i); b.setAttribute('aria-pressed', j === i); });
      steps.forEach(function (s, j) { s.classList.toggle('is-on', j === i); });
      chipsEl.innerHTML = CHIPS[i].map(function (x, j) { return '<span' + (i === 0 && j === 0 ? ' class="is-on"' : '') + ' style="--k:' + j + '">' + x + '</span>'; }).join('');
    }
  }

  /* wide screens: pin and follow the page scroll */
  function size() {
    pinned = wide.matches && !UMMMFG.reduced;
    root.classList.toggle('is-pin', pinned);
    if (!pinned) { track.style.height = ''; pin.style.removeProperty('--pin-h'); return; }
    var top = parseFloat(getComputedStyle(pin).top) || 0;
    pin.style.setProperty('--pin-h', 'auto');
    panel.style.flex = 'none'; panel.style.height = (panel.clientWidth * 531 / 1361) + 'px';
    var natural = pin.offsetHeight;
    panel.style.flex = ''; panel.style.height = '';
    var ph = Math.min(natural, window.innerHeight - top - 24);
    var figmaH = panel.clientWidth * 531 / 1361, panelH = figmaH - (natural - ph);
    if (panelH < Math.max(300, figmaH * .6)) {          /* short window: the panel would be too small to read, so no hold; */
      pinned = false; root.classList.remove('is-pin');   /* the section scrolls at full size and plays by itself */
      track.style.height = ''; pin.style.removeProperty('--pin-h'); return;
    }
    pin.style.setProperty('--pin-h', ph + 'px');
    track.style.height = (ph + window.innerHeight * 2.4) + 'px';
  }
  function fromScroll() {
    if (!pinned) return;
    var top = parseFloat(getComputedStyle(pin).top) || 0;
    var room = track.offsetHeight - pin.offsetHeight;
    var p = clamp((top - track.getBoundingClientRect().top) / room);
    L = target = level(p);
    var k = 0; while (k < 3 && p >= EDGE[k + 1]) k++;
    bar(k, (p - EDGE[k]) / (EDGE[k + 1] - EDGE[k]));   /* the line follows the scroll, filling each step's column */
    render();
  }
  var ticking = false;
  window.addEventListener('scroll', function () { if (pinned && !ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; fromScroll(); }); } }, { passive: true });
  window.addEventListener('resize', function () { size(); fromScroll(); render(); slide(); });

  /* pick a scale: wide screens scroll to its rest; elsewhere the camera goes there */
  function go(s) {
    if (pinned) {
      var top = parseFloat(getComputedStyle(pin).top) || 0;
      var room = track.offsetHeight - pin.offsetHeight;
      var y = track.getBoundingClientRect().top + window.pageYOffset - top + room * (STOPS[s][0] + STOPS[s][1]) / 2;
      window.scrollTo({ top: y, behavior: 'smooth' });
      return;
    }
    auto = false; target = s; bar(s, 1);
    if (UMMMFG.reduced) { L = s; render(); }
  }
  tabs.forEach(function (b, j) { b.addEventListener('click', function () { go(j); }); });
  steps.forEach(function (b, j) { b.addEventListener('click', function () { go(j); }); });
  /* phone arrows and swipe: previous / next step (wraps round) */
  root.querySelector('.mk__prev').addEventListener('click', function () { go((target + 3) % 4); });
  root.querySelector('.mk__next').addEventListener('click', function () { go((target + 1) % 4); });
  var sx = null, sy = 0, stepsEl = root.querySelector('.mk__steps');
  stepsEl.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  stepsEl.addEventListener('touchend', function (e) {
    if (sx === null || !phone.matches) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go((target + (dx < 0 ? 1 : 3)) % 4);
  }, { passive: true });

  /* phones/tablets: a step every few seconds while on screen; the camera eases to it */
  var last = 0;
  function loop(now) {
    if (!root.isConnected) return;
    requestAnimationFrame(loop);
    var dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
    if (pinned || !live || UMMMFG.reduced) return;
    if (auto) {
      if (!t0) t0 = now;
      if (now - t0 > DWELL) { t0 = now; target = (target + 1) % 4; }
      bar(target, (now - t0) / DWELL);                  /* the line fills the step's column while it shows, then moves on */
    }
    if (Math.abs(target - L) > .001) { L += (target - L) * Math.min(1, dt * 2.6); if (Math.abs(target - L) < .002) L = target; render(); }
  }
  if ('IntersectionObserver' in window) {
    /* plays while any of the section is on screen (on phones the steps sit below the picture, so not only the picture) */
    new IntersectionObserver(function (l) {
      var on = l[0].isIntersecting;
      if (on && !live) t0 = 0;
      live = on; root.classList.toggle('is-live', live);
    }, { rootMargin: '-12% 0px' }).observe(root);
    /* the picture's own motion only while the picture shows */
    new IntersectionObserver(function (l) {
      if (fx.pauseAnimations) { if (l[0].isIntersecting && !UMMMFG.reduced) fx.unpauseAnimations(); else fx.pauseAnimations(); }
    }, { threshold: .2 }).observe(panel);
  }
  size(); fromScroll(); render(); slide();
  requestAnimationFrame(loop);
});

/* ---------- 10 · Work with UMM ---------- */
UMMMFG.init('cta', function (root) {
  var art = root.querySelector('.ct__art');
  if (!('IntersectionObserver' in window) || UMMMFG.reduced) { art.classList.add('is-in'); return; }
  var io = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { art.classList.add('is-in'); io.disconnect(); } }, { threshold: .3 });
  io.observe(art);
});
