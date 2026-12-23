// Fruit, flowers, sprinkles and candles, each modelled once and then set down on the cake.
import { BufferGeometry, BufferAttribute, Color, Mesh, InstancedMesh, Matrix4, Quaternion, Vector3, CapsuleGeometry, MeshStandardMaterial, ShaderMaterial, PlaneGeometry, AdditiveBlending, DoubleSide } from 'three';
import { TAU, noise, rand, smooth, mix, clamp } from './surface.js';
import { Dough } from './cream.js';
import { creamMaterial } from './material.js';

/** r: how much room it needs on the cake. */
export const SIZE = { strawberry: 0.62, raspberry: 0.42, blueberry: 0.31, cherry: 0.43, daisy: 0.62, viola: 0.66, candle: 0.17, sprinkles: 0, strands: 0 };
class Model extends Dough {
  constructor() { super(); this.col = []; }
  /** Every solid here is closed, so its volume says whether it was wound the right way out. */
  tube(...a) { const from = this.i.length; super.tube(...a); const { p, i } = this; let v = 0; for (let k = from; k < i.length; k += 3) { const [a, b, c] = [i[k] * 3, i[k + 1] * 3, i[k + 2] * 3]; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); } if (v < 0) for (let k = from; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]]; }
  /** Colours every point added since the last call. f(x, y, z, k) returns a colour. */
  paint(f) { const c = new Color(); for (let k = this.col.length / 3; k < this.n; k++) { c.set(f(this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2], k)); this.col.push(c.r, c.g, c.b); } return this; }
  geometry() { const g = super.geometry(); g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3)); return g; }
  ball(x, y, z, r, n = 8, m = 10, f = () => 1, sy = 1) { this.tube(n, m, (i, j, o) => { const u = i / (n - 1) * Math.PI, a = j / m * TAU, q = r * f(u, a); o[0] = x + Math.sin(a) * Math.sin(u) * q; o[1] = y - Math.cos(u) * q * sy; o[2] = z + Math.cos(a) * Math.sin(u) * q; o[3] = 0; o[4] = 0; }); return this; }
}
const shade = (a, b, t) => new Color(a).lerp(new Color(b), clamp(t));
const make = {
  strawberry() { // lies on its side with the leaves showing
    const d = new Model(), L = 1.28, prof = (u) => 0.54 * Math.sin(Math.min(1, u * 3.4 + 0.12) * Math.PI / 2) ** 0.8 * (1 - smooth(0.25, 1.02, u) ** 1.35 * 0.99), seeds = [];
    for (let i = 0; i < 92; i++) { const u = 0.1 + 0.84 * (i + 0.5) / 92; seeds.push([u, i * 2.39996]); }
    const near = (u, a) => { let b = 9; for (const [v, s] of seeds) { const du = (u - v) * L, da = Math.abs(((a - s) % TAU + TAU + Math.PI) % TAU - Math.PI) * prof(v); const q = Math.hypot(du, da * 1.35); if (q < b) b = q; } return b; };
    const n = 54, m = 60; d.tube(n, m, (i, j, o) => { const u = i / (n - 1), a = j / m * TAU, b = near(u, a), r = prof(u) * (1 + 0.035 * noise(u * 3, Math.sin(a) * 2)) - 0.032 * (1 - smooth(0, 0.075, b)); o[0] = Math.sin(a) * r; o[1] = L * (0.5 - u); o[2] = Math.cos(a) * r; o[3] = 0.5 * (1 - smooth(0.01, 0.08, b)); o[4] = 0.2; });
    d.paint((x, y) => shade('#b90f1c', '#e2503c', smooth(0.42, 0.68, y) * 0.8 + 0.12 * noise(x * 5, y * 5)));
    for (const [u, a] of seeds) { const r = prof(u) - 0.012; d.ball(Math.sin(a) * r, L * (0.5 - u), Math.cos(a) * r, 0.021, 5, 6, () => 1, 1.7); } d.paint(() => '#e9b64a');
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + 0.2 * Math.sin(k * 5), len = 0.46 + 0.12 * Math.sin(k * 7.3); d.tube(9, 8, (i, j, o) => { const u = i / 8, q = j / 8 * TAU, w = 0.105 * Math.sin(Math.min(1, u * 2.2 + 0.25) * Math.PI / 2) * (1 - u) ** 0.6, s = Math.sin(q) * w, r = 0.05 + u * len, up = L * 0.5 - 0.0 + 0.09 * Math.sin(u * 3.1) - 0.2 * u * u * (k % 2 ? 1 : 0.25) + Math.cos(q) * 0.013 + Math.abs(s) * 0.35; o[0] = Math.sin(a) * r + Math.cos(a) * s; o[1] = up; o[2] = Math.cos(a) * r - Math.sin(a) * s; o[3] = 0.1; o[4] = 0.5; }); }
    d.tube(6, 7, (i, j, o) => { const u = i / 5, a = j / 7 * TAU, r = 0.034 * (i === 5 ? 0.1 : 1); o[0] = Math.sin(a) * r + u * u * 0.12; o[1] = L * 0.5 + u * 0.3; o[2] = Math.cos(a) * r; o[3] = 0; o[4] = 0; }); return d.paint(() => '#5f8a2c');
  },
  raspberry() {
    const d = new Model(), prof = (u) => 0.36 * Math.sin(Math.min(1, u * 2 + 0.3) * Math.PI / 2) * (1 - 0.72 * u ** 2.2), H = 0.72; let q = 0;
    for (let i = 0; i < 7; i++) { const u = i / 6.3, r = prof(u) * 0.86, n = Math.max(1, Math.round(TAU * r / 0.165)); for (let k = 0; k < n; k++) { const a = (k + (i % 2) / 2) / n * TAU + 0.12 * noise(q++, 3); d.ball(Math.sin(a) * r, 0.1 + u * H, Math.cos(a) * r, 0.108 + 0.01 * noise(q, 9), 8, 9); } }
    d.ball(0, 0.3, 0, 0.22, 8, 10); return d.paint((x, y, z) => shade('#a80f36', '#d83a5e', 0.35 + 0.5 * noise(x * 9, z * 9 + y * 5)));
  },
  blueberry() {
    const d = new Model(); d.tube(26, 28, (i, j, o) => { const u = i / 25 * Math.PI, a = j / 28 * TAU, cr = smooth(2.74, 2.86, u), star = 0.5 + 0.5 * Math.cos(a * 5), r = 0.3 * (1 + 0.02 * noise(Math.sin(a) * 2, u * 2)), lip = cr * (1 - smooth(2.9, 3.05, u)) * 0.035 * star, dip = smooth(2.86, 3.1, u) * 0.07; o[0] = Math.sin(a) * Math.sin(u) * r; o[1] = -Math.cos(u) * r * 0.92 + lip - dip; o[2] = Math.cos(a) * Math.sin(u) * r; o[3] = smooth(2.8, 3, u); o[4] = 0; });
    return d.paint((x, y, z) => shade('#262b52', '#7c89b8', 0.42 + 0.45 * noise(x * 7 + 4, z * 7 + y * 6) - (y > 0.23 ? 0.5 : 0)));
  },
  cherry() {
    const d = new Model(); d.tube(26, 30, (i, j, o) => { const u = i / 25 * Math.PI, a = j / 30 * TAU, r = 0.42 * (1 + 0.03 * Math.cos(a * 2)), dip = 0.13 * Math.exp(-(((Math.PI - u) / 0.34) ** 2)); o[0] = Math.sin(a) * Math.sin(u) * r; o[1] = 0.4 - Math.cos(u) * r * 0.95 - dip; o[2] = Math.cos(a) * Math.sin(u) * r; o[3] = dip * 4; o[4] = 0; }); d.paint((x, y) => shade('#5c0716', '#a3122b', 0.4 + y * 0.6 + 0.2 * noise(x * 4, y * 4)));
    d.tube(16, 8, (i, j, o) => { const u = i / 15, a = j / 8 * TAU, r = 0.022 + 0.02 * smooth(0.86, 1, u) + 0.012 * (1 - smooth(0, 0.1, u)); o[0] = Math.sin(a) * r * (i === 15 ? 0.05 : 1) + 0.5 * u * u; o[1] = 0.66 + 1.25 * u - 0.12 * u * u; o[2] = Math.cos(a) * r * (i === 15 ? 0.05 : 1) + 0.12 * Math.sin(u * 3); o[3] = 0; o[4] = 0; }); return d.paint((x, y) => shade('#6d7d2b', '#6b4a22', (y - 1.2) * 1.6));
  },
  daisy() {
    const d = new Model(), n = 17; for (let k = 0; k < n; k++) { const a = k / n * TAU + 0.07 * noise(k * 3.3), len = 0.44 + 0.05 * noise(k * 1.7), lift = 0.03 + 0.05 * (k % 3) + 0.03 * noise(k * 9.1); d.tube(11, 10, (i, j, o) => { const u = i / 10, q = j / 10 * TAU, w = 0.078 * Math.sin(Math.min(1, u * 1.9 + 0.3) * Math.PI / 2) * (u > 0.82 ? Math.sqrt(Math.max(0.001, 1 - ((u - 0.82) / 0.18) ** 2)) : 1), s = Math.sin(q) * w, r = 0.13 + u * len; o[0] = Math.sin(a) * r + Math.cos(a) * s; o[2] = Math.cos(a) * r - Math.sin(a) * s; o[1] = 0.06 + lift + 0.12 * Math.sin(u * 2.4) * 0.8 + Math.cos(q) * 0.012 + 0.018 * Math.cos(s / 0.078 * 5) * (1 - u); o[3] = (1 - u) ** 2 * 0.7; o[4] = 0.8; }); } d.paint((x, y, z) => shade('#f3efd9', '#ffffff', Math.hypot(x, z) * 2));
    d.ball(0, 0.1, 0, 0.15, 8, 14, () => 1, 0.7); for (let k = 0; k < 90; k++) { const r = 0.158 * Math.sqrt((k + 0.5) / 90), a = k * 2.39996; d.ball(Math.sin(a) * r, 0.11 + Math.sqrt(Math.max(0, 0.026 - r * r)) * 0.68, Math.cos(a) * r, 0.017, 4, 6); } return d.paint((x, y, z) => shade('#f2b51d', '#d98a08', Math.hypot(x, z) * 5));
  },
  viola() {
    const d = new Model(), P = [[0.42, 0.34, 0.3, 0.13, 0], [-0.42, 0.34, 0.3, 0.12, 0], [1.72, 0.32, 0.25, 0.09, 1], [-1.72, 0.32, 0.25, 0.08, 1], [Math.PI, 0.38, 0.33, 0.05, 2]], tint = [];
    for (const [a, len, wid, up, kind] of P) { const n = 14, m = 26, at = d.n; d.tube(n, m, (i, j, o) => { const u = i / (n - 1), h = m / 2, top = j < h, v = clamp(top ? j / (h - 1) : (m - 1 - j) / (h - 1)) * 2 - 1, sp = Math.sin(Math.min(1, u * 1.25 + 0.12) * Math.PI / 2), half = wid * sp * (u > 0.6 ? Math.sqrt(Math.max(0.002, 1 - ((u - 0.6) / 0.4) ** 2)) : 1), s = v * half, r = 0.03 + u * (len + 0.05) * (1.12 - 0.1 * v * v); o[0] = Math.sin(a) * r + Math.cos(a) * s; o[2] = Math.cos(a) * r - Math.sin(a) * s; o[1] = 0.05 + up + 0.1 * u + 0.035 * noise(u * 4 + a, v * 3) * u + 0.06 * v * v + (top ? 0.009 : -0.009); o[3] = (1 - u) ** 2 * 0.5; o[4] = 0.7; });
      for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) { const u = i / (n - 1), h = m / 2, v = clamp(j < h ? j / (h - 1) : (m - 1 - j) / (h - 1)) * 2 - 1, vein = kind && u > 0.16 && u < 0.62 && Math.abs(Math.sin(v * 8)) < 0.34; tint.push(vein ? '#2b1140' : kind ? shade(kind === 2 ? '#f6c62e' : '#efe3f3', '#8a5bb8', smooth(kind === 2 ? 0.38 : 0.2, 0.8, u)) : shade('#6a3aa0', '#4a2380', u)); } }
    let k = 0; d.paint(() => tint[k++]); d.ball(0, 0.2, 0.02, 0.05, 7, 8); return d.paint(() => '#f4b91f');
  },
  candle() {
    const d = new Model(), H = 2.5; d.tube(44, 24, (i, j, o) => { const u = i / 43, a = j / 24 * TAU, r = i === 43 ? 0.02 : 0.118 + 0.02 * Math.cos(a * 4 + u * 16) - 0.02 * smooth(0.96, 1, u); o[0] = Math.sin(a) * r; o[1] = Math.min(1, u * 1.02) * H - (i === 43 ? 0.03 : 0); o[2] = Math.cos(a) * r; o[3] = 0.35 * (0.5 - 0.5 * Math.cos(a * 4 + u * 16)); o[4] = 0.5 * u; }); d.paint((x, y, z) => shade('#ffffff', '#a80f2e', smooth(0.45, 0.6, 0.5 - 0.5 * Math.cos(Math.atan2(x, z) * 4 + y / H * 16))));
    d.tube(5, 6, (i, j, o) => { const u = i / 4, a = j / 6 * TAU, r = 0.018 * (i === 4 ? 0.3 : 1); o[0] = Math.sin(a) * r + u * u * 0.025; o[1] = H - 0.04 + u * 0.2; o[2] = Math.cos(a) * r; o[3] = 0; o[4] = 0; }); return d.paint((x, y) => shade('#e9dcc0', '#2a1a12', (y - H) * 12));
  },
};
const cache = {}, look = { strawberry: [0.27, 0.5], raspberry: [0.36, 0.7], blueberry: [0.62, 0.3], cherry: [0.13, 0.25], daisy: [0.7, 1], viola: [0.72, 0.9], candle: [0.42, 0.9] };
const mats = {}; export const matOf = (k) => mats[k] ??= Object.assign(creamMaterial({ color: '#fff', rough: look[k][0], soft: look[k][1], sheen: 1.2, grain: k === 'cherry' ? 0.03 : 0.16, vertexColors: true }), {});
export const geometryOf = (k) => cache[k] ??= make[k]().geometry();

const Y = new Vector3(0, 1, 0), q1 = new Quaternion(), q2 = new Quaternion(), v = new Vector3();
/** Turns a topping to stand on the surface. Returns its mesh, touching the point it was given. */
export function stand(kind, a, spin, sink = 0) {
  const g = geometryOf(kind), m = new Mesh(g, matOf(kind)); m.castShadow = m.receiveShadow = true; const N = new Vector3(a.nx, a.ny, a.nz), r = rand(Math.round(spin * 1000) + 3);
  q1.setFromUnitVectors(Y, N); q2.setFromAxisAngle(Y, spin); m.quaternion.copy(q1).multiply(q2);
  if (kind === 'strawberry') m.quaternion.multiply(q2.setFromAxisAngle(new Vector3(1, 0, 0), 1.2 + r() * 0.12)); else if (kind === 'blueberry') m.quaternion.multiply(q2.setFromAxisAngle(new Vector3(1, 0, 0), r() * 1.1)); else if (kind === 'raspberry') m.quaternion.multiply(q2.setFromAxisAngle(new Vector3(1, 0, 0), r() * 0.25)); else if (kind === 'daisy' || kind === 'viola') m.quaternion.multiply(q2.setFromAxisAngle(new Vector3(1, 0, 0), (r() - 0.5) * 0.25));
  const p = g.attributes.position; let low = 1e9; for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i).applyQuaternion(m.quaternion); const h = v.dot(N); if (h < low) low = h; }
  m.position.set(a.x, a.y, a.z).addScaledVector(N, a.lift - low - sink); m.userData.up = N; return m;
}
const beads = {}; const RAIN = ['#ffffff', '#f6d14d', '#a80f2e', '#6f9ad1', '#8bb04a', '#f0958f'];
export function scatter(kind, spots, seed) {
  const g = beads[kind] ??= new CapsuleGeometry(kind === 'strands' ? 0.028 : 0.034, kind === 'strands' ? 0.24 : 0.13, 3, 7), m = new InstancedMesh(g, mats[kind] ??= new MeshStandardMaterial({ roughness: 0.34 }), spots.length), M = new Matrix4(), c = new Color(), r = rand(seed), t = new Vector3(), one = new Vector3(1, 1, 1);
  spots.forEach((a, i) => { const N = new Vector3(a.nx, a.ny, a.nz); t.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(N).normalize(); q1.setFromUnitVectors(Y, t); M.compose(v.set(a.x, a.y, a.z).addScaledVector(N, a.lift + 0.026), q1, one); m.setMatrixAt(i, M); m.setColorAt(i, c.set(kind === 'strands' ? shade('#3a1c10', '#5a3020', r()) : RAIN[Math.floor(r() * RAIN.length)])); });
  m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); return m;
}
/** A flame that always faces the camera. uniforms: life 0 to 1, lean -1 to 1, time. */
export function flame() {
  const u = { life: { value: 0 }, lean: { value: 0 }, time: { value: 0 }, seed: { value: Math.random() * 9 } };
  const m = new Mesh(new PlaneGeometry(1.5, 1.9), new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    vertexShader: 'varying vec2 q; void main(){ q = uv; vec4 c = modelViewMatrix * vec4( 0., 0., 0., 1. ); c.xy += position.xy + vec2( 0., .62 ); gl_Position = projectionMatrix * c; }',
    fragmentShader: `varying vec2 q; uniform float life, lean, time, seed; void main(){ vec2 p = vec2( ( q.x - .5 ) * 1.5, q.y * 1.9 - .30 ); float t = time * 7. + seed; p.x -= lean * p.y * p.y * 1.3 + ( sin( t ) * .02 + sin( t * 2.3 ) * .012 ) * p.y * 2.;
      float h = max( .04, .62 * life * ( 1. - abs( lean ) * .35 ) * ( 1. + .05 * sin( t * 1.7 ) ) ); float y = p.y / h; float w = .105 * life * sqrt( max( 0., y ) ) * pow( max( 0., 1. - y ), .75 ) * 1.9; float d = abs( p.x ) / max( w, .0001 ); float in1 = ( y > 0. && y < 1. ) ? smoothstep( 1., .35, d ) : 0.; 
      vec3 c = mix( vec3( 1., .42, .08 ), vec3( 1., .93, .62 ), smoothstep( 1., .0, d ) * ( 1. - y * .55 ) ) * in1 * 1.5; c = mix( c, vec3( .15, .3, 1. ) * in1 * .8, smoothstep( .2, .0, y ) * .7 );
      float g = exp( -dot( p - vec2( 0., h * .45 ), p - vec2( 0., h * .45 ) ) * 9. ) * .32 * life; c += vec3( 1., .6, .22 ) * g; float e = min( min( q.x, 1. - q.x ), min( q.y, 1. - q.y ) ); gl_FragColor = vec4( c * smoothstep( 0., .1, e ), clamp( in1 * .9 + g * .5, 0., 1. ) * smoothstep( 0., .1, e ) ); }` }));
  m.renderOrder = 5; m.frustumCulled = false; m.visible = false; m.userData.u = u; return m;
}
