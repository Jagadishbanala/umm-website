/* Manufacturing hero — "Infinity drive": two chrome gears joined by a crossed belt.
   A crossed belt makes a figure-eight (the infinity loop) and turns the
   driven gear the opposite way, so the motion is mechanically true. */
import { TAU, gearGroup, stage } from './gear3d.js';

const host = document.querySelector('[data-stage]');
const s = stage(host.querySelector('canvas'), host, { fov: 24, fit: a => (a < 1.4 ? { w: 8.2, h: 4.1 } : { w: 12, h: 4.1 }), update });
const { THREE, scene } = s;

const chrome = new THREE.MeshPhysicalMaterial({ color: 0xf3f3f8, metalness: 1, roughness: 0.17 });
const lime = new THREE.MeshPhysicalMaterial({ color: 0xf0ff70, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 });
const ink = new THREE.MeshPhysicalMaterial({ color: 0x1a1720, roughness: 0.35, clearcoat: 0.6 });

/* belt centre-line circles: left (driver) and right (driven) */
const X1 = -2.0, X2 = 2.4, R1 = 1.45, R2 = 1.05, TUBE = 0.11, LIFT = 0.34;
const th = Math.acos((R1 + R2) / (X2 - X1));
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const pts = [];
const arc = (cx, r, a0, a1, k) => { for (let i = 0; i < k; i++) { const a = a0 + (a1 - a0) * i / k; pts.push(V(cx + Math.cos(a) * r, Math.sin(a) * r)); } };
const run = (p0, p1, side, k) => { for (let i = 0; i < k; i++) { const u = i / k; pts.push(V(p0.x + (p1.x - p0.x) * u, p0.y + (p1.y - p0.y) * u, side * LIFT * Math.sin(Math.PI * u))); } };
const c = Math.cos(th), sn = Math.sin(th);
arc(X1, R1, th, TAU - th, 96);                                   // round the driver
run(V(X1 + R1 * c, -R1 * sn), V(X2 - R2 * c, R2 * sn), 1, 44);   // cross over
arc(X2, R2, Math.PI - th, -(Math.PI - th), 72);                  // round the driven gear
run(V(X2 - R2 * c, -R2 * sn), V(X1 + R1 * c, R1 * sn), -1, 44);  // cross under
const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
const L = curve.getLength();

/* belt: violet → lilac → white gradient along its length, ridged texture that travels */
const SEG = 900, RAD = 20;
const beltGeo = new THREE.TubeGeometry(curve, SEG, TUBE, RAD, true);
const cols = [], A = new THREE.Color(0x7b5cff), B = new THREE.Color(0xdccfff), W = new THREE.Color(0xffffff);
for (let i = 0; i <= SEG; i++) {
  const u = i / SEG, k = 0.5 - 0.5 * Math.cos(u * TAU * 2);   // two violet runs, two pale runs
  const col = k < 0.6 ? A.clone().lerp(B, k / 0.6) : B.clone().lerp(W, (k - 0.6) / 0.4);
  for (let j = 0; j <= RAD; j++) cols.push(col.r, col.g, col.b);
}
beltGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
const tc = document.createElement('canvas'); tc.width = 64; tc.height = 4;
const tx = tc.getContext('2d');
tx.fillStyle = '#ffffff'; tx.fillRect(0, 0, 64, 4);
tx.fillStyle = '#c9c4dc'; tx.fillRect(0, 0, 14, 4);
const ridge = new THREE.CanvasTexture(tc);
ridge.colorSpace = THREE.SRGBColorSpace;
ridge.wrapS = ridge.wrapT = THREE.RepeatWrapping;
const PITCH = 0.16;
ridge.repeat.set(L / PITCH, 1);
const belt = new THREE.Mesh(beltGeo, new THREE.MeshPhysicalMaterial({
  vertexColors: true, map: ridge, roughness: 0.24, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08,
}));

/* gears sit just inside the belt */
const MOD = 0.085;
const g1 = gearGroup(28, MOD, { depth: 0.36, hub: 0.3, holes: 6, holeR: 0.19, holeAt: 0.72, mat: chrome, hubMat: lime, axleMat: ink });
const g2 = gearGroup(19, MOD, { depth: 0.36, hub: 0.24, holes: 5, holeR: 0.12, holeAt: 0.5, mat: chrome, hubMat: lime, axleMat: ink });
g1.position.x = X1; g2.position.x = X2;

const rig = new THREE.Group();
rig.add(belt, g1, g2);
const tilt = new THREE.Group();
tilt.add(rig);
scene.add(tilt);

const SPEED = 0.85; // belt speed, units per second
let travel = 0;
function update(t, dt, p) {
  travel += SPEED * dt;
  ridge.offset.x = -travel / PITCH;
  g1.rotation.z = travel / R1;    // driver turns with the belt
  g2.rotation.z = -travel / R2;   // crossed belt: driven gear turns the other way
  tilt.rotation.set(-0.36 + p.y * 0.08, -0.3 + p.x * 0.16, 0.04);
  tilt.position.y = Math.sin(t * 0.8) * 0.06;
}
s.start();
