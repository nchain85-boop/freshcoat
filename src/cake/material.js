// How cream takes the light: soft edges to the shadows, a glow through thin parts, warm creases, a slight sheen and tiny bubbles.
import { MeshStandardMaterial, DataTexture, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, ShaderChunk, Color, UnsignedByteType, RGBAFormat } from 'three';
import { rand } from './surface.js';

const S = 256;
const wrapNoise = (n, seed) => { const r = rand(seed), g = Float32Array.from({ length: n * n }, r); return (x, y) => { const u = x * n, v = y * n, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), q = (k, l) => g[((l % n) + n) % n * n + ((k % n) + n) % n]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; }; };
/** A tile of surface detail: slopes in red and green, height in blue, pits in alpha. */
function tile(kind) {
  const h = new Float32Array(S * S), pit = new Float32Array(S * S), r = rand(kind === 'crumb' ? 5 : 9), f1 = wrapNoise(24, 3), f2 = wrapNoise(70, 4), f3 = wrapNoise(7, 5);
  const rows = kind === 'spread' ? [wrapNoise(4, 11), wrapNoise(64, 12), wrapNoise(28, 13)] : null, lane = Float32Array.from({ length: S }, r), lane2 = Float32Array.from({ length: S }, r);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S; h[y * S + x] = kind === 'spread' ? 0.5 * rows[0](u, v * 6) * lane[Math.floor(y / 5) % S] + 0.24 * rows[0](u, v) * lane2[y] + 0.16 * f2(u, v) : kind === 'crumb' ? 0.9 * f1(u, v) + 0.7 * f2(u, v) + 0.5 * f3(u, v) : 0.55 * f1(u, v) + 0.5 * f2(u, v) + 0.4 * f3(u, v); }
  const holes = kind === 'crumb' ? [520, 1.2, 8.5, 1.5] : kind === 'spread' ? [150, 0.8, 2.2, 0.75] : [230, 0.8, 2.6, 0.7];
  for (let i = 0; i < holes[0]; i++) { const cx = r() * S, cy = r() * S, q = holes[1] + (holes[2] - holes[1]) * r() ** 4, w = Math.ceil(q * 1.6), sq = 0.7 + r() * 0.6; for (let y = -w; y <= w; y++) for (let x = -w; x <= w; x++) { const d = Math.hypot(x * sq, y / sq) / q; if (d > 1.5) continue; const k = ((Math.round(cy) + y + S) % S) * S + (Math.round(cx) + x + S) % S; if (d < 1) { const c = (1 - d * d); h[k] -= c * holes[3] * Math.min(1.6, q * 0.5); pit[k] = Math.max(pit[k], c); } else h[k] += (1.5 - d) * 0.12; } }
  const data = new Uint8Array(S * S * 4), at = (x, y) => h[((y + S) % S) * S + (x + S) % S];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4; data[k] = 127.5 + 100 * Math.max(-1, Math.min(1, at(x + 1, y) - at(x - 1, y))); data[k + 1] = 127.5 + 100 * Math.max(-1, Math.min(1, at(x, y + 1) - at(x, y - 1))); data[k + 2] = Math.max(0, Math.min(255, 128 + h[y * S + x] * 60)); data[k + 3] = pit[y * S + x] * 255; }
  const t = new DataTexture(data, S, S, RGBAFormat, UnsignedByteType); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const tiles = {}; const tileOf = (k) => tiles[k] ??= tile(k);

/** Light coming back up off the cake; it goes down with the lamps. */
export const bounce = { value: 0.34 };

const LIGHTS = ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `
  float rawNL = dot( geometryNormal, directLight.direction );
  vec3 wrapW = gSoft * vec3( 0.62, 0.46, 0.34 );
  vec3 wrapped = max( vec3( 0.0 ), ( rawNL + wrapW ) / ( ( 1.0 + wrapW ) * ( 1.0 + wrapW ) ) );
  float sh = mix( 1.0, gShade, smoothstep( -0.22, 0.2, rawNL ) ) * mix( 0.55, 1.0, gShade ); sh = mix( sh, 1.0, gThin * 0.5 * gSoft );
  vec3 shTint = pow( vec3( sh ), mix( vec3( 1.0 ), vec3( 0.86, 0.96, 1.0 ), gSoft ) );
  vec3 through = gThin * gSoft * ( 0.34 + 0.5 * pow( saturate( dot( geometryViewDir, - directLight.direction ) * 0.6 + 0.5 ), 3.0 ) ) * saturate( 0.55 - rawNL ) * directLight.color * mix( 0.45, 1.0, gShade );
  vec3 irradiance = dotNL * directLight.color * gShade;
  vec3 softLight = wrapped * directLight.color * shTint + through;`)
  .replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', 'reflectedLight.directDiffuse += softLight * diffuseBRDF * ( 1.0 - F );');
const BEGIN = ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap/, 'gShade = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap').replace(/getDirectionalLightInfo\( directionalLight, directLight \);/, 'getDirectionalLightInfo( directionalLight, directLight ); gShade = 1.0;').replace(/getPointLightInfo\( pointLight, geometryPosition, directLight \);/, 'getPointLightInfo( pointLight, geometryPosition, directLight ); gShade = 1.0;');

/**
 * A soft, edible surface. kind: 'cream' (piped), 'spread' (the coat), 'crumb' (sponge).
 * wipe: a uniform { value } from 0 to 1 that spreads the coat round the cake.
 */
export function creamMaterial({ kind = 'cream', color = '#fff', rough = 0.46, soft = 1, grain = 1, sheen = 1.9, vertexColors = false, wipe = null, extra = '' } = {}) {
  const m = new MeshStandardMaterial({ color: new Color(color), roughness: rough, metalness: 0, vertexColors });
  const U = { tDet: { value: tileOf(kind) }, uSoft: { value: soft }, uGrain: { value: grain }, uSheen: { value: sheen }, uBounce: bounce, uWipe: wipe ?? { value: 1 } }; m.userData.u = U;
  m.customProgramCacheKey = () => 'cream' + kind + (wipe ? 'w' : '') + extra;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec2 aC; varying vec2 vC; varying vec2 vDet;\n' + (wipe ? 'uniform float uWipe; varying vec2 vWipe;\n' : '') + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vC = aC; vDet = uv;${wipe ? `
      float th = atan( position.x, position.z ) / 6.2831853; vWipe = vec2( fract( th + 0.12 ), position.y );
      float edge = uWipe * 1.12 - 0.06 + 0.018 * sin( position.y * 5.0 ) + 0.01 * sin( position.y * 13.0 + 1.0 ); float back = edge - vWipe.x;
      transformed += normal * 0.16 * smoothstep( 0.0, 0.006, back ) * ( 1.0 - smoothstep( 0.006, 0.04, back ) ) * step( uWipe, 0.999 );` : ''}`);
    s.fragmentShader = `uniform sampler2D tDet; uniform float uSoft, uGrain, uSheen, uBounce; varying vec2 vC; varying vec2 vDet; float gThin, gShade = 1.0, gSoft;\n${wipe ? 'uniform float uWipe; varying vec2 vWipe;\n' : ''}` + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${wipe ? 'if ( uWipe < 0.999 && vWipe.x > uWipe * 1.12 - 0.06 + 0.018 * sin( vWipe.y * 5.0 ) + 0.01 * sin( vWipe.y * 13.0 + 1.0 ) ) discard;' : ''}
        gThin = clamp( vC.y, 0.0, 1.0 ); gSoft = uSoft; vec4 det = texture2D( tDet, vDet );`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp( roughness + ( det.b - 0.5 ) * 0.25 + det.a * 0.2, 0.05, 1.0 );`)
      .replace('#include <normal_fragment_maps>', `
        if ( ! ( dot( normal, normal ) > 0.2 ) ) normal = normalize( vViewPosition );
        { vec2 g = ( det.xy * 2.0 - 1.0 ) * uGrain; vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); vec2 s0 = dFdx( vDet ), s1 = dFdy( vDet );
          vec3 q1p = cross( q1, normal ), q0p = cross( normal, q0 ); vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float d = max( dot( T, T ), dot( B, B ) ); float k = d == 0.0 ? 0.0 : inversesqrt( d );
          normal = normalize( normal - ( T * g.x + B * g.y ) * k ); if ( ! ( dot( normal, normal ) > 0.2 ) ) normal = normalize( vViewPosition ); }`)
      .replace('#include <lights_physical_pars_fragment>', LIGHTS).replace('#include <lights_fragment_begin>', BEGIN)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float vis = clamp( 1.0 - clamp( vC.x, 0.0, 1.0 ) * 0.62 - det.a * 0.22, 0.3, 1.0 ); vec3 mb = computeMultiBounceOcclusion( vis, material.diffuseColor * 0.94 ); vec3 hue = material.diffuseColor / max( max3( material.diffuseColor ), 0.001 ); mb *= mix( vec3( 1.0 ), hue * hue * vec3( 1.0, 0.955, 0.88 ), ( 1.0 - vis * gShade ) * 0.6 * gSoft );
          { float up = inverseTransformDirection( normal, viewMatrix ).y; reflectedLight.indirectDiffuse += uBounce * saturate( 0.35 - up * 0.65 ) * ( 0.35 + 0.65 * vis ) * material.diffuseColor * vec3( 1.0, 0.9, 0.74 ); } reflectedLight.indirectDiffuse *= mb; reflectedLight.directDiffuse *= mix( vec3( 1.0 ), mb, 0.55 ); reflectedLight.indirectSpecular *= vis * vis * uSheen; reflectedLight.directSpecular *= vis * uSheen; ${extra} }`);
  };
  return m;
}
