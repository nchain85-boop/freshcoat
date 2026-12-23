// The room the cake stands in: light, camera, turning, and drawing only when something has changed.
import { WebGLRenderer, Scene, PerspectiveCamera, DirectionalLight, PointLight, PMREMGenerator, Mesh, MeshBasicMaterial, BoxGeometry, PlaneGeometry, SphereGeometry, BackSide, Color, NeutralToneMapping, PCFShadowMap, Vector3, ShadowMaterial, CircleGeometry, ShaderMaterial, Raycaster, Vector2, HemisphereLight } from 'three';
import { clamp } from './surface.js';
import { detail } from './cream.js';
import { bounce } from './material.js';
import { Settle } from './settle.js';

export const canDraw = () => { if (/[?&]no3d/.test(location.search)) return false; try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SMALL = () => Math.min(screen.width, screen.height) < 700 || (navigator.hardwareConcurrency ?? 8) < 5;

/** A plain photographer's room: a big window on the left, a white card on the right. */
function room(pm) {
  const s = new Scene(), add = (g, c, k, p, look) => { const m = new Mesh(g, new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: BackSide })); m.position.set(...p); if (look) { m.material.side = 2; m.lookAt(0, 0, 0); } s.add(m); };
  add(new BoxGeometry(40, 30, 40), '#f3efe8', 0.62, [0, 5, 0]); add(new PlaneGeometry(16, 13), '#fffaf0', 10, [-15, 10, 8], 1); add(new PlaneGeometry(9, 14), '#f8f6ff', 1.7, [17, 6, 3], 1); add(new PlaneGeometry(24, 5), '#ffffff', 2.6, [0, 14, -12], 1); add(new PlaneGeometry(40, 40), '#e2ddd0', 0.42, [0, -8, 0], 1); add(new PlaneGeometry(7, 14), '#40302a', 0.3, [10, 4, -17], 1);
  const t = pm.fromScene(s, 0.02).texture; s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}

export class Stage {
  constructor(canvas, { ratio = null, fov = 26, still = false } = {}) {
    this.small = SMALL(); if (this.small) { detail.m = 24; detail.k = 0.75; }
    this.canvas = canvas; const r = this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: still }); r.setClearColor(0, 0); r.toneMapping = NeutralToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.max = ratio ?? Math.min(devicePixelRatio || 1, this.small ? 2 : 2); this.ratio = this.max; this.fixed = ratio != null;
    this.scene = new Scene(); this.camera = new PerspectiveCamera(fov, 1, 1, 200); const pm = new PMREMGenerator(r); this.scene.environment = room(pm); pm.dispose();
    this.rig = { az: 0, pol: 64, dist: 26, y: 2.6, zoom: 1 }; this.goal = { ...this.rig }; this.spin = 0; this.sway = 0; this.dark = 0; this.darkGoal = 0;
    const k = this.key = new DirectionalLight('#fff4e7', 2.9); k.castShadow = true; k.shadow.mapSize.setScalar(this.small ? 1024 : 2048); k.shadow.radius = this.small ? 2.4 : 4; k.shadow.bias = -0.0006; k.shadow.normalBias = 0.035; this.scene.add(k, k.target);
    this.fill = new DirectionalLight('#dfe9ff', 0.28); this.scene.add(this.fill, this.fill.target);
    this.flame = new PointLight('#ffb45e', 0, 26, 1.6); this.scene.add(this.flame);
    this.reach(7, 5); this.dirty = true; this.shade = true; this.tick = []; this.quiet = 0; this.soft = r.extensions.has('EXT_color_buffer_float') ? new Settle(this) : null; this.samples = this.small ? 20 : 48; this.tick = []; this.times = []; this.last = 0; this.seen = true;
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement ?? canvas); this.resize();
    new IntersectionObserver((e) => { this.seen = e.at(-1).isIntersecting; if (this.seen) this.wake(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.wake(); });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.onlost?.(); }); this.wake();
  }
  /** Fits the shadow to a cake this wide and tall. */
  reach(r, h) { const c = this.key.shadow.camera, R = Math.hypot(r + 0.6, h / 2 + 0.8); c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 60; c.updateProjectionMatrix(); this.mid = h / 2; this.shade = this.dirty = true; }
  resize() { const e = this.canvas.parentElement ?? this.canvas, w = Math.max(1, e.clientWidth), h = Math.max(1, e.clientHeight); if (w === this.w && h === this.h && this.ratio === this.drawn) return; this.w = w; this.h = h; this.drawn = this.ratio; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.onresize?.(w, h); this.dirty = true; if (this.on) this.draw(); this.wake(); }
  place() {
    const g = this.rig, a = g.az * Math.PI / 180, p = g.pol * Math.PI / 180, d = g.dist / g.zoom, c = this.camera; c.position.set(Math.sin(a) * Math.sin(p) * d, g.y + Math.cos(p) * d, Math.cos(a) * Math.sin(p) * d); c.lookAt(0, g.y, 0);
    const at = (l, az, up, far) => { const q = a + az; l.position.set(Math.sin(q) * far, this.mid + up, Math.cos(q) * far); l.target.position.set(0, this.mid, 0); l.target.updateMatrixWorld(); }; at(this.key, -0.92, 19, 21); at(this.fill, 1.2, 6, 20);
    this.scene.environmentRotation.set(0, a, 0);
    const D = this.dark; bounce.value = 0.34 * (1 - D * 0.94); this.key.intensity = 2.9 * (1 - D * 0.985); this.fill.intensity = 0.28 * (1 - D * 0.9); this.scene.environmentIntensity = 0.58 * (1 - D * 0.93);
  }
  wake() { if (!this.raf) this.raf = requestAnimationFrame((t) => this.loop(t)); }
  look(o, now = false) { Object.assign(this.goal, o); if (now || calm()) Object.assign(this.rig, this.goal); this.dirty = true; this.wake(); }
  loop(t) {
    this.raf = 0; if (!this.seen || document.hidden) { this.last = 0; return; } const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 0.016, real = this.last ? t - this.last : 0; this.last = t; let busy = false;
    if (this.spin && !calm()) { this.goal.az += this.spin * dt; busy = true; }
    for (const k in this.goal) { const d = this.goal[k] - this.rig[k]; if (Math.abs(d) > (k === 'zoom' ? 5e-4 : 5e-3)) { this.rig[k] += d * (1 - Math.exp(-dt * 9)); busy = true; if (k === 'az') this.shade = true; } else if (d) { this.rig[k] = this.goal[k]; busy = true; } }
    const dd = this.darkGoal - this.dark; if (Math.abs(dd) > 0.003) { this.dark += calm() ? dd : dd * (1 - Math.exp(-dt * 2.6)); busy = true; } else this.dark = this.darkGoal;
    for (const f of this.tick) if (f(dt, t / 1000)) busy = true;
    if (busy || this.dirty) { this.draw(); if (busy) this.pace(real); this.wake(); } else this.rest(real);
  }
  /** Nothing has moved for a moment, so the light can soften. */
  rest(ms) { const s = this.soft; if (!s || s.off || this.dark > 0 || this.hard) { this.last = 0; return; } if (!s.ready) { s.warm(); this.last = 0; return; } this.quiet += ms; if (this.quiet < 160) return this.wake(); if (this.done) { this.last = 0; return; } if (s.go(this.samples)) this.wake(); else { this.done = true; this.last = 0; } }
  /** Lowers the sharpness if frames are slow, so drawing stays smooth. */
  pace(ms) { if (this.fixed || !ms || ms > 200) return; this.times.push(ms); if (this.times.length < 40) return; const m = [...this.times].sort((a, b) => a - b)[20]; this.times = []; this.ms = m; if (m > 26 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.25); this.resize(); } }
  draw() { this.quiet = 0; this.done = false; if (this.soft) this.soft.n = 0; this.dirty = false; this.on = true; this.place(); if (this.shade) { this.renderer.shadowMap.needsUpdate = true; this.shade = false; } this.renderer.render(this.scene, this.camera); }
  /** Moves the camera back far enough for a cake of radius R and height H to fit. */
  frame(R, H, pol = this.goal.pol, extra = 0) { this.framed = [R, H, pol, extra]; const v = this.camera.fov * Math.PI / 360, p = pol * Math.PI / 180, hw = R + 1.35, hh = (H + 0.55 + extra) / 2 * Math.sin(p) + (R + 1.05) * Math.cos(p) + 0.25, d = Math.max(hw / (Math.tan(v) * this.camera.aspect), hh / Math.tan(v)) + R * 0.55; this.look({ dist: d, y: (H - 0.55 + extra) / 2 }); }
  /** A picture of the cake from any side, as an image address. */
  snap({ az = 0, pol = 66, w = 600, h = 600, extra = 0.6, type = 'image/webp', q = 0.86, paint = null } = {}) { const was = { ...this.rig }, goal = { ...this.goal }, R = this.renderer, dark = this.dark, f = this.framed; this.dark = 0; R.setPixelRatio(1); R.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.frame(f[0], f[1], pol, extra); Object.assign(this.rig, this.goal, { az, pol, zoom: 1 }); this.shade = true; this.draw(); if (this.soft && !this.soft.off) this.soft.all(this.small ? 14 : 32); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (paint) { x.fillStyle = paint; x.fillRect(0, 0, w, h); } x.drawImage(this.canvas, 0, 0); this.snapped = c; const s = c.toDataURL(type, q); Object.assign(this.rig, was); this.goal = goal; this.framed = f; this.dark = dark; this.w = 0; this.shade = true; this.resize(); return s; }
  /** What is under a point on the screen. */
  ray(x, y) { const b = this.canvas.getBoundingClientRect(), r = this.caster ??= new Raycaster(); r.setFromCamera(new Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), this.camera); return r; }
  turn(dx, dy) { this.goal.az -= dx; this.goal.pol = clamp(this.goal.pol - dy, 4, 88); this.dirty = true; this.wake(); }
  zoom(k) { this.goal.zoom = clamp(this.goal.zoom * k, 0.75, 3.2); this.dirty = true; this.wake(); }
}

/** A soft shadow for the cake to stand on when the page itself is the table. */
export function ground(r) { const g = new Mesh(new CircleGeometry(r * 1.75, 64), new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { r: { value: r } }, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'varying vec2 q; uniform float r; void main(){ float d = length( q ) / r; float a = 1.0 - smoothstep( 0.3, 1.5, d ); a = a * a * 0.42; gl_FragColor = vec4( 0.10, 0.09, 0.03, a ); }' })); g.rotation.x = -Math.PI / 2; g.renderOrder = -1; return g; }
