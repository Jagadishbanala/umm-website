/* ==========================================================================
   Manufacturing: the two parts that belong to this industry only,
   the hero's 3D gearbox shaft and the manufacturing architecture.
   Load after umm-industry.js.
   ========================================================================== */

/* ---------- 1 · Hero: the gearbox shaft ---------- */
UMMMFG.init('hero', function (root) {
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('is-on'); }); });

  /* the gearbox shaft in 3D, from the reference page: its parts slide together
     along the shaft, then it turns, its free gears turn against it, and it floats
     and leans after the pointer. Hover (or tap) spreads it into an exploded view.
     Reduced motion, no WebGL or a failed download: the Figma picture stays. */
  var wrap = root.querySelector('.art__shaft');
  var canvas = wrap && wrap.querySelector('canvas');
  if (!canvas || UMMMFG.reduced) return;
  var go = function () {
    Promise.all([
      import('three'),
      import('three/addons/environments/RoomEnvironment.js')
    ]).then(function (m) { mfgShaft(m[0], m[1].RoomEnvironment, root, wrap, canvas); }).catch(function () {});
  };
  if (document.readyState === 'complete') setTimeout(go, 50);
  else window.addEventListener('load', function () { setTimeout(go, 50); }, { once: true });
});

function mfgShaft(THREE, RoomEnvironment, root, wrap, canvas) {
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
  camera.position.set(0, 0.2, 16);   /* about 1.5x the earlier size (with the larger canvas) */
  var key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(-4, 6, 6); scene.add(key);
  var rim = new THREE.DirectionalLight('#d1e7ff', 1.2); rim.position.set(5, -2, -4); scene.add(rim);

  /* the reference's metals (polished steel with white highlights, as in the Figma picture) and its lilac spacer */
  var M = {
    steel: new THREE.MeshStandardMaterial({ color: '#c7cbd3', metalness: 1, roughness: 0.26 }),
    bright: new THREE.MeshStandardMaterial({ color: '#e9ecf2', metalness: 1, roughness: 0.14 }),
    dark: new THREE.MeshStandardMaterial({ color: '#5d606b', metalness: 1, roughness: 0.32 }),
    lilac: new THREE.MeshStandardMaterial({ color: '#cbbcff', metalness: 0.55, roughness: 0.3 }),
    sky: new THREE.MeshStandardMaterial({ color: '#bcd9ff', metalness: 0.55, roughness: 0.3 })
  };

  /* a gear: trapezoid teeth round the root circle, a bore, optional holes;
     helix twists it (radians across its height) */
  function gearGeo(o) {
    var teeth = o.teeth, r = o.r, depth = o.depth || 0.08, h = o.h, bore = o.bore || 0.3, helix = o.helix || 0, holes = o.holes || 0;
    var rRoot = r - depth, step = TAU / teeth, s = new THREE.Shape();
    for (var i = 0; i < teeth; i++) {
      var a = i * step;
      [[rRoot, a], [rRoot, a + step * 0.2], [r, a + step * 0.36], [r, a + step * 0.64], [rRoot, a + step * 0.8]].forEach(function (pt, k) {
        var x = Math.cos(pt[1]) * pt[0], y = Math.sin(pt[1]) * pt[0];
        if (i === 0 && k === 0) s.moveTo(x, y); else s.lineTo(x, y);
      });
    }
    s.closePath();
    var boreP = new THREE.Path(); boreP.absarc(0, 0, bore, 0, TAU, true); s.holes.push(boreP);
    for (var k = 0; k < holes; k++) {
      var ha = (k / holes) * TAU, at = (bore + rRoot) / 2, p = new THREE.Path();
      p.absarc(Math.cos(ha) * at, Math.sin(ha) * at, (rRoot - bore) * 0.2, 0, TAU, true);
      s.holes.push(p);
    }
    var g = new THREE.ExtrudeGeometry(s, { depth: h, steps: helix ? 6 : 1, curveSegments: 28, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -h / 2, 0);
    if (helix) {
      var pos = g.attributes.position, v = new THREE.Vector3();
      for (var j = 0; j < pos.count; j++) {
        v.fromBufferAttribute(pos, j);
        var t = (v.y / h) * helix, c = Math.cos(t), sn = Math.sin(t);
        pos.setXYZ(j, v.x * c - v.z * sn, v.y, v.x * sn + v.z * c);
      }
    }
    g.computeVertexNormals();
    return g;
  }
  function cylinder(r, h, mat, seg, rBottom) {
    return new THREE.Mesh(new THREE.CylinderGeometry(r, rBottom == null ? r : rBottom, h, seg || 64), mat);
  }
  function gear(o, mat) { return function () { return new THREE.Mesh(gearGeo(o), mat); }; }
  /* a tapered roller bearing: the cone, its rollers, the cage rings */
  function bearing(r, h, flip) {
    var g = new THREE.Group();
    g.add(cylinder(r * 0.6, h * 0.92, M.bright, 64, r * 0.74));
    var n = 18, rollers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.075, h * 0.78, 14), M.steel, n);
    var o = new THREE.Object3D(), slope = Math.atan2(r * 0.14, h);
    for (var i = 0; i < n; i++) {
      var a = (i / n) * TAU, rr = r * 0.79;
      o.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
      o.rotation.set(0, -a, 0);
      o.rotateZ(slope);
      o.updateMatrix();
      rollers.setMatrixAt(i, o.matrix);
    }
    g.add(rollers);
    [[h * 0.44, r * 0.74], [-h * 0.44, r * 0.86]].forEach(function (yr) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(yr[1], 0.035, 10, 64), M.bright);
      ring.rotation.x = Math.PI / 2; ring.position.y = yr[0]; g.add(ring);
    });
    g.scale.y = flip;
    return g;
  }

  /* the stack, bottom to top: [y, build, spin]; spin 1 turns with the shaft,
     a negative value is a free gear turning against it */
  var STACK = [
    [-2.42, function () { return bearing(0.62, 0.42, 1); }, 1],
    [-1.86, gear({ teeth: 13, r: 0.66, depth: 0.12, h: 0.78, bore: 0.26, helix: 0.75 }, M.dark), 1],
    [-1.33, gear({ teeth: 22, r: 0.74, depth: 0.09, h: 0.24, helix: 0.22 }, M.dark), 1],
    [-1.02, gear({ teeth: 42, r: 1.24, depth: 0.1, h: 0.32, helix: 0.18 }, M.steel), -0.6],
    [-0.74, function () { return cylinder(0.9, 0.12, M.lilac); }, 1],
    [-0.5, gear({ teeth: 48, r: 0.98, depth: 0.06, h: 0.3 }, M.bright), 1],
    [-0.22, function () { return cylinder(1.02, 0.18, M.steel); }, 1],
    [0.1, gear({ teeth: 34, r: 1.08, depth: 0.09, h: 0.4, helix: -0.2 }, M.steel), -0.45],
    [0.43, function () { return cylinder(0.92, 0.1, M.sky); }, 1],
    [0.66, gear({ teeth: 54, r: 1.42, depth: 0.08, h: 0.22, holes: 6 }, M.bright), 0.8],
    [0.92, function () { return cylinder(0.78, 0.22, M.steel); }, 1],
    [1.28, function () { return bearing(0.58, 0.4, -1); }, 1],
    [1.62, function () { return cylinder(0.34, 0.2, M.bright); }, 1]
  ];

  var rig = new THREE.Group(), assembly = new THREE.Group();
  assembly.rotation.set(0.55, 0, -Math.PI / 4);   /* leans 45°, top to the right, as in the Figma */
  rig.add(assembly);
  scene.add(rig);
  var SHAFT_MID = -0.4, EXPLODE = 0.42;
  var shaft = cylinder(0.27, 4.5, M.steel, 48);
  shaft.position.y = SHAFT_MID;
  assembly.add(shaft);
  var parts = STACK.map(function (s, i) {
    var holder = new THREE.Group();
    holder.add(s[1]());
    holder.position.y = s[0];
    assembly.add(holder);
    var spread = (i - STACK.length / 2) * 0.42;
    return { holder: holder, y: s[0], spin: s[2], from: s[0] + spread + (spread < 0 ? -1 : 1) * 0.9, i: i };
  });
  assembly.position.y = 0.38;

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
      var r = root.getBoundingClientRect();
      lean.tx = ((e.clientX - r.left) / r.width - 0.5) * 0.35;
      lean.ty = ((e.clientY - r.top) / r.height - 0.5) * 0.22;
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
  var t0 = 0, last = 0, angle = 0, running = false, shown = false;
  function pose(time, dt) {
    var t = (time - t0) / 1000;
    explode.v += (explode.to - explode.v) * Math.min(1, dt * (explode.to > explode.v ? 4.5 : 3.2));
    var h = explode.v, hs = h * h * (3 - 2 * h);
    parts.forEach(function (p) {
      var k = ease((t - 0.15 - p.i * 0.06) / 1.3);
      p.holder.position.y = p.from + (p.y - p.from) * k + (p.y - SHAFT_MID) * EXPLODE * hs;
      p.holder.scale.setScalar(0.86 + 0.14 * k);
    });
    shaft.scale.y = 1 + EXPLODE * hs;
    rig.scale.setScalar(1 - 0.1 * hs);
    var w = 0.55 * Math.min(1, Math.max(0, (t - 1.1) / 1.2)) * (1 + 1.8 * hs);
    angle += w * dt;
    parts.forEach(function (p) { p.holder.rotation.y = angle * p.spin; });
    shaft.rotation.y = angle;
    lean.x += (lean.tx - lean.x) * 0.05;
    lean.y += (lean.ty - lean.y) * 0.05;
    rig.position.y = Math.sin(t * 0.9) * 0.08;
    rig.rotation.y = lean.x + Math.sin(t * 0.35) * 0.08;
    rig.rotation.x = lean.y;
  }
  function frame(now) {
    if (!running) return;
    if (!canvas.isConnected) { running = false; renderer.dispose(); renderer.forceContextLoss(); return; }  /* removed: free the 3D */
    if (!t0) t0 = now;
    var dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    pose(now, dt);
    renderer.render(scene, camera);
    if (!shown) { shown = true; wrap.classList.add('is-3d'); }
    requestAnimationFrame(frame);
  }
  function start() { if (running || document.hidden) return; running = true; last = 0; requestAnimationFrame(frame); }
  function stop() { running = false; }
  var onScreen = false;
  new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; onScreen ? start() : stop(); }).observe(canvas);
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : (onScreen && start()); });
}

/* ---------- 5 · Architecture: one order through four decisions ----------
   The look is the shared one (umm-industry.css): cards, the AI hub and the lit lines. One step runs left to right:
   the team lights up → the line reaches AI → AI works on it → the line reaches the decision. After the fourth
   decision the outcome runs back round to the first team. The section (.od) fits one screen.
   It starts by itself the first time it is on screen, runs once, then offers Replay. Picking a card, or the
   arrows, stops it there so the visitor can read. Styles: css/industry/manufacturing.css */
UMMMFG.init('architecture', function (root) {
  var STEP = 5400, BACK = 2600, AT = { ai: 800, out: 1900, done: 2600 };      /* ms; AT: the moments inside one step */
  var NS = 'http://www.w3.org/2000/svg', LAST = 3;
  var $ = function (s) { return root.querySelector(s); }, all = function (s) { return [].slice.call(root.querySelectorAll(s)); };
  var from = all('.od__from'), to = all('.od__to'), names = all('.ar__ai .lbl'), caps = all('.ar__ai .cap');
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
    if (k === LAST) at(UMMMFG.reduced ? 0 : moved ? AT.done + 900 : 300, goBack);            /* the last decision closes the loop */
    live.textContent = 'Decision ' + (k + 1) + ' of ' + from.length + '. ' + names[k].textContent + '. ' + caps[k].textContent + ' ' + to[k].querySelector('.od__choice').textContent + ' ' + to[k].querySelector('.od__tag').textContent + '.';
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
