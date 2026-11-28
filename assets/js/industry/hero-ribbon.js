/* Manufacturing hero — the reference abstract, built in code.
   One rounded oval slab twisted half a turn about its long axis, so it reads
   as a figure-eight: the left half shows its lilac face, the right half its
   pale satin face, and one chrome edge sweeps diagonally across the middle
   carrying the violet light. Motion: light flows along that edge like a
   moving band, a glint runs along the rim, and the piece floats and follows
   the pointer. */
import { TAU, stage } from './stage3d.js';

const host = document.querySelector('[data-stage]');
const s = stage(host.querySelector('canvas'), host, {
  fov: 13,                          // long lens: little perspective, so the shape reads the same at every size
  fit: (a, px) => (px < 560 ? { w: 10.2, h: 4.2 } : a < 1.1 ? { w: 9.4, h: 4.4 } : a < 1.8 ? { w: 11.6, h: 5 } : { w: 13.2, h: 4.6 }),
  update,
});
const { THREE, scene } = s;

/* ---- shape ---- */
const L = 4.4, H = 1.55, T = 0.22;  // half length, half width, edge radius
const PW = 2.2;                     // outline roundness (2 = ellipse, higher = fuller ends)
const TWIST = 1.2, TC = 0.05;       // twist per half-length (radians) and where the edge-on crossing sits
const NP = 720, M = 30, CP = 20;    // samples round the outline, across each face, round the edge
const RW = 2 * M + CP;
const a0 = L - T, b0 = H - T;       // inner outline (the edge is rolled round it)

const twist = sx => Math.PI / 2 + TWIST * (sx - TC);
const outline = phi => {
  const c = Math.cos(phi), sn = Math.sin(phi);
  return [a0 * Math.sign(c) * Math.abs(c) ** (2 / PW), b0 * Math.sign(sn) * Math.abs(sn) ** (2 / PW)];
};

const N = NP * RW;
const pos = new Float32Array(N * 3), info = new Float32Array(N * 4), loop = new Float32Array(N * 2);
for (let i = 0; i < NP; i++) {
  const phi = (TAU * i) / NP;
  const [x, w] = outline(phi);
  const p1 = outline(phi + 1e-4), p0 = outline(phi - 1e-4);
  let mx = p1[1] - p0[1], mw = -(p1[0] - p0[0]);
  const ml = Math.hypot(mx, mw); mx /= ml; mw /= ml;            // outward normal of the outline
  for (let j = 0; j < RW; j++) {
    let X, W, n, rim;
    if (j < M) { const u = j / (M - 1); X = x * u; W = w * u; n = T; rim = 0; }                  // lilac face
    else if (j < M + CP) {                                                                     // rolled edge
      const ang = Math.PI / 2 - (Math.PI * (j - M + 1)) / (CP + 1);
      X = x + T * Math.cos(ang) * mx; W = w + T * Math.cos(ang) * mw; n = T * Math.sin(ang); rim = Math.cos(ang);
    } else { const u = 1 - (j - M - CP) / (M - 1); X = x * u; W = w * u; n = -T; rim = 0; }     // satin face
    const th = twist(X / L), ct = Math.cos(th), st = Math.sin(th);
    const v = i * RW + j;
    pos[v * 3] = X; pos[v * 3 + 1] = -W * ct + n * st; pos[v * 3 + 2] = W * st + n * ct;
    info[v * 4] = X / L; info[v * 4 + 1] = W / H; info[v * 4 + 2] = rim; info[v * 4 + 3] = n / T;
    loop[v * 2] = Math.cos(phi); loop[v * 2 + 1] = Math.sin(phi);   // where round the outline, for the travelling light
  }
}
const idx = new Uint32Array(NP * (RW - 1) * 6);
let k = 0;
for (let i = 0; i < NP; i++) {
  const i2 = (i + 1) % NP;
  for (let j = 0; j < RW - 1; j++) {
    const a = i * RW + j, b = i2 * RW + j, c = i2 * RW + j + 1, d = i * RW + j + 1;
    idx[k++] = a; idx[k++] = b; idx[k++] = d; idx[k++] = b; idx[k++] = c; idx[k++] = d;
  }
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
geo.setAttribute('aLoop', new THREE.BufferAttribute(loop, 2));
geo.setIndex(new THREE.BufferAttribute(idx, 1));
geo.computeVertexNormals();

/* ---- look: studio-lit satin faces, chrome edge, violet light ---- */
const mat = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: { uTime: { value: 0 } },
  vertexShader: /* glsl */`
    attribute vec4 aInfo; attribute vec2 aLoop;
    varying vec3 vN; varying vec3 vV; varying vec4 vInfo; varying vec2 vLoop;
    void main() {
      vLoop = aLoop;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal);
      vV = normalize(-mv.xyz);
      vInfo = aInfo;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    uniform float uTime;
    varying vec3 vN; varying vec3 vV; varying vec4 vInfo; varying vec2 vLoop;
    const float TAU = 6.2831853;
    float band(float x, float c, float w) { float d = (x - c) / w; return exp(-d * d); }

    /* what a mirror sees: white softbox overhead with a dark frame line,
       a dark horizon all round, a silver floor that darkens behind */
    vec3 studio(vec3 r) {
      float y = r.y;
      vec3 c = mix(vec3(0.8, 0.8, 0.83), vec3(1.0), smoothstep(-0.2, 0.2, y));
      float behind = smoothstep(0.1, -0.6, r.z);
      c = mix(c, vec3(0.08, 0.08, 0.1), 0.96 * band(y, -0.02, mix(0.1, 0.2, behind)));
      c = mix(c, vec3(0.22, 0.22, 0.25), 0.8 * band(y, 0.52, 0.06));
      c = mix(c, vec3(0.3, 0.3, 0.33), 0.8 * band(y, -0.5, 0.07));
      c = mix(c, vec3(0.12, 0.12, 0.14), 0.85 * behind * smoothstep(-0.1, -0.45, y));
      return c;
    }

    void main() {
      vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(vV);
      vec3 R = reflect(-V, N);
      float sx = vInfo.x, wn = vInfo.y, rim = vInfo.z, nf = vInfo.w;
      float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      float front = smoothstep(0.3, 0.8, wn);                 // the edge that crosses in front
      float span = smoothstep(-0.62, -0.3, sx) * (1.0 - smoothstep(0.62, 0.85, sx));

      /* faces: lilac at the left end of face A, satin white to grey on face B */
      float isA = smoothstep(-0.3, 0.3, nf);
      float dl = length(vec2((sx + 0.9) / 0.34, (wn + 0.2) / 1.2));
      vec3 faceA = mix(vec3(0.95, 0.95, 0.96), vec3(0.72, 0.69, 0.95), 0.95 * exp(-dl * dl));
      vec3 faceB = mix(vec3(0.95, 0.95, 0.96), vec3(0.76, 0.76, 0.78), smoothstep(0.35, 1.05, sx));
      faceB = mix(faceB, faceB * 0.86, smoothstep(-0.2, -0.9, wn) * smoothstep(0.3, 0.9, sx));
      vec3 base = mix(faceB, faceA, isA);
      float diff = 0.9 + 0.1 * dot(N, normalize(vec3(-0.3, 0.7, 0.65)));
      vec3 face = base * diff + 0.12 * fres * studio(R);
      float halo = front * span * smoothstep(0.55, 0.95, wn);  // violet light spilling onto the faces
      face = mix(face, vec3(0.66, 0.6, 0.97), 0.55 * halo);

      /* edge: chrome, violet along the front edge */
      vec3 chrome = studio(R);
      float up = smoothstep(-0.25, 0.3, R.y);
      vec3 violet = mix(vec3(0.33, 0.21, 0.95), vec3(0.7, 0.64, 0.99), smoothstep(0.45, 0.95, R.y));
      float flow = 0.82 + 0.18 * sin(TAU * (sx * 1.6 - uTime * 0.35));
      chrome = mix(chrome, violet, front * span * up * flow);
      /* the moving band: violet light running round the rim, bottom-left to top-right in front */
      float p = fract(atan(vLoop.y, vLoop.x) / TAU + uTime * 0.09 + 0.25);   // starts hidden behind
      float run = band(min(p, 1.0 - p), 0.0, 0.03);
      chrome = mix(chrome, mix(vec3(0.42, 0.3, 0.98), vec3(0.85, 0.82, 1.0), front * span), 0.75 * run);

      vec3 col = mix(face, chrome, smoothstep(0.0, 0.45, rim));
      gl_FragColor = vec4(col, 1.0);
    }`,
});
const mesh = new THREE.Mesh(geo, mat);

const tilt = new THREE.Group();
tilt.add(mesh);
scene.add(tilt);

function update(t, dt, pt) {
  mat.uniforms.uTime.value = t;
  tilt.rotation.set(0.1 + pt.y * 0.06, -0.3 + Math.sin(t * 0.35) * 0.04 + pt.x * 0.12, 0.09);
  tilt.position.y = Math.sin(t * 0.8) * 0.05;
}
s.start();
