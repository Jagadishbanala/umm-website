/* Shared 3D stage for industry-page visuals (Three.js r160): renderer,
   studio light, camera fit (fixed box, or a function of aspect ratio and width),
   pointer parallax and a play/pause-aware render loop that also stops
   when the canvas is off screen or the tab is hidden. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const TAU = Math.PI * 2;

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
    const box = typeof fit === "function" ? fit(camera.aspect, w) : fit;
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
