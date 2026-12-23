// Fingers, mouse and pen on the cake: piping, placing, scraping, turning and zooming.
import { Mesh, Group, LatheGeometry, Vector2, MeshStandardMaterial, Vector3, Quaternion, TorusGeometry, MeshBasicMaterial } from 'three';
import { Dough, line, press, STEP } from './cake/cream.js';
import { creamOf, Q } from './cake/cake.js';
import { clamp } from './cake/surface.js';

const UP = new Vector3(0, 1, 0);
/** The steel nozzle and the end of its bag. */
function tip() {
  const g = new Group(), steel = new Mesh(new LatheGeometry([[0.2, 0], [0.23, 0.02], [0.5, 1.35], [0.56, 1.38], [0.56, 1.5]].map((p) => new Vector2(...p)), 28), new MeshStandardMaterial({ color: '#d9dcdf', metalness: 0.95, roughness: 0.24, side: 2 })), bag = new Mesh(new LatheGeometry([[0.53, 1.42], [0.62, 1.5], [0.72, 2.2], [1.02, 3.6], [1.1, 4.1], [0.95, 4.55], [0.5, 4.85], [0.22, 5.1], [0.34, 5.6], [0, 5.62]].map((p) => new Vector2(...p)), 28), new MeshStandardMaterial({ color: '#f6f3ea', roughness: 0.55, side: 2 }));
  g.add(steel, bag); g.traverse((o) => { o.castShadow = true; }); g.visible = false; return g;
}
export class Piper {
  /** hooks: tool() gives { mode, nozzle, colour, width }; stroke(item), place(hit), scrape(item), grab(item), drag(item, hit), drop(), turn(). */
  constructor(stage, cake, hooks) {
    Object.assign(this, { stage, cake, hooks }); this.downs = new Map(); this.tip = tip(); stage.scene.add(this.tip); const c = stage.canvas;
    this.ring = new Mesh(new TorusGeometry(1, 0.035, 8, 48), new MeshBasicMaterial({ color: '#a80f2e' })); this.ring.visible = false; stage.scene.add(this.ring);
    c.addEventListener('pointerdown', (e) => this.down(e)); c.addEventListener('pointermove', (e) => this.move(e)); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, (e) => this.up(e)); c.addEventListener('pointerleave', () => { if (!this.live) this.hide(); });
    c.addEventListener('contextmenu', (e) => e.preventDefault()); c.addEventListener('wheel', (e) => { if (this.hooks.tool().wheel === false) return; e.preventDefault(); stage.zoom(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
    stage.tick.push((dt, t) => this.step(dt, t));
  }
  at(e) { return this.cake.hit(this.stage.ray(e.x, e.y)); }
  hide() { if (this.tip.visible) { this.tip.visible = false; this.stage.shade = this.stage.dirty = true; this.stage.wake(); } }
  down(e) {
    const t = this.hooks.tool(); if (!t.mode) return; this.stage.canvas.setPointerCapture?.(e.pointerId); this.downs.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.stage.spin = 0; this.hooks.touch?.();
    if (this.downs.size === 2) { if (this.live) { const s = this.live; if (performance.now() - s.t0 < 350 || s.count < 5) this.cancel(); else this.finish(); } this.how = 'pinch'; this.gap = this.span(); return; } if (this.downs.size > 2) return;
    const hit = this.at({ x: e.clientX, y: e.clientY }); this.how = 'turn'; if (e.button === 2 || e.button === 1 || !hit || t.mode === 'turn' || e.altKey) return;
    if (t.mode === 'pipe') this.start(t, hit, e); else if (t.mode === 'scrape') { const i = this.cake.pick(this.stage.ray(e.clientX, e.clientY), (x) => x.k !== 'rest'); if (i) { this.how = 'done'; this.hooks.scrape(i); } }
    else if (t.mode === 'place') { const i = this.cake.pick(this.stage.ray(e.clientX, e.clientY), (x) => x.k === 'rest'); if (i) { this.how = 'drag'; this.held = i; this.hooks.grab(i); } else { this.how = 'tap'; this.tap = { hit, x: e.clientX, y: e.clientY }; } }
  }
  span() { const [a, b] = [...this.downs.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  move(e) {
    const p = this.downs.get(e.pointerId); if (!p) { if (e.pointerType !== 'touch') this.hover(e); return; } const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (this.how === 'pinch' && this.downs.size === 2) { const n = this.span(), o = this.gap; this.stage.zoom(n.d / Math.max(20, o.d)); this.stage.turn((n.x - o.x) * 0.35, (n.y - o.y) * 0.28); this.gap = n; this.hooks.turn?.(); }
    else if (this.live) { this.live.goal = { x: e.clientX, y: e.clientY }; if (e.pointerType === 'pen' && e.pressure) this.live.press = 0.45 + e.pressure * 1.1; this.stage.wake(); }
    else if (this.how === 'drag') { const h = this.at({ x: e.clientX, y: e.clientY }); if (h) this.held = this.hooks.drag(this.held, h) ?? this.held; }
    else if (this.how === 'turn' || this.how === 'tap' && Math.hypot(e.clientX - this.tap.x, e.clientY - this.tap.y) > 9) { this.how = 'turn'; this.stage.turn(dx * 0.4, dy * 0.3); this.hooks.turn?.(); }
  }
  up(e) { if (!this.downs.delete(e.pointerId)) return; if (this.live && !this.downs.size) e.type === 'pointercancel' ? this.cancel() : this.finish(e.pointerType === 'touch'); else if (this.how === 'tap' && e.type === 'pointerup') this.hooks.place(this.tap.hit); else if (this.how === 'drag') this.hooks.drop?.(); if (!this.downs.size) this.how = null; }
  hover(e) { const t = this.hooks.tool(); if (t.mode !== 'pipe') { this.hide(); return; } const h = this.at({ x: e.clientX, y: e.clientY }); if (!h) return this.hide(); this.aim(h.t, h.p, h.th, t.width / 100, 0.35); this.stage.dirty = this.stage.shade = true; this.stage.wake(); }
  /** Points the nozzle at a place on the cake. */
  aim(t, p, th, w, gap = 0) { const o = this.cake.tiers[t].at(p, th, []), n = new Vector3(o[3], o[4], o[5]), lift = this.cake.fields[t].get(p, th) * 0.8, a = this.stage.rig.az * Math.PI / 180, lean = n.clone().multiplyScalar(1).add(new Vector3(Math.sin(a + 1.3) * 0.75, 0.55 + 1.5 * (1 - Math.abs(o[4])), Math.cos(a + 1.3) * 0.5)).normalize(), k = clamp(w * 2.3, 0.3, 1.05); this.tip.position.set(o[0], o[1], o[2]).addScaledVector(n, lift + w * 1.1 + gap); this.tip.quaternion.copy(new Quaternion().setFromUnitVectors(UP, lean)); this.tip.scale.setScalar(k); this.tip.visible = true; }

  start(t, h, e) { this.how = 'pipe'; const x = e.clientX, y = e.clientY; this.live = { tool: t, t0: performance.now(), hold: 0, first: h, pos: { x, y }, goal: { x, y }, press: e.pointerType === 'pen' && e.pressure ? 0.45 + e.pressure * 1.1 : 1, seed: 1 + Math.floor(Math.random() * 900), a: [], done: [], count: 0, speed: 0 }; this.stage.wake(); }
  /** Moves the cream towards the finger, a little behind it, and redraws the line. */
  step(dt, time) {
    const s = this.live; if (!s) return false; const { cake } = this, w0 = s.tool.width / 100; s.hold += dt; const k = 1 - Math.exp(-dt * 20), tx = s.pos.x + (s.goal.x - s.pos.x) * k, ty = s.pos.y + (s.goal.y - s.pos.y) * k, far = Math.hypot(tx - s.pos.x, ty - s.pos.y), n = Math.min(40, Math.max(1, Math.ceil(far / 3)));
    for (let i = 1; i <= n; i++) {
      const x = s.pos.x + (tx - s.pos.x) * i / n, y = s.pos.y + (ty - s.pos.y) * i / n, h = this.at({ x, y }); if (!h) { this.cut(); continue; } const last = s.last, d = last ? h.point.distanceTo(last.point) : 0; if (last && d > 0.9) this.cut();
      s.speed += ((far / Math.max(dt, 0.004)) / 900 - s.speed) * 0.08; const w = w0 * s.press * clamp(1.1 - s.speed * 0.28, 0.78, 1.12); s.head = h; s.w = w; s.last = h;
      if (!s.moved) { if (h.point.distanceTo(s.first.point) < Math.max(0.16, w0 * 0.55)) continue; s.moved = true; s.run = cake.begin(s.tool.nozzle, s.first.t, s.seed); this.lay(s.first, w); }
      if (!s.run) { s.run = cake.begin(s.tool.nozzle, h.t, s.seed + s.a.length); this.lay(h, w); continue; } if (h.t !== s.run.t) { this.cut(); continue; } const e = s.run.pts.at(-1); if (!e || Math.hypot(h.point.x - e.x, h.point.y - e.y, h.point.z - e.z) >= STEP) this.lay(h, w);
    }
    s.pos = { x: tx, y: ty }; if (s.a.length > 2400) this.cut();
    if (!s.moved) { const g = Math.min(1.3, 0.35 + 0.75 * (1 - Math.exp(-s.hold * 7)) + s.hold * 0.12), o = cake.tiers[s.first.t].at(s.first.p, s.first.th, []), d = new Dough(); s.size = w0 * s.press * g; press(d, s.tool.nozzle, { x: o[0], y: o[1], z: o[2], nx: o[3], ny: o[4], nz: o[5], w: s.size, lift: cake.fields[s.first.t].get(s.first.p, s.first.th) * 0.8 }, { seed: s.seed, dir: s.first.p < 1 ? s.first.th + (s.tool.nozzle === 'leaf' ? 0 : Math.PI / 2) : 0 }); this.show(d); this.aim(s.first.t, s.first.p, s.first.th, s.size, s.size * 1.1); }
    else if (s.run?.pts.length > 1) { const P = s.run.pts.map((p) => ({ ...p, w: p.w * (1 + 0.16 * Math.exp(-(time - (p.born ??= time)) * 7)) })), h = s.head, o = cake.tiers[h.t].at(h.p, h.th, []), e = P.at(-1); if (h.t === s.run.t && Math.hypot(o[0] - e.x, o[1] - e.y, o[2] - e.z) > 0.03) P.push({ x: o[0], y: o[1], z: o[2], nx: o[3], ny: o[4], nz: o[5], w: s.w, lift: e.lift }); const d = new Dough(); line(d, s.tool.nozzle, P, { seed: s.run.seed, open: true }); this.show(d); this.aim(h.t, h.p, h.th, s.w, s.w * 0.5); }
    this.stage.shade = true; return true;
  }
  lay(h, w) { const s = this.live; if (!this.cake.extend(s.run, h.p, h.th, w)) { this.cut(); return; } s.a.push(Math.round(h.p * Q), Math.round(h.th * Q), Math.round(w * 100)); s.tier ??= h.t; s.count++; }
  /** Ends this run of cream, for example at the edge of the cake, but lets the stroke carry on. */
  cut() { const s = this.live; s.last = null; if (!s.run) return; if (s.run.pts.length > 1) { this.cake.finish(s.run); if (s.mesh) s.done.push(s.mesh); s.mesh = null; (s.parts ??= []).push({ t: s.run.t, a: s.a }); } s.a = []; s.run = null; }
  show(d) { const s = this.live, m = new Mesh(d.geometry(), creamOf(s.tool.colour)); m.castShadow = m.receiveShadow = true; if (s.mesh) { this.stage.scene.remove(s.mesh); s.mesh.geometry.dispose(); } s.mesh = m; this.stage.scene.add(m); }
  wipe() { const s = this.live; for (const m of [...s.done, s.mesh]) if (m) { this.stage.scene.remove(m); m.geometry.dispose(); } this.live = null; this.cake.refield(); this.stage.shade = this.stage.dirty = true; this.stage.wake(); }
  cancel() { this.wipe(); this.hide(); }
  finish(hide = true) {
    const s = this.live, t = s.tool, base = { k: 'line', n: t.nozzle, c: t.colour, seed: s.seed }; let items = []; if (!s.moved) items = [{ ...base, t: s.first.t, a: [Math.round(s.first.p * Q), Math.round(s.first.th * Q), Math.max(6, Math.round((s.size ?? t.width / 100) * 100))] }]; else { this.cut(); items = (s.parts ?? []).filter((p) => p.a.length > 5).map((p, i) => ({ ...base, seed: s.seed + i, t: p.t, a: p.a })); }
    this.wipe(); if (hide) this.hide(); if (items.length) this.hooks.stroke(items);
  }
  /** Draws a ring round the topping that is picked up. */
  mark(item) { const c = item && this.cake.done.find((d) => d.item === item), r = c?.rest?.[0]; this.ring.visible = !!r; if (r) { const o = this.cake.tiers[r.t].at(item.p / Q, item.th / Q, []); this.ring.position.set(o[0], o[1], o[2]).addScaledVector(new Vector3(o[3], o[4], o[5]), 0.05); this.ring.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(o[3], o[4], o[5])); this.ring.scale.setScalar(r.r + 0.12); } this.stage.dirty = true; this.stage.wake(); }
}
