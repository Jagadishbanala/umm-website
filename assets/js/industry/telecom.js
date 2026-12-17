/* ==========================================================================
   Telecom & Media: the two parts that belong to this industry only,
   the hero's 3D antenna mast and the telecom architecture.
   Load after umm-industry.js. Styles: assets/css/industry/telecom.css
   ========================================================================== */

/* ---------- 1 · Hero: the antenna mast ---------- */
UMMMFG.init('hero', function (root) {
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('is-on'); }); });

  /* A mobile mast in the same polished metal as the Manufacturing shaft. Its parts slide together,
     then it turns slowly while coverage rings spread out from the antennas. Hover (or tap) spreads
     it into an exploded view. Reduced motion, no WebGL or a failed download: the still picture stays. */
  var wrap = root.querySelector('.art__shaft');
  var canvas = wrap && wrap.querySelector('canvas');
  if (!canvas || UMMMFG.reduced) return;
  var go = function () {
    Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js')])
      .then(function (m) { telMast(m[0], m[1].RoomEnvironment, root, wrap, canvas); }).catch(function () {});
  };
  if (document.readyState === 'complete') setTimeout(go, 50);
  else window.addEventListener('load', function () { setTimeout(go, 50); }, { once: true });
});

function telMast(THREE, RoomEnvironment, root, wrap, canvas) {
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
  camera.position.set(0, 0.6, 16);
  camera.lookAt(0, 0, 0);
  var key = new THREE.DirectionalLight('#ffffff', 1.8); key.position.set(-4, 6, 6); scene.add(key);
  var rim = new THREE.DirectionalLight('#d1e7ff', 1.4); rim.position.set(5, -2, -4); scene.add(rim);

  var M = {
    steel: new THREE.MeshStandardMaterial({ color: '#c7cbd3', metalness: 1, roughness: 0.26 }),
    bright: new THREE.MeshStandardMaterial({ color: '#e9ecf2', metalness: 1, roughness: 0.14 }),
    dark: new THREE.MeshStandardMaterial({ color: '#4c4f5a', metalness: 1, roughness: 0.32 }),
    shell: new THREE.MeshStandardMaterial({ color: '#fbfbff', metalness: 0.12, roughness: 0.28 }),
    lilac: new THREE.MeshStandardMaterial({ color: '#cbbcff', metalness: 0.55, roughness: 0.3 }),
    indigo: new THREE.MeshStandardMaterial({ color: '#5a55cf', metalness: 0.6, roughness: 0.28 }),
    sky: new THREE.MeshStandardMaterial({ color: '#bcd9ff', metalness: 0.55, roughness: 0.3 })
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
  /* a straight rod between two points */
  function rod(a, b, r, mat) {
    var A = new THREE.Vector3().fromArray(a), B = new THREE.Vector3().fromArray(b), d = B.clone().sub(A);
    var m = cyl(r, d.length(), mat, 12);
    m.position.copy(A).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  }
  function cable(pts, r) {
    var c = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3().fromArray(p); }));
    return new THREE.Mesh(new THREE.TubeGeometry(c, 24, r, 8), M.dark);
  }

  /* ---- the mast, built from levels; every arm can slide outwards for the exploded view ---- */
  var arms = [];                                      /* { node, dir, out, gap, i } */
  function arm(level, a, out, gap, build) {
    var g = new THREE.Group();
    build(g);
    g.rotation.y = -a + Math.PI / 2;                  /* the arm's +z faces away from the pole */
    level.add(g);
    arms.push({ node: g, x: Math.cos(a), z: Math.sin(a), out: out, gap: gap, i: arms.length });
  }

  /* sector antennas: three tall panels, each with its radio unit behind it */
  function sectors() {
    var g = new THREE.Group();
    [0.62, -0.62].forEach(function (y) {
      g.add(at(cyl(0.3, 0.13, M.bright, 48), 0, y, 0));
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 12, 64), M.steel); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring);
      for (var k = 0; k < 6; k++) { var t = k / 6 * TAU; g.add(rod([Math.cos(t) * 0.26, y, Math.sin(t) * 0.26], [Math.cos(t) * 0.62, y, Math.sin(t) * 0.62], 0.03, M.steel)); }
    });
    for (var i = 0; i < 3; i++) arm(g, i / 3 * TAU + 0.5, 0.98, 0.75, function (p) {
      var face = slab(0.62, 2.3, 0.22, 0.1, M.shell); face.position.z = 0.1; face.rotation.x = 0.05; p.add(face);
      var line = slab(0.1, 1.7, 0.03, 0.04, M.lilac); line.position.set(0, 0, 0.235); line.rotation.x = 0.05; p.add(line);
      var back = slab(0.46, 1.9, 0.1, 0.05, M.dark); back.position.z = -0.05; back.rotation.x = 0.05; p.add(back);
      var unit = slab(0.44, 0.72, 0.24, 0.05, M.steel); unit.position.set(0, -0.12, -0.24); p.add(unit);
      for (var f = 0; f < 7; f++) p.add(at(slab(0.4, 0.03, 0.06, 0.01, M.dark), 0, -0.36 + f * 0.08, -0.38));
      p.add(rod([0, 0.62, -0.05], [0, 0.62, -0.42], 0.035, M.steel));
      p.add(rod([0, -0.62, -0.05], [0, -0.62, -0.42], 0.035, M.steel));
      p.add(cable([[0.12, -0.45, -0.25], [0.16, -0.85, -0.3], [0.08, -1.15, -0.2], [0.05, -1.12, 0.02]], 0.022));
      p.add(cable([[-0.12, -0.45, -0.25], [-0.14, -0.8, -0.36], [-0.1, -1.1, -0.5], [0, -1.35, -0.86]], 0.022));
    });
    return g;
  }
  /* microwave dishes: drums with a domed cover */
  function dishes() {
    var g = new THREE.Group();
    g.add(cyl(0.27, 0.3, M.steel, 48));
    [[0.15, 0.5, M.indigo], [2.3, 0.4, M.sky], [4.35, 0.44, M.lilac]].forEach(function (d) {
      arm(g, d[0], 0.74, 0.6, function (p) {
        var r = d[1];
        var drum = cyl(r, 0.2, M.bright, 56); drum.rotation.x = Math.PI / 2; p.add(drum);
        var lip = new THREE.Mesh(new THREE.TorusGeometry(r, 0.032, 12, 64), M.steel); lip.position.z = 0.1; p.add(lip);
        var dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 48, 24, 0, TAU, 0, Math.PI / 2), d[2]); dome.rotation.x = Math.PI / 2; dome.scale.set(0.97, 0.36, 0.97); dome.position.z = 0.1; p.add(dome);
        var cone = cyl(0.12, 0.26, M.dark, 32, r * 0.72); cone.rotation.x = Math.PI / 2; cone.rotation.z = Math.PI; cone.position.z = -0.22; p.add(cone);
        p.add(rod([0, 0, -0.3], [0, 0, -0.66], 0.05, M.steel));
      });
    });
    return g;
  }
  /* the crown: whip antennas round a lilac collar, a lamp on top */
  function crown() {
    var g = new THREE.Group();
    g.add(cyl(0.34, 0.1, M.lilac, 56));
    g.add(at(cyl(0.2, 0.2, M.bright, 48), 0, 0.14, 0));
    for (var i = 0; i < 4; i++) arm(g, i / 4 * TAU + 0.3, 0.27, 0.34, function (p) { p.add(at(cyl(0.028, i % 2 ? 0.95 : 0.7, M.bright, 16), 0, (i % 2 ? 0.95 : 0.7) / 2, 0)); p.add(at(cyl(0.05, 0.14, M.dark, 20), 0, 0.07, 0)); });
    g.add(at(cyl(0.035, 0.9, M.steel, 20), 0, 0.6, 0));
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 16), M.indigo), 0, 1.09, 0));
    return g;
  }
  function collar(r, h, mat) { return function () { return cyl(r, h, mat, 56); }; }
  /* the lattice foot: three legs, rings and crossed braces */
  function lattice() {
    var g = new THREE.Group(), H = 1.7, rows = 3;
    function pt(k, y) { var t = k / 3 * TAU + 0.2, r = 0.3 + (H / 2 - y) / H * 0.3; return [Math.cos(t) * r, y, Math.sin(t) * r]; }
    for (var k = 0; k < 3; k++) {
      g.add(rod(pt(k, H / 2), pt(k, -H / 2), 0.05, M.steel));
      for (var j = 0; j < rows; j++) {
        var y0 = H / 2 - j * H / rows, y1 = y0 - H / rows;
        g.add(rod(pt(k, y0), pt(k + 1, y1), 0.026, M.bright)); g.add(rod(pt(k + 1, y0), pt(k, y1), 0.026, M.bright));
        g.add(rod(pt(k, y0), pt(k + 1, y0), 0.03, M.steel));
      }
      g.add(rod(pt(k, -H / 2), pt(k + 1, -H / 2), 0.04, M.steel));
      g.add(at(cyl(0.1, 0.08, M.dark, 24), pt(k, -H / 2)[0], -H / 2 - 0.03, pt(k, -H / 2)[2]));
    }
    return g;
  }

  /* bottom to top: [y, build] */
  var STACK = [
    [-2.22, lattice],
    [-1.28, collar(0.42, 0.13, M.bright)],
    [-0.98, dishes],
    [-0.62, collar(0.3, 0.12, M.lilac)],
    [0.72, sectors],
    [2.04, collar(0.26, 0.14, M.sky)],
    [2.2, crown]
  ];
  var rig = new THREE.Group(), mast = new THREE.Group();
  rig.add(mast); scene.add(rig);
  mast.rotation.set(0.16, 0, -0.2);                   /* leans a little, like the Manufacturing shaft, but stays a mast */
  var MID = 0.1;
  var pole = cyl(0.15, 3.9, M.steel, 40); pole.position.y = 0.35; mast.add(pole);
  var levels = STACK.map(function (s, i) {
    var h = new THREE.Group(); h.add(s[1]()); mast.add(h);
    var d = i - (STACK.length - 1) / 2;
    return { holder: h, y: s[0], from: s[0] + d * 0.5 + (d < 0 ? -1 : 1) * 0.8, i: i };
  });

  /* coverage: rings that spread from the sector antennas and fade */
  var RINGS = 4, rings = [];
  for (var r = 0; r < RINGS; r++) {
    var mat = new THREE.MeshBasicMaterial({ color: '#4b4bb7', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.016, 8, 128), mat);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.72; mast.add(ring); rings.push(ring);
  }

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
  var t0 = 0, last = 0, angle = 0.35, running = false, shown = false;
  function pose(time, dt) {
    var t = (time - t0) / 1000;
    explode.v += (explode.to - explode.v) * Math.min(1, dt * (explode.to > explode.v ? 4.5 : 3.2));
    var h = explode.v, hs = h * h * (3 - 2 * h);
    levels.forEach(function (p) {
      var k = ease((t - 0.1 - p.i * 0.09) / 1.3);
      p.holder.position.y = p.from + (p.y - p.from) * k + (p.y - MID) * 0.24 * hs;
      p.holder.scale.setScalar(0.8 + 0.2 * k);
    });
    arms.forEach(function (a) {                       /* the antennas fly in to the pole, one after the other */
      var k = ease((t - 0.45 - a.i * 0.07) / 1.2), d = a.out + (1 - k) * 1.5 + a.gap * hs;
      a.node.position.x = a.x * d; a.node.position.z = a.z * d;
    });
    pole.scale.y = 1 + 0.2 * hs;
    rig.scale.setScalar(1 - 0.12 * hs);
    angle += 0.42 * Math.min(1, Math.max(0, (t - 0.6) / 1.4)) * (1 + 1.4 * hs) * dt;
    mast.children.forEach(function (c) { if (rings.indexOf(c) < 0) c.rotation.y = angle; });
    var lit = Math.min(1, Math.max(0, (t - 1.6) / 0.8));
    rings.forEach(function (m, i) {
      var f = ((t * 0.26 + i / RINGS) % 1), s = 1.2 + f * 2.7;
      m.scale.set(s, s, 1);
      m.position.y = 0.72 * (1 + 0.24 * hs);
      m.material.opacity = lit * 0.85 * Math.sin(Math.min(1, f * 5) * Math.PI / 2) * Math.pow(1 - f, 1.1);
    });
    lean.x += (lean.tx - lean.x) * 0.05;
    lean.y += (lean.ty - lean.y) * 0.05;
    rig.position.y = Math.sin(t * 0.9) * 0.07 - 0.1;
    rig.rotation.y = lean.x;
    rig.rotation.x = lean.y;
    rig.rotation.z = Math.sin(t * 0.5) * 0.02;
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

/* ---------- 5 · Architecture: one service request through three steps ----------
   The same section as Retail (retail.js), built on the approved Manufacturing one (manufacturing.js), with the
   Telecom content's flow. One step runs left to right: the step lights up → the line reaches AI → AI works on it →
   the line reaches what the person does and the customer outcome. After the third step the result runs back round
   to the first. The tabs switch between the content's five examples; their words are below, exactly as in the
   content. The title and the line back round are the same for every example; the circle on the right shows the
   example's final customer outcome. The section (.od) fits
   one screen. It starts by itself the first time it is on screen, runs once, then offers Replay. Picking a card, or
   the arrows, stops it there so the visitor can read; picking an example plays that example. Styles: css/industry/telecom.css */
UMMMFG.init('architecture', function (root) {
  /* [tab, the customer's words, lead, [[step, what the person does, what AI does, the customer outcome] × 3]] */
  var EX = [
    ['Voice care', 'Why is my bill higher?', 'A customer calls about an unexpected charge and asks to change plans.',
      [['Identify the charge', 'The caller verifies the account.', 'AI matches the increase to a roaming charge.', 'Roaming identified'],
       ['Compare plans', 'The customer chooses a plan with roaming.', 'AI compares eligible offers against recent usage.', 'Plan selected'],
       ['Activate', 'Billing and the mobile app show the same start date.', 'AI checks the confirmation against the agreed terms.', 'Plan confirmed']]],
    ['Pricing & contracts', 'Can we add ten lines?', 'A business needs a quote for ten new lines on its existing agreement.',
      [['Read the contract', 'The account manager checks renewal dates.', 'AI finds the existing rates and minimum term.', 'Rates found'],
       ['Prepare a quote', 'The commercial lead approves a discount.', 'AI drafts the quote and flags the pricing exception.', 'Quote approved'],
       ['Add the lines', 'The customer signs and the operator activates all ten lines.', 'AI compares the first bill with the signed quote.', 'Ten lines active']]],
    ['Network capacity', 'Will the network cope tonight?', 'A stadium event will bring more people into one part of the network.',
      [['Forecast demand', 'The operator reviews traffic from similar events.', 'AI predicts which cells are likely to fill up.', 'Demand forecast'],
       ['Compare options', 'An engineer approves a temporary capacity change.', 'AI compares coverage and energy trade-offs.', 'Change approved'],
       ['Check service', 'The network team checks service after the event.', 'AI compares observed demand with the forecast.', 'Forecast reviewed']]],
    ['Media discovery', 'Where was I watching?', 'A viewer starts on a phone and wants to continue on the television.',
      [['Find the session', 'The viewer signs into the same profile on TV.', 'AI matches the request to a recent viewing session.', 'Episode found'],
       ['Check access', 'The service checks rights for the new device.', 'AI ranks available versions by the viewer’s preferences.', 'Version available'],
       ['Resume playback', 'The viewer confirms the episode and continues.', 'AI uses the viewing history to suggest what comes next.', 'Playback resumed']]],
    ['Service support', 'Why is my broadband slow?', 'An adviser needs to distinguish a local fault from a problem inside the home.',
      [['Review service', 'The adviser checks the line and local network.', 'AI compares nearby reports with the line history.', 'Issue located'],
       ['Plan a visit', 'The customer chooses an appointment.', 'AI suggests available slots for a qualified technician.', 'Visit booked'],
       ['Verify recovery', 'The technician checks the line with the customer.', 'AI compares service quality before and after the visit.', 'Service checked']]]
  ];
  var STEP = 5400, BACK = 2600, AT = { ai: 800, out: 1900, done: 2600 };      /* ms; AT: the moments inside one step */
  var NS = 'http://www.w3.org/2000/svg', LAST = 2;
  var $ = function (s) { return root.querySelector(s); }, all = function (s) { return [].slice.call(root.querySelectorAll(s)); };
  var from = all('.od__from'), to = all('.od__to'), caps = all('.ar__ai .cap');
  var map = $('.od__map'), svg = $('.ar__wires'), hub = $('.ar__ai'), sideIn = $('.side--in'), sideOut = $('.side--out'), pill = $('.od__loop span');
  var ctrl = $('.od__ctrl'), play = $('.od__play'), navs = all('.od__nav'), count = $('.od__count'), live = $('.od__live');
  var tabs = all('.rt__tab'), stacks = all('.rt__stack');
  var wideQ = window.matchMedia('(min-width: 861px)');
  var ICON = { play: 'M6 3.6 16 10 6 16.4Z', pause: 'M6.5 4v12M13.5 4v12', replay: 'M4.5 10a5.5 5.5 0 1 0 1.7-4M6.4 2.6 6 6.2l3.6.3' };

  var ex = 0, cur = 0, phase = 4, back = false;            /* phase: 1 step, 2 AI, 3 on the way to the person, 4 done */
  var playing = false, begun = false, held = false;        /* held: paused only because it left the screen */
  var t = 0, last = 0, raf = 0, timers = [], runs = null;  /* t: ms into the step; runs: the light on the line */
  var wires = {}, pulse, swapT = 0;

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

  /* ---- the words of one example ---- */
  function fill(i) {
    var x = EX[i];
    stacks.forEach(function (s) { [].forEach.call(s.children, function (c, k) { c.classList.toggle('is-on', k === i); if (k === i) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true'); }); });
    tabs.forEach(function (b, k) { b.classList.toggle('is-on', k === i); b.setAttribute('aria-pressed', k === i); });
    /* phones: the tab row scrolls, so bring the chosen example into view */
    var row = tabs[i].parentNode, tb = tabs[i];
    if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: Math.max(0, tb.offsetLeft - (row.clientWidth - tb.offsetWidth) / 2), behavior: UMMMFG.reduced ? 'auto' : 'smooth' });
    sideIn.textContent = x[1]; sideOut.textContent = x[3][LAST][3];        /* the request in, the final customer outcome out */
    x[3].forEach(function (s, k) {
      from[k].querySelector('.rt__nm').textContent = s[0];
      caps[k].textContent = s[2];
      to[k].querySelector('.kick').textContent = s[0];
      to[k].querySelector('.od__tag').textContent = s[3];
      to[k].querySelector('.od__choice').textContent = s[1];
    });
  }

  /* ---- lines: step → hub, hub → person, and round the outside back to the start ---- */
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
    var H = box(hub), P = box(pill), A = from.map(box), Bx = to.map(box);
    if (wide) {
      var side = sideIn.offsetWidth > 0, i = side ? box(sideIn).l : H.l, o = side ? box(sideOut).r : H.r, G = 18;
      A.forEach(function (a) { var m = (a.r + i) / 2; add('a', [[a.r, a.y], [m, a.y], [m, H.y], [i, H.y]], 28); });
      Bx.forEach(function (b) { var m = (o + b.l) / 2; add('s', [[o, H.y], [m, H.y], [m, b.y], [b.l, b.y]], 28); });
      Bx.forEach(function (b, k) { var a = A[k === LAST ? 0 : LAST - k]; add('r', [[b.r, b.y], [b.r + G, b.y], [b.r + G, P.y], [a.l - G, P.y], [a.l - G, a.y], [a.l, a.y]], 22); });
    } else {
      A.forEach(function (a) { var m = (a.b + H.t) / 2; add('a', Math.abs(a.x - H.x) < 4 ? [[a.x, a.b], [H.x, H.t]] : [[a.x, a.b], [a.x, m], [H.x, m], [H.x, H.t]], 12); });
      Bx.forEach(function (b) { add('s', [[H.x, H.b], [H.x, b.t]], 0); });
      Bx.forEach(function (b) { add('r', [[H.x, b.b], [H.x, P.t]], 0); });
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
  function say(k) { live.textContent = 'Step ' + (k + 1) + ' of ' + from.length + '. ' + EX[ex][3][k][0] + '. ' + caps[k].textContent + ' ' + to[k].querySelector('.od__choice').textContent + ' ' + EX[ex][3][k][3] + '.'; }
  function pick(k) {
    var moved = k !== cur || back;
    begun = true; held = playing = false;
    show(k, moved);
    if (k === LAST) at(UMMMFG.reduced ? 0 : moved ? AT.done + 900 : 300, goBack);            /* the last step closes the loop */
    say(k);
  }
  /* another example: its words fade in, then it plays from the first step (reduced motion: it shows the first step) */
  function choose(i) {
    if (i === ex) return;
    ex = i; begun = true; held = playing = false;
    timers.forEach(clearTimeout); timers = []; runs = null;
    clearTimeout(swapT);
    root.classList.add('is-swap');
    fill(i);
    show(0, false);
    swapT = setTimeout(function () {
      root.classList.remove('is-swap');
      if (UMMMFG.reduced) say(0); else start();
    }, UMMMFG.reduced ? 0 : 180);
  }

  play.addEventListener('click', function () { if (playing) { pause(); held = false; } else start(); });
  navs.forEach(function (b) { b.addEventListener('click', function () { pick(UMMMFG.clamp(cur + Number(b.getAttribute('data-go')), 0, LAST)); }); });
  [from, to].forEach(function (g) { g.forEach(function (b, k) { b.addEventListener('click', function () { pick(k); }); }); });
  tabs.forEach(function (b, k) { b.addEventListener('click', function () { choose(k); }); });

  ctrl.hidden = false;
  fill(0); show(0, false); draw();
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
