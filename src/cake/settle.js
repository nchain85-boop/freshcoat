// When the cake stops moving, its light is averaged from many directions, so shadows go soft and corners go dark the way they do beside a window.
import { WebGLRenderTarget, HalfFloatType, ShaderMaterial, Mesh, PlaneGeometry, Scene, OrthographicCamera, Vector3, CustomBlending, OneFactor, NoBlending, NoToneMapping, NeutralToneMapping } from 'three';
import { bounce } from './material.js';
import { smooth } from './surface.js';
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', UP = new Vector3(0, 1, 0);
export class Settle {
  constructor(stage) {
    this.st = stage; this.n = 0; this.ready = false; const o = { type: HalfFloatType }; this.live = new WebGLRenderTarget(4, 4, { ...o, samples: 4 }); this.one = new WebGLRenderTarget(4, 4, o); this.sum = new WebGLRenderTarget(4, 4, { ...o, depthBuffer: false });
    this.add = new ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: VS, fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 v; void main(){ gl_FragColor = min( texture2D( t, v ), vec4( 10.0 ) ) * k; }', depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor });
    this.out = new ShaderMaterial({ uniforms: { a: { value: this.live.texture }, b: { value: this.sum.texture }, k: { value: 0 }, m: { value: 0 } }, vertexShader: VS, fragmentShader: 'uniform sampler2D a, b; uniform float k, m; varying vec2 v; void main(){ vec4 c = mix( texture2D( a, v ) * 0.94, texture2D( b, v ) * k, m ); float q = clamp( mix( texture2D( a, v ).a, texture2D( b, v ).a * k, m ), 0.0, 1.0 ); gl_FragColor = vec4( c.rgb / max( q, 1e-4 ), 1.0 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor = vec4( gl_FragColor.rgb * q, q ); }', blending: NoBlending, depthTest: false, depthWrite: false });
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.add); this.quad.frustumCulled = false; this.flat = new Scene(); this.flat.add(this.quad); this.eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  pass(m, to) { const R = this.st.renderer; this.quad.material = m; R.setRenderTarget(to); R.render(this.flat, this.eye); }
  /** Prepares the drawing programs without holding the page up. */
  warm() { if (this.warming) return; this.warming = true; const s = this.st, R = s.renderer; s.fill.castShadow = true; R.setRenderTarget(this.one); const p = R.compileAsync(s.scene, s.camera); R.setRenderTarget(null); s.fill.castShadow = false; p.then(() => { this.ready = true; s.wake(); }, () => { this.off = true; }); }
  begin(snap) {
    const s = this.st, R = s.renderer, W = s.canvas.width, H = s.canvas.height; for (const t of [this.live, this.one, this.sum]) t.setSize(W, H); this.n = 0;
    const tone = R.toneMapping; R.toneMapping = NoToneMapping; if (!snap) { R.setRenderTarget(this.live); R.render(s.scene, s.camera); } R.setRenderTarget(this.sum); R.clear(); R.setRenderTarget(null); R.toneMapping = tone;
    const k = s.key, f = s.fill, a = s.rig.az * Math.PI / 180; this.M = new Vector3(0, s.mid, 0); this.K = k.position.clone().sub(this.M); const d = this.K.clone().normalize(); this.a1 = new Vector3().crossVectors(d, UP).normalize(); this.a2 = new Vector3().crossVectors(d, this.a1); this.spinBy = a;
    f.shadow.mapSize.copy(k.shadow.mapSize); const c = f.shadow.camera, q = k.shadow.camera; Object.assign(c, { left: q.left, right: q.right, top: q.top, bottom: q.bottom, near: 0.5, far: 70 }); c.updateProjectionMatrix(); f.shadow.bias = -0.0004; f.shadow.normalBias = 0.035; f.shadow.radius = 2;
  }
  /** Adds one more light position. N is how many there will be. */
  step(N) {
    const s = this.st, R = s.renderer, k = s.key, f = s.fill, i = this.n++, g = i * 2.399963, r = Math.sqrt(((i * 0.618034 + 0.5) % 1)) * 6.4, b = i * 3.88322 + this.spinBy, t = Math.sqrt((i * 0.754877 + 0.3) % 1) * 0.985, z = Math.sqrt(1 - t * t), W = s.canvas.width, H = s.canvas.height;
    const was = [k.intensity, f.intensity, s.scene.environmentIntensity, bounce.value, f.color.getHex(), R.toneMapping]; f.castShadow = true; f.color.set('#eef2ff'); k.intensity = 2.35; f.intensity = 2.15; s.scene.environmentIntensity = 0.24; bounce.value = 0.12; R.toneMapping = NoToneMapping;
    k.position.copy(this.M).add(this.K).addScaledVector(this.a1, Math.cos(g) * r).addScaledVector(this.a2, Math.sin(g) * r); f.position.copy(this.M).add(new Vector3(Math.cos(b) * t * 30, z * 30, Math.sin(b) * t * 30));
    s.camera.setViewOffset(W, H, ((i * 0.569840 + 0.5) % 1) - 0.5, ((i * 0.324718 + 0.5) % 1) - 0.5, W, H); R.shadowMap.needsUpdate = true; R.setRenderTarget(this.one); R.render(s.scene, s.camera); s.camera.clearViewOffset(); this.add.uniforms.t.value = this.one.texture; const auto = R.autoClear; R.autoClear = false; this.pass(this.add, this.sum); R.autoClear = auto;
    R.toneMapping = was[5]; f.castShadow = false; f.color.setHex(was[4]); k.position.copy(this.M).add(this.K); [k.intensity, f.intensity, s.scene.environmentIntensity, bounce.value] = was; s.shade = true;
  }
  show(m) { const R = this.st.renderer, e = R.toneMappingExposure, t = R.toneMapping; this.out.uniforms.k.value = 1 / this.n; this.out.uniforms.m.value = m; R.toneMapping = NeutralToneMapping; R.toneMappingExposure = 1.12; this.pass(this.out, null); R.toneMapping = t; R.toneMappingExposure = e; }
  /** One frame of settling. Says whether there is more to do. */
  go(N) { if (!this.n) this.begin(); this.step(N); this.show(smooth(0, 1, this.n / N)); return this.n < N; }
  /** The finished light all at once, for a saved picture. */
  all(N) { this.begin(true); for (let i = 0; i < N; i++) this.step(N); this.show(1); this.n = 0; }
}
