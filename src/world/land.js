// Ground, grass, water, sky and the hills on the horizon.
import * as THREE from 'three'
import { G, common } from './paint'
import { BOUNDS, WATER_Y, height } from './layout'
import { seeded } from '../lib/random'
import { quality } from '../lib/quality'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'

const shader = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...G, ...(o.uniforms || {}) } })

export function makeGround() {
  const group = new THREE.Group()
  const material = shader({
    vertexShader: /* glsl */ `
      varying vec3 vPos, vNor;
      void main() { vPos = position; vNor = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${common}
      varying vec3 vPos, vNor;
      void main() {
        vec4 m = texture2D(uMap, planUv(vPos.xz));
        vec4 n = texture2D(uNoise, vPos.xz * 0.045), f = texture2D(uNoise, vPos.xz * 0.6);
        vec3 turf = mix(uRoot, uTip, 0.22 + n.r * 0.35 + f.g * 0.15);
        // the walk: pale stones set in sand
        vec2 q = vPos.xz * vec2(1.15, 1.15); q.x += step(0.5, fract(q.y * 0.5)) * 0.5;
        vec2 e = abs(fract(q) - 0.5); float joint = smoothstep(0.5, 0.43, max(e.x, e.y) + (f.r - 0.5) * 0.09);
        float id = texture2D(uNoise, floor(q) * 0.137).b;
        vec3 stone = mix(vec3(0.62, 0.50, 0.43), mix(vec3(0.86, 0.77, 0.66), vec3(0.80, 0.66, 0.62), id), joint) * (0.86 + f.b * 0.24);
        vec3 base = mix(turf, stone, smoothstep(0.35, 0.65, m.b + (f.g - 0.5) * 0.3));
        base = mix(base, vec3(0.20, 0.30, 0.28), smoothstep(-0.12, -0.5, vPos.y));
        vec3 nor = normalize(vNor);
        // moving light under the leaves
        float dapple = smoothstep(0.42, 0.62, texture2D(uNoise, vPos.xz * 0.11 + vec2(sin(uTime * 0.35), cos(uTime * 0.27)) * 0.012).g);
        float shade = mix(m.a, min(1.0, m.a + 0.55), dapple * (1.0 - m.a));
        vec3 light = mix(uEarth, uSky, nor.y * 0.5 + 0.5) * (0.5 + 0.5 * shade) + uSunCol * shade * (0.35 + 0.45 * max(dot(nor, uSun), 0.0)) + lampLight(vPos, nor);
        gl_FragColor = vec4(haze(base * light, vPos), 1.0);
      }`,
  })
  const xs = 64, step = 4, x0 = -BOUNDS.x
  for (let start = BOUNDS.near; start > BOUNDS.far; start -= 45) {
    const rows = 45, P = [], I = []
    // finer columns near the middle, where the visitor walks
    const col = (i) => { const t = (i / xs) * 2 - 1; return Math.sign(t) * (Math.abs(t) * 0.45 + Math.abs(t) ** 2.4 * 0.55) * (BOUNDS.x - 1) }
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= xs; i++) { const x = col(i), z = start - j; P.push(x, height(x, z), z) }
    for (let j = 0; j < rows; j++) for (let i = 0; i < xs; i++) { const a = j * (xs + 1) + i, b = a + xs + 1; I.push(a, a + 1, b, b, a + 1, b + 1) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals()
    const mesh = new THREE.Mesh(g, material); mesh.matrixAutoUpdate = false; mesh.renderOrder = 2; mesh.name = 'ground'
    group.add(mesh)
  }
  return group
}

export function makeGrass() {
  // one tuft: four bent blades
  const P = [], A = [], I = [], rnd = seeded(5)
  for (let b = 0; b < 4; b++) {
    const a = rnd() * 6.28, ox = rnd.range(-0.13, 0.13), oz = rnd.range(-0.13, 0.13), lean = rnd.range(0.06, 0.3), h = rnd.range(0.65, 1.1), w = 0.032
    const dx = Math.cos(a), dz = Math.sin(a), base = P.length / 3
    ;[[0, 1], [0.55, 0.78], [1, 0]].forEach(([t, wide]) => {
      const x = ox + dx * lean * t * t, z = oz + dz * lean * t * t
      if (t < 1) { P.push(x - dz * w * wide, t * h, z + dx * w * wide, x + dz * w * wide, t * h, z - dx * w * wide); A.push(t, t) }
      else { P.push(x, t * h, z); A.push(t) }
    })
    I.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4)
  }
  const g = new THREE.InstancedBufferGeometry(), n = quality.grass, T = quality.grassSize
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aUp', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I)
  const off = new Float32Array(n * 4)
  for (let k = 0; k < n; k++) { off[k * 4] = rnd() * T; off[k * 4 + 1] = rnd() * T; off[k * 4 + 2] = rnd(); off[k * 4 + 3] = rnd() }
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = n
  const uAt = { value: new THREE.Vector2() }
  const mesh = new THREE.Mesh(g, shader({
    side: THREE.DoubleSide, uniforms: { uAt },
    vertexShader: /* glsl */ `
      ${common}
      uniform vec2 uAt; attribute float aUp; attribute vec4 aSeed; varying vec3 vCol, vPos;
      const float T = ${T.toFixed(1)};
      void main() {
        // the same patch of grass is laid out again and again around the visitor
        vec2 p = uAt + mod(aSeed.xy - uAt + T * 0.5, T) - T * 0.5;
        vec4 m = texture2D(uMap, planUv(p));
        float far = length(p - uAt) / (T * 0.5);
        float grow = step(aSeed.z * 0.9 + 0.06, m.r) * (1.0 - smoothstep(0.75, 1.0, far));
        vec4 n = texture2D(uNoise, p * 0.045);
        float h = (0.26 + aSeed.w * 0.26 + n.b * 0.28) * grow;
        float a = aSeed.z * 40.0, c = cos(a), s = sin(a);
        vec3 q = position; q.xz = mat2(c, -s, s, c) * q.xz * (0.9 + 0.5 * aSeed.w);
        vec3 w = vec3(p.x + q.x * grow, groundAt(p) + q.y * h, p.y + q.z * grow);
        vec3 wind = windAt(p); float bend = aUp * aUp * h;
        w.xz += wind.xz * bend * 1.15; w.y -= dot(wind, wind) * bend * 0.3;
        vec2 away = p - uTouch.xz; float k = uTouch.w * max(0.0, 1.0 - length(away) / 1.8);
        w.xz += normalize(away + 0.001) * k * bend * 1.6; w.y -= k * bend * 0.7;
        float shade = 0.4 + 0.6 * m.a;
        vec3 tip = mix(uTip, uTip * vec3(0.72, 0.95, 0.95), n.r) * (0.88 + aSeed.w * 0.24);
        vec3 col = mix(uRoot, tip, aUp * 0.85 + 0.1);
        vec3 v = normalize(w - cameraPosition);
        float through = pow(max(dot(v, uSun), 0.0), 4.0) * aUp;
        float sheen = clamp(wind.x * 0.5, 0.0, 0.4) * aUp;
        col = col * (mix(uEarth, uSky, 0.4 + 0.5 * aUp) * (0.6 + 0.4 * shade) + uSunCol * shade * (0.35 + 0.4 * aUp + sheen)) + tip * uSunCol * through * 0.55 * shade;
        col += tip * lampLight(w, vec3(0.0, 1.0, 0.0));
        vCol = col; vPos = w;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${common}
      varying vec3 vCol, vPos;
      void main() { gl_FragColor = vec4(haze(vCol, vPos), 1.0); }`,
  }))
  mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = 'grass'
  mesh.update = (camera, dir) => uAt.value.set(camera.position.x + dir.x * T * 0.36, camera.position.z + dir.z * T * 0.36)
  return mesh
}

const waterVertex = /* glsl */ `
  uniform mat4 textureMatrix; varying vec3 vPos; varying vec4 vMirror;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0); vPos = w.xyz; vMirror = textureMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`
const waterFragment = /* glsl */ `
  ${common}
  uniform sampler2D tDiffuse; uniform float uMirror, uCalm; varying vec3 vPos; varying vec4 vMirror;
  void main() {
    vec2 p = vPos.xz; float t = uTime;
    vec2 a = texture2D(uNoise, p * vec2(0.16, 0.09) + vec2(0.0, t * 0.035)).rg - 0.5;
    vec2 b = texture2D(uNoise, p * vec2(0.42, 0.33) - vec2(t * 0.03, -t * 0.05)).gb - 0.5;
    vec2 r = (a + b * 0.7) * uCalm;
    // rings where the pointer meets the water
    vec2 q = p - uTouch.xz; float d = length(q);
    r += normalize(q + 0.001) * sin(d * 9.0 - t * 7.0) * exp(-d * 1.1) * 0.35 * uTouch.w;
    vec3 n = normalize(vec3(r.x * 0.9, 1.0, r.y * 0.9));
    vec3 v = normalize(vPos - cameraPosition), up = reflect(v, n);
    float h = clamp(up.y, 0.0, 1.0);
    vec3 sky = mix(uHorizon, uMiddle, smoothstep(0.0, 0.28, h)); sky = mix(sky, uZenith, smoothstep(0.2, 0.8, h));
    vec3 seen = mix(sky, uHills * 0.75, (1.0 - uMirror) * smoothstep(0.16, 0.05, h) * 0.6);
    if (uMirror > 0.0) {
      vec4 mv = vMirror; mv.xy += r * mv.w * 0.075;
      seen = mix(seen, texture2DProj(tDiffuse, mv).rgb, uMirror);
    }
    float fresnel = 0.24 + 0.76 * pow(1.0 - max(dot(-v, n), 0.0), 3.0);
    vec3 deep = mix(vec3(0.03, 0.22, 0.27), uZenith * 0.45, 0.35) * (0.5 + uSky * 0.7);
    vec3 col = mix(deep, seen, fresnel);
    float spark = pow(max(dot(up, uSun), 0.0), 220.0) + pow(max(dot(up, uSun), 0.0), 24.0) * 0.12;
    col += uSunCol * spark * 1.6;
    col += lampLight(vPos, n) * 0.35;
    gl_FragColor = vec4(haze(col, vPos), 0.80 + 0.2 * fresnel);
  }`
export function makeWater() {
  const g = new THREE.PlaneGeometry(BOUNDS.x * 2, BOUNDS.near - BOUNDS.far)
  const own = { uMirror: { value: 0 }, uCalm: { value: 1 } }
  let mesh
  if (quality.mirror) {
    mesh = new Reflector(g, { textureWidth: quality.mirror * 1.6, textureHeight: quality.mirror, multisample: 0, clipBias: 0.02,
      shader: { name: 'water', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, ...own }, vertexShader: waterVertex, fragmentShader: waterFragment } })
    Object.assign(mesh.material.uniforms, G)
    mesh.material.transparent = true
    const render = mesh.onBeforeRender
    mesh.onBeforeRender = (...args) => { if (mesh.material.uniforms.uMirror.value > 0) { mesh.hidden(true); render.apply(mesh, args); mesh.hidden(false) } }
    mesh.hidden = () => {}
  } else {
    mesh = new THREE.Mesh(g, shader({ transparent: true, vertexShader: waterVertex, fragmentShader: waterFragment,
      uniforms: { ...own, tDiffuse: { value: null }, textureMatrix: { value: new THREE.Matrix4() } } }))
  }
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(0, WATER_Y, (BOUNDS.near + BOUNDS.far) / 2)
  mesh.renderOrder = 4; mesh.name = 'water'
  return mesh
}

export function makeSky() {
  const group = new THREE.Group()
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), shader({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: /* glsl */ `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${common}
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main() {
        vec3 d = normalize(vDir); float h = max(d.y, 0.0);
        vec3 col = mix(uHorizon, uMiddle, smoothstep(0.0, 0.26, h)); col = mix(col, uZenith, smoothstep(0.18, 0.75, h));
        float s = max(dot(d, uSun), 0.0);
        col += uSunCol * (pow(s, 6.0) * 0.22 + pow(s, 60.0) * 0.35) * (1.0 - uNight * 0.6);
        // the sun is a plain disc, as a painter would set it; at night, the moon
        float disc = smoothstep(0.9984, 0.9988, dot(d, uSun));
        col = mix(col, mix(vec3(1.0, 0.95, 0.80), vec3(0.93, 0.95, 1.0), uNight), disc);
        // scrolled clouds: soft body, brighter rolled edge
        vec2 q = d.xz / (h + 0.22);
        float a = texture2D(uNoise, q * vec2(0.05, 0.085) + uTime * 0.0012).r * 0.65 + texture2D(uNoise, q * vec2(0.13, 0.21) - uTime * 0.002).g * 0.35;
        float body = smoothstep(0.52, 0.60, a), rim = body * (1.0 - smoothstep(0.60, 0.67, a));
        vec3 cloud = mix(mix(uFog, uHorizon, 0.5), vec3(1.0), 0.28 * (1.0 - uNight)) ;
        float veil = smoothstep(0.02, 0.2, h) * (1.0 - smoothstep(0.55, 0.95, h));
        col = mix(col, cloud, (body * 0.42 + rim * 0.33) * veil * (1.0 - uNight * 0.75));
        // stars
        vec2 g = vec2(atan(d.z, d.x) * 60.0, d.y * 95.0), id = floor(g); float r = hash(id);
        float star = smoothstep(0.12 * fract(r * 57.0) + 0.05, 0.0, length(fract(g) - 0.5 - (vec2(hash(id + 3.0), hash(id + 7.0)) - 0.5) * 0.6)) * step(0.86, r);
        col += star * (0.55 + 0.45 * sin(uTime * 2.0 + r * 90.0)) * uNight * smoothstep(0.05, 0.3, h);
        gl_FragColor = vec4(col, 1.0);
      }`,
  }))
  dome.renderOrder = 3 // after the solid ground, so hidden sky costs nothing
  dome.name = 'sky'
  group.add(dome)

  // two rings of scalloped rock, the way miniature painters draw far hills
  const ring = (radius, base, rise, seed, depth) => {
    const rnd = seeded(seed), P = [], C = [], I = [], n = 220, ph = Array.from({ length: 6 }, () => rnd() * 6.28)
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2
      const big = Math.sin(a * 3 + ph[0]) * 0.35 + Math.sin(a * 7 + ph[1]) * 0.28 + Math.sin(a * 13 + ph[2]) * 0.14
      const lobes = Math.abs(Math.sin(a * 26 + ph[3])) * 0.16 + Math.abs(Math.sin(a * 61 + ph[4])) * 0.07
      const y = base + rise * Math.max(0.12, 0.45 + big + lobes)
      P.push(Math.cos(a) * radius, -12, Math.sin(a) * radius, Math.cos(a) * radius, y, Math.sin(a) * radius); C.push(0, 1)
      if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aTop', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I)
    const m = new THREE.Mesh(g, shader({
      side: THREE.DoubleSide, uniforms: { uDepth: { value: depth } },
      vertexShader: /* glsl */ `attribute float aTop; varying float vTop; varying vec3 vDir; void main() { vTop = aTop; vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        ${common}
        uniform float uDepth; varying float vTop; varying vec3 vDir;
        void main() {
          float glow = pow(max(dot(normalize(vDir), uSun), 0.0), 4.0);
          float grain = texture2D(uNoise, vec2(atan(vDir.z, vDir.x) * 3.0, vDir.y * 0.02)).r;
          vec3 col = mix(uFog, mix(uHills, uMiddle, grain * 0.35), smoothstep(0.1, 1.0, vTop) * uDepth);
          gl_FragColor = vec4(mix(col, uHorizon, glow * 0.55), 1.0);
        }`,
    }))
    m.frustumCulled = false; m.renderOrder = 2.5; m.name = 'hills'
    return m
  }
  group.add(ring(270, 6, 44, 11, 0.42), ring(225, 0, 30, 12, 0.72))
  group.name = 'skygroup'
  return group
}
