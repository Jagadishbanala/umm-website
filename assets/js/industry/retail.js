/* ==========================================================================
   Retail & Ecommerce: the two parts that belong to this industry only,
   the hero's 3D shopping trolley and the retail architecture.
   Load after umm-industry.js. Styles: assets/css/industry/retail.css
   ========================================================================== */

/* ---------- 1 · Hero: the shopping trolley ---------- */
UMMMFG.init('hero', function (root) {
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('is-on'); }); });

  /* A shopping trolley in the same polished metal as the Manufacturing shaft and the Telecom mast. Its parts
     slide together and a shoebox and a bag drop into the basket; then it turns slowly while parcels circle it.
     Hover (or tap) lifts it into an exploded view. Reduced motion, no WebGL or a failed download: the still picture stays. */
  var wrap = root.querySelector('.art__shaft');
  var canvas = wrap && wrap.querySelector('canvas');
  if (!canvas || UMMMFG.reduced) return;
  var go = function () {
    Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js')])
      .then(function (m) { rtTrolley(m[0], m[1].RoomEnvironment, root, wrap, canvas); }).catch(function () {});
  };
  if (document.readyState === 'complete') setTimeout(go, 50);
  else window.addEventListener('load', function () { setTimeout(go, 50); }, { once: true });
});

function rtTrolley(THREE, RoomEnvironment, root, wrap, canvas) {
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
  camera.position.set(0, 3.3, 15.7);
  camera.lookAt(0, 0.05, 0);
  var key = new THREE.DirectionalLight('#ffffff', 1.8); key.position.set(-4, 6, 6); scene.add(key);
  var rim = new THREE.DirectionalLight('#d1e7ff', 1.4); rim.position.set(5, -2, -4); scene.add(rim);

  var M = {
    steel: new THREE.MeshStandardMaterial({ color: '#c7cbd3', metalness: 1, roughness: 0.26 }),
    bright: new THREE.MeshStandardMaterial({ color: '#e9ecf2', metalness: 1, roughness: 0.14 }),
    dark: new THREE.MeshStandardMaterial({ color: '#4c4f5a', metalness: 1, roughness: 0.32 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#2b2c33', metalness: 0.25, roughness: 0.55 }),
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
  /* a level wire frame with rounded corners: the basket's rims */
  function frame(x0, x1, z0, z1, y, rc, r, mat) {
    var P = [];
    [[x1 - rc, z1 - rc, 0], [x0 + rc, z1 - rc, 0.5], [x0 + rc, z0 + rc, 1], [x1 - rc, z0 + rc, 1.5]].forEach(function (c) {
      for (var k = 0; k <= 6; k++) { var a = (c[2] + k / 12) * Math.PI; P.push(new THREE.Vector3(c[0] + Math.cos(a) * rc, y, c[1] + Math.sin(a) * rc)); }
    });
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true, 'centripetal'), 220, r, 8, true), mat);
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---- the basket: a wire tub, wider at the top ---- */
  var B = { x0: -1.25, x1: 1.35, z: 0.8, X0: -1.45, X1: 1.75, Z: 0.98, h: 1.35 };
  function basket() {
    var g = new THREE.Group();
    g.add(frame(B.X0, B.X1, -B.Z, B.Z, B.h, 0.14, 0.05, M.bright));
    g.add(frame(lerp(B.x0, B.X0, 0.5), lerp(B.x1, B.X1, 0.5), -lerp(B.z, B.Z, 0.5), lerp(B.z, B.Z, 0.5), B.h / 2, 0.12, 0.022, M.steel));
    g.add(frame(B.x0, B.x1, -B.z, B.z, 0, 0.1, 0.034, M.steel));
    var i, u, N = 13, K = 7;
    for (i = 1; i < N; i++) {
      u = i / N;
      [-1, 1].forEach(function (s) { g.add(rod([lerp(B.x0, B.x1, u), 0, s * B.z], [lerp(B.X0, B.X1, u), B.h, s * B.Z], 0.017, M.steel)); });
    }
    for (i = 1; i < K; i++) {
      u = i / K;
      g.add(rod([B.x0, 0, lerp(-B.z, B.z, u)], [B.X0, B.h, lerp(-B.Z, B.Z, u)], 0.017, M.steel));
      g.add(rod([B.x1, 0, lerp(-B.z, B.z, u)], [B.X1, B.h, lerp(-B.Z, B.Z, u)], 0.017, M.steel));
    }
    for (i = 1; i < 8; i++) g.add(rod([B.x0, 0, lerp(-B.z, B.z, i / 8)], [B.x1, 0, lerp(-B.z, B.z, i / 8)], 0.015, M.steel));
    [-0.6, 0.15, 0.9].forEach(function (x) { g.add(rod([x, 0, -B.z], [x, 0, B.z], 0.02, M.steel)); });
    return g;
  }
  /* the frame underneath: posts from the handle, the base, the struts and the lower tray */
  function chassis() {
    var g = new THREE.Group();
    [-1, 1].forEach(function (s) {
      g.add(rod([-1.86, 2.04, s * 0.9], [-1.28, -1.0, s * 0.62], 0.05, M.steel));
      g.add(rod([-1.28, -1.0, s * 0.62], [1.5, -1.0, s * 0.44], 0.05, M.steel));
      g.add(rod([1.25, -1.0, s * 0.47], [1.3, 0, s * 0.72], 0.034, M.steel));
      g.add(rod([-1.1, -1.0, s * 0.6], [-1.16, 0, s * 0.74], 0.034, M.steel));
      g.add(rod([-0.95, -0.82, s * 0.46], [-0.95, -1.0, s * 0.6], 0.02, M.steel));
      g.add(rod([1.2, -0.82, s * 0.46], [1.2, -1.0, s * 0.45], 0.02, M.steel));
    });
    g.add(rod([-1.28, -1.0, -0.62], [-1.28, -1.0, 0.62], 0.045, M.steel));
    g.add(rod([1.5, -1.0, -0.44], [1.5, -1.0, 0.44], 0.045, M.steel));
    for (var k = 0; k <= 4; k++) { var z = lerp(-0.42, 0.42, k / 4); g.add(rod([-0.95, -0.82, z], [1.2, -0.82, z], 0.016, M.steel)); }
    g.add(rod([-0.95, -0.82, -0.46], [-0.95, -0.82, 0.46], 0.02, M.steel));
    g.add(rod([1.2, -0.82, -0.46], [1.2, -0.82, 0.46], 0.02, M.steel));
    return g;
  }
  /* the handle: a bright bar with a lilac grip */
  function handle() {
    var g = new THREE.Group();
    g.add(rod([-1.9, 2.08, -1.0], [-1.9, 2.08, 1.0], 0.045, M.bright));
    var grip = cyl(0.088, 1.42, M.lilac, 40); grip.rotation.x = Math.PI / 2; grip.position.set(-1.9, 2.08, 0); g.add(grip);
    [-0.74, 0.74].forEach(function (z) { var c = cyl(0.1, 0.05, M.bright, 40); c.rotation.x = Math.PI / 2; c.position.set(-1.9, 2.08, z); g.add(c); });
    return g;
  }
  /* four castors */
  function wheels() {
    var g = new THREE.Group();
    [[-1.28, 0.62], [-1.28, -0.62], [1.5, 0.44], [1.5, -0.44]].forEach(function (p) {
      var c = new THREE.Group(); c.position.set(p[0], -1.0, p[1]);
      c.add(at(cyl(0.085, 0.04, M.steel, 32), 0, -0.03, 0));
      c.add(at(cyl(0.04, 0.1, M.dark, 20), 0, -0.09, 0));
      [-0.075, 0.075].forEach(function (z) { c.add(at(slab(0.2, 0.26, 0.026, 0.05, M.dark), 0, -0.25, z)); });
      var w = cyl(0.17, 0.11, M.rubber, 36); w.rotation.x = Math.PI / 2; w.position.y = -0.36; c.add(w);
      var hub = cyl(0.075, 0.13, M.bright, 28); hub.rotation.x = Math.PI / 2; hub.position.y = -0.36; c.add(hub);
      g.add(c);
    });
    return g;
  }
  /* what is in the basket: a shoebox with a lilac lid, and a sky-blue bag with a price tag */
  function shoebox() {
    var g = new THREE.Group();
    g.add(at(slab(1.25, 0.46, 0.74, 0.04, M.shell), 0, 0.25, 0));
    g.add(at(slab(1.31, 0.14, 0.8, 0.04, M.lilac), 0, 0.5, 0));
    g.add(at(slab(0.34, 0.16, 0.02, 0.03, M.sky), 0.3, 0.26, 0.375));
    return g;
  }
  var tagPivot = new THREE.Group();
  function bag() {
    var g = new THREE.Group();
    g.add(at(slab(0.82, 1.1, 0.46, 0.05, M.sky), 0, 0.58, 0));
    g.add(at(slab(0.84, 0.1, 0.48, 0.03, M.shell), 0, 1.09, 0));
    [-0.12, 0.12].forEach(function (z) { g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.026, 10, 40, Math.PI), M.indigo), 0, 1.13, z)); });
    /* the tag hangs from the front handle on a short string */
    var s = new THREE.Shape();
    s.moveTo(-0.15, -0.23); s.lineTo(0.15, -0.23); s.lineTo(0.15, 0.1); s.lineTo(0, 0.24); s.lineTo(-0.15, 0.1); s.lineTo(-0.15, -0.23);
    s.holes.push(new THREE.Path().absarc(0, 0.12, 0.04, 0, TAU, true));
    var tg = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 16 });
    var tag = new THREE.Mesh(tg, M.indigo); tag.position.set(0, -0.5, -0.015);
    tagPivot.add(tag);
    tagPivot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.02, -0.18, 0.01), new THREE.Vector3(0, -0.38, 0)]), 12, 0.008, 6), M.dark));
    tagPivot.position.set(0.18, 1.2, 0.26);
    g.add(tagPivot);
    return g;
  }

  var rig = new THREE.Group(), cart = new THREE.Group();
  rig.add(cart); scene.add(rig);
  rig.scale.setScalar(1.26);
  /* [node, home position, where it flies in from, where it goes in the exploded view, start (s)] */
  var basketG = basket();
  var parts = [
    [chassis(), [0, 0, 0], [0, -0.9, 0], [0, 0, 0], 0.05],
    [wheels(), [0, 0, 0], [0, -1.5, 0], [0, -0.45, 0], 0.15],
    [basketG, [0, 0, 0], [0, 1.7, 0], [0, 0.55, 0], 0.3],
    [handle(), [0, 0, 0], [-1.3, 0, 0], [-0.5, 0.25, 0], 0.5]
  ].map(function (p) { cart.add(p[0]); return { node: p[0], home: p[1], from: p[2], out: p[3], t: p[4] }; });
  [[shoebox(), [-0.45, 0.02, 0.05], 0.12, [-0.25, 1.35, 0], 0.85], [bag(), [0.78, 0.02, 0], -0.28, [0.35, 1.6, 0], 1.0]].forEach(function (p) {
    p[0].rotation.y = p[2]; basketG.add(p[0]);
    parts.push({ node: p[0], home: p[1], from: [0, 2.8, 0], out: p[3], t: p[4], drop: true });
  });

  /* parcels circling the trolley: the order moving between channels */
  var orbit = new THREE.Group(); orbit.rotation.x = 0.24; orbit.position.y = 0.15; rig.add(orbit);
  var R = 2.9;
  var ringMat = new THREE.MeshBasicMaterial({ color: '#4b4bb7', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  var ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.013, 8, 160), ringMat); ring.rotation.x = Math.PI / 2; orbit.add(ring);
  var parcels = [M.lilac, M.sky, M.shell].map(function (m, i) {
    var p = new THREE.Group();
    p.add(slab(0.34, 0.26, 0.34, 0.04, m));
    p.add(slab(0.36, 0.04, 0.08, 0.015, M.indigo));
    p.scale.setScalar(0); orbit.add(p);
    return { node: p, a: i / 3 * TAU };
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
  /* drops land with a small bounce */
  function land(t) { t = Math.min(Math.max(t, 0), 1); return t < 0.7 ? Math.pow(t / 0.7, 2) : 1 + Math.sin((t - 0.7) / 0.3 * Math.PI) * 0.06 * (1 - t) / 0.3; }
  var t0 = 0, last = 0, angle = -0.62, running = false, shown = false;
  function pose(time, dt) {
    var t = (time - t0) / 1000;
    explode.v += (explode.to - explode.v) * Math.min(1, dt * (explode.to > explode.v ? 4.5 : 3.2));
    var h = explode.v, hs = h * h * (3 - 2 * h);
    parts.forEach(function (p) {
      var f = (t - p.t) / (p.drop ? 0.9 : 1.2), k = p.drop ? land(f) : ease(f);
      p.node.position.set(
        p.home[0] + p.from[0] * (1 - k) + p.out[0] * hs,
        p.home[1] + p.from[1] * (1 - k) + p.out[1] * hs,
        p.home[2] + p.from[2] * (1 - k) + p.out[2] * hs);
      p.node.scale.setScalar(0.82 + 0.18 * Math.min(1, Math.max(0, f)));
    });
    tagPivot.rotation.z = Math.sin(t * 1.7) * 0.2 * Math.min(1, Math.max(0, t - 1.6));
    tagPivot.rotation.x = Math.sin(t * 1.1 + 1) * 0.08;
    angle += 0.34 * Math.min(1, Math.max(0, (t - 0.9) / 1.4)) * (1 + 1.2 * hs) * dt;
    cart.rotation.y = angle;
    var lit = Math.min(1, Math.max(0, (t - 1.5) / 0.9));
    ringMat.opacity = lit * 0.5;
    orbit.scale.setScalar(1 + 0.12 * hs);
    parcels.forEach(function (p, i) {
      var a = p.a + t * 0.42;
      p.node.position.set(Math.cos(a) * R, Math.sin(t * 1.3 + i) * 0.05, Math.sin(a) * R);
      p.node.rotation.y = -a + t * 0.6;
      p.node.rotation.x = 0.25;
      p.node.scale.setScalar(ease((t - 1.5 - i * 0.18) / 0.7));
    });
    lean.x += (lean.tx - lean.x) * 0.05;
    lean.y += (lean.ty - lean.y) * 0.05;
    rig.position.y = Math.sin(t * 0.9) * 0.07 - 0.38;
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

/* ---------- 5 · Architecture: one shopper's order through four steps ----------
   The approved Manufacturing section (manufacturing.js), with the Retail content's flow. One step runs left to right:
   the step and the record it reads light up → the line reaches AI → AI works on it → the line reaches what the person
   does. After the fourth step the result runs back round to the first. The tabs switch between the content's five
   examples; their words are below, exactly as in the content. The section (.od) fits one screen.
   It starts by itself the first time it is on screen, runs once, then offers Replay. Picking a card, or the
   arrows, stops it there so the visitor can read; picking an example plays that example. Styles: css/industry/retail.css */
UMMMFG.init('architecture', function (root) {
  /* [tab, request, lead, [[step, what the person does, what AI does] × 4], the result that goes back round,
      the records AI reads, which record each step reads, the question] */
  var EX = [
    ['Social shopping', '“Blue, size 6. Near me.”', 'A social post starts the search. The store has to confirm the shoes are there.',
      [['Find the pair', 'A shopper chooses the blue trainer in size 6.', 'AI matches the request to the right catalogue variant.'],
       ['Check the shelf', 'The store checks the last pair before offering collection.', 'AI spots a conflict between the stock feed and a pending order.'],
       ['Reserve the pair', 'The shopper chooses another branch with confirmed stock.', 'AI compares nearby stores with a Friday collection slot.'],
       ['Collect in store', 'Staff scan the order and hand over the shoes.', 'AI matches the collection to the receipt for any later return.']],
      'A reservation updates availability across every sales channel.', ['Product', 'Stock', 'Order'], [0, 1, 1, 2], 'Can I collect it on Friday?'],
    ['Brand website', '“Is this the sale pair?”', 'The brand’s banner offers a discount, but the basket shows the full price.',
      [['Read the offer', 'The shopper opens the sale from the brand’s homepage.', 'AI links the promotion to its approved product list.'],
       ['Check the size', 'Only the blue pair in size 6 is in the sale.', 'AI compares the basket with the eligible variants.'],
       ['Correct the basket', 'The shopper switches colour and checks the revised price.', 'AI explains why the blue pair costs less.'],
       ['Confirm the order', 'The shopper approves payment at the displayed price.', 'AI checks the receipt against the accepted offer.']],
      'The same offer terms stay with the order for customer support.', ['Product', 'Price', 'Order'], [0, 0, 1, 2], 'Why is the basket full price?'],
    ['Marketplace', '“Is that UK size 6?”', 'The marketplace lists a size 6 without saying which sizing system it uses.',
      [['Read the listing', 'The shopper asks whether the size is UK or US.', 'AI identifies the missing sizing system.'],
       ['Find the source', 'The seller checks the approved product record.', 'AI matches the listing code to the UK size chart.'],
       ['Fix the listing', 'The seller approves a UK label for that pair.', 'AI previews the title and size field together.'],
       ['Verify the update', 'The shopper sees UK 6 on the product page.', 'AI checks the published listing against the approved record.']],
      'The corrected size label stays linked to the original product code.', ['Listing', 'Record', 'Update'], [0, 1, 2, 2], 'Which one is the seller using?'],
    ['Store & online', '“Can I exchange here?”', 'A shopper brings an online purchase to a branch for a different size.',
      [['Find the order', 'The associate scans the online receipt.', 'AI matches the order number to the purchased pair.'],
       ['Check eligibility', 'Staff check the return window and condition.', 'AI retrieves the policy that applied at checkout.'],
       ['Check stock', 'An associate confirms the replacement is on the shelf.', 'AI finds nearby sizes and pending reservations.'],
       ['Record the swap', 'The shopper accepts the new pair and a revised receipt.', 'AI links the exchange to the original purchase.']],
      'The return and the replacement update stock online and in store.', ['Order', 'Policy', 'Stock'], [0, 1, 2, 0], 'Can I exchange it in store?'],
    ['Catalogue sync', '“Update the size guide.”', 'A merchandiser corrects a size guide in the product information system (PIM).',
      [['Edit the source', 'The merchandiser updates the master record.', 'AI flags other products that share this guide.'],
       ['Preview changes', 'The team checks the website and marketplace previews.', 'AI finds a size field that would be cut off.'],
       ['Approve once', 'The owner approves the copy. The PIM syncs it to each channel.', 'AI checks the wording against the approved guide.'],
       ['Verify publication', 'The team sees which listings still need attention.', 'AI compares the live guides with the master copy.']],
      'A failed update goes back to the merchandiser with the affected listing.', ['PIM', 'Preview', 'Live'], [0, 1, 2, 2], 'Did every channel update?']
  ];
  var STEP = 5400, BACK = 2600, AT = { ai: 800, out: 1900, done: 2600 };      /* ms; AT: the moments inside one step */
  var NS = 'http://www.w3.org/2000/svg', LAST = 3;
  var $ = function (s) { return root.querySelector(s); }, all = function (s) { return [].slice.call(root.querySelectorAll(s)); };
  var from = all('.od__from'), to = all('.od__to'), names = all('.ar__ai .lbl'), caps = all('.ar__ai .cap');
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
    sideIn.textContent = x[1]; sideOut.textContent = x[7];
    x[3].forEach(function (s, k) {
      var rec = x[5][x[6][k]];
      from[k].querySelector('.rt__nm').textContent = s[0];
      from[k].querySelector('.tags span').textContent = rec;
      names[k].textContent = rec;
      caps[k].textContent = s[2];
      to[k].querySelector('.kick').textContent = s[0];
      to[k].querySelector('.od__choice').textContent = s[1];
    });
    pill.textContent = x[4];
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
  function say(k) { live.textContent = 'Step ' + (k + 1) + ' of ' + from.length + '. ' + EX[ex][3][k][0] + '. ' + caps[k].textContent + ' ' + to[k].querySelector('.od__choice').textContent; }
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
