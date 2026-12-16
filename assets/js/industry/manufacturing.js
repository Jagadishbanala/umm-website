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

/* ---------- 5 · Architecture ---------- */
UMMMFG.init('architecture', function (root) {
  /* tab → words, the AI capability it lights (agents) and the stage card (stages) */
  /* all 8 tabs = the content page (umm-industry-pages .../manufacturing/), word for word.
     Reads / Recommends / tag = that page's AI capability card for the lit capability. */
  var T = [
    { tab: 'Supplier change', title: 'A supplier moves the arrival date.',
      lead: 'The revised commitment is linked to the purchase order and material requirements. Supplier intelligence identifies the production jobs that need a buyer’s review.',
      inn: ['Supplier notice', 'Purchase order', 'Material demand'], out: 'Affected jobs and material shortfall',
      reads: 'Supplier dates, purchase orders and material demand', recs: 'Affected jobs, material risks and sourcing priorities',
      tag: 'Buyer reviews and confirms the response', caption: 'Example: a supplier delay changes the production plan.', agents: [0], stages: [0] },
    { tab: 'Plant evidence', title: 'Check what the plant can actually do.',
      lead: 'Machine condition, cycle times, available materials and work in progress establish the current production position.',
      inn: ['Machine events', 'Material movement', 'Work in progress'], out: 'Current plant conditions',
      reads: 'Plant signals, available materials and operating constraints', recs: 'Feasible schedules compared with the digital twin',
      tag: 'Planner approves the schedule for execution', caption: 'Example: a supplier delay changes the production plan.', agents: [1], stages: [1] },
    { tab: 'Connected signals', title: 'Put every signal in its production context.',
      lead: 'IoT and edge services link observations to the right asset, job and timestamp, so planning uses consistent evidence.',
      inn: ['Plant observations', 'Asset and job references'], out: 'Contextualised production evidence',
      reads: 'Plant signals, available materials and operating constraints', recs: 'Feasible schedules compared with the digital twin',
      tag: 'Planner approves the schedule for execution', caption: 'Example: a supplier delay changes the production plan.', agents: [1], stages: [1] },
    { tab: 'Compare plans', title: 'Test the change before committing.',
      lead: 'AI-assisted planning and the digital twin compare feasible sequences against material availability, capacity and changeovers. The planner can see the assumptions and trade-offs.',
      inn: ['Plant evidence', 'Revised material dates', 'Constraints'], out: 'Feasible schedule options',
      reads: 'Plant signals, available materials and operating constraints', recs: 'Feasible schedules compared with the digital twin',
      tag: 'Planner approves the schedule for execution', caption: 'Example: a supplier delay changes the production plan.', agents: [1], stages: [1] },
    { tab: 'Approve & run', title: 'The planner chooses. Production executes.',
      lead: 'The planner approves the revised schedule for execution through the planning and manufacturing systems. Actual performance feeds the next comparison.',
      inn: ['Reviewed schedule', 'Planner approval'], out: 'Released jobs and measured production results',
      reads: 'Plant signals, available materials and operating constraints', recs: 'Feasible schedules compared with the digital twin',
      tag: 'Planner approves the schedule for execution', caption: 'Example: a supplier delay changes the production plan.', agents: [1], stages: [1] },
    { tab: 'Delivery promise', title: 'Update the promise against the approved plan.',
      lead: 'Supply chain intelligence compares allocation and transport options. The supply team confirms any change to the customer’s delivery commitment.',
      inn: ['Approved production dates', 'Stock', 'Transport options'], out: 'Confirmed allocation and delivery promise',
      reads: 'Approved production dates, stock and transport events', recs: 'Allocation and routing options against delivery commitments',
      tag: 'Supply team confirms the delivery promise', caption: 'Example: a supplier delay changes the production plan.', agents: [2], stages: [2] },
    { tab: 'Commercial close', title: 'Match the invoice to what was delivered.',
      lead: 'Revenue intelligence checks delivery evidence against agreed prices and invoice lines. Discrepancies go to the finance team for an authorised correction.',
      inn: ['Delivery evidence', 'Agreed terms', 'Invoice lines'], out: 'Reconciled invoice or finance review',
      reads: 'Agreed prices, delivery evidence and invoice lines', recs: 'Invoice exceptions prioritised for review',
      tag: 'Finance authorises any correction', caption: 'Example: a supplier delay changes the production plan.', agents: [3], stages: [3] },
    { tab: 'Feedback', title: 'Bring the results back into the next decision.',
      lead: 'Actual production, delivery and commercial outcomes update the shared operating context. Teams can compare the result with the plan before the next cycle.',
      inn: ['Measured outcomes across the operation'], out: 'Updated evidence for planning and review',
      reads: null, recs: null,
      tag: null, caption: 'Example: a supplier delay changes the production plan.', agents: [0, 1, 2, 3], stages: [0, 1, 2, 3] }
  ];
  var STEP_MS = 4200;
  var tabsEl = root.querySelector('.ar__tabs');
  var body = root.querySelector('.ar__body');
  var svg = root.querySelector('.ar__wires');
  var map = root.querySelector('.ar__map');
  var agents = [].slice.call(root.querySelectorAll('.ar__agent'));
  var stages = [].slice.call(root.querySelectorAll('.ar__stage'));
  var ai = root.querySelector('.ar__ai');
  var shared = root.querySelector('.ar__shared');
  root.style.setProperty('--step', STEP_MS + 'ms');

  T.forEach(function (t, k) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ar__tab'; b.setAttribute('role', 'tab');
    b.innerHTML = '<span class="n">' + String(k + 1).padStart(2, '0') + '</span><span class="t">' + t.tab.replace('&', '&amp;') + '</span><span class="bar"><i></i></span>';
    b.addEventListener('click', function () { if (UMMMFG.reduced || !inView) { stop(); show(k); } else play(k); });   /* a pick jumps there; the walk-through carries on from it */
    tabsEl.appendChild(b);
  });
  var tabs = [].slice.call(tabsEl.children);

  var lines = UMMMFG.flowLines({ map: map, svg: svg, hub: ai, tops: agents, bottoms: stages, after: function () { paint(false); } });

  /* ---- state ---- */
  var cur = 0, playing = false, timer = 0, t0 = 0;
  function paint(animate) {
    var t = T[cur];
    lines.wires.forEach(function (w) {
      var on = w.kind === 'a' ? t.agents.indexOf(w.k) > -1 : t.stages.indexOf(w.k) > -1;
      w.on = on;
      w.path.classList.toggle('on', on);
      if (on && animate && !UMMMFG.reduced) {
        var delay = w.kind === 's' ? 380 : 0;
        w.path.style.transition = 'none';
        w.path.style.strokeDasharray = w.len; w.path.style.strokeDashoffset = w.len;
        w.path.getBoundingClientRect();
        w.path.style.transition = 'stroke-dashoffset .75s cubic-bezier(.2,.7,.2,1) ' + delay + 'ms, stroke .5s';
        w.path.style.strokeDashoffset = 0;
      } else if (!on) { w.path.style.strokeDasharray = ''; w.path.style.strokeDashoffset = ''; w.path.style.transition = ''; }
      if (w.kind === 'a') w.path.parentNode.appendChild(on ? w.path : w.path); /* keep order */
    });
    /* lit wires drawn last so they sit above the grey ones */
    lines.wires.forEach(function (w) { if (w.on) w.path.parentNode.appendChild(w.path); });
    svg.querySelectorAll('circle.end[data-a]').forEach(function (c) { c.classList.toggle('on', t.agents.indexOf(+c.getAttribute('data-a')) > -1); });
    svg.querySelectorAll('circle.end[data-s]').forEach(function (c) { c.classList.toggle('on', t.stages.indexOf(+c.getAttribute('data-s')) > -1); });
    t0 = performance.now();
  }
  function fill(t) {
    body.querySelector('[data-f=eyebrow]').textContent = t.tab;
    body.querySelector('[data-f=title]').textContent = t.title;
    body.querySelector('[data-f=lead]').textContent = t.lead;
    body.querySelector('[data-f=in]').innerHTML = t.inn.map(function (s) { return '<span>' + s + '</span>'; }).join('<span class="plus" aria-hidden="true">+</span>');
    body.querySelector('[data-f=out]').textContent = t.out;
    /* tab 08 lights all four capabilities, so there is no single Reads / Recommends text: the box is hidden
       until the designer says what it should show */
    var rb = root.querySelector('.ar__reads');
    rb.style.visibility = t.reads ? '' : 'hidden';
    if (t.reads) {
      root.querySelector('[data-f=reads]').textContent = t.reads;
      root.querySelector('[data-f=recs]').textContent = t.recs;
      root.querySelector('[data-f=tag]').textContent = t.tag;
    }
    root.querySelector('[data-f=caption]').textContent = t.caption;
  }
  function show(k, first) {
    cur = k; var t = T[k];
    tabs.forEach(function (b, j) { b.classList.toggle('is-active', j === k); b.setAttribute('aria-selected', j === k); });
    tabs.forEach(function (b) { var i = b.querySelector('.bar i'); i.style.transition = 'none'; i.style.width = '0'; });
    if (playing) { var bar = tabs[k].querySelector('.bar i'); bar.getBoundingClientRect(); bar.style.transition = ''; bar.style.width = ''; }
    agents.forEach(function (a, j) { a.classList.toggle('on', t.agents.indexOf(j) > -1); });
    stages.forEach(function (s, j) { s.classList.toggle('on', t.stages.indexOf(j) > -1); });
    root.querySelectorAll('.ar__stage .st').forEach(function (s) { s.classList.toggle('lit', k < 7 && +s.getAttribute('data-step') === k + 1); });
    shared.classList.toggle('on', k === 7);
    /* narrow screens: slide the tab strip (not the page) so the active tab stays in view */
    if (tabsEl.scrollWidth > tabsEl.clientWidth + 2) {
      var sr = tabsEl.getBoundingClientRect(), tr = tabs[k].getBoundingClientRect();
      if (tr.left < sr.left || tr.right > sr.right) tabsEl.scrollTo({ left: tabsEl.scrollLeft + tr.left - sr.left - 16, behavior: first ? 'auto' : 'smooth' });
    }
    if (first) { fill(t); paint(false); return; }
    body.classList.add('is-out');
    setTimeout(function () { fill(t); body.classList.remove('is-out'); }, 260);
    paint(true);
  }

  /* a light runs along the lit wires: in from the capability, out to the stage */
  function loop(now) {
    if (!root.isConnected) return;                   /* section removed (e.g. Elementor re-render): stop */
    requestAnimationFrame(loop);
    if (!lines.pulses.length || UMMMFG.reduced) return;
    var t = T[cur], ins = lines.wires.filter(function (w) { return w.on && w.kind === 'a'; }), outs = lines.wires.filter(function (w) { return w.on && w.kind === 's'; });
    var el = Math.max(0, now - t0);                   /* rAF time can be a little before t0 right after a tab change */
    var ph = (el % 2400) / 2400;                      /* 0–.5 travelling in, .5–1 travelling out */
    var a = ph < .5 ? ins : outs, f = ph < .5 ? ph * 2 : (ph - .5) * 2;
    lines.pulses.forEach(function (p, i) {
      var w = a[i % Math.max(1, a.length)];
      if (!w || (t.agents.length > 1 && i > 0 && a.length < 2)) { p.style.opacity = 0; return; }
      if (t.agents.length > 1) w = a[(Math.floor(el / 2400) + i * 2) % a.length];
      var pt = w.path.getPointAtLength(w.len * f);
      p.setAttribute('cx', pt.x); p.setAttribute('cy', pt.y);
      p.style.opacity = f < .06 ? f / .06 : f > .94 ? (1 - f) / .06 : 1;
    });
  }

  function next() { if (!root.isConnected) return; show((cur + 1) % T.length); timer = setTimeout(next, STEP_MS); }
  function play(from) {
    clearTimeout(timer); playing = true; root.classList.add('is-playing');
    show(from == null ? cur : from);
    timer = setTimeout(next, STEP_MS);
  }
  function stop() {
    clearTimeout(timer); playing = false; root.classList.remove('is-playing');
  }

  show(0, true);
  lines.draw();
  requestAnimationFrame(loop);
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(lines.draw, 120); });
  if (window.ResizeObserver) new ResizeObserver(function () { clearTimeout(rz); rz = setTimeout(lines.draw, 120); }).observe(map);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lines.draw);

  /* the walk-through runs by itself (01 → 08, then round again) while the tabs, the words or the diagram are on screen,
     pauses when they leave, and carries on from the tab it was on; a picked tab just moves it there */
  var inView = false;
  if ('IntersectionObserver' in window && !UMMMFG.reduced) {
    var seen = [];
    var io = new IntersectionObserver(function (l) {
      l.forEach(function (e) { var i = seen.indexOf(e.target); if (e.isIntersecting && i < 0) seen.push(e.target); else if (!e.isIntersecting && i > -1) seen.splice(i, 1); });
      var v = seen.length > 0;
      if (v === inView) return;
      inView = v;
      if (v) play(cur); else stop();
    }, { rootMargin: '-25% 0px -25% 0px' });         /* any part of them in the middle half of the screen (a phone shows only part of it) */
    [tabsEl, body, map].forEach(function (e) { io.observe(e); });
  }
});
