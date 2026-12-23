// What is under the coat: sponge and filling, whole for the home page and cut open for the flavours page.
import { Group, Mesh, BufferGeometry, BufferAttribute, Color } from 'three';
import { TAU, clamp, mix, noise, smooth } from './surface.js';
import { creamMaterial } from './material.js';

function grid(nu, nv, f) {
  const n = (nu + 1) * (nv + 1), P = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 2), K = new Float32Array(n * 3), I = [], o = [0, 0, 0, 0, 0, 0, 0], c = new Color(); let k = 0;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) { const col = f(i / nu, j / nv, o); P.set(o.slice(0, 3), k * 3); U[k * 2] = o[3]; U[k * 2 + 1] = o[4]; C[k * 2] = o[5]; C[k * 2 + 1] = o[6]; c.set(col ?? '#fff'); K.set([c.r, c.g, c.b], k * 3); if (i < nu && j < nv) { const b = k + nu + 1; I.push(k, b, k + 1, k + 1, b, b + 1); } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('uv', new BufferAttribute(U, 2)); g.setAttribute('aC', new BufferAttribute(C, 2)); g.setAttribute('color', new BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const solid = (g, m) => { const x = new Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };
const sponge = (c) => creamMaterial({ kind: 'crumb', color: '#fff', rough: 0.82, soft: 0.55, grain: 1.5, sheen: 0.5, vertexColors: true });
const crumb = (c, x, y, crust) => new Color(c).multiplyScalar(0.92 + 0.13 * noise(x * 5, y * 5) + 0.07 * noise(x * 17, y * 17)).lerp(new Color(c).multiply(new Color('#b9793e')), crust);

/** A whole round of sponge. */
export function round(R, h, colour, seed = 1) {
  const e = 0.13, L = R + h + R; return solid(grid(150, 74, (u, v, o) => {
    const a = u * TAU, sa = Math.sin(a), ca = Math.cos(a); let r, y, s; const q = v * L; if (q < R) { r = q; y = h; } else if (q < R + h) { r = R; y = h - (q - R); } else { r = Math.max(0, L - q); y = 0; } s = q; const c1 = Math.max(0, r - (R - e)), up = Math.max(0, Math.abs(y - h / 2) - (h / 2 - e)), k = Math.hypot(c1, up); if (k > e) { r = R - e + c1 / k * e; y = h / 2 + Math.sign(y - h / 2) * (h / 2 - e + up / k * e); }
    const side = r > R * 0.93, b = side ? 0.05 * noise(sa * 4 + seed, ca * 4 + y * 2.4) + 0.025 * noise(a * 22, y * 9 + seed) : 0; r += b; if (!side && y > h / 2) y += 0.035 * noise(r * sa * 1.5 + seed, r * ca * 1.5) + 0.018 * noise(r * sa * 6, r * ca * 6);
    o[0] = r * sa; o[1] = y; o[2] = r * ca; o[3] = side ? a * R * 0.3 : r * sa * 0.3; o[4] = side ? s * 0.3 : r * ca * 0.3; o[5] = 0.12 + 0.2 * clamp(-b * 14); o[6] = 0; return crumb(colour, side ? a * R : r * sa, side ? y * 3 : r * ca, side ? 0.12 + 0.3 * smooth(0.18, 0, Math.min(y, h - y)) : 0.34); }), sponge()); }
/** Filling, pushed out a little at the edge. grow from 0 to 1 spreads it from the middle. */
export function filling(R, h, colour, seed = 1, jam = false) {
  const m = solid(grid(150, 26, (u, v, o) => { const a = u * TAU, wob = 1 + 0.018 * noise(Math.sin(a) * 5 + seed, Math.cos(a) * 5) + 0.01 * noise(a * 9, seed), t = v * 2; let r, y; const e = h / 2; if (t < 1) { r = (R - e) * t; y = h; } else { const f = (t - 1) * Math.PI; r = R - e + Math.sin(f) * e * 1.25; y = e + Math.cos(f) * e; } y += t < 1 ? 0.05 * noise(r * Math.sin(a) * 1.6, r * Math.cos(a) * 1.6 + seed) * smooth(0, 0.3, 1 - t) : 0; r *= wob; o[0] = r * Math.sin(a); o[1] = y; o[2] = r * Math.cos(a); o[3] = a * 1.4; o[4] = t * R * 0.4; o[5] = 0; o[6] = jam ? 0.5 : 0.2; }), creamMaterial({ color: colour, rough: jam ? 0.16 : 0.38, soft: jam ? 0.7 : 1, grain: jam ? 0.35 : 1 }));
  m.userData.grow = (k) => { m.visible = k > 0.01; m.scale.set(Math.max(0.01, k), Math.max(0.01, smooth(0, 0.5, k) * (1.35 - 0.35 * k)), Math.max(0.01, k)); }; return m;
}
/** The two faces left when a slice of angle `gap` is taken from the front. */
export function faces(R, H, gap, cut, coat) {
  const g = new Group(), skin = 0.17, layers = [], fill = 0.27, n = 3, sh = (H - skin - fill * 2) / n; let y = 0; for (let i = 0; i < n; i++) { layers.push(['sponge', y, y + sh, cut.sponge]); y += sh; if (i < n - 1) { const [kind, c, kind2, c2] = cut.fill; layers.push([kind, y, y + fill * 0.42, c], [kind2, y + fill * 0.42, y + fill, c2]); y += fill; } }
  for (const side of [-1, 1]) {
    const a = side * gap / 2, dir = [Math.sin(a), Math.cos(a)], out = [-Math.cos(a) * side, Math.sin(a) * side], place = (x, h, b, o) => { o[0] = dir[0] * x + out[0] * b; o[1] = h; o[2] = dir[1] * x + out[1] * b; };
    const face = (x0, x1, y0, y1, nx, ny, f) => { const geo = grid(nx, ny, (u, v, o) => { const x = mix(x0, x1, side > 0 ? u : 1 - u), h = mix(y0, y1, 1 - v); return f(x, h, u, v, o); }); return geo; };
    layers.forEach(([kind, y0, y1, c], i) => { if (kind === 'sponge') g.add(solid(face(0, R - skin * 0.75, y0 - 0.02, y1 + 0.02, 130, 44, (x, h, u, v, o) => { const e = Math.min(h - y0, y1 - h), b = 0.028 * noise(x * 7 + i * 9, h * 7) + 0.022 * noise(x * 19, h * 19 + i); place(x, h, b, o); o[3] = x * 0.34 + i * 0.3 + side * 0.17; o[4] = h * 0.34; o[5] = clamp(0.18 - b * 7); o[6] = 0; return crumb(c, x + i * 3, h, 0.3 * smooth(0.12, 0, e)); }), sponge())); else g.add(solid(face(0, R - skin * 0.75, y0, y1, 130, 8, (x, h, u, v, o) => { const f = Math.sin(v * Math.PI), b = 0.075 * f * (1 + 0.6 * noise(x * 3, i * 5 + side)) + 0.01; place(x, h + 0.03 * noise(x * 2.2, i + side * 3), b, o); o[3] = x * 0.6; o[4] = h * 0.6; o[5] = 0.25 * (1 - f); o[6] = 0.4; }), creamMaterial({ color: c, rough: kind === 'jam' ? 0.15 : 0.38, soft: 0.9, grain: kind === 'jam' ? 0.3 : 1 }))); });
    const m = creamMaterial({ color: coat, rough: 0.4 }); g.add(solid(face(R - skin, R - 0.01, 0, H - 0.2, 5, 60, (x, h, u, v, o) => { place(x + 0.02 * noise(h * 3, 5), h, 0.035 + 0.02 * noise(h * 4, x * 5), o); o[3] = x * 0.6; o[4] = h * 0.6; o[5] = 0.1; o[6] = 0.2; }), m), solid(face(0, R - 0.06, H - skin - 0.03, H - 0.012, 110, 5, (x, h, u, v, o) => { place(Math.min(x, R - 0.06), h - 0.12 * smooth(R - 0.3, R, x), 0.035 + 0.02 * noise(x * 4, h * 5), o); o[3] = x * 0.6; o[4] = h * 0.6; o[5] = 0.1; o[6] = 0.2; }), m));
  } return g;
}
