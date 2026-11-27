/* Shared 3D helpers for industry-page visuals (Three.js r160).
   gearShape() draws a spur gear as a 2D outline, gearGroup() extrudes it
   with a soft bevel and adds a hub, and stage() sets up the renderer,
   the studio light, sizing and a play/pause-aware render loop. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const TAU = Math.PI * 2;

/* Spur gear outline. Tooth centres sit at multiples of the tooth step,
   m = module (tooth size). */
export function gearShape(n, m, { bore = 0, holes = 0, holeR = 0, holeAt = 0 } = {}) {
  const rp = (m * n) / 2, ra = rp + m, rf = rp - 1.2 * m, s = TAU / n;
  const P = (r, a) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const c = i * s;
    pts.push(
      P(rf, c - 0.5 * s), P(rf, c - 0.36 * s), P(rf, c - 0.26 * s),
      P(rp, c - 0.19 * s),
      P(ra, c - 0.11 * s), P(ra, c - 0.04 * s), P(ra, c + 0.04 * s), P(ra, c + 0.11 * s),
      P(rp, c + 0.19 * s),
      P(rf, c + 0.26 * s), P(rf, c + 0.36 * s)
    );
  }
  const shape = new THREE.Shape(pts);
  if (bore) { const h = new THREE.Path(); h.absarc(0, 0, bore, 0, TAU, true); shape.holes.push(h); }
  for (let k = 0; k < holes; k++) {
    const a = (k / holes) * TAU + s / 2;
    const h = new THREE.Path();
    h.absarc(Math.cos(a) * holeAt, Math.sin(a) * holeAt, holeR, 0, TAU, true);
    shape.holes.push(h);
  }
  return { shape, rp, ra };
}

/* Extruded gear + hub + axle, centred on z = 0 and facing +z. */
export function gearGroup(n, m, { depth = 0.3, bevel = 0.035, hub = 0.26, holes = 0, holeR = 0, holeAt = 0, mat, hubMat, axleMat }) {
  const { shape, rp, ra } = gearShape(n, m, { bore: hub, holes, holeR, holeAt });
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, steps: 1, curveSegments: 24,
    bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 4,
  });
  geo.translate(0, 0, -depth / 2);
  const g = new THREE.Group();
  const body = new THREE.Mesh(geo, mat);
  const hubGeo = new THREE.CylinderGeometry(hub, hub, depth * 1.45, 48);
  hubGeo.rotateX(Math.PI / 2);
  const axleGeo = new THREE.CylinderGeometry(hub * 0.42, hub * 0.42, depth * 1.5, 32);
  axleGeo.rotateX(Math.PI / 2);
  g.add(body, new THREE.Mesh(hubGeo, hubMat || mat), new THREE.Mesh(axleGeo, axleMat || mat));
  g.userData = { n, m, rp, ra };
  return g;
}

/* Renderer, studio light, camera fit and a play/pause-aware loop. */
export function stage(canvas, host, { fov = 26, fit = { w: 8, h: 4 }, exposure = 1.05, update }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(-3, 5, 6);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  const half = THREE.MathUtils.degToRad(fov / 2);

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const box = typeof fit === "function" ? fit(camera.aspect) : fit;
    const zH = (box.h / 2) / Math.tan(half);
    const zW = (box.w / 2) / (Math.tan(half) * camera.aspect);
    camera.position.set(0, 0, Math.max(zH, zW));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  /* pointer parallax, eased in update() via `pointer` */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  host.addEventListener('pointermove', e => {
    const r = host.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  host.addEventListener('pointerleave', () => { pointer.tx = 0; pointer.ty = 0; });

  let playing = window.ummMotion ? window.ummMotion.playing : !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let inView = true, raf = 0, last = 0, t = 0;
  const frame = now => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now; t += dt;
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;
    update(t, dt, pointer);
    renderer.render(scene, camera);
    loop();
  };
  const loop = () => { if (playing && inView && !document.hidden && !raf) raf = requestAnimationFrame(frame); };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; };
  const refresh = () => { stop(); loop(); };

  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; refresh(); }).observe(host);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('umm:motion', e => { playing = e.detail.playing; refresh(); });

  return {
    THREE, renderer, scene, camera,
    start() { update(0, 0, pointer); resize(); host.classList.add('is-ready'); loop(); },
  };
}
