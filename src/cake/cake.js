// A whole cake: its coat, everything piped on it and everything resting on it, built from a plain design.
import { Group, Mesh, BufferGeometry, BufferAttribute, MeshStandardMaterial, LatheGeometry, Vector2, Color } from 'three';
import { TAU, NT, NP, Field, tiersOf, HEIGHT, clamp, mix, noise, rand, smooth, topSize } from './surface.js';
import { Dough, line, press, STEP } from './cream.js';
import { creamMaterial } from './material.js';
import { stand, scatter, flame, SIZE } from './toppings.js';
import { CREAMS } from '../data.js';
import { letters } from './letters.js';

const creams = {}; export const creamOf = (i) => creams[i] ??= creamMaterial({ color: CREAMS[i].hex, rough: 0.36 });
const V = (o, w = 0, lift = 0) => ({ x: o[0], y: o[1], z: o[2], nx: o[3], ny: o[4], nz: o[5], w, lift });
export const Q = 2000; // how finely places on the cake are stored

/** The coat of cream over one tier. */
function coat(t, mat, field, seed, gap = 0) {
  const nt = NT / 2, np = NP / 2, n = (nt + 1) * np, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 2), U = new Float32Array(n * 2), I = new Uint32Array(nt * (np - 1) * 6), o = []; let k = 0, q = 0;
  for (let j = 0; j < np; j++) for (let i = 0; i <= nt; i++, k++) {
    const p = j / (np - 1) * 2, th = gap / 2 + i / nt * (TAU - gap), w = gap ? i : i % nt; t.at(p, th, o); const s = t.arc(p), top = clamp(1 - (p - 0.96) * 30), a = w / nt * TAU, b = noise(Math.sin(a) * 2.2 + seed, Math.cos(a) * 2.2 + p * 2) * 0.022 * smooth(0, 0.4, p) + noise(s * 2.6, seed + Math.sin(a) * 0.6) * 0.012 + (p > 0.9 && p < 1.1 ? 0.02 * noise(Math.sin(a) * 5, Math.cos(a) * 5 + seed) : 0);
    P[k * 3] = o[0] + o[3] * b; P[k * 3 + 1] = o[1] + o[4] * b; P[k * 3 + 2] = o[2] + o[5] * b; U[k * 2] = th * (p < 1 ? Math.max(3, t.R) : t.R) * 0.24; U[k * 2 + 1] = s * 0.42;
  }
  for (let j = 0; j < np - 1; j++) for (let i = 0; i < nt; i++) { const a = j * (nt + 1) + i, b = a + nt + 1; I[q++] = a; I[q++] = b; I[q++] = a + 1; I[q++] = a + 1; I[q++] = b; I[q++] = b + 1; }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setAttribute('uv', new BufferAttribute(U, 2)); g.setAttribute('aC', new BufferAttribute(C, 2)); g.setIndex(new BufferAttribute(I, 1)); g.computeVertexNormals();
  if (!gap) for (let j = 0; j < np; j++) { const a = j * (nt + 1) * 3, b = a + nt * 3; for (let e = 0; e < 3; e++) { const m = g.attributes.normal.array; m[a + e] = m[b + e] = (m[a + e] + m[b + e]) / 2; } } for (let i = 0; i <= nt; i++) { const m = g.attributes.normal.array; m[i * 3] = 0; m[i * 3 + 1] = 1; m[i * 3 + 2] = 0; }
  const m = new Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData = { t, field, np, nt, gap }; return m;
}
/** Darkens the coat where cream sits against it. */
function press2coat(m) {
  const { field, np, nt, t, gap } = m.userData, a = m.geometry.attributes.aC; for (let j = 0; j < np; j++) for (let i = 0; i <= nt; i++) { const p = j / (np - 1) * 2, y = t.ring(p)[1]; let o = field.occ[Math.min(NP - 1, j * 2) * NT + Math.round((gap / 2 + i / nt * (TAU - gap)) / TAU * NT) % NT] * 0.92; if (p > 1) o = Math.max(o, (1 - smooth(0, 0.7, y)) * 0.6); if (t.inner && p < 1) o = Math.max(o, 1 - smooth(0, 0.8, t.arc(p) - t.inner)); a.array[(j * (nt + 1) + i) * 2] = o; } a.needsUpdate = true;
}
const chalk = new MeshStandardMaterial({ color: '#3d6457', roughness: 0.86, metalness: 0 });
/** The stand: a low round of green plaster, the same one as in the pictures. */
export const FLOOR = -0.5;
export function plate(R) { const pts = [[0, FLOOR], [R - 0.03, FLOOR], [R, FLOOR + 0.03]]; for (let i = 0; i <= 8; i++) { const t = i / 16 * Math.PI; pts.push([R - 0.1 + 0.1 * Math.cos(t), -0.104 + 0.1 * Math.sin(t)]); } pts.push([0, -0.004]); const m = new Mesh(new LatheGeometry(pts.map((p) => new Vector2(...p)), 128), chalk); m.castShadow = m.receiveShadow = true; return m; }

export const NONE = { size: 8, tiers: 1, flavour: 'vanilla', coat: 0, items: [] };

export class Cake {
  constructor(stage, { board = true, gap = 0 } = {}) { this.gap = gap; this.stage = stage; this.group = new Group(); stage.scene.add(this.group); this.done = []; this.board = board; this.flames = []; this.wipe = null; this.lit = false; }
  /** Shows a design. Only the parts that changed are built again. */
  set(d) {
    const key = [d.size, d.tiers, d.coat].join(); let from = 0;
    if (key !== this.key) { this.clear(0); this.shape(d); this.key = key; } else { while (from < this.done.length && from < d.items.length && this.done[from].item === d.items[from]) from++; this.clear(from); }
    this.design = d; for (let i = from; i < d.items.length; i++) this.add(d.items[i]); this.settle(); return this;
  }
  shape(d) {
    this.group.children.slice().forEach((c) => { if (c.userData.t || c.userData.plate) { this.group.remove(c); c.geometry.dispose(); } }); this.tiers = tiersOf(d.size, d.tiers); this.fields = this.tiers.map((t) => new Field(t));
    this.coatMat?.dispose(); this.coatMat = creamMaterial({ kind: 'spread', color: CREAMS[d.coat].hex, rough: 0.42, wipe: this.wipe, grain: 0.75 }); this.coats = this.tiers.map((t, i) => coat(t, this.coatMat, this.fields[i], i * 7 + 1, this.gap)); this.group.add(...this.coats);
    if (this.board) { const p = plate(d.size / 2 + 1.05); p.userData.plate = 1; this.group.add(p); } this.top = this.tiers.at(-1); this.tall = this.top.y0 + this.top.H; this.stage?.reach(d.size / 2 + 1, this.tall + 3.2);
  }
  clear(from) {
    const cut = this.done.splice(from); for (const c of cut) { for (const m of c.meshes) { this.group.remove(m); if (m.userData.own) m.geometry.dispose(); m.dispose?.(); } } this.flames = this.flames.filter((f) => f.parent);
    if (cut.length && this.fields) { this.fields.forEach((f) => f.clear()); for (const c of this.done) for (const [t, ...a] of c.marks) this.fields[t].splat(...a); }
  }
  /** Puts the record of where cream lies back to what is really on the cake. */
  refield() { this.fields.forEach((f) => f.clear()); for (const c of this.done) for (const [t, ...a] of c.marks) this.fields[t].splat(...a); }
  settle() { this.coats.forEach(press2coat); if (this.stage) { this.stage.shade = this.stage.dirty = true; this.stage.wake(); } }
  /** Everything already resting on a tier. */
  get resting() { return this.done.flatMap((c) => c.rest ?? []); }
  add(item) { const c = this.make(item); c.item = item; for (const m of c.meshes) { m.castShadow = m.receiveShadow = true; m.userData.item = item; this.group.add(m); } this.done.push(c); return c; }
  mesh(dough, colour) { const m = new Mesh(dough.geometry(), creamOf(colour)); m.userData.own = true; return m; }

  /** Moves a point of cream round any fruit in its way. Returns null when there is no way round. */
  dodge(t, p, th, w, rest) { let o = this.tiers[t].at(p, th, []); for (let n = 0; n < 4; n++) { let hit = false; for (const b of rest) { if (b.t !== t) continue; const dx = o[0] - b.x, dy = o[1] - b.y, dz = o[2] - b.z, d = Math.hypot(dx, dy, dz), need = b.r + w * 0.95; if (d < need - 1e-3) { hit = true; const k = need / Math.max(d, 1e-3); [p, th] = this.tiers[t].find(b.x + (d < 1e-3 ? need : dx * k), b.y + dy * k, b.z + dz * k); o = this.tiers[t].at(p, th, []); } } if (!hit) return [p, th, o]; } return null; }
  /** Starts a line that can grow while a finger is still moving. */
  begin(nozzle, t, seed) { return { nozzle, t, seed, pts: [], raw: [], marks: [], wait: [], len: 0, rest: this.resting.filter((b) => b.t === t) }; }
  /** Adds one place to a line. Returns false if fruit is in the way. */
  extend(s, p, th, w) {
    const t = this.tiers[s.t], f = this.fields[s.t]; p = Math.max(p, t.least(w * 0.7)); const free = this.dodge(s.t, p, th, w, s.rest); if (!free) return false; let o; [p, th, o] = free; const last = s.pts.at(-1), a = V(o, w); const step = last ? Math.hypot(a.x - last.x, a.y - last.y, a.z - last.z) : 0; if (last && step < 1e-4) return true; s.len += step;
    const near = w * 0.4; a.lift = 0.84 * (f.get(p, th) * 0.5 + 0.25 * (f.get(p, th + near / Math.max(0.4, t.ring(p)[0])) + f.get(p, th - near / Math.max(0.4, t.ring(p)[0])))); a.lift = Math.min(a.lift, w * 5); a.s = s.len; a.p = p; a.th = th; s.pts.push(a); s.raw.push(p, th, w); s.wait.push(a);
    while (s.wait.length && s.len - s.wait[0].s > w * 1.7) this.mark(s, s.wait.shift()); return true;
  }
  mark(s, a) { const h = { round: 1.55, star: 1.6, petal: 1.15, leaf: 0.65, ruffle: 1.05 }[s.nozzle] * a.w, m = [s.t, a.p, a.th, a.w, h, a.lift]; s.marks.push(m); this.fields[s.t].splat(...m.slice(1)); }
  finish(s) { while (s.wait.length) this.mark(s, s.wait.shift()); }

  make(item) { return this[item.k](item); }
  /** A line drawn by hand: { k: 'line', n, c, t, a: [p, th, w, ...] }. */
  line({ n, c, t, a, seed = 1, drip = 0 }) {
    t = Math.min(t, this.tiers.length - 1); if (a.length === 3) { const d = new Dough(), w = a[2] / 100, r = this.drop(d, n, c, t, a[0] / Q, a[1] / Q, w, seed); return r ? { meshes: [this.mesh(d, c)], marks: r, len: w * 5 } : { meshes: [], marks: [], len: 0 }; }
    const d = new Dough(), all = []; let s = this.begin(n, t, seed), len = 0; const end = () => { this.finish(s); if (s.pts.length > 1) { line(d, n, s.pts, { seed, open: !!drip }); all.push(...s.marks); len += s.len; } s = this.begin(n, t, seed + all.length); };
    for (let i = 0; i < a.length; i += 3) if (!this.extend(s, a[i] / Q, a[i + 1] / Q, a[i + 2] / 100)) end(); end(); return { meshes: d.n ? [this.mesh(d, c)] : [], marks: all, len };
  }
  drop(d, n, c, t, p, th, w, seed, grow = 1, sit = 0.8) {
    const T = this.tiers[t], f = this.fields[t], wide = n === 'petal' ? w * 1.7 : n === 'ruffle' ? w * 1.6 : w; p = Math.max(p, T.least(wide)); const free = this.dodge(t, p, th, wide, this.resting); if (!free) return null; const [p2, th2, o] = free, a = V(o, w, f.get(p2, th2) * sit); press(d, n, a, { seed, grow, dir: p2 < 1 ? th2 + (n === 'leaf' ? 0 : Math.PI / 2) : 0 }); const h = { round: 1.4, star: 1.6, petal: 1.3, leaf: 0.6, ruffle: 1.2 }[n] * w, m = [t, p2, th2, wide * 0.92, h, a.lift]; f.splat(...m.slice(1)); return [m];
  }
  /** A ready-made border: { k: 'border', b, c, t, at, w }. at is rim, foot or swag. */
  border({ b, c, t, at, w = 30 }) {
    t = Math.min(t, this.tiers.length - 1); const T = this.tiers[t], d = new Dough(), marks = [], rest = this.resting; w /= 100; const under = at === 'foot' ? this.tiers[t - 1] : T, foot = at === 'foot';
    const R = foot ? T.R + w * 0.62 : T.R - w * 1.02 - 0.04, free = (x, y, z, r) => (!this.gap || Math.abs(Math.atan2(x, z)) > this.gap / 2 + r / T.R * 0.8) && rest.every((q) => Math.hypot(q.x - x, q.y - y, q.z - z) > q.r + r * 0.9), put = (th, r = R) => { const o = [r * Math.sin(th), foot ? T.y0 : T.y0 + T.H, r * Math.cos(th), 0, 1, 0]; return o; };
    const mark = (th, ww, h) => { if (foot) { marks.push([t, 2, th, ww * 0.9, h, 0]); if (under) marks.push([t - 1, under.par(R), th, ww, h, 0]); } else marks.push([t, T.par(R), th, ww, h, 0]); }; let len = 0;
    if (at === 'swag') { const n = { shells: 'star', stars: 'star', pearls: 'round', rope: 'star', ruffle: 'ruffle', leaves: 'leaf', plain: 'round' }[b], q = Math.max(6, Math.round(T.R * 2)), top = 1.13, dip = Math.min(0.42, 1.5 / T.rest); let s = this.begin(n, t, 1); for (let i = 0; i < q; i++) { const N = Math.round(TAU * T.R / q / STEP * 1.15); for (let j = 0; j <= N; j++) { const u = j / N, th = (i + u) / q * TAU, ww = w * 0.72 * (0.62 + 0.5 * Math.sin(u * Math.PI)); this.extend(s, top + dip * 4 * u * (1 - u), th, ww); } this.finish(s); if (s.pts.length > 1) line(d, n, s.pts, { seed: i + 2 }); marks.push(...s.marks); len += s.len; s = this.begin(n, t, i + 3); }
      const k = new Set(); for (let i = 0; i < q; i++) { const m = this.drop(d, b === 'pearls' ? 'round' : 'star', c, t, top + 0.012, i / q * TAU, w * 0.95, i, 0.42, 0.12); if (m) marks.push(...m); } return { meshes: [this.mesh(d, c)], marks, len }; }
    if (b === 'rope' || b === 'ruffle' || b === 'plain') { const N = Math.round(TAU * R / STEP), n = b === 'plain' ? 'round' : b, runs = [[]]; for (let i = 0; i < N; i++) { const th = Math.PI + i / N * TAU, o = put(th); if (free(o[0], o[1], o[2], w)) { runs.at(-1).push(V(o, w)); mark(th, w, w * 1.5); } else if (runs.at(-1).length) runs.push([]); } const whole = runs.length === 1 && runs[0].length === N; if (!whole && runs.length > 1 && free(...put(Math.PI).slice(0, 3), w)) runs[0].unshift(...runs.pop()); for (const r of runs) if (r.length > 2) { line(d, n, r, { seed: 5, loop: whole }); len += r.length * STEP; } }
    else { const gap = { shells: 1.72, stars: 1.98, pearls: 1.86, leaves: 1.55 }[b] * w, N = Math.max(6, Math.round(TAU * R / gap)); for (let i = 0; i < N; i++) { const th = i / N * TAU, o = put(th); if (!free(o[0], o[1], o[2], w)) continue; const nz = b === 'pearls' ? 'round' : b === 'leaves' ? 'leaf' : 'star', a = V(o, b === 'leaves' ? w * 0.85 : w); if (b === 'leaves') { const oo = put(th, R - w * 0.7); Object.assign(a, V(oo, w * 0.85)); } press(d, nz, a, { seed: i * 13 + t, dir: b === 'leaves' ? th + (i % 2 ? 0.42 : -0.42) : th + Math.PI / 2, shell: b === 'shells', grow: b === 'pearls' ? 0.72 : 1 }); mark(th, w, w * 1.6); len += gap; } }
    for (const m of marks) this.fields[m[0]].splat(...m.slice(1)); return { meshes: d.n ? [this.mesh(d, c)] : [], marks, len };
  }
  /** A typed message, piped: { k: 'text', text, c, t, at, w }. at is top or front. */
  text({ text, c, t, at, w = 12, fit = 1 }) {
    t = at === 'top' ? this.tiers.length - 1 : Math.min(t, this.tiers.length - 1); const T = this.tiers[t], room = at === 'top' ? [T.R * 1.5 * fit, T.R * 1.3 * fit] : [T.R * 2.1, T.H - 1.5], L = letters(text, room[0], room[1]), d = new Dough(), marks = [], ink = []; let len = 0; const cut = [];
    // Words on top stay inside the border.
    const rim = at === 'top' && this.done.find((x) => x.item?.k === 'border' && x.item.at === 'rim' && Math.min(x.item.t, this.tiers.length - 1) === t), space = at === 'top' ? rim ? T.R - (rim.item.w ?? 30) / 100 * 2.05 - 0.16 : T.R * 0.95 : Infinity, k = Math.min(1, space / (Math.max(...L.strokes.flat().map(([x, y]) => Math.hypot(x, y))) + L.size * 0.062)), half = Math.min(w / 100, L.size * k * 0.062);
    L.strokes.forEach((s, i) => { let g = this.begin('round', t, i + 1); const end = () => { this.finish(g); if (g.pts.length > 1) { cut.push(d.i.length); line(d, 'round', g.pts, { seed: i + 1, open: true }); marks.push(...g.marks); len += g.len; let last = -9; for (const a of g.pts) if (a.s == null || a.s - last > 0.2) { ink.push([t, a.x, a.y, a.z, half]); last = a.s ?? last; } } g = this.begin('round', t, i + 1); }; for (let [x, y] of s) { x *= k; y *= k; const q = at === 'top' ? T.find(x, T.y0 + T.H, -y) : [1 + (T.H / 2 - y - T.half * 0 + 0.0) / T.rest, x / T.R]; if (at === 'top') q[0] = Math.min(q[0], 0.97); if (!this.extend(g, clamp(q[0], 0, 1.97), q[1], half)) end(); } end(); }); return { meshes: d.n ? [this.mesh(d, c)] : [], marks, len, ink };
  }
  /** Something resting on the cake: { k: 'rest', o, t, p, th, spin }. Sprinkles are a handful around the point. */

  rest({ o: kind, t, p, th, spin = 0 }) {
    t = Math.min(t, this.tiers.length - 1); const T = this.tiers[t], f = this.fields[t]; p /= Q; th /= Q;
    if (kind === 'sprinkles' || kind === 'strands') { const r = rand(spin + 5), rest = this.resting, c = T.at(p, th, []), spots = [], up = Math.abs(c[4]) > 0.7; for (let i = 0; i < 150 && spots.length < 54; i++) { const a = r() * TAU, d = 1.25 * r() ** 0.62, dx = Math.sin(a) * d, dy = Math.cos(a) * d; const [q, h] = up ? T.find(c[0] + dx, c[1], c[2] + dy) : [clamp(p + dy / T.rest, 1.02, 1.98), th + dx / T.R]; if (q < T.least(0.1)) continue; const v = V(T.at(q, h, [])); v.lift = f.get(q, h) * 0.97; if (rest.some((b) => Math.hypot(b.x - v.x, b.y - v.y, b.z - v.z) < b.r + 0.08) || spots.some((b) => Math.hypot(b.x - v.x, b.y - v.y, b.z - v.z) < 0.15)) continue; spots.push(v); } return { meshes: spots.length ? [scatter(kind, spots, spin + 1)] : [], marks: [], len: 0 }; }
    const r = SIZE[kind], a = V(T.at(p, th, [])), candle = kind === 'candle'; a.lift = candle ? f.get(p, th) * 0.35 : f.highest(p, th, r * 0.62) * 0.86; const m = stand(kind, a, spin / 100, candle ? 0.02 : 0.03), out = { meshes: [m], marks: [], len: 0, rest: [{ t, x: a.x, y: a.y, z: a.z, r }] };
    if (candle) { const fl = flame(); fl.position.set(a.x, m.position.y + 2.62, a.z); fl.userData.at = [a.x, m.position.y + 3, a.z]; this.flames.push(fl); out.meshes.push(fl); } return out;
  }
  /** The nearest clear place for a topping, or null if it will not fit. skip: an item to ignore, because it is the one moving. */
  spot(kind, t, p, th, skip = null) {
    const T = this.tiers[t], r = SIZE[kind] || 0.1, others = this.done.filter((c) => c.item !== skip).flatMap((c) => c.rest ?? []).filter((b) => b.t === t), onTop = p < 1 || kind === 'candle', ink = kind === 'sprinkles' || kind === 'strands' ? [] : this.done.flatMap((c) => c.ink ?? []).filter((b) => b[0] === t);
    const fit = (q, h) => { if (onTop) { const lo = T.inner ? T.inner + r + 0.04 : 0, hi = T.R - r * 0.92 - 0.06; if (lo > hi) return null; return [clamp(T.arc(Math.min(1, q)), lo, hi) / T.half, h]; } return [clamp(q, 1 + (r + 0.1) / T.rest, 2 - (r + 0.12) / T.rest), h]; };
    const clear = (q) => { const o = T.at(...q, []); return others.every((b) => Math.hypot(b.x - o[0], b.y - o[1], b.z - o[2]) >= b.r + r + 0.01) && ink.every((b) => Math.hypot(b[1] - o[0], b[2] - o[1], b[3] - o[2]) >= b[4] + r + 0.14); }; let q = fit(p, th); if (!q) return null; if (clear(q)) return q; const o = T.at(...q, []);
    for (let d = 0.12; d < T.R * 2; d += 0.12) { const n = Math.max(8, Math.round(TAU * d / 0.2)); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.sin(a) * d, y = Math.cos(a) * d; let c = onTop ? T.find(o[0] + x, o[1], o[2] + y) : [q[0] + y / T.rest, q[1] + x / T.R]; c = fit(...c); if (clear(c) && (!onTop || Math.abs(T.arc(c[0]) - Math.hypot(o[0] + x, o[2] + y)) < 0.15)) return c; } } return null;
  }
  /** Where a ray meets the plain shape of the cake: { t, p, th, x, y, z } or null. */
  hit(ray) { const h = ray.intersectObjects(this.coats, false)[0]; if (!h) return null; const T = h.object.userData.t, [p, th] = T.find(h.point.x, h.point.y, h.point.z); return { t: T.i, p, th, point: h.point, d: h.distance }; }
  /** The thing on the cake under a ray, or null. */
  pick(ray, only = null) { const list = this.done.filter((c) => !only || only(c.item)).flatMap((c) => c.meshes.filter((m) => !m.userData.u)); const h = ray.intersectObjects(list, false)[0], base = ray.intersectObjects(this.coats, false)[0]; return h && (!base || h.distance < base.distance + 0.15) ? h.object.userData.item : null; }
  get length() { return this.done.reduce((s, c) => s + c.len, 0); }
  /** Lights or puts out every candle. breath from 0 to 1 bends the flames. Returns true while anything is moving. */
  burn(dt, time, breath = 0) {
    if (!this.flames.length) { this.stage.flame.intensity = 0; return false; } let sum = 0, x = 0, y = 0, z = 0; for (const f of this.flames) { const u = f.userData.u, goal = this.lit && !f.userData.out ? 1 : 0; u.life.value += (goal - u.life.value) * (1 - Math.exp(-dt * (goal ? 5 : 9))); if (Math.abs(goal - u.life.value) < 0.01) u.life.value = goal; u.time.value = time; u.lean.value += (breath * (0.7 + 0.3 * Math.sin(time * 19 + u.seed.value)) - u.lean.value) * (1 - Math.exp(-dt * 12)); f.visible = u.life.value > 0.01; sum += u.life.value; x += f.userData.at[0]; y += f.userData.at[1]; z += f.userData.at[2]; }
    const n = this.flames.length, L = this.stage.flame; L.position.set(x / n, y / n + 0.4, z / n); L.intensity = sum ? (16 + 9 * Math.min(6, sum)) * Math.min(1, sum) * (0.35 + 0.65 * this.stage.dark) * (0.94 + 0.06 * Math.sin(time * 11) * Math.sin(time * 7.3)) : 0; return sum > 0.005;
  }
}

