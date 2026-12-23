// Lays out words as centre lines for piping. One em is 1000 units.
import font from './font.json';
import { STEP } from './cream.js';
const wide = (s) => [...s].reduce((w, c) => w + (font[c] ?? font[' '])[0], 0);
/** Every character this lettering can pipe. */
export const canPipe = (s) => [...s].every((c) => c === '\n' || font[c]);
export const only = (s) => [...s].filter((c) => font[c]).join('');
/** Rounds gentle bends and keeps real corners. */
const curve = (P, n = 2) => { for (; n; n--) { const out = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const [a, b, c] = [P[i - 1], P[i], P[i + 1]], u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]), t = Math.abs(((v - u + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); if (t > 1.15 || t < 0.02) out.push(b); else out.push([b[0] + (a[0] - b[0]) * 0.25, b[1] + (a[1] - b[1]) * 0.25], [b[0] + (c[0] - b[0]) * 0.25, b[1] + (c[1] - b[1]) * 0.25]); } out.push(P.at(-1)); P = out; } return P; };
/** Even points along a line, softened a little so the cream turns smoothly. */
const even = (P, gap) => { const out = [P[0]]; let left = gap; for (let i = 1; i < P.length; i++) { let [x, y] = P[i - 1]; const [X, Y] = P[i]; let L = Math.hypot(X - x, Y - y); while (L >= left) { const t = left / L; x += (X - x) * t; y += (Y - y) * t; out.push([x, y]); L -= left; left = gap; } left -= L; } const e = P.at(-1), l = out.at(-1); if (Math.hypot(e[0] - l[0], e[1] - l[1]) > gap * 0.3 || out.length < 2) out.push(e); return out; };
/** Splits text into the lines that let it be biggest inside w by h. half is the half-width of the cream. */
export function letters(text, w, h, { max = 1.75, lines = null, face = font, left = false } = {}) {
  const font = { ...face, ' ': [face[' '][0] * 0.72] }, wide = (s) => [...s].reduce((w, c) => w + (font[c] ?? font[' '])[0], 0);
  const words = text.trim().split(/\s+/), n = words.length, LEAD = 1.02; let best = null;
  const tries = lines ? [lines] : []; if (!lines) for (let m = 0; m < 1 << Math.min(n - 1, 7); m++) { const L = [[]]; words.forEach((x, i) => { L.at(-1).push(x); if (m >> i & 1 && i < n - 1) L.push([]); }); if (L.length <= 4) tries.push(L.map((l) => l.join(' '))); }
  for (const L of tries) { const W = Math.max(...L.map(wide)) / 1000, H = (L.length - 1) * LEAD + 0.95, s = Math.min(w / W, h / H, max); if (!best || s > best.s * 1.02) best = { s, L, H }; }
  const { s, L } = best, half = s * 0.06, k = s / 1000, strokes = []; L.forEach((l, r) => { let x = -(left ? Math.max(...L.map(wide)) : wide(l)) * k / 2, y = ((L.length - 1) / 2 - r) * LEAD * s - 0.24 * s; for (const c of l) { const g = font[c] ?? font[' ']; for (const f of g.slice(1)) { const P = []; for (let i = 0; i < f.length; i += 2) P.push([x + f[i] * k, y + f[i + 1] * k]); const prev = strokes.at(-1), e = prev?.at(-1); if (e && Math.hypot(e[0] - P[0][0], e[1] - P[0][1]) < 0.02 * s) prev.push(...P.slice(1)); else strokes.push(P); } x += g[0] * k; } });
  return { strokes: strokes.map((p) => p.length === 1 ? [p[0], [p[0][0] + 0.01, p[0][1]]] : even(curve(p), Math.min(STEP, Math.max(0.03, half * 0.75)))), size: s, lines: L };
}
