// The garden's own way of colouring: every plant, stone and wall goes through
// the same few lines of light, haze and wind. Colours are kept in display
// space from start to finish, so artwork appears exactly as it was exported.
import * as THREE from 'three'
import { BOUNDS } from './layout'

export const G = {
  uTime: { value: 0 }, uWind: { value: 0.8 }, uSun: { value: new THREE.Vector3(0, 1, 0) },
  uSunCol: { value: new THREE.Vector3() }, uSky: { value: new THREE.Vector3() }, uEarth: { value: new THREE.Vector3() },
  uFog: { value: new THREE.Vector3() }, uHorizon: { value: new THREE.Vector3() }, uMiddle: { value: new THREE.Vector3() },
  uZenith: { value: new THREE.Vector3() }, uHills: { value: new THREE.Vector3() },
  uRoot: { value: new THREE.Vector3() }, uTip: { value: new THREE.Vector3() },
  uHaze: { value: 0.015 }, uNight: { value: 0 },
  uLamp: { value: new THREE.Vector4(0, 2, 0, 10) }, uLampCol: { value: new THREE.Vector3() },
  uTouch: { value: new THREE.Vector4(0, -50, 0, 0) },
  uMap: { value: null }, uGround: { value: null }, uNoise: { value: null },
}

export const common = /* glsl */ `
  uniform float uTime, uWind, uHaze, uNight;
  uniform vec3 uSun, uSunCol, uSky, uEarth, uFog, uHorizon, uMiddle, uZenith, uHills, uRoot, uTip, uLampCol;
  uniform vec4 uLamp, uTouch;
  uniform sampler2D uMap, uGround, uNoise;
  vec2 planUv(vec2 p) { return vec2((p.x + ${BOUNDS.x.toFixed(1)}) / ${(BOUNDS.x * 2).toFixed(1)}, (${BOUNDS.near.toFixed(1)} - p.y) / ${(BOUNDS.near - BOUNDS.far).toFixed(1)}); }
  float groundAt(vec2 p) { return texture2D(uGround, planUv(p)).r; }
  // gusts travel across the garden; everything nearby bends together
  vec3 windAt(vec2 p) {
    float gust = texture2D(uNoise, p * 0.011 - uTime * vec2(0.035, 0.022)).r;
    float ripple = sin(uTime * 1.9 + p.x * 0.55 + p.y * 0.4) * 0.5 + sin(uTime * 3.1 + p.x * 1.3 - p.y) * 0.25;
    float f = uWind * (gust * 1.25 - 0.22 + ripple * 0.18);
    return vec3(f * 0.82, 0.0, f * 0.57);
  }
  vec3 haze(vec3 col, vec3 world) {
    vec3 v = world - cameraPosition; float d = length(v);
    float f = 1.0 - exp(-pow(d * uHaze, 1.6));
    float glow = pow(max(dot(v / d, uSun), 0.0), 5.0);
    return mix(col, mix(uFog, uHorizon, glow * 0.8), f);
  }
  vec3 lampLight(vec3 world, vec3 n) {
    vec3 l = uLamp.xyz - world; float d = length(l);
    float f = max(0.0, 1.0 - d / uLamp.w);
    return uLampCol * f * f * (0.45 + 0.55 * max(dot(n, l / d), 0.0));
  }
`

const vertex = /* glsl */ `
  ${common}
  attribute float aSway;
  varying vec3 vCol, vNor, vPos; varying vec2 vUv2; varying float vShade;
  void main() {
    vec4 p = vec4(position, 1.0); vec3 n = normal; float size = 1.0;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3(instanceMatrix) * n; size = length(instanceMatrix[1].xyz);
    #endif
    vec4 w = modelMatrix * p; n = normalize(mat3(modelMatrix) * n);
    #ifdef SWAY
      float a = aSway * size;
      vec3 wind = windAt(w.xz);
      w.xyz += wind * a; w.y -= dot(wind, wind) * a * 0.18;
      w.y += sin(uTime * (3.0 + aSway) + dot(w.xyz, vec3(3.1, 4.7, 2.3))) * 0.018 * min(a, 1.5) * uWind;
      #ifdef TOUCH
        vec2 away = w.xz - uTouch.xz; float k = uTouch.w * max(0.0, 1.0 - length(away) / 1.7);
        w.xz += normalize(away + 0.001) * k * a * 0.75; w.y -= k * a * 0.2;
      #endif
    #endif
    vCol = vec3(1.0);
    #ifdef USE_COLOR
      vCol = color;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vCol *= instanceColor;
    #endif
    vShade = 1.0;
    #ifdef GROUNDED
      vShade = 0.35 + 0.65 * texture2D(uMap, planUv(w.xz)).a;
    #endif
    vNor = n; vPos = w.xyz; vUv2 = uv;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const fragment = /* glsl */ `
  ${common}
  varying vec3 vCol, vNor, vPos; varying vec2 vUv2; varying float vShade;
  uniform sampler2D uTex; uniform float uGlow, uGloss, uAlpha;
  void main() {
    vec3 n = normalize(vNor);
    #ifdef DOUBLE_SIDED
      n *= gl_FrontFacing ? 1.0 : -1.0;
    #endif
    vec3 base = vCol;
    #ifdef TEXTURED
      base *= texture2D(uTex, vUv2).rgb;
    #endif
    float lit = smoothstep(-0.3, 0.95, dot(n, uSun)) * vShade;
    vec3 light = mix(uEarth, uSky, n.y * 0.5 + 0.5) * (0.55 + 0.45 * vShade) + uSunCol * lit * 0.72 + lampLight(vPos, n);
    vec3 col = base * light;
    vec3 v = normalize(vPos - cameraPosition);
    #ifdef LEAF
      col += base * uSunCol * pow(max(dot(v, uSun), 0.0), 3.0) * 0.75 * vShade; // sun through the leaf
    #endif
    col += uSunCol * uGloss * pow(max(dot(reflect(v, n), uSun), 0.0), 30.0);
    col += base * uGlow;
    gl_FragColor = vec4(haze(col, vPos), uAlpha);
  }
`
export function paint({ sway, touch, leaf, double, grounded, map, glow = 0, gloss = 0, alpha = 1, colors = true } = {}) {
  const defines = {}
  if (sway) defines.SWAY = ''
  if (touch) defines.TOUCH = ''
  if (leaf) defines.LEAF = ''
  if (grounded) defines.GROUNDED = ''
  if (map) defines.TEXTURED = ''
  return new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, defines, vertexColors: colors,
    side: double ? THREE.DoubleSide : THREE.FrontSide, transparent: alpha < 1, depthWrite: alpha === 1,
    uniforms: { ...G, uTex: { value: map || null }, uGlow: { value: glow }, uGloss: { value: gloss }, uAlpha: { value: alpha } },
  })
}

// ---- geometry builder ---------------------------------------------------
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
export const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const V = (x, y, z) => new THREE.Vector3(x, y, z)

export class Geo {
  p = []; n = []; c = []; s = []; u = []; i = []
  get count() { return this.p.length / 3 }
  vert(p, n, c, s = 0, u = [0, 0]) {
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(...c); this.s.push(s); this.u.push(...u)
    return this.count - 1
  }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d) }
  // merge a three.js geometry; colour is [r,g,b] or a function of the point
  add(geometry, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], color = [1, 1, 1], sway = 0 } = {}) {
    const m = new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), V(...size))
    const nm = new THREE.Matrix3().getNormalMatrix(m), base = this.count
    const P = geometry.attributes.position, N = geometry.attributes.normal, U = geometry.attributes.uv
    for (let k = 0; k < P.count; k++) {
      const p = V(0, 0, 0).fromBufferAttribute(P, k).applyMatrix4(m)
      const n = V(0, 0, 0).fromBufferAttribute(N, k).applyMatrix3(nm).normalize()
      this.vert(p, n, typeof color === 'function' ? color(p) : color, typeof sway === 'function' ? sway(p) : sway, U ? [U.getX(k), U.getY(k)] : [0, 0])
    }
    if (geometry.index) for (const k of geometry.index.array) this.i.push(base + k)
    else for (let k = 0; k < P.count; k++) this.i.push(base + k)
    geometry.dispose()
    return this
  }
  box(w, h, d, at, color, turn, sway) { return this.add(new THREE.BoxGeometry(w, h, d), { at, color, turn, sway }) }
  // a stem or branch through a list of points
  tube(points, radii, sides, color, sway = () => 0) {
    const rings = points.map((p, k) => {
      const dir = points[Math.min(k + 1, points.length - 1)].clone().sub(points[Math.max(k - 1, 0)]).normalize()
      const a = Math.abs(dir.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0)
      const x = a.cross(dir).normalize(), y = dir.clone().cross(x)
      return Array.from({ length: sides }, (_, q) => {
        const t = (q / sides) * Math.PI * 2
        const n = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t))
        return this.vert(p.clone().addScaledVector(n, radii[k]), n, typeof color === 'function' ? color(p, k) : color, sway(p))
      })
    })
    for (let k = 0; k < rings.length - 1; k++) for (let q = 0; q < sides; q++) {
      const r = (q + 1) % sides
      this.quad(rings[k][q], rings[k][r], rings[k + 1][r], rings[k + 1][q])
    }
    return this
  }
  // a folded leaf; `n` lets a whole canopy share one soft, rounded normal
  leaf(at, dir, side, length, width, color, sway, n) {
    const mid = at.clone().addScaledVector(dir, length * 0.45), tip = at.clone().addScaledVector(dir, length)
    const up = n || side.clone().cross(dir).normalize()
    const a = this.vert(at, up, color, sway), t = this.vert(tip, up, color, sway)
    const l = this.vert(mid.clone().addScaledVector(side, width / 2), up, color, sway)
    const r = this.vert(mid.addScaledVector(side, -width / 2), up, color, sway)
    this.quad(a, l, t, r)
    return this
  }
  // a cupped petal that starts at `at` and opens outwards
  petal(at, angle, { from, to, length, width, cup = 0.2, inner, outer, sway = 0, rows = 3, point = 0.7, start = 0.02 }) {
    const out = V(Math.cos(angle), 0, Math.sin(angle)), side = V(-out.z, 0, out.x)
    let r = start, y = 0, last
    for (let k = 0; k <= rows; k++) {
      const t = k / rows, tilt = from + (to - from) * t
      const w = width * Math.pow(Math.sin(Math.PI * Math.min(0.98, 0.12 + t * 0.88)), point) * (k === rows ? 0.35 : 1)
      const c = at.clone().addScaledVector(out, r); c.y += y
      const n = V(0, Math.cos(tilt), 0).addScaledVector(out, -Math.sin(tilt))
      const col = blend(inner, outer, t)
      const m = this.vert(c.clone().addScaledVector(n, -cup * w), n, blend(col, inner, 0.25), sway)
      const L = this.vert(c.clone().addScaledVector(side, w / 2), n.clone().addScaledVector(side, -cup * 1.6).normalize(), col, sway)
      const R = this.vert(c.clone().addScaledVector(side, -w / 2), n.clone().addScaledVector(side, cup * 1.6).normalize(), col, sway)
      if (last) { this.quad(last[1], last[0], m, L); this.quad(last[0], last[2], R, m) }
      last = [m, L, R]
      r += (Math.cos(tilt) * length) / rows; y += (Math.sin(tilt) * length) / rows
    }
    return this
  }
  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3))
    g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.s, 1))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2))
    g.setIndex(this.i)
    return g
  }
}
