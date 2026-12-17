/* ==========================================================================
   Education: the two parts that belong to this industry only,
   the hero's 3D cap on its books and the architecture walk-through.
   Load after umm-industry.js. Styles: assets/css/industry/education.css
   ========================================================================== */

/* ---------- 1 · Hero: the cap on a stack of books ---------- */
UMMMFG.init('hero', function (root) {
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('is-on'); }); });

  /* A graduation cap resting on three books, in the same polished metal as the Manufacturing shaft, the Telecom
     mast and the Fintech bank. The books slide in one by one, the cap lands on top and its tassel swings; then it
     turns slowly while four small spheres circle it (access, learning, belonging, progress).
     Hover (or tap) lifts it into an exploded view. Reduced motion, no WebGL or a failed download: the still picture stays. */
  var wrap = root.querySelector('.art__shaft');
  var canvas = wrap && wrap.querySelector('canvas');
  if (!canvas || UMMMFG.reduced) return;
  var go = function () {
    Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js')])
      .then(function (m) { eduCap(m[0], m[1].RoomEnvironment, root, wrap, canvas); }).catch(function () {});
  };
  if (document.readyState === 'complete') setTimeout(go, 50);
  else window.addEventListener('load', function () { setTimeout(go, 50); }, { once: true });
});

function eduCap(THREE, RoomEnvironment, root, wrap, canvas) {
  var TAU = Math.PI * 2;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  var scene = new THREE.Scene();
  var pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 3.6, 15.4);
  camera.lookAt(0, 0.1, 0);
  var key = new THREE.DirectionalLight('#ffffff', 1.8); key.position.set(-4, 6, 6); scene.add(key);
  var rim = new THREE.DirectionalLight('#d1e7ff', 1.4); rim.position.set(5, -2, -4); scene.add(rim);

  var M = {
    steel: new THREE.MeshStandardMaterial({ color: '#c7cbd3', metalness: 1, roughness: 0.26 }),
    bright: new THREE.MeshStandardMaterial({ color: '#e9ecf2', metalness: 1, roughness: 0.14 }),
    dark: new THREE.MeshStandardMaterial({ color: '#4c4f5a', metalness: 1, roughness: 0.32 }),
    shell: new THREE.MeshStandardMaterial({ color: '#fbfbff', metalness: 0.12, roughness: 0.28 }),
    lilac: new THREE.MeshStandardMaterial({ color: '#cbbcff', metalness: 0.55, roughness: 0.3 }),
    indigo: new THREE.MeshStandardMaterial({ color: '#5a55cf', metalness: 0.6, roughness: 0.28 }),
    sky: new THREE.MeshStandardMaterial({ color: '#bcd9ff', metalness: 0.55, roughness: 0.3 }),
    board: new THREE.MeshStandardMaterial({ color: '#33305e', metalness: 0.7, roughness: 0.3 }),
    gold: new THREE.MeshStandardMaterial({ color: '#f3d27a', metalness: 0.85, roughness: 0.24 }),
    blossom: new THREE.MeshStandardMaterial({ color: '#ffc4f2', metalness: 0.5, roughness: 0.3 })
  };

  /* ---- shapes ---- */
  function cyl(r, h, mat, seg, rBottom) { return new THREE.Mesh(new THREE.CylinderGeometry(r, rBottom == null ? r : rBottom, h, seg || 48), mat); }
  function at(m, x, y, z) { m.position.set(x, y, z); return m; }
  /* a box with rounded edges: a rounded rectangle pushed out with a small bevel */
  function slab(w, h, d, r, mat) {
    var s = new THREE.Shape(), x = w / 2 - 0.02, y = h / 2 - 0.02;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    var g = new THREE.ExtrudeGeometry(s, { depth: d - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -(d - 0.04) / 2);
    return new THREE.Mesh(g, mat);
  }

  /* ---- a book: two boards and a spine around a block of pages (y: 0 is its middle) ---- */
  function book(w, h, d, cover) {
    var g = new THREE.Group(), t = 0.055;
    g.add(at(slab(w, t, d, 0.02, cover), 0, h / 2 - t / 2, 0));
    g.add(at(slab(w, t, d, 0.02, cover), 0, -h / 2 + t / 2, 0));
    g.add(at(slab(t + 0.03, h, d, 0.02, cover), -w / 2 + (t + 0.03) / 2, 0, 0));
    g.add(at(slab(w - 0.12, h - 2 * t + 0.01, d - 0.1, 0.01, M.shell), 0.03, 0, 0));
    return g;
  }
  var B1 = 0.38, B2 = 0.34, B3 = 0.3, TOP = B1 + B2 + B3;        /* TOP: the top of the stack */

  /* ---- the cap: crown, board, button and a tassel that hangs from one corner ---- */
  var L = 2.05, CROWN = 0.5;
  function crown() {
    var g = new THREE.Group();
    g.add(at(cyl(0.64, CROWN, M.dark, 56, 0.72), 0, CROWN / 2, 0));
    var band = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.035, 12, 64), M.steel); band.rotation.x = Math.PI / 2;
    g.add(at(band, 0, 0.03, 0));
    return g;
  }
  function board() {
    var g = new THREE.Group();
    g.add(at(slab(L, 0.09, L, 0.05, M.board), 0, CROWN + 0.045, 0));
    g.add(at(cyl(0.11, 0.07, M.bright, 32), 0, CROWN + 0.125, 0));
    /* the cord, along the top of the board to its front corner */
    var len = Math.hypot(L / 2 - 0.06, L / 2 - 0.06);
    var cord = cyl(0.02, len, M.gold, 10); cord.rotation.z = Math.PI / 2; cord.rotation.y = -Math.PI / 4;
    g.add(at(cord, (L / 2 - 0.06) / 2, CROWN + 0.11, (L / 2 - 0.06) / 2));
    return g;
  }
  var tassel = new THREE.Group();
  (function () {
    tassel.add(at(cyl(0.018, 0.5, M.gold, 10), 0, -0.25, 0));
    tassel.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), M.gold), 0, -0.5, 0));
    tassel.add(at(cyl(0.04, 0.46, M.gold, 20, 0.12), 0, -0.76, 0));
  })();

  var rig = new THREE.Group(), model = new THREE.Group();
  rig.add(model); scene.add(rig);
  model.position.y = -(TOP + CROWN + 0.2) / 2;
  rig.scale.setScalar(1.95);

  var b1 = book(2.5, B1, 1.76, M.indigo), b2 = book(2.32, B2, 1.62, M.lilac), b3 = book(2.14, B3, 1.5, M.sky);
  b1.rotation.y = 0.06; b2.rotation.y = -0.14; b3.rotation.y = 0.16;
  /* the cap leans a little, as if just set down; the tassel hangs from the corner nearest the viewer */
  var cap = new THREE.Group(), capBoard = board(), corner = new THREE.Group();
  cap.add(crown()); cap.add(capBoard);
  corner.position.set(L / 2 - 0.06, CROWN + 0.1, L / 2 - 0.06); corner.add(tassel); capBoard.add(corner);
  cap.rotation.set(0.1, 0.5, -0.07);

  /* [node, rest place, where it flies in from, where it goes in the exploded view, start (s)] */
  var parts = [
    [b1, [0, B1 / 2, 0], [0, -1.2, 0], [0, -0.5, 0], 0.05],
    [b2, [0.06, B1 + B2 / 2, 0.02], [-1.6, 0, 0], [-0.1, -0.15, 0], 0.22],
    [b3, [-0.04, B1 + B2 + B3 / 2, 0], [1.6, 0, 0], [0.1, 0.2, 0], 0.38],
    [cap, [0, TOP, 0], [0, 2.2, 0], [0, 0.75, 0], 0.6]
  ].map(function (p) { model.add(p[0]); return { node: p[0], rest: p[1], from: p[2], out: p[3], t: p[4] }; });

  /* four small spheres circling the cap: access, learning, belonging, progress */
  var orbit = new THREE.Group(); orbit.rotation.x = 0.24; orbit.position.y = 0.2; rig.add(orbit);
  var R = 1.72;
  var ringMat = new THREE.MeshBasicMaterial({ color: '#4b4bb7', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  var ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.009, 8, 160), ringMat); ring.rotation.x = Math.PI / 2; orbit.add(ring);
  var dots = [M.lilac, M.sky, M.gold, M.blossom].map(function (m, i) {
    var c = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), m);
    c.scale.setScalar(0); orbit.add(c);
    return { node: c, a: i / 4 * TAU };
  });

  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  /* lean after the pointer (mouse only) */
  var lean = { x: 0, y: 0, tx: 0, ty: 0 };
  if (window.matchMedia('(pointer: fine)').matches) {
    root.addEventListener('pointermove', function (e) {
      var b = root.getBoundingClientRect();
      lean.tx = ((e.clientX - b.left) / b.width - 0.5) * 0.35;
      lean.ty = ((e.clientY - b.top) / b.height - 0.5) * 0.22;
    });
    root.addEventListener('pointerleave', function () { lean.tx = 0; lean.ty = 0; });
  }
  /* hover (mouse) or tap (touch): the exploded view */
  var explode = { v: 0, to: 0 };
  wrap.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') explode.to = 1; });
  wrap.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') explode.to = 0; });
  wrap.addEventListener('pointerup', function (e) {
    if (e.pointerType === 'mouse') return;
    var on = !wrap.hasAttribute('data-open');
    wrap.toggleAttribute('data-open', on);
    explode.to = on ? 1 : 0;
  });

  function ease(t) { return 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3); }
  var t0 = 0, last = 0, angle = -0.45, running = false, shown = false, swing = 0, swingV = 0;
  function pose(time, dt) {
    var t = (time - t0) / 1000;
    explode.v += (explode.to - explode.v) * Math.min(1, dt * (explode.to > explode.v ? 4.5 : 3.2));
    var h = explode.v, hs = h * h * (3 - 2 * h);
    parts.forEach(function (p) {
      var f = (t - p.t) / 1.2, k = ease(f);
      p.node.position.set(p.rest[0] + p.from[0] * (1 - k) + p.out[0] * hs, p.rest[1] + p.from[1] * (1 - k) + p.out[1] * hs, p.rest[2] + p.from[2] * (1 - k) + p.out[2] * hs);
      p.node.scale.setScalar(0.82 + 0.18 * Math.min(1, Math.max(0, f)));
    });
    /* the tassel: a damped pendulum, nudged when the cap lands and as the model turns */
    var land = t > 1.55 && t < 1.6 ? 6 : 0;
    swingV += (-swing * 9 - swingV * 1.6 + land + Math.sin(t * 1.1) * 0.35) * dt;
    swing += swingV * dt;
    tassel.rotation.x = swing * 0.35;
    tassel.rotation.z = Math.sin(t * 0.9) * 0.05 + swing * 0.12;
    angle += 0.3 * Math.min(1, Math.max(0, (t - 0.9) / 1.4)) * (1 + 1.2 * hs) * dt;
    model.rotation.y = angle;
    var lit = Math.min(1, Math.max(0, (t - 1.5) / 0.9));
    ringMat.opacity = lit * 0.5;
    orbit.scale.setScalar(1 + 0.12 * hs);
    dots.forEach(function (c, i) {
      var a = c.a + t * 0.42;
      c.node.position.set(Math.cos(a) * R, Math.sin(t * 1.3 + i) * 0.05, Math.sin(a) * R);
      c.node.scale.setScalar(ease((t - 1.5 - i * 0.16) / 0.7));
    });
    lean.x += (lean.tx - lean.x) * 0.05;
    lean.y += (lean.ty - lean.y) * 0.05;
    rig.position.y = Math.sin(t * 0.9) * 0.07 + 0.2;
    rig.rotation.y = lean.x;
    rig.rotation.x = lean.y;
    rig.rotation.z = Math.sin(t * 0.5) * 0.02;
  }
  function frameLoop(now) {
    if (!running) return;
    if (!canvas.isConnected) { running = false; renderer.dispose(); renderer.forceContextLoss(); return; }  /* removed: free the 3D */
    if (!t0) t0 = now;
    var dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    pose(now, dt);
    renderer.render(scene, camera);
    if (!shown) { shown = true; wrap.classList.add('is-3d'); }
    requestAnimationFrame(frameLoop);
  }
  function start() { if (running || document.hidden) return; running = true; last = 0; requestAnimationFrame(frameLoop); }
  function stop() { running = false; }
  var onScreen = false;
  new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; onScreen ? start() : stop(); }).observe(canvas);
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : (onScreen && start()); });
}

/* ---------- 5 · Architecture: one student support case through four steps ----------
   The approved Manufacturing walk-through (manufacturing.js), with the step count taken from the page.
   The look is the shared one (umm-industry.css): cards, the AI hub and the lit lines. One step runs left to right:
   the step lights up → the line reaches AI → AI works on it → the line reaches what the person does. After the last
   step the case runs back round to the first one. The section (.od) fits one screen.
   It starts by itself the first time it is on screen, runs once, then offers Replay. Picking a card, or the
   arrows, stops it there so the visitor can read. Styles: css/industry/education.css */
UMMMFG.init('architecture', function (root) {
  var STEP = 5400, BACK = 2600, AT = { ai: 800, out: 1900, done: 2600 };      /* ms; AT: the moments inside one step */
  var NS = 'http://www.w3.org/2000/svg', LAST;
  var $ = function (s) { return root.querySelector(s); }, all = function (s) { return [].slice.call(root.querySelectorAll(s)); };
  var from = all('.od__from'), to = all('.od__to'), names = all('.ar__ai .lbl'), caps = all('.ar__ai .cap');
  LAST = from.length - 1;
  var map = $('.od__map'), svg = $('.ar__wires'), hub = $('.ar__ai'), sideIn = $('.side--in'), sideOut = $('.side--out'), pill = $('.od__loop span');
  var ctrl = $('.od__ctrl'), play = $('.od__play'), navs = all('.od__nav'), count = $('.od__count'), live = $('.od__live');
  var wideQ = window.matchMedia('(min-width: 861px)');
  var ICON = { play: 'M6 3.6 16 10 6 16.4Z', pause: 'M6.5 4v12M13.5 4v12', replay: 'M4.5 10a5.5 5.5 0 1 0 1.7-4M6.4 2.6 6 6.2l3.6.3' };

  var cur = 0, phase = 4, back = false;                    /* phase: 1 team, 2 AI, 3 on the way to the decision, 4 decided */
  var playing = false, begun = false, held = false;        /* held: paused only because it left the screen */
  var t = 0, last = 0, raf = 0, timers = [], runs = null;  /* t: ms into the step; runs: the light on the line */
  var wires = {}, pulse;

  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  /* a line through the given points, with rounded corners (as UMMMFG.flowLines draws them) */
  function route(pts, R) {
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      var p = pts[i], a = pts[i - 1], b = pts[i + 1];
      var l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]), r = Math.min(R, l1 / 2, l2 / 2);
      if (!l1 || !l2) continue;
      d += ' L' + (p[0] - (p[0] - a[0]) / l1 * r).toFixed(1) + ' ' + (p[1] - (p[1] - a[1]) / l1 * r).toFixed(1)
        + ' Q' + p[0] + ' ' + p[1] + ' ' + (p[0] + (b[0] - p[0]) / l2 * r).toFixed(1) + ' ' + (p[1] + (b[1] - p[1]) / l2 * r).toFixed(1);
    }
    return d + ' L' + pts[pts.length - 1].join(' ');
  }

  /* ---- lines: team → hub, hub → decision, and round the outside back to the team ---- */
  function draw() {
    var M = map.getBoundingClientRect(), wide = wideQ.matches;
    if (!M.width) return;
    svg.setAttribute('viewBox', '0 0 ' + M.width + ' ' + M.height);
    svg.textContent = ''; wires = { a: [], s: [], r: [] };
    var gLine = el('g', {}, svg), gLit = el('g', {}, svg), gEnd = el('g', {}, svg);
    var box = function (e) { var r = e.getBoundingClientRect(); return { l: r.left - M.left, r: r.right - M.left, t: r.top - M.top, b: r.bottom - M.top, x: r.left + r.width / 2 - M.left, y: r.top + r.height / 2 - M.top }; };
    function add(kind, pts, R) {
      var d = route(pts, R), w = { ends: [] };
      el('path', { d: d }, gLine);
      w.path = el('path', { d: d, 'class': 'lit' }, gLit);
      w.len = w.path.getTotalLength();
      w.path.style.strokeDasharray = w.len + ' ' + (w.len + 20);
      [pts[0], pts[pts.length - 1]].forEach(function (p) { w.ends.push(el('circle', { cx: p[0], cy: p[1], r: wide ? 5 : 4, 'class': 'end' }, gEnd)); });
      wires[kind].push(w);
    }
    var H = box(hub), P = box(pill), A = from.map(box), B = to.map(box);
    if (wide) {
      var side = sideIn.offsetWidth > 0, i = side ? box(sideIn).l : H.l, o = side ? box(sideOut).r : H.r, G = 18;
      A.forEach(function (a) { var m = (a.r + i) / 2; add('a', [[a.r, a.y], [m, a.y], [m, H.y], [i, H.y]], 28); });
      B.forEach(function (b) { var m = (o + b.l) / 2; add('s', [[o, H.y], [m, H.y], [m, b.y], [b.l, b.y]], 28); });
      B.forEach(function (b, k) { var a = A[k === LAST ? 0 : LAST - k]; add('r', [[b.r, b.y], [b.r + G, b.y], [b.r + G, P.y], [a.l - G, P.y], [a.l - G, a.y], [a.l, a.y]], 22); });
    } else {
      A.forEach(function (a) { var m = (a.b + H.t) / 2; add('a', Math.abs(a.x - H.x) < 4 ? [[a.x, a.b], [H.x, H.t]] : [[a.x, a.b], [a.x, m], [H.x, m], [H.x, H.t]], 12); });
      B.forEach(function (b) { add('s', [[H.x, H.b], [H.x, b.t]], 0); });
      B.forEach(function (b) { add('r', [[H.x, b.b], [H.x, P.t]], 0); });
    }
    pulse = el('circle', { r: wide ? 5 : 4, 'class': 'pulse' }, svg);
    pulse.style.opacity = 0; runs = null;
    light();
  }
  /* lights the lines of the step on show; `fresh` draws that one in */
  function light(fresh, ms) {
    ['a', 's', 'r'].forEach(function (kind) {
      (wires[kind] || []).forEach(function (w, k) {
        var on = kind === 'r' ? back && k === LAST : k === cur && phase >= (kind === 'a' ? 1 : 3), now = on && fresh === kind;
        if (now || !on || !w.on) {
          w.path.style.transition = 'none';
          if (now) { w.path.style.strokeDashoffset = w.len; w.path.getBoundingClientRect(); w.path.style.transition = 'stroke-dashoffset ' + ms + 'ms cubic-bezier(.45, .05, .55, .95)'; }
          w.path.style.strokeDashoffset = on ? 0 : w.len;
          w.path.style.opacity = on ? 1 : 0;
        }
        w.on = on;
        w.lit = on;
      });
      /* several lines can share a dot's place: any lit one wins, so lit dots go on top */
      (wires[kind] || []).forEach(function (w) { w.ends.forEach(function (c) { c.classList.toggle('on', w.lit); if (w.lit) c.parentNode.appendChild(c); }); });
    });
  }
  function send(kind, ms) { var w = (wires[kind] || [])[kind === 'r' ? LAST : cur]; if (w && !UMMMFG.reduced) { runs = { w: w, t0: performance.now(), ms: ms }; wake(); } }

  /* ---- state ---- */
  function label() {
    var done = !playing && (back || (cur === LAST && t === 0)), s = playing ? 'pause' : done ? 'replay' : 'play', icon = play.querySelector('path');
    play.querySelector('.mfg-btn__pill').textContent = playing ? 'Pause' : done ? 'Replay' : t > 0 ? 'Resume' : 'Play flow';
    icon.setAttribute('d', ICON[s]);
    icon.style.fill = s === 'play' ? '' : 'none';
    root.classList.toggle('is-playing', playing);
  }
  function progress() { root.style.setProperty('--p', back ? 1 : Math.min(1, t / STEP)); }
  function set(n, move) {
    phase = n;
    from.forEach(function (b, k) { b.classList.toggle('lit', k === cur); });
    to.forEach(function (b, k) { b.classList.toggle('lit', k === cur && n > 3); b.classList.toggle('is-done', k < cur); });
    sideIn.classList.toggle('lit', n > 1); sideOut.classList.toggle('lit', n > 2);
    hub.classList.toggle('lit', n === 2 && move);
    if (n > 1) caps.forEach(function (c, k) { c.classList.toggle('is-on', k === cur); });
    light(move && (n === 1 ? 'a' : n === 3 ? 's' : ''), n === 1 ? AT.ai : AT.done - AT.out);
    if (move && n === 1) send('a', AT.ai);
    if (move && n === 3) send('s', AT.done - AT.out);
  }
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function show(k, move) {
    timers.forEach(clearTimeout); timers = [];
    cur = k; back = false; t = 0;
    root.classList.remove('is-back');
    [from, to].forEach(function (g) { g.forEach(function (b, i) { b.classList.toggle('is-on', i === k); b.setAttribute('aria-pressed', i === k); }); });
    from.forEach(function (b, i) { b.classList.toggle('is-done', i < k); });
    names.forEach(function (n, i) { n.classList.toggle('is-on', i === k); });
    count.textContent = (k + 1) + ' / ' + from.length;
    navs[0].disabled = k === 0; navs[1].disabled = k === LAST;
    if (move && !UMMMFG.reduced) {
      caps.forEach(function (c) { c.classList.remove('is-on'); });
      set(1, true);
      at(AT.ai, function () { set(2, true); });
      at(AT.out, function () { set(3, true); });
      at(AT.done, function () { set(4, true); });
    } else set(4, false);
    progress(); label(); wake();
  }
  function goBack() {
    back = true; t = 0;
    root.classList.add('is-back');
    light(UMMMFG.reduced ? '' : 'r', BACK * .8);
    send('r', BACK * .8);
    progress(); label(); wake();
  }
  function wake() { if (!raf && (playing || runs)) { last = 0; raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    if (!root.isConnected) return;                  /* section removed (e.g. Elementor re-render): stop */
    var dt = last ? Math.min(60, now - last) : 0; last = now;
    if (runs) {
      var f = UMMMFG.clamp((now - runs.t0) / runs.ms, 0, 1), e = f < .5 ? 2 * f * f : 1 - Math.pow(2 - 2 * f, 2) / 2;
      var pt = runs.w.path.getPointAtLength(runs.w.len * e);
      pulse.setAttribute('cx', pt.x); pulse.setAttribute('cy', pt.y);
      pulse.style.opacity = f < .06 ? f / .06 : f > .94 ? (1 - f) / .06 : 1;
      if (f >= 1) { pulse.style.opacity = 0; runs = null; }
    }
    if (playing) {
      t += dt;
      if (back) { if (t >= BACK) { playing = false; label(); } }
      else if (t >= STEP) { if (cur < LAST) show(cur + 1, true); else goBack(); }
      progress();
    }
    if (!raf && (playing || runs)) raf = requestAnimationFrame(frame);
  }
  function start() {
    var fresh = back || t === 0 && (cur === 0 || cur === LAST);
    begun = playing = true; held = false;
    if (fresh) show(0, true); else label();
    wake();
  }
  function pause() { playing = false; label(); }
  function pick(k) {
    var moved = k !== cur || back;
    begun = true; held = playing = false;
    show(k, moved);
    if (k === LAST) at(UMMMFG.reduced ? 0 : moved ? AT.done + 900 : 300, goBack);            /* the last step closes the loop */
    live.textContent = 'Step ' + (k + 1) + ' of ' + from.length + '. ' + names[k].textContent + '. ' + caps[k].textContent + ' ' + to[k].querySelector('.od__choice').textContent + (to[k].querySelector('.od__tag') ? ' ' + to[k].querySelector('.od__tag').textContent + '.' : '');
  }

  play.addEventListener('click', function () { if (playing) { pause(); held = false; } else start(); });
  navs.forEach(function (b) { b.addEventListener('click', function () { pick(UMMMFG.clamp(cur + Number(b.getAttribute('data-go')), 0, LAST)); }); });
  [from, to].forEach(function (g) { g.forEach(function (b, k) { b.addEventListener('click', function () { pick(k); }); }); });

  ctrl.hidden = false;
  show(0, false); draw();
  var rz, lw = 0, lh = 0;
  function layout() { if (map.clientWidth === lw && map.clientHeight === lh) return; lw = map.clientWidth; lh = map.clientHeight; draw(); }
  function later() { clearTimeout(rz); rz = setTimeout(layout, 100); }
  if ('ResizeObserver' in window) new ResizeObserver(later).observe(map);
  window.addEventListener('resize', later);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);

  /* starts once most of the flow is on screen, waits while it is off screen, then carries on */
  if ('IntersectionObserver' in window && !UMMMFG.reduced) {
    new IntersectionObserver(function (l) {
      var r = l[l.length - 1].intersectionRatio;
      if (r >= .6) { if (!begun || held) start(); }
      else if (r < .25 && playing) { pause(); held = true; }
    }, { threshold: [0, .25, .6] }).observe(map);
  }
});
