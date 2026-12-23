// Cream. Every line, kiss, shell, rose and leaf is a real surface built here from the shape of the nozzle.
import { BufferGeometry, BufferAttribute } from 'three';
import { TAU, clamp, mix, noise, rand, smooth } from './surface.js';

export const NOZZLES = ['round', 'star', 'petal', 'leaf', 'ruffle'];
export const STEP = 0.1; // inches between the points a line is stored at
export const detail = { m: 32, k: 1 }; // sides around a line, and rings along it; phones use fewer

/** Collects surfaces, then turns them into one mesh. */
export class Dough {
  constructor() { this.p = []; this.uv = []; this.c = []; this.i = []; this.tubes = []; }
  get n() { return this.p.length / 3; }
  /** A tube of n rings and m sides. f(i, j, o) writes [x, y, z, cavity, thinness]; du, dv set the size of the fine grain. */
  tube(n, m, f, du = 0.06, dv = 0.05) {
    const at = this.n, o = [0, 0, 0, 0, 0];
    for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) { f(i, j === m ? 0 : j, o); this.p.push(o[0], o[1], o[2]); this.c.push(o[3], o[4]); this.uv.push(i * du + at * 0.137 % 7, j * dv); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = at + i * (m + 1) + j, b = a + m + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); }
    this.tubes.push([at, n, m]);
  }
  geometry() {
    const { p, i: idx } = this, N = new Float32Array(p.length);
    for (let k = 0; k < idx.length; k += 3) {
      const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3, x1 = p[b] - p[a], y1 = p[b + 1] - p[a + 1], z1 = p[b + 2] - p[a + 2], x2 = p[c] - p[a], y2 = p[c + 1] - p[a + 1], z2 = p[c + 2] - p[a + 2];
      const x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; }
    }
    for (const [at, n, m] of this.tubes) for (let i = 0; i < n; i++) { const a = (at + i * (m + 1)) * 3, b = a + m * 3; for (let q = 0; q < 3; q++) N[a + q] = N[b + q] = N[a + q] + N[b + q]; }
    for (let k = 0; k < N.length; k += 3) { const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1; N[k] /= l; N[k + 1] /= l; N[k + 2] /= l; }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2)); g.setAttribute('aC', new BufferAttribute(new Float32Array(this.c), 2));
    g.setIndex(new BufferAttribute(this.n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); g.computeBoundingSphere(); return g;
  }
}

const RIDGES = 8;
/** The outline of a nozzle, one unit wide each side. Writes [across, up, cavity, thinness]. */
const outline = {
  round: (j, m, tw, o) => { const a = j / m * TAU; o[0] = Math.sin(a); o[1] = Math.cos(a) * 0.86; o[2] = smooth(0.1, -0.8, o[1]) * 0.8; o[3] = 0; },
  star: (j, m, tw, o) => {
    const a = j / m * TAU, k = Math.abs(Math.sin((a + tw) * RIDGES / 2)), r = 0.69 + 0.33 * k ** 0.72; o[0] = Math.sin(a) * r; o[1] = Math.cos(a) * r * 0.94;
    o[2] = Math.max(0.8 * (1 - k) ** 1.5, smooth(0.1, -0.8, o[1]) * 0.8); o[3] = k ** 5 * 0.4;
  },
};
/** A ribbon standing on its edge: v is height 0 to 1, side is -1 or 1. */
const ribbon = (j, m) => { const h = m / 2, up = j < h; return [clamp(up ? j / (h - 1) : (m - 1 - j) / (h - 1)), up ? 1 : -1]; };

/** The same ribbon wound the other way, for petals and ruffles that stand up. */
const wall = (j, m) => { const [v, s] = ribbon(j, m); return [v, -s]; };

/** A wave with full, rounded folds. */
const lobe = (x) => Math.sign(Math.sin(x)) * Math.abs(Math.sin(x)) ** 0.62;

const T = [0, 0, 0], B = [0, 0, 0];
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const cross = (a, b, o) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; };

/** pts: [{ x, y, z, nx, ny, nz, w, lift }]. Turns stored points into evenly spaced rings with a direction. */
function rings(pts, gap, loop) {
  const out = [], n = pts.length, K = ['x', 'y', 'z', 'nx', 'ny', 'nz', 'w', 'lift'];
  const soft = pts.map((_, i) => { let l = 0, w = 0, k = 0; for (let q = -3; q <= 3; q++) { const a = pts[clamp(i + q, 0, n - 1)], e = 4 - Math.abs(q); l += a.lift * e; w += a.w * e; k += e; } return { ...pts[i], lift: l / k, w: w / k }; });
  let len = 0;
  for (let i = 0; i < n - 1; i++) {
    const a = soft[Math.max(0, i - 1)], b = soft[i], c = soft[i + 1], d = soft[Math.min(n - 1, i + 2)], L = Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z), q = Math.max(1, Math.round(L / gap));
    for (let s = 0; s < q; s++) { const t = s / q, r = {}; for (const k of K) r[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); r.s = len + L * t; out.push(r); } len += L;
  }
  out.push({ ...soft[n - 1], s: len });
  for (let i = 0; i < out.length; i++) {
    const e = out.length, a = out[loop ? (i + e - 1) % e : Math.max(0, i - 1)], b = out[loop ? (i + 1) % e : Math.min(e - 1, i + 1)], r = out[i], N = unit([r.nx, r.ny, r.nz]); T[0] = b.x - a.x; T[1] = b.y - a.y; T[2] = b.z - a.z; const d = T[0] * N[0] + T[1] * N[1] + T[2] * N[2]; T[0] -= d * N[0]; T[1] -= d * N[1]; T[2] -= d * N[2]; unit(T); cross(N, T, B);
    r.t = [...T]; r.b = [...B]; r.n = N;
  }
  return out;
}

/** A line of cream. `open` is true while the nozzle is still down, so the end stays round. */
export function line(dough, nozzle, pts, { seed = 1, open = false, neat = false, loop = false } = {}) {
  const rope = nozzle === 'rope'; if (rope) nozzle = 'star';
  const w0 = pts[0].w, ribbed = nozzle === 'ruffle', gap = (ribbed ? Math.max(0.018, w0 * 0.075) : nozzle === 'leaf' ? Math.max(0.035, w0 * 0.16) : Math.max(0.045, w0 * 0.22)) / detail.k, R = rings(pts, gap, loop), len = R.at(-1).s, last = R.at(-1), sd = seed * 3.7 % 91;
  const tail = open ? 5 : 11, reach = (open ? 0.5 : nozzle === 'leaf' ? 1.5 : neat ? 0.75 : 1.15) * last.w;
  for (let i = 1; i <= tail; i++) { const u = i / tail, up = open ? 0 : last.w * (nozzle === 'leaf' ? 0.5 : neat ? 0.12 : 0.62) * u * u; R.push({ ...last, x: last.x + last.t[0] * reach * u + last.n[0] * up, y: last.y + last.t[1] * reach * u + last.n[1] * up, z: last.z + last.t[2] * reach * u + last.n[2] * up, s: len + reach * u, u }); }
  if (loop) { R.length -= tail; R.push({ ...R[0], s: len }); }
  const n = R.length, m = nozzle === 'star' ? detail.m : nozzle === 'round' ? Math.round(detail.m * 0.62) : Math.round(detail.m * 0.7 / 2) * 2, o2 = [0, 0, 0, 0];
  dough.tube(n, m, (i, j, o) => {
    const r = R[i], w = r.w, s = r.s, head = loop ? 1 : s < w ? Math.sqrt(Math.max(0, 1 - (1 - s / w) ** 2)) : 1, end = r.u === undefined ? 1 : open ? Math.sqrt(Math.max(0, 1 - r.u ** 2)) : (1 - r.u) ** 0.85 * (1 - 0.25 * Math.sin(r.u * Math.PI)); let k = head * end, x, y, cav, thin;
    if (nozzle === 'round' || nozzle === 'star') {
      outline[nozzle](j, m, rope ? s / w0 * 0.62 : noise(s * 0.5, sd) * 0.35 + s * 0.05, o2); [x, y, cav, thin] = o2;
      const flow = 1 + 0.07 * noise(s / w * 0.5, sd) * (loop ? Math.min(1, s, len - s) : 1) + 0.03 * noise(s / w * 1.9, sd + 7), rough = nozzle === 'star' ? thin * 0.05 * noise(s * 26, j * 3.1 + sd) : 0.016 * noise(s * 7, j * 0.5 + sd); k *= flow; x = x * (1 + rough); y = y * (1 + rough);
      y = 0.74 + y; x *= k; y = r.u !== undefined && !open ? 0.74 * (1 - r.u * 0.55) + (y - 0.74) * k : 0.74 * Math.min(1, k + 0.12) + (y - 0.74) * k; if (r.u === undefined || open) y = Math.max(-0.06, y);
    } else if (nozzle === 'leaf') {
      const [v, side] = ribbon(j, m), a = v * 2 - 1, e = Math.abs(a), pulse = 0.5 + 0.5 * Math.abs(Math.sin(Math.PI * s / (w * 2.1))) ** 0.55, tip = r.u === undefined ? 1 : (1 - r.u) ** 0.8, W = head * tip * pulse * 1.18, th = 0.24 * (1 - e * e) + 0.035;
      x = a * W; y = 0.2 + 0.42 * e ** 1.5 * pulse - 0.17 * Math.exp(-((a / 0.13) ** 2)) + 0.1 * e * e * noise(s / w * 3.4, a > 0 ? sd : sd + 30) * 2 + (side > 0 ? th / 2 : -th / 2 - 0.12 * (1 - e)); y = mix(0.1, y, Math.min(1, W + 0.15)); y += 0.045 * Math.cos(a * 22) * (1 - e) * (side > 0 ? 1 : 0); cav = side > 0 ? 0.65 * Math.exp(-((a / 0.16) ** 2)) + 0.2 * (0.5 - 0.5 * Math.cos(a * 22)) * (1 - e) : 0.7 * (1 - e); thin = smooth(0.45, 1, e);
    } else {
      const [v, side] = wall(j, m), waves = ribbed ? lobe(TAU * s / (w * 1.5) + 0.9 * noise(s * 1.3, sd)) * (0.85 + 0.25 * noise(s * 2.1, sd + 5)) : 0.35 * noise(s / w * 0.7, sd), e = (ribbed ? 1.2 : 1.35) * (0.35 + 0.65 * k), th = (ribbed ? 0.17 : 0.24) * (1 - v) ** 0.7 + 0.04;
      x = (ribbed ? 0.62 * waves * (0.3 + 0.7 * v) : 0.55 * v ** 1.4 + 0.22 * waves * v) + side * th * (0.4 + 0.6 * k); y = v * e * (1 + 0.05 * noise(s / w * 5, sd + 3) * v) - 0.05; x *= Math.min(1, k * 1.3);
      cav = (1 - v) * 0.75 * (ribbed ? 0.75 + 0.25 * -waves * side : 0.8); thin = smooth(0.3, 1, v);
    }
    const h = r.lift + y * w; x *= w; o[0] = r.x + r.b[0] * x + r.n[0] * h; o[1] = r.y + r.b[1] * x + r.n[1] * h; o[2] = r.z + r.b[2] * x + r.n[2] * h; o[3] = clamp(cav); o[4] = clamp(thin);
  }, gap * 1.0, TAU * w0 / m);
}

/** One press of the nozzle at a single point. dir is the way a leaf or shell points, as an angle. */
export function press(dough, nozzle, a, { seed = 1, dir = 0, grow = 1, shell = false } = {}) {
  const N = unit([a.nx, a.ny, a.nz]), w = a.w, rd = rand(seed + 11), base = a.lift - w * 0.05, m = detail.m;
  const X = Math.abs(N[1]) > 0.7 ? [Math.sin(dir), 0, Math.cos(dir)] : [0, -1, 0], d = X[0] * N[0] + X[1] * N[1] + X[2] * N[2]; for (let i = 0; i < 3; i++) X[i] -= d * N[i]; unit(X); const Y = cross(N, X, [0, 0, 0]);
  if (Math.abs(N[1]) <= 0.7 && dir) { const c = Math.cos(dir), s = Math.sin(dir), x = X.map((v, i) => v * c + Y[i] * s); Y.splice(0, 3, ...cross(N, x, [0, 0, 0])); X.splice(0, 3, ...x); }
  const put = (o, x, y, h, cav, thin) => { for (let i = 0; i < 3; i++) o[i] = [a.x, a.y, a.z][i] + X[i] * x + Y[i] * y + N[i] * (base + h); o[3] = clamp(cav); o[4] = clamp(thin); };
  if (nozzle === 'petal') { rose(dough, w * 1.35, put, rd); return w * 1.9; }
  if (nozzle === 'ruffle') { carnation(dough, w * 1.3, put, seed); return w * 1.8; }
  if (nozzle === 'leaf') {
    const L = w * 3.1, n = Math.round(26 * detail.k), M = Math.round(m * 0.35) * 2, up = 0.25 + rd() * 0.25;
    dough.tube(n, M, (i, j, o) => { const u = i / (n - 1), [v, side] = ribbon(j, M), c = v * 2 - 1, e = Math.abs(c), W = w * 1.12 * Math.sqrt(1 - (1 - Math.min(1, u * 3.4 + 0.02)) ** 2) * (1 - u) ** 0.7 * (1 + 0.05 * noise(u * 14, c > 0 ? seed : seed + 9)), th = w * (0.26 * (1 - e * e) * (1 - u * 0.6) + 0.035);
      put(o, u * L - w * 0.5, c * W, w * (0.16 + 0.5 * e ** 1.5 * (1 - u) - 0.16 * Math.exp(-((c / 0.13) ** 2)) + up * Math.sin(u * 2.6) + 0.16 * e * noise(u * 9, c > 0 ? seed + 4 : seed + 40)) + side * th / 2, side > 0 ? 0.6 * Math.exp(-((c / 0.17) ** 2)) + 0.25 * (1 - e) * (0.5 - 0.5 * Math.cos(c * 20)) : 0.75 * (1 - e), smooth(0.5, 1, e)); }, L / n, w * 2.4 / M); return w * 1.3;
  }
  const star = nozzle === 'star', M = star ? m : Math.round(m * 0.75), tilt = rd() * TAU, lean = (0.1 + rd() * 0.12) * w;
  if (shell) { // fat at the back, pulled down to a tail
    const n = Math.round(24 * detail.k), L = w * 2.7; const o2 = [0, 0, 0, 0];
    dough.tube(n, M, (i, j, o) => { const u = i / (n - 1), k = (u < 0.3 ? Math.sqrt(1 - (1 - u / 0.3) ** 2) : (1 - (u - 0.3) / 0.7) ** 0.8) * (1 + 0.03 * noise(u * 8, seed)); outline[star ? 'star' : 'round'](j, M, 0.1, o2); const up = 0.7 * Math.sin(Math.min(1, u / 0.62 + 0.12) * Math.PI / 2) * (1 - smooth(0.35, 1, u) * 0.86), rough = o2[3] * 0.05 * noise(u * 30, j * 3 + seed); put(o, u * L - w * 0.85, o2[0] * w * k * (1 + rough), Math.max(w * -0.03, w * (up + o2[1] * k * 1.04 * (1 + rough))), o2[2], o2[3]); }, L / n, TAU * w / M); return w;
  }
  const n = Math.round((star ? 26 : 20) * detail.k), H = w * (star ? 2.05 : 1.75) * (0.95 + rd() * 0.1), turn = star ? 0.85 + rd() * 0.3 : 0;
  dough.tube(n, M, (i, j, o) => {
    const u = (i / (n - 1)) ** 0.9, an = j / M * TAU, dome = u < 0.16 ? 0.86 + 0.14 * Math.sin(u / 0.16 * Math.PI / 2) : Math.cos(clamp((u - 0.16) / 0.84) * Math.PI / 2) ** (star ? 1.05 : 0.9), pinch = 1 - 0.42 * smooth(0.45, 0.8, u) * (1 - smooth(0.93, 1, u) * 0.4), layer = star ? 1 + 0.035 * Math.sin(u * 15 + seed) * (1 - u) : 1;
    const k = star ? Math.abs(Math.sin((an + tilt + turn * u * 1.7) * RIDGES / 2)) : 1, deep = star ? 0.36 * (1 - smooth(0.72, 1, u)) : 0, r = w * dome * pinch * layer * (1 - deep + deep * k ** 0.72) * (1 + (star ? k ** 5 * 0.018 * noise(u * 24, j * 3 + seed) : 0.01 * noise(u * 6, j * 0.5 + seed))), q = smooth(0.5, 1, u) ** 1.6 * lean * 2;
    put(o, Math.sin(an) * r + Math.sin(tilt) * q, Math.cos(an) * r + Math.cos(tilt) * q, u * H * grow, Math.max(star ? 0.8 * (1 - k) ** 1.5 * (1 - smooth(0.75, 1, u)) : 0, (1 - smooth(0, 0.22, u)) * 0.75), Math.max(k ** 5 * 0.35, smooth(0.8, 1, u) * 0.7));
  }, H / n, TAU * w / M); return w;
}

/** A piped rose: a tight middle, then petals that open more with every row. */
function rose(dough, w, put, rd) {
  const M = Math.round(detail.m * 0.3) * 2, petal = (mid, span, r0, open, h, lift) => {
    const n = Math.round(12 * detail.k) + 3, wob = rd() * 9; dough.tube(n, M, (i, j, o) => { const c = i / (n - 1) * 2 - 1, [v, side] = wall(j, M), e = Math.abs(c), top = h * (1 - 0.34 * e ** 2.6) * (1 + 0.04 * noise(c * 4, wob)), an = mid + c * span, curl = smooth(0.62, 1, v) * open * 0.34, r = w * (r0 + open * v ** 1.6 * (0.62 - 0.2 * e) + curl + 0.05 * c + 0.02 * noise(c * 3 + wob, v * 3)), th = w * (0.1 * (1 - v) + 0.034) * (e > 0.97 ? 0.4 : 1);
      put(o, Math.sin(an) * (r + side * th), Math.cos(an) * (r + side * th), w * (lift + top * (v - curl * 0.35 * v)), (side < 0 ? 0.85 : 0.6) * (1 - v) ** 0.8, smooth(0.35, 1, v)); }, w * 0.12, w * 0.1);
  };
  const n = 9; dough.tube(n, M, (i, j, o) => { const u = i / (n - 1), a = j / M * TAU, r = w * (0.5 - 0.3 * u) * (i === n - 1 ? 0.02 : 1); put(o, Math.sin(a) * r, Math.cos(a) * r, w * 0.6 * u, 0.8, 0); });
  petal(0.3, 2.7, 0.07, 0.05, 0.92, 0.42); petal(3.3, 2.0, 0.13, 0.08, 0.92, 0.38);
  for (const [k, r0, open, h, lift] of [[3, 0.22, 0.16, 0.92, 0.3], [4, 0.34, 0.36, 0.86, 0.14], [5, 0.47, 0.6, 0.78, -0.02], [6, 0.56, 0.86, 0.56, -0.04]]) { const s = rd() * 6; for (let i = 0; i < k; i++) petal(s + i * TAU / k + (rd() - 0.5) * 0.15, TAU / k * 0.66, r0, open, h, lift); }
}
function carnation(dough, w, put, seed) {
  const M = Math.round(detail.m * 0.3) * 2; [[0.1, 3, 1.0], [0.36, 6, 0.9], [0.66, 9, 0.7], [0.96, 13, 0.44]].forEach(([r0, waves, h], q) => { const n = Math.round(waves * 13 * detail.k) + 1;
    dough.tube(n, M, (i, j, o) => { const an = i / (n - 1) * TAU + q, [v, side] = wall(j, M), wv = lobe(i / (n - 1) * waves * TAU + noise(i * 0.12, seed + q) * 1.1 * Math.sin(i / (n - 1) * Math.PI)), r = w * (r0 + 0.13 * wv * (0.3 + v * 0.7) + 0.24 * v * r0 + side * (0.07 * (1 - v) + 0.024)); put(o, Math.sin(an) * r, Math.cos(an) * r, w * (h * v * (1 + 0.07 * noise(i * 0.5, q)) + 0.02), (1 - v) * 0.8, smooth(0.35, 1, v)); }, w * 0.1, w * 0.1); });
}
