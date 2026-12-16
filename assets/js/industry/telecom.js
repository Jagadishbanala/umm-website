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

/* ---------- 5 · Architecture: business context → AI layer → controlled action, and back ----------
   The look is the shared one (umm-industry.css), the lines come from UMMMFG.flowLines (left to right here).
   Five examples run through four operating lanes. Each example has five steps; a step lights the context,
   the AI layer or the action of its lane, and step 5 sends the outcome back to the context. */
UMMMFG.init('architecture', function (root) {
  /* the four lanes: what the AI layer reads, which capability works on it and what it returns */
  var LANES = [
    { reads: 'CRM · billing · conversation history', ai: 'Voice & agent intelligence', tasks: 'Intent · retrieval · response · handover', returns: 'Resolve the request' },
    { reads: 'CRM · ERP · catalogue · eligibility', ai: 'Offer & contract intelligence', tasks: 'Recommendation · quote · approved clauses', returns: 'Agree and activate' },
    { reads: 'Traffic · capacity · energy · service levels', ai: 'Network intelligence', tasks: 'Forecast · simulate · optimise', returns: 'Apply a controlled change' },
    { reads: 'Catalogue · rights · permitted audience signals', ai: 'Content intelligence', tasks: 'Metadata · discovery · recommendations', returns: 'Publish and monetise' }
  ];
  /* the five worked examples of the content page, word for word.
     steps: [title, words, the parts of the lane it lights] */
  var EX = [
    { lane: 0, title: '“Can you explain my bill and change my plan?”', intro: 'A voice request can reach the same account and action services as the mobile app.', steps: [
      ['Authenticate and retrieve the account.', 'Identity, plan version, bill and recent contacts establish the permitted context.', ['in']],
      ['Understand the request and retrieve the evidence.', 'Voice intelligence interprets intent and grounds the explanation in approved account information.', ['in', 'ai']],
      ['Offer an eligible next step.', 'Pricing and policy checks determine which actions can be offered; the customer confirms the requested change.', ['ai']],
      ['Complete the permitted task or hand over.', 'The workflow updates the owning system. An agent receives the context if the action requires human review.', ['ai', 'out']],
      ['Confirm the outcome across channels.', 'The case and mobile account show the same confirmed state and next action.', ['out', 'in']]] },
    { lane: 1, title: 'From customer need to an agreed offer.', intro: 'Connect recommendations, pricing, contract drafting and activation.', steps: [
      ['Read the customer and product context.', 'The catalogue, usage, eligibility and current agreement define the starting point.', ['in']],
      ['Recommend a relevant configuration.', 'AI compares eligible bundles and prepares a quote within commercial boundaries.', ['ai']],
      ['Prepare the contract from approved terms.', 'Non-standard pricing or clauses route to the commercial owner for approval.', ['ai', 'out']],
      ['Activate the accepted service.', 'The accepted offer and contract version enter fulfilment; billing receives the effective date and agreed price.', ['out']],
      ['Reconcile the commercial outcome.', 'Activation and billing are checked against the accepted agreement.', ['out', 'in']]] },
    { lane: 2, title: 'Match network resources to demand.', intro: 'Optimisation leads; incident response remains a supporting capability.', steps: [
      ['Read traffic, energy and service context.', 'Measurements are joined to topology, capacity and service-level commitments.', ['in']],
      ['Forecast demand and compare options.', 'Network intelligence evaluates resource or energy changes against service constraints.', ['ai']],
      ['Review the proposed configuration.', 'Network teams assess trade-offs and authorise the change with a rollback route.', ['ai', 'out']],
      ['Apply and verify the change.', 'OSS executes the approved configuration and measures service performance.', ['out']],
      ['Feed observed performance back.', 'Actual quality, utilisation and energy inform the next optimisation cycle.', ['out', 'in']]] },
    { lane: 3, title: 'Help the audience find something they can watch.', intro: 'Connect content intelligence with editorial and rights-aware distribution.', steps: [
      ['Read the content and rights context.', 'Catalogue metadata, distribution windows and permitted audience signals define availability.', ['in']],
      ['Enrich and recommend.', 'AI assists metadata and relevant discovery using the eligible catalogue.', ['ai']],
      ['Review before publication.', 'Editors validate generated content and rights owners approve availability.', ['ai', 'out']],
      ['Publish across devices.', 'The CMS and distribution services deliver approved experiences to mobile and other screens.', ['out']],
      ['Learn from engagement.', 'Permitted audience response informs future editorial and discovery decisions.', ['out', 'in']]] },
    { lane: 2, title: 'Restore service with verified impact.', intro: 'Assurance supports the wider optimisation and customer-experience model.', steps: [
      ['Collect performance and service signals.', 'Telemetry and reported symptoms identify a potential service issue.', ['in']],
      ['Correlate evidence.', 'AI groups related symptoms and presents likely causes with supporting information.', ['ai']],
      ['Authorise restoration.', 'Engineers validate the cause and approve a safe response.', ['ai', 'out']],
      ['Restore and verify.', 'Operations confirms the service result before issuing a customer update.', ['out']],
      ['Improve the operating model.', 'The verified cause and response inform future optimisation and prevention.', ['out', 'in']]] }
  ];
  var STEP_MS = 4200, LAST = 4, NAMES = ['Context', 'AI understanding', 'Decision', 'Action', 'Feedback'];
  var all = function (q) { return [].slice.call(root.querySelectorAll(q)); };
  var tabsEl = root.querySelector('.ar__tabs'), tabs = all('.ar__tab'), titles = tabs.map(function (b) { return b.querySelector('.t').textContent; });
  var body = root.querySelector('.ar__body'), run = root.querySelector('.tl__run'), words = root.querySelector('.tl__words'), steps = all('.tl__steps button');
  var map = root.querySelector('.ar__map'), hub = root.querySelector('.ar__ai'), reads = root.querySelector('.ar__reads'), back = root.querySelector('.tl__back');
  var ctx = all('.tl__card[data-side=in]'), caps = all('.tl__cap'), act = all('.tl__card[data-side=out]');
  var sideIn = hub.querySelector('.side--in'), sideOut = hub.querySelector('.side--out');
  var playBtn = root.querySelector('[data-do=play]');
  var f = {}; all('[data-f]').forEach(function (n) { f[n.getAttribute('data-f')] = n; });
  root.style.setProperty('--step', STEP_MS + 'ms');

  var e = 0, s = 0, playing = false, held = false, inView = false, timer = 0, t0 = 0;
  function has(k) { return EX[e].steps[s][2].indexOf(k) > -1; }

  /* ---- lines: the way in stays lit, the way out joins when the step acts, the way back is step 5 ---- */
  var lines = UMMMFG.flowLines({
    map: map, svg: root.querySelector('.ar__wires'), hub: hub, tops: ctx, bottoms: act, across: [sideIn, sideOut],
    more: function (add, box) {                       /* round the outside: from each action, under the diagram, back to its context */
      var y = box(back.firstElementChild).y, G = 18;
      act.forEach(function (n, k) { var a = box(n), b = box(ctx[k]); add('r', k, [[a.r, a.y], [a.r + G, a.y], [a.r + G, y], [b.l - G, y], [b.l - G, b.y], [b.l, b.y]]); });
    },
    after: function () { paint(false); }
  });
  function lights(kind) { return kind === 'a' || (kind === 's' ? has('out') : s === LAST); }
  function paint(animate) {
    var lane = EX[e].lane;
    lines.wires.forEach(function (w) {
      var on = w.k === lane && lights(w.kind), fresh = on && !w.on;
      w.on = on;
      w.path.classList.toggle('on', on);
      if (!on) { w.path.style.cssText = ''; return; }
      w.path.parentNode.appendChild(w.path);                        /* lit lines sit above the grey ones */
      if (!fresh || !animate || UMMMFG.reduced) return;
      w.path.style.transition = 'none';
      w.path.style.strokeDasharray = w.len; w.path.style.strokeDashoffset = w.len;
      w.path.getBoundingClientRect();
      w.path.style.transition = 'stroke-dashoffset ' + (w.kind === 'r' ? 1.6 : .75) + 's cubic-bezier(.2,.7,.2,1), stroke .5s';
      w.path.style.strokeDashoffset = 0;
    });
    [].forEach.call(map.querySelectorAll('circle.end'), function (c) {
      ['a', 's', 'r'].forEach(function (k) { if (c.hasAttribute('data-' + k)) c.classList.toggle('on', +c.getAttribute('data-' + k) === lane && lights(k)); });
    });
    t0 = performance.now();
  }
  /* a light runs along the line at work: context → AI, AI → action, and at step 5 the outcome back to the context */
  function path() {
    var lane = EX[e].lane, get = function (k) { return lines.wires.filter(function (w) { return w.k === lane && w.kind === k; })[0]; };
    if (s === LAST) { var r = get('r'); return r ? [[r, 0]] : [[get('s'), 1], [get('a'), 1]]; }   /* small screens have no outer line: back the way it came */
    return (has('in') ? [[get('a'), 0]] : []).concat(has('out') ? [[get('s'), 0]] : []);
  }
  function loop(now) {
    if (!root.isConnected) return;
    requestAnimationFrame(loop);
    var p = lines.pulses[0];
    if (!p || UMMMFG.reduced) return;
    var go = path().filter(function (x) { return x[0]; });
    if (!go.length) { p.style.opacity = 0; return; }
    var ms = go.map(function (x) { return Math.max(1100, x[0].len * .8); });
    var t = Math.max(0, now - t0) % ms.reduce(function (a, b) { return a + b; }, 0), i = 0;
    while (t > ms[i]) { t -= ms[i]; i++; }
    var g = t / ms[i], w = go[i][0], pt = w.path.getPointAtLength(w.len * (go[i][1] ? 1 - g : g));
    p.setAttribute('cx', pt.x); p.setAttribute('cy', pt.y);
    p.style.opacity = g < .06 ? g / .06 : g > .94 ? (1 - g) / .06 : 1;
  }

  /* ---- words ---- */
  function fillExample() { f.eyebrow.textContent = titles[e]; f.title.textContent = EX[e].title; f.lead.textContent = EX[e].intro; }
  function fillLane() { var l = LANES[EX[e].lane]; f.reads.textContent = l.reads; f.returns.textContent = l.returns + ' through approved business rules'; f.tag.textContent = l.tasks; f.caption.textContent = l.ai; }
  function fillStep() { var x = EX[e].steps[s]; f.count.textContent = 'Step ' + (s + 1) + ' of 5'; f.name.textContent = NAMES[s]; f.step.textContent = x[0]; f.copy.textContent = x[1]; }
  function swap(boxes, set, quick) {
    if (quick || UMMMFG.reduced) { set(); return; }
    boxes.forEach(function (b) { b.classList.add('is-out'); });
    setTimeout(function () { set(); boxes.forEach(function (b) { b.classList.remove('is-out'); }); }, 260);
  }
  /* changing words keep the height of their longest version, so nothing below them moves */
  function fit() {
    var ke = e, ks = s;
    function longest(box, each) { var most = 0; box.style.minHeight = ''; each(function () { most = Math.max(most, box.offsetHeight); }); box.style.minHeight = most + 'px'; }
    longest(body, function (m) { EX.forEach(function (x, i) { e = i; fillExample(); m(); }); });
    longest(words, function (m) { EX.forEach(function (x, i) { e = i; x.steps.forEach(function (y, j) { s = j; fillStep(); m(); }); }); });
    longest(reads, function (m) { EX.forEach(function (x, i) { e = i; fillLane(); m(); }); });
    e = ke; s = ks;
    fillExample(); fillStep(); fillLane();
  }

  function bar() {
    var i = tabs[e].querySelector('.bar i');
    i.classList.remove('run');
    if (!playing) { i.style.setProperty('--done', (s + 1) * 20 + '%'); return; }
    i.style.setProperty('--done', s * 20 + '%'); i.getBoundingClientRect();
    i.classList.add('run'); i.style.setProperty('--done', (s + 1) * 20 + '%');
  }
  function show(ne, ns, quick) {
    var newEx = ne !== e || quick, newLane = quick || EX[ne].lane !== EX[e].lane;
    e = ne; s = ns;
    var lane = EX[e].lane;
    tabs.forEach(function (b, j) { b.classList.toggle('is-active', j === e); b.setAttribute('aria-pressed', j === e); });
    steps.forEach(function (b, j) { b.classList.toggle('is-done', j < s); b.classList.toggle('is-on', j === s); b.setAttribute('aria-current', j === s ? 'step' : 'false'); });
    [[ctx, 'in'], [caps, 'ai'], [act, 'out']].forEach(function (g) {
      g[0].forEach(function (b, j) { b.classList.toggle('on', j === lane); b.classList.toggle('lit', j === lane && has(g[1])); b.setAttribute('aria-pressed', j === lane); });
    });
    sideIn.classList.toggle('lit', has('in')); sideOut.classList.toggle('lit', has('out'));
    hub.classList.toggle('lit', has('ai')); back.classList.toggle('lit', s === LAST);
    if (newEx) swap([body], fillExample, quick);
    if (newLane) swap([reads, f.caption], fillLane, quick);
    swap([words], fillStep, quick);
    bar();
    paint(!quick);
    /* narrow screens: slide the strip (not the page) so the picked example stays in view */
    if (tabsEl.scrollWidth > tabsEl.clientWidth + 2) {
      var sr = tabsEl.getBoundingClientRect(), tr = tabs[e].getBoundingClientRect();
      if (tr.left < sr.left || tr.right > sr.right) tabsEl.scrollTo({ left: tabsEl.scrollLeft + tr.left - sr.left - 16, behavior: quick ? 'auto' : 'smooth' });
    }
  }
  function step(d) {
    var n = s + d, x = e;
    if (n > LAST) { n = 0; x = (e + 1) % EX.length; }
    if (n < 0) { n = LAST; x = (e + EX.length - 1) % EX.length; }
    show(x, n);
  }

  /* ---- it plays by itself while it is on screen; a pick jumps there and it carries on from it ---- */
  function tick() { clearTimeout(timer); timer = setTimeout(function () { if (!root.isConnected) return; step(1); tick(); }, STEP_MS); }
  function state() {
    var go = inView && !held && !UMMMFG.reduced;
    if (go === playing) return;
    playing = go; root.classList.toggle('is-playing', go);
    bar();
    if (go) tick(); else clearTimeout(timer);
  }
  function hold(v) { held = v; root.classList.toggle('is-held', v); playBtn.setAttribute('aria-label', v ? 'Play workflow' : 'Pause workflow'); state(); }
  function go(x, n) { show(x, n); if (playing) tick(); }
  /* a part of a lane opens the lane's example at the step where that part works; an example already open stays */
  function pick(lane, n) { go(EX[e].lane === lane ? e : EX.map(function (x) { return x.lane; }).indexOf(lane), n); }

  tabs.forEach(function (b, j) { b.addEventListener('click', function () { go(j, 0); }); });
  steps.forEach(function (b, j) { b.addEventListener('click', function () { go(e, j); }); });
  [[ctx, 0], [caps, 1], [act, 3]].forEach(function (g) { g[0].forEach(function (b, j) { b.addEventListener('click', function () { pick(j, g[1]); }); }); });
  [['prev', function () { step(-1); }], ['next', function () { step(1); }], ['reset', function () { show(e, 0); }]].forEach(function (x) {
    root.querySelector('[data-do=' + x[0] + ']').addEventListener('click', function () { x[1](); hold(true); });
  });
  playBtn.addEventListener('click', function () { if (UMMMFG.reduced) { step(1); return; } hold(!held); });

  fit(); show(0, 0, true); hold(!!UMMMFG.reduced);
  lines.draw();
  requestAnimationFrame(loop);
  var rz, w0 = window.innerWidth;
  function redraw() { clearTimeout(rz); rz = setTimeout(function () { if (window.innerWidth !== w0) { w0 = window.innerWidth; fit(); } lines.draw(); }, 120); }
  window.addEventListener('resize', redraw);
  if (window.ResizeObserver) new ResizeObserver(redraw).observe(map);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(); lines.draw(); });

  if ('IntersectionObserver' in window) {
    var seen = [];
    var io = new IntersectionObserver(function (l) {
      l.forEach(function (x) { var i = seen.indexOf(x.target); if (x.isIntersecting && i < 0) seen.push(x.target); else if (!x.isIntersecting && i > -1) seen.splice(i, 1); });
      inView = seen.length > 0; state();
    }, { rootMargin: '-25% 0px -25% 0px' });
    [tabsEl, body, run, map].forEach(function (x) { io.observe(x); });
  }
});
