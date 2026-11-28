/* Manufacturing hero — "Infinity": the twisted figure-eight from the reference.
   One solid piece: two oval lobes joined by a neck that twists about the long
   axis. The left lobe faces the viewer (lilac fading to white), the right lobe
   tips back like a dish (pale grey), and a thick rounded edge runs round the
   whole outline. That edge moves like a belt band, with violet light running
   along it; the piece floats and follows the pointer. */
import { TAU, stage } from './stage3d.js';

const host = document.querySelector('[data-stage]');
const s = stage(host.querySelector('canvas'), host, {
  fov: 24,
  fit: (a, px) => (px < 560 ? { w: 10.2, h: 4.2 } : a < 1.1 ? { w: 9.4, h: 4.4 } : a < 1.8 ? { w: 11.6, h: 5 } : { w: 13.2, h: 4.6 }),
  exposure: 1.0,
  update,
});
const { THREE, scene } = s;

/* ---- shape ---- */
const A = 3.8, B = 2.1;           // half-length of the eight, lobe height
const NECK = 0.2;                 // half-width kept where the lobes meet
const TH = 0.12;                  // half-thickness = radius of the rounded edge
const TW_L = 0.16, TW_R = -0.6;    // twist of the left / right lobe about the long axis
const DISH_L = -0.06, DISH_R = 0.36;
const NA = 560;                   // rings along the length
const FL = 16, CP = 12;           // points per flat face, per rounded edge
const R = 2 * FL + 2 * CP;

const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const N = NA * R;
const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), uv = new Float32Array(N * 2);
const vU = new Float32Array(N), vEdge = new Float32Array(N), vRim = new Uint8Array(N), vSide = new Int8Array(N), vUpper = new Uint8Array(N);
const upPts = [], lowPts = [], ringS = new Float32Array(NA);
const ew = new THREE.Vector3(), en = new THREE.Vector3(), q = new THREE.Vector3();

for (let i = 0; i < NA; i++) {
  const sv = Math.sin(-Math.PI / 2 + (Math.PI * i) / (NA - 1));   // −1 … 1, dense at the tips
  ringS[i] = sv;
  const x = A * sv * (sv > 0 ? 1.08 : 0.95);
  const hg = B * Math.abs(sv) * Math.sqrt(Math.max(0, 1 - sv * sv));
  const h = Math.sqrt(hg * hg + NECK * NECK * Math.exp(-(sv * sv) / 0.05));
  const th = TH * Math.min(1, Math.sqrt(h / 0.32));
  const flat = Math.max(0, h - th);
  const tw = TW_L + (TW_R - TW_L) * (0.5 + 0.5 * Math.tanh(sv / 0.22));
  ew.set(0, Math.cos(tw), Math.sin(tw));
  en.set(0, -Math.sin(tw), Math.cos(tw));
  const lobe = hg / (B / 2);
  const dish = (sv < 0 ? DISH_L : DISH_R) * lobe;
  const put = (j, w, n, rim, side) => {
    const bowl = h > 0 ? dish * (1 - Math.min(1, (w / h) ** 2)) : 0;
    q.set(x, 0, 0).addScaledVector(ew, w).addScaledVector(en, n - bowl);
    const v = i * R + j;
    pos[v * 3] = q.x; pos[v * 3 + 1] = q.y; pos[v * 3 + 2] = q.z;
    vRim[v] = rim; vSide[v] = side; vUpper[v] = w >= 0 ? 1 : 0; vEdge[v] = h > 0 ? Math.abs(w) / h : 1;
    uv[v * 2] = rim ? 0.75 : 0.25; uv[v * 2 + 1] = 0.5;
  };
  let j = 0;
  for (let k = 0; k < FL; k++) put(j++, flat - (2 * flat * k) / FL, th, 0, 1);                          // front face
  for (let k = 0; k < CP; k++) { const a = Math.PI / 2 + (Math.PI * k) / CP; put(j++, -flat + th * Math.cos(a), th * Math.sin(a), 1, -2); } // lower edge
  for (let k = 0; k < FL; k++) put(j++, -flat + (2 * flat * k) / FL, -th, 0, -1);                       // back face
  for (let k = 0; k < CP; k++) { const a = -Math.PI / 2 + (Math.PI * k) / CP; put(j++, flat + th * Math.cos(a), th * Math.sin(a), 1, 2); }   // upper edge
  upPts.push(new THREE.Vector3(x, 0, 0).addScaledVector(ew, h));
  lowPts.push(new THREE.Vector3(x, 0, 0).addScaledVector(ew, -h));
}

/* position round the outline (upper edge left→right, lower edge right→left), for the moving band */
const upLen = [0], lowLen = [0];
for (let i = 1; i < NA; i++) { upLen.push(upLen[i - 1] + upPts[i].distanceTo(upPts[i - 1])); lowLen.push(lowLen[i - 1] + lowPts[i].distanceTo(lowPts[i - 1])); }
const UP = upLen[NA - 1], LOOP = UP + lowLen[NA - 1];
for (let i = 0; i < NA; i++) {
  for (let j = 0; j < R; j++) {
    const v = i * R + j;
    vU[v] = vUpper[v] ? upLen[i] : UP + (lowLen[NA - 1] - lowLen[i]);
  }
}

const idx = [];
for (let i = 0; i < NA - 1; i++) {
  for (let j = 0; j < R; j++) {
    const j2 = (j + 1) % R, a = i * R + j, b = (i + 1) * R + j, c = (i + 1) * R + j2, d = i * R + j2;
    idx.push(a, b, d, b, c, d);
  }
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
geo.setIndex(idx);
geo.computeVertexNormals();

/* faces: soft satin; rounded edge: dark chrome (metal/rough picked per vertex via uv.x) */
const mr = new THREE.DataTexture(new Uint8Array([0, 84, 13, 255, 0, 36, 235, 255]), 2, 1);
mr.magFilter = THREE.LinearFilter; mr.minFilter = THREE.LinearFilter; mr.needsUpdate = true;
const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
  vertexColors: true, side: THREE.DoubleSide,
  metalness: 1, roughness: 1, metalnessMap: mr, roughnessMap: mr,
  clearcoat: 1, clearcoatRoughness: 0.06,
}));

/* ---- colour ---- */
const C = hex => new THREE.Color(hex);
const PAPER = C(0xf9f8fd), MIST = C(0xd6d5df), LILAC = C(0x9a82ff), VIOLET = C(0x5534ff), RIM = C(0x4a4658);
const base = new Float32Array(N * 3), t3 = new THREE.Color();
const bump = (d, sg) => Math.exp(-((d / sg) ** 2));
for (let i = 0; i < NA; i++) {
  const sv = ringS[i], neck = bump(sv - 0.04, 0.34);
  for (let j = 0; j < R; j++) {
    const v = i * R + j;
    if (vRim[v]) t3.copy(RIM).lerp(VIOLET, vSide[v] === 2 ? 0.9 * neck : 0);
    else {
      if (sv < 0) t3.copy(PAPER).lerp(LILAC, smooth(0.05, -0.9, sv) * (0.6 + 0.4 * vEdge[v]));
      else t3.copy(PAPER).lerp(MIST, 0.75 * smooth(0.15, 1, sv) * (0.4 + 0.6 * vEdge[v]));
      if (vSide[v] === -1) t3.lerp(MIST, 0.35);
      t3.lerp(VIOLET, 0.8 * neck * vEdge[v] ** 5);
    }
    base[v * 3] = t3.r; base[v * 3 + 1] = t3.g; base[v * 3 + 2] = t3.b;
  }
}

const PITCH = 0.22;  // spacing of the band's ribs
function paint(bandPos, lightPos) {
  for (let v = 0; v < N; v++) {
    const u = vU[v];
    let d = ((u - lightPos) % LOOP + LOOP) % LOOP; if (d > LOOP / 2) d -= LOOP;
    let d2 = ((u - lightPos - LOOP / 2) % LOOP + LOOP) % LOOP; if (d2 > LOOP / 2) d2 -= LOOP;
    const light = Math.min(1, bump(d, 0.75) + bump(d2, 0.75));
    const k = v * 3;
    let r = base[k], g = base[k + 1], b = base[k + 2];
    if (vRim[v]) {
      const rib = 0.88 + 0.42 * Math.cos((TAU * (u - bandPos)) / PITCH);
      r *= rib; g *= rib; b *= rib;
      r += (VIOLET.r - r) * light; g += (VIOLET.g - g) * light; b += (VIOLET.b - b) * light;
    } else {
      const w = 0.5 * light * vEdge[v] ** 6;
      r += (VIOLET.r - r) * w; g += (VIOLET.g - g) * w; b += (VIOLET.b - b) * w;
    }
    col[k] = r; col[k + 1] = g; col[k + 2] = b;
  }
  geo.attributes.color.needsUpdate = true;
}

const tilt = new THREE.Group();
tilt.add(mesh);
scene.add(tilt);

const SPEED = 0.6;   // band speed, units per second
const LIGHT = 1.1;   // violet light speed, units per second
function update(t, dt, pt) {
  paint(t * SPEED, t * LIGHT);
  tilt.rotation.set(-0.22 + pt.y * 0.08, 0.06 + Math.sin(t * 0.35) * 0.06 + pt.x * 0.16, 0.2);
  tilt.position.y = Math.sin(t * 0.8) * 0.06;
}
s.start();
