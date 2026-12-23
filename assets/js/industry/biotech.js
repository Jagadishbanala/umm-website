/* ==========================================================================
   Biotech & Life Sciences: the two parts that belong to this industry only,
   the hero's 3D double helix and the architecture walk-through.
   Load after umm-industry.js. Styles: assets/css/industry/biotech.css
   ========================================================================== */

/* ---------- 1 · Hero: the double helix ---------- */
UMMMFG.init('hero', function (root) {
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('is-on'); }); });

  /* A double helix in the same polished metal as the Manufacturing shaft, the Telecom mast, the Fintech bank, the
     Education cap and the SaaS stack, standing in a dark dish. The dish rises, the two strands grow upwards and the
     base pairs close between them one by one, from the bottom (a result that carries its context with it). Then it
     turns slowly while three small spheres circle it (model, experiment, reviewed evidence).
     Hover (or tap) opens the pairs a little, like a strand being read. Reduced motion, no WebGL or a failed
     download: the still picture stays. */
  var wrap = root.querySelector('.art__shaft');
  var canvas = wrap && wrap.querySelector('canvas');
  if (!canvas || UMMMFG.reduced) return;
  var go = function () {
    Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js')])
      .then(function (m) { bioHelix(m[0], m[1].RoomEnvironment, root, wrap, canvas); }).catch(function () {});
  };
  if (document.readyState === 'complete') setTimeout(go, 50);
  else window.addEventListener('load', function () { setTimeout(go, 50); }, { once: true });
});

function bioHelix(THREE, RoomEnvironment, root, wrap, canvas) {
  var TAU = Math.PI * 2;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!window.UMM_STILL }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  var scene = new THREE.Scene();
  var pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 3.1, 15.4);
  camera.lookAt(0, 0.2, 0);
  var key = new THREE.DirectionalLight('#ffffff', 1.8); key.position.set(-4, 6, 6); scene.add(key);
  var rim = new THREE.DirectionalLight('#d1e7ff', 1.4); rim.position.set(5, -2, -4); scene.add(rim);

  var M = {
    steel: new THREE.MeshStandardMaterial({ color: '#c7cbd3', metalness: 1, roughness: 0.26 }),
    bright: new THREE.MeshStandardMaterial({ color: '#e9ecf2', metalness: 1, roughness: 0.14 }),
    dark: new THREE.MeshStandardMaterial({ color: '#4c4f5a', metalness: 1, roughness: 0.32 }),
    lilac: new THREE.MeshStandardMaterial({ color: '#cbbcff', metalness: 0.55, roughness: 0.3 }),
    indigo: new THREE.MeshStandardMaterial({ color: '#5a55cf', metalness: 0.6, roughness: 0.28 }),
    sky: new THREE.MeshStandardMaterial({ color: '#bcd9ff', metalness: 0.55, roughness: 0.3 }),
    board: new THREE.MeshStandardMaterial({ color: '#33305e', metalness: 0.7, roughness: 0.3 }),
    gold: new THREE.MeshStandardMaterial({ color: '#f3d27a', metalness: 0.85, roughness: 0.24 }),
    lime: new THREE.MeshStandardMaterial({ color: '#e8f98a', metalness: 0.45, roughness: 0.3 }),
    blossom: new THREE.MeshStandardMaterial({ color: '#ffc4f2', metalness: 0.5, roughness: 0.3 })
  };
  function at(m, x, y, z) { m.position.set(x, y, z); return m; }
  function ball(r, mat) { return new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat); }

  var rig = new THREE.Group(), model = new THREE.Group();
  rig.add(model); scene.add(rig);
  rig.rotation.x = 0.16;
  rig.scale.setScalar(1.55);

  /* ---- the dish: a dark round base with a bright lip, a dark well and three small lights on its front ---- */
  var dish = new THREE.Group();
  dish.add(new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.48, 0.3, 72), M.dark));
  var lip = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.05, 16, 120), M.bright); lip.rotation.x = Math.PI / 2; lip.position.y = 0.15; dish.add(lip);
  dish.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.34, 0.02, 72), M.board), 0, 0.152, 0));
  [-0.32, 0, 0.32].forEach(function (a, i) { dish.add(at(ball(0.045, [M.lime, M.sky, M.blossom][i]), Math.sin(a) * 1.47, -0.02, Math.cos(a) * 1.47)); });
  model.add(dish);

  /* ---- the helix: two strands, and the base pairs between them ---- */
  var Y0 = -0.78, Y1 = 1.3, RAD = 0.74, TURNS = 1.55, N = 13;
  function strandCurve(phase) {
    var pts = [];
    for (var i = 0; i <= 140; i++) { var t = i / 140, a = phase + t * TURNS * TAU; pts.push(new THREE.Vector3(Math.cos(a) * RAD, Y0 + t * (Y1 - Y0), Math.sin(a) * RAD)); }
    return new THREE.CatmullRomCurve3(pts);
  }
  var RADIAL = 12;
  var strands = [0, Math.PI].map(function (ph, i) {
    var g = new THREE.TubeGeometry(strandCurve(ph), 220, 0.095, RADIAL, false);
    var m = new THREE.Mesh(g, i ? M.lilac : M.bright);
    model.add(m);
    var caps = [0, 1].map(function (e) { var b = ball(0.095, i ? M.lilac : M.bright); var p = strandCurve(ph).getPoint(e); b.position.copy(p); model.add(b); return b; });
    return { mesh: m, total: g.index.count, caps: caps };
  });
  var PAIRS = [[M.indigo, M.sky], [M.lime, M.blossom], [M.gold, M.indigo], [M.sky, M.lime]];
  var L = RAD - 0.03;
  var rungs = [];
  for (var k = 0; k < N; k++) {
    var t = (k + 0.5) / N, a = t * TURNS * TAU, g = new THREE.Group();
    g.position.y = Y0 + t * (Y1 - Y0);
    g.rotation.y = -a;
    /* each half is hinged on its own strand, so it grows towards the middle and opens back towards the strand */
    var halves = [1, -1].map(function (side, j) {
      var pivot = new THREE.Group(); pivot.position.x = side * RAD;
      var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, L, 14), PAIRS[k % 4][j]);
      bar.rotation.z = Math.PI / 2; bar.position.x = -side * L / 2;
      var knob = ball(0.085, PAIRS[k % 4][j]); knob.position.x = -side * L;
      pivot.add(bar); pivot.add(knob);
      pivot.scale.setScalar(0.0001);
      g.add(pivot);
      return pivot;
    });
    model.add(g);
    rungs.push({ halves: halves, t: t });
  }

  /* three small spheres circling the helix: model, experiment, reviewed evidence */
  var orbit = new THREE.Group(); orbit.rotation.x = -0.06; orbit.position.y = 0.2; rig.add(orbit);
  var R = 2.05;
  var ringMat = new THREE.MeshBasicMaterial({ color: '#4b4bb7', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  var ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.009, 8, 160), ringMat); ring.rotation.x = Math.PI / 2; orbit.add(ring);
  var dots = [M.lime, M.sky, M.blossom].map(function (m, i) {
    var c = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), m);
    c.scale.setScalar(0); orbit.add(c);
    return { node: c, a: i / 3 * TAU };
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
  /* hover (mouse) or tap (touch): the pairs open a little */
  var explode = { v: 0, to: 0 };
  wrap.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') explode.to = 1; });
  wrap.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') explode.to = 0; });
  wrap.addEventListener('pointerup', function (e) {
    if (e.pointerType === 'mouse') return;
    var on = !wrap.hasAttribute('data-open');
    wrap.toggleAttribute('data-open', on);
    explode.to = on ? 1 : 0;
  });

  function clamp(v) { return Math.min(Math.max(v, 0), 1); }
  function ease(t) { return 1 - Math.pow(1 - clamp(t), 3); }
  function pop(t) { t = clamp(t); var s = 1.7; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); }
  var GROW = 0.45, GROW_T = 1.7;                      /* when the strands start, and how long they take */
  var t0 = 0, last = 0, angle = -0.4, running = false, shown = false;
  function pose(time, dt) {
    var t = (time - t0) / 1000;
    if (window.UMM_STILL) t = 30;
    explode.v += (explode.to - explode.v) * Math.min(1, dt * (explode.to > explode.v ? 4.5 : 3.2));
    var h = explode.v, hs = h * h * (3 - 2 * h);
    /* the dish rises into place */
    var d = ease((t - 0.05) / 1.1);
    dish.position.y = Y0 - 0.4 - 0.9 * (1 - d);
    dish.scale.setScalar(0.85 + 0.15 * d);
    /* the strands grow upwards */
    var g = ease((t - GROW) / GROW_T);
    strands.forEach(function (s) {
      var per = RADIAL * 6, n = Math.floor(s.total / per * g) * per;
      s.mesh.geometry.setDrawRange(0, Math.max(0, n));
      s.mesh.visible = n > 0;
      s.caps[0].visible = g > 0.01; s.caps[1].visible = g > 0.995;
    });
    /* each pair closes once the strands have passed it; hover opens them a little */
    rungs.forEach(function (r, i) {
      var k = pop((t - (GROW + GROW_T * 0.55 * r.t + 0.25) - i * 0.03) / 0.5);
      r.halves.forEach(function (p) { p.scale.set(Math.max(0.0001, k * (1 - 0.42 * hs)), Math.max(0.0001, Math.min(1, k)), Math.max(0.0001, Math.min(1, k))); });
    });
    model.scale.y = 1 + 0.08 * hs;
    if (!window.UMM_STILL) angle += 0.3 * clamp((t - 1.2) / 1.4) * (1 + 1.1 * hs) * dt;
    model.rotation.y = angle;
    var lit = clamp((t - 2.2) / 0.9);
    ringMat.opacity = lit * 0.5;
    orbit.scale.setScalar(1 + 0.1 * hs);
    dots.forEach(function (c, i) {
      var a = c.a + t * 0.42;
      c.node.position.set(Math.cos(a) * R, Math.sin(t * 1.3 + i) * 0.05, Math.sin(a) * R);
      c.node.scale.setScalar(ease((t - 2.2 - i * 0.18) / 0.7));
    });
    lean.x += (lean.tx - lean.x) * 0.05;
    lean.y += (lean.ty - lean.y) * 0.05;
    rig.position.y = Math.sin(t * 0.9) * 0.07 + 0.32;
    rig.rotation.y = lean.x;
    rig.rotation.x = 0.16 + lean.y;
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

/* ---------- 5 · Architecture: one corrected study through three steps ----------
   The approved Manufacturing walk-through (manufacturing.js), with the step count taken from the page.
   The look is the shared one (umm-industry.css): cards, the AI hub and the lit lines. One step runs left to right:
   the step lights up → the line reaches AI → AI works on it → the line reaches what the person does. After the last
   step the signed-off revision runs back round to the first one. The section (.od) fits one screen.
   It starts by itself the first time it is on screen, runs once, then offers Replay. Picking a card, or the
   arrows, stops it there so the visitor can read. Styles: css/industry/biotech.css */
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
