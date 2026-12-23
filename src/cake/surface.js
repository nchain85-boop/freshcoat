// The shape of a cake, and the maths for walking over it. One unit is one inch.
// A point on a tier is (p, th): p runs 0 at the middle of the top, 1 at the edge, 2 at the foot of the side.
export const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rand = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth noise from -1 to 1. */
export const noise = (x, y = 0) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return 2 * mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) - 1; };

export const HEIGHT = 3.9, FIL = 0.26;
export const topSize = (size) => Math.max(4, size - 3 - (size > 9 ? 1 : 0));
/** The tiers of a cake, bottom first. */
export const tiersOf = (size, tiers) => {
  const low = tier(0, size / 2, HEIGHT, 0); if (tiers < 2) return [low];
  const up = tier(1, topSize(size) / 2, HEIGHT - 0.5, HEIGHT); low.inner = up.R; return [low, up];
};
export const NT = 512, NP = 256;
export function tier(i, R, H, y0) {
  const a = R - FIL, b = Math.PI * FIL / 2, c = H - FIL, half = a + b / 2, rest = b / 2 + c;
  const t = { i, R, H, y0, inner: 0, half, rest };
  t.arc = (p) => p <= 1 ? p * half : half + (p - 1) * rest;
  t.par = (s) => s <= half ? s / half : 1 + (s - half) / rest;
  t.ring = (p) => { const s = t.arc(p); if (s < a) return [s, H, 0, 1]; if (s < a + b) { const f = (s - a) / FIL; return [a + FIL * Math.sin(f), c + FIL * Math.cos(f), Math.sin(f), Math.cos(f)]; } return [R, c - (s - a - b), 1, 0]; };
  /** Position and normal, written into o as [x, y, z, nx, ny, nz]. th 0 faces the front. */
  t.at = (p, th, o = []) => { const [r, y, nr, ny] = t.ring(p), s = Math.sin(th), k = Math.cos(th); o[0] = r * s; o[1] = y0 + y; o[2] = r * k; o[3] = nr * s; o[4] = ny; o[5] = nr * k; return o; };
  /** The nearest (p, th) to a point in space. */
  t.find = (x, y, z) => {
    const r = Math.hypot(x, z), th = (Math.atan2(x, z) + TAU) % TAU; y -= y0; let s;
    if (r <= a && (y > c || r < a * 0.98 && y > H * 0.5)) s = r; else if (y > c) s = a + FIL * Math.atan2(Math.max(0, r - a), y - c); else s = a + b + (c - y);
    return [clamp(t.par(s), 0, 2), th];
  };
  t.rows = Array.from({ length: NP }, (_, j) => { const p = j / (NP - 1) * 2; return [t.arc(p), Math.max(1e-3, t.ring(p)[0])]; });
  /** Least p a thing of radius w can sit at, so the ledge of a two-tier cake stays clear of the wall above. */
  t.least = (w) => t.inner ? t.par(Math.min(t.inner + w, half)) : 0;
  return t;
}

/** How high the cream stands over every part of a tier. */
export class Field {
  constructor(t) { this.t = t; this.h = new Float32Array(NT * NP); this.occ = new Float32Array(NT * NP); }
  clear() { this.h.fill(0); this.occ.fill(0); }
  each(p, th, rad, f) {
    const { t } = this, s0 = t.arc(p), r0 = Math.max(1e-3, t.ring(p)[0]); let j0 = NP, j1 = -1;
    const lo = Math.floor(t.par(Math.max(0, s0 - rad)) / 2 * (NP - 1)), hi = Math.ceil(t.par(s0 + rad) / 2 * (NP - 1)); j0 = Math.max(0, lo); j1 = Math.min(NP - 1, hi);
    const i0 = Math.round(th / TAU * NT);
    for (let j = j0; j <= j1; j++) {
      const [s, r] = t.rows[j], ds = s - s0, left = rad * rad - ds * ds; if (left < 0) continue;
      const q = left / (4 * r * r0), n = q >= 1 ? NT / 2 : Math.min(NT / 2, Math.ceil(2 * Math.asin(Math.sqrt(q)) / TAU * NT));
      for (let i = -n; i < n + (n < NT / 2 ? 1 : 0); i++) { const sn = Math.sin(i / NT * Math.PI), d2 = ds * ds + 4 * r * r0 * sn * sn; if (d2 <= rad * rad) f(j * NT + ((i0 + i) % NT + NT) % NT, Math.sqrt(d2)); }
    }
  }
  /** Cream of half-width w and height h lands here on top of whatever is at `lift`. */
  splat(p, th, w, h, lift = 0) {
    this.each(p, th, w, (k, d) => { const v = lift + h * Math.sqrt(1 - (d / w) ** 2); if (v > this.h[k]) this.h[k] = v; });
    const out = w * 1.25 + 0.28; this.each(p, th, out, (k, d) => { const v = d < w * 0.8 ? 1 : 1 - (d - w * 0.8) / (out - w * 0.8), o = v * v; if (o > this.occ[k]) this.occ[k] = o; });
  }
  get(p, th) { const x = (th / TAU * NT % NT + NT) % NT, y = clamp(p, 0, 2) / 2 * (NP - 1), i = Math.floor(x), j = Math.min(NP - 2, Math.floor(y)), u = x - i, v = y - j, a = j * NT + i, b = j * NT + (i + 1) % NT; return mix(mix(this.h[a], this.h[b], u), mix(this.h[a + NT], this.h[b + NT], u), v); }
  highest(p, th, rad) { let m = 0; this.each(p, th, rad, (k) => { if (this.h[k] > m) m = this.h[k]; }); return m; }
}
