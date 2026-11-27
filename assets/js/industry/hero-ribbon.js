/* Manufacturing hero — "Infinity ribbon": a wide, thick band swept along a
   figure-eight. The band lies face-on in the lobes and twists edge-on where
   the strands cross, like the reference. Violet light travels round the
   loop (the "belt" motion); the whole piece floats and follows the pointer. */
import { TAU, stage } from './stage3d.js';

const host = document.querySelector('[data-stage]');
const s = stage(host.querySelector('canvas'), host, {
  fov: 24,
  fit: a => (a < 1.1 ? { w: 10, h: 4.6 } : a < 1.8 ? { w: 12.6, h: 5.4 } : { w: 14, h: 5 }),
  exposure: 1.0,
  update,
});
const { THREE, scene } = s;

/* ---- shape ---- */
const A = 3.6, B = 2.3;    // half-width of the eight, height of each lobe
const W = 1.25, TH = 0.2;  // band width and thickness
const LIFT = 0.84;         // the twisted strand rises above the flat one where they cross
const S = 760;             // segments along the loop
const centre = t => new THREE.Vector3(A * Math.sin(t), B * Math.sin(t) * Math.cos(t), LIFT * 0.5 * (1 + Math.cos(t)));
const twist = t => (Math.PI / 2) * 0.5 * (1 + Math.cos(t)); // edge-on at t = 0, face-on at t = π

/* stadium cross-section: two flat faces joined by round rims */
const FLAT = 12, CAP = 9;
const sec = []; // { x, y, rim, side }
const half = (W - TH) / 2, r = TH / 2;
for (let i = 0; i < FLAT; i++) sec.push({ x: half - (2 * half * i) / FLAT, y: r, rim: 0, side: 1 });
for (let i = 0; i < CAP; i++) { const a = Math.PI / 2 + (Math.PI * i) / CAP; sec.push({ x: -half + Math.cos(a) * r, y: Math.sin(a) * r, rim: 1, side: 0 }); }
for (let i = 0; i < FLAT; i++) sec.push({ x: -half + (2 * half * i) / FLAT, y: -r, rim: 0, side: -1 });
for (let i = 0; i < CAP; i++) { const a = -Math.PI / 2 + (Math.PI * i) / CAP; sec.push({ x: half + Math.cos(a) * r, y: Math.sin(a) * r, rim: 1, side: 0 }); }
const R = sec.length;

const pos = new Float32Array(S * R * 3);
const col = new Float32Array(S * R * 3);
const Z = new THREE.Vector3(0, 0, 1), tan = new THREE.Vector3(), w0 = new THREE.Vector3(), b0 = new THREE.Vector3();
const w = new THREE.Vector3(), b = new THREE.Vector3();
const ringT = new Float32Array(S);
for (let i = 0; i < S; i++) {
  const t = (i / S) * TAU;
  ringT[i] = t;
  const c = centre(t);
  tan.subVectors(centre(t + 1e-3), centre(t - 1e-3)).normalize();
  w0.crossVectors(Z, tan).normalize();
  b0.crossVectors(tan, w0).normalize();
  const ph = twist(t), cp = Math.cos(ph), sp = Math.sin(ph);
  w.copy(w0).multiplyScalar(cp).addScaledVector(b0, sp);
  b.copy(b0).multiplyScalar(cp).addScaledVector(w0, -sp);
  for (let j = 0; j < R; j++) {
    const k = (i * R + j) * 3, p = sec[j];
    pos[k] = c.x + w.x * p.x + b.x * p.y;
    pos[k + 1] = c.y + w.y * p.x + b.y * p.y;
    pos[k + 2] = c.z + w.z * p.x + b.z * p.y;
  }
}
const idx = [];
for (let i = 0; i < S; i++) {
  const i2 = (i + 1) % S;
  for (let j = 0; j < R; j++) {
    const j2 = (j + 1) % R;
    const a = i * R + j, bb = i2 * R + j, c = i2 * R + j2, d = i * R + j2;
    idx.push(a, d, bb, bb, d, c);
  }
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
geo.setIndex(idx);
geo.computeVertexNormals();

const ribbon = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
  vertexColors: true, side: THREE.DoubleSide,
  metalness: 0.06, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05,
}));

/* ---- colour: pale faces, lilac left lobe, dark glossy rim, travelling violet light ---- */
const C = hex => new THREE.Color(hex);
const PAPER = C(0xf7f6fc), MIST = C(0xe7e6ee), LILAC = C(0xb7a2ff), VIOLET = C(0x5b3bff), INK = C(0x16141c);
const tmpF = new THREE.Color(), tmpR = new THREE.Color();
const wrap = d => { d %= 1; if (d < 0) d += 1; return d > 0.5 ? d - 1 : d; };
const bump = (d, sg) => Math.exp(-((d / sg) ** 2));
function paint(flow) {
  for (let i = 0; i < S; i++) {
    const t = ringT[i], u = i / S;
    const lobe = Math.max(0, -Math.sin(t)) ** 1.4;                       // left lobe gets the lilac face
    const light = bump(wrap(u - flow), 0.05) + bump(wrap(u - flow - 0.5), 0.05);
    const glow = bump(wrap(u - flow), 0.14) + bump(wrap(u - flow - 0.5), 0.14);
    for (let j = 0; j < R; j++) {
      const p = sec[j], k = (i * R + j) * 3;
      tmpF.copy(p.side < 0 ? MIST : PAPER).lerp(LILAC, Math.min(1, 0.85 * lobe + 0.3 * glow)).lerp(VIOLET, 0.45 * light);
      tmpR.copy(INK).lerp(VIOLET, Math.min(1, 0.95 * light + 0.25 * glow));
      const c = p.rim ? tmpR : tmpF;
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }
  }
  geo.attributes.color.needsUpdate = true;
}

const tilt = new THREE.Group();
tilt.add(ribbon);
scene.add(tilt);

const FLOW = 0.055; // loops per second
function update(t, dt, pt) {
  paint(t * FLOW);
  tilt.rotation.set(-0.66 + pt.y * 0.08, -0.22 + Math.sin(t * 0.35) * 0.06 + pt.x * 0.16, -0.06);
  tilt.position.y = Math.sin(t * 0.8) * 0.06;
}
s.start();
