// Everything that flies, swims, glows or drifts.
import * as THREE from 'three'
import { G, Geo, common, hex, blend, paint } from './paint'
import { areaOf, centre, height, toWater } from './layout'
import { seeded } from '../lib/random'
import { quality } from '../lib/quality'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)

// Wings fold around the body in the vertex shader; the path is steered below.
function wingMaterial(rate) {
  const m = paint({ leaf: true, double: true })
  m.uniforms.uRate = { value: rate }
  m.vertexShader = m.vertexShader
    .replace('attribute float aSway;', 'attribute float aSway; attribute vec2 aFlap; uniform float uRate;')
    .replace('vec4 p = vec4(position, 1.0); vec3 n = normal; float size = 1.0;', `
      // aSway is how far along the wing a point is; aFlap = phase, effort
      float side = sign(position.x), beat = sin(uTime * uRate + aFlap.x - aSway * 0.7);
      float fold = mix(1.25, 0.25 + beat * 0.95, aFlap.y) * step(0.001, aSway) * side;
      vec4 p = vec4(position, 1.0); vec3 n = normal; float size = 1.0;
      p.x = position.x * cos(fold); p.y = position.y + abs(position.x) * sin(fold * side);
      n = vec3(-sin(fold), cos(fold), 0.0);`)
  return m
}
const wing = (g, outline, color, side) => {
  const base = g.vert(V(0, 0, outline[0][1] * 0.3), UP, color(0), 0.0001)
  const ids = outline.map(([x, z]) => g.vert(V(x * side, 0, z), UP, color(Math.min(1, x / 0.11)), Math.max(0.001, x / 0.11)))
  for (let k = 0; k < ids.length - 1; k++) g.i.push(base, ids[k], ids[k + 1])
}
function butterflyGeometry() {
  const g = new Geo(), ink = hex('#2a1c30')
  const c = (t) => (t > 0.82 ? ink : blend([1, 1, 1], [0.82, 0.72, 0.8], t))
  for (const s of [-1, 1]) {
    wing(g, [[0.006, 0.02], [0.05, 0.085], [0.1, 0.105], [0.118, 0.075], [0.095, 0.02], [0.012, -0.005]], c, s)
    wing(g, [[0.008, 0], [0.075, -0.005], [0.09, -0.045], [0.06, -0.088], [0.028, -0.07], [0.004, -0.02]], c, s)
  }
  g.tube([V(0, 0, -0.045), V(0, 0.004, 0), V(0, 0, 0.05)], [0.003, 0.007, 0.004], 5, ink)
  for (const s of [-1, 1]) g.tube([V(0, 0.002, 0.05), V(0.014 * s, 0.012, 0.085)], [0.0012, 0.0012], 3, ink)
  return g.build()
}
function dragonflyGeometry() {
  const g = new Geo(), c = () => [0.86, 0.96, 1]
  for (const s of [-1, 1]) {
    wing(g, [[0.004, 0.03], [0.07, 0.05], [0.13, 0.045], [0.135, 0.03], [0.07, 0.022], [0.004, 0.015]], c, s)
    wing(g, [[0.004, 0.005], [0.07, 0.005], [0.12, -0.012], [0.115, -0.028], [0.05, -0.022], [0.004, -0.012]], c, s)
  }
  g.tube([V(0, 0, 0.05), V(0, 0, 0.02), V(0, -0.002, -0.05), V(0, -0.006, -0.16)], [0.008, 0.012, 0.005, 0.003], 5, hex('#1fa3a0'))
  return g.build()
}
function birdGeometry() {
  const g = new Geo(), back = hex('#3a3f63')
  for (const s of [-1, 1]) wing(g, [[0.02, 0.1], [0.22, 0.13], [0.44, 0.03], [0.62, -0.14], [0.4, -0.08], [0.18, -0.06], [0.02, -0.08]].map(([x, z]) => [x, z]), (t) => blend(back, hex('#1f2340'), t * 0.2), s)
  g.tube([V(0, 0, 0.24), V(0, 0.01, 0.15), V(0, 0, -0.05), V(0, 0, -0.3)], [0.008, 0.045, 0.05, 0.012], 5, (p) => blend(hex('#e8d9d4'), back, p.y > 0 ? 1 : 0.2))
  g.leaf(V(0, 0, -0.24), V(0, 0, -1), V(1, 0, 0), 0.2, 0.16, back, 0)
  return g.build()
}

const tmp = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), d: V(0, 0, 1), s: V(1, 1, 1), z: V(0, 0, 1), c: new THREE.Color() }
function flyers(geometry, material, n, tint) {
  const mesh = new THREE.InstancedMesh(geometry, material, n)
  const flap = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); flap.setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('aFlap', flap); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  for (let k = 0; k < n; k++) { const [r, g, b] = tint(k); tmp.c.r = r; tmp.c.g = g; tmp.c.b = b; mesh.setColorAt(k, tmp.c) }
  return { mesh, flap }
}
const face = (mesh, k, p, dir, scale, bank = 0) => {
  tmp.q.setFromUnitVectors(tmp.z, tmp.d.copy(dir).normalize())
  // keep the back upwards
  const e = new THREE.Euler().setFromQuaternion(tmp.q, 'YXZ'); e.z = bank; tmp.q.setFromEuler(e)
  mesh.setMatrixAt(k, tmp.m.compose(p, tmp.q, tmp.s.setScalar(scale)))
}

export function makeLife(perches) {
  const group = new THREE.Group(), rnd = seeded(77)
  group.name = 'life'

  // ---- butterflies: fly to a flower, rest, choose another
  const nB = quality.butterflies, hues = ['#ff9a3c', '#f2553d', '#4f7bff', '#ffd84f', '#e96fb0', '#8d6bff', '#ffffff'].map(hex)
  const B = flyers(butterflyGeometry(), wingMaterial(17), nB, () => rnd.pick(hues))
  const flies = Array.from({ length: nB }, () => ({ p: V(0, -20, 0), v: V(0, 0, 0), goal: V(0, 0, 0), rest: 0, phase: rnd() * 6.28, effort: 1, size: rnd.range(1.0, 1.7), dir: V(0, 0, -1) }))
  // ---- dragonflies: hover, then dart along the water
  const nD = Math.max(3, Math.round(nB / 5))
  const D = flyers(dragonflyGeometry(), wingMaterial(60), nD, () => [1, 1, 1])
  const darts = Array.from({ length: nD }, () => ({ p: V(0, -20, 0), v: V(0, 0, 0), goal: V(0, 0, 0), wait: 0, dir: V(0, 0, 1) }))
  // ---- birds: a loose flock behind a wandering leader
  const nK = 13, K = flyers(birdGeometry(), wingMaterial(8.5), nK, () => [1, 1, 1])
  const flock = Array.from({ length: nK }, (_, k) => ({ p: V(k * 2 - 12, 26, -60), v: V(0, 0, -4), slot: V((k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.6 + rnd.range(-0.5, 0.5), rnd.range(-0.7, 0.7), Math.ceil(k / 2) * 1.5), phase: rnd() * 6.28 }))
  group.add(B.mesh, D.mesh, K.mesh)

  // ---- koi
  const kg = new Geo()
  const rings = [[0.24, 0.012], [0.19, 0.04], [0.08, 0.062], [-0.06, 0.05], [-0.18, 0.02], [-0.22, 0.012]]
  kg.tube(rings.map(([z]) => V(0, 0, z)), rings.map(([, r]) => r), 7, (p) => (noise3(p) > 0.5 ? hex('#ff6b3a') : hex('#fff4ea')), (p) => 0.3 - p.z)
  kg.leaf(V(0, 0, -0.2), V(0, 0, -1), V(0.25, 1, 0).normalize(), 0.16, 0.13, hex('#ffd9c4'), 0.6)
  for (const s of [-1, 1]) kg.leaf(V(0.04 * s, -0.01, 0.09), V(s, -0.1, -0.5).normalize(), V(0, 0, 1), 0.11, 0.06, hex('#ffe2d2'), 0.12)
  function noise3(p) { return Math.sin(p.z * 31) * 0.5 + 0.5 * Math.sin(p.x * 60 + p.z * 11) > 0.1 ? 1 : 0 }
  const koiMat = paint({ double: true, glow: 0.25 })
  koiMat.vertexShader = koiMat.vertexShader.replace('vec4 p = vec4(position, 1.0);', 'vec4 p = vec4(position, 1.0); p.x += sin(uTime * 5.0 + position.z * 11.0 + float(gl_InstanceID)) * aSway * 0.09;')
  const schools = [[0, 13, 2.5, 5], [centre(-117) - 2.6, -117, 2.2, 5], [0, -300, 2.2, 5], [centre(-371) - 2.8, -371, 1.9, 5]]
  const koi = new THREE.InstancedMesh(kg.build(), koiMat, 20); koi.frustumCulled = false; koi.renderOrder = 3.5
  group.add(koi)

  // ---- points: pollen by day, fireflies by night
  const nP = quality.motes, seeds = new Float32Array(nP * 4)
  for (let k = 0; k < nP * 4; k++) seeds[k] = rnd()
  const pg = new THREE.BufferGeometry()
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nP * 3), 3)); pg.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
  const uScale = { value: 1 }
  const motes = new THREE.Points(pg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...G, uScale },
    vertexShader: /* glsl */ `
      ${common}
      attribute vec4 aSeed; uniform float uScale; varying float vA; varying float vFly;
      void main() {
        const vec3 box = vec3(26.0, 6.0, 26.0);
        vFly = step(aSeed.w, uNight * 0.55);
        vec3 drift = vec3(uTime * 0.28 * uWind, sin(uTime * 0.4 + aSeed.x * 30.0) * 0.5, uTime * 0.19 * uWind) * (1.0 - vFly * 0.8);
        drift += vFly * vec3(sin(uTime * 0.7 + aSeed.y * 40.0), sin(uTime * 0.9 + aSeed.x * 50.0) * 0.6, cos(uTime * 0.6 + aSeed.z * 40.0));
        vec3 p = aSeed.xyz * box + drift, c = cameraPosition;
        p = c + mod(p - c + box * 0.5, box) - box * 0.5;
        p.y = max(p.y, 0.15);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float d = -mv.z, blink = 0.5 + 0.5 * sin(uTime * (1.5 + aSeed.x * 2.0) + aSeed.z * 60.0);
        vA = smoothstep(0.4, 1.6, d) * (1.0 - smoothstep(8.0, 13.0, d)) * mix(0.30 * (1.0 - uNight * 0.9), 0.95 * blink * blink, vFly);
        gl_PointSize = uScale * mix(0.022 + 0.03 * aSeed.w, 0.10, vFly) / max(d, 0.4);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${common}
      varying float vA, vFly;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 1.8) * vA; gl_FragColor = vec4(mix(uSunCol + 0.35, vec3(0.95, 1.0, 0.45), vFly) * a, a); }`,
  }))
  motes.frustumCulled = false; motes.renderOrder = 6; motes.name = 'motes'
  group.add(motes)

  // ---- petals and leaves let go by the wind
  const nL = Math.round(quality.motes * 0.45), lg = new THREE.InstancedBufferGeometry(), leaf = new Geo()
  leaf.leaf(V(0, 0, -0.045), V(0, 0, 1), V(1, 0, 0), 0.09, 0.06, [1, 1, 1], 0)
  const src = leaf.build(); lg.index = src.index; lg.setAttribute('position', src.attributes.position); lg.instanceCount = nL
  lg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds.slice(0, nL * 4), 4))
  const drift = new THREE.Mesh(lg, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: G,
    vertexShader: /* glsl */ `
      ${common}
      attribute vec4 aSeed; varying vec3 vCol, vPos;
      void main() {
        const vec3 box = vec3(24.0, 7.0, 24.0);
        float t = uTime * (0.5 + aSeed.w * 0.5), show = step(aSeed.w, 0.22 + uWind * 0.42);
        vec3 p = aSeed.xyz * box + vec3(t * 0.9 * uWind, -t * 0.55, t * 0.6 * uWind) + vec3(sin(t * 1.7 + aSeed.x * 20.0), 0.0, cos(t * 1.3 + aSeed.y * 20.0)) * 0.5;
        p = cameraPosition + mod(p - cameraPosition + box * 0.5, box) - box * 0.5;
        float a = t * 3.0 + aSeed.z * 20.0, b = t * 2.1 + aSeed.x * 20.0;
        vec3 q = position * show * step(0.0, p.y - groundAt(p.xz)) * smoothstep(0.8, 2.0, length(p - cameraPosition));
        q.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.yz; q.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * q.xz;
        vPos = p + q;
        vec3 tint = aSeed.y < 0.6 ? vec3(1.0, 0.76, 0.80) : aSeed.y < 0.85 ? vec3(1.0, 0.93, 0.86) : vec3(0.78, 0.80, 0.42);
        vCol = tint * (uSky * 0.8 + uSunCol * (0.45 + 0.25 * sin(a)));
        gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
      }`,
    fragmentShader: `${common} varying vec3 vCol, vPos; void main() { gl_FragColor = vec4(haze(vCol, vPos), 1.0); }`,
  }))
  drift.frustumCulled = false; drift.name = 'petals'
  group.add(drift)

  const step = V(0, 0, 0), leader = V(0, 0, 0)
  function update(t, dt, camera, dir) {
    const cam = camera.position, area = areaOf(cam.z + dir.z * 6), night = G.uNight.value, spots = perches[area]
    const ahead = (r, far) => { const d = rnd.range(1.6, far); return V(cam.x + dir.x * d + rnd.range(-r, r), 0, cam.z + dir.z * d + rnd.range(-r, r)) }
    flies.forEach((f, k) => {
      const gone = f.p.distanceTo(cam) > 17
      if (gone) { f.p.copy(ahead(4, 13)); f.p.y = height(f.p.x, f.p.z) + rnd.range(1.4, 3); f.rest = 0; f.goal.copy(f.p) }
      if (f.rest > 0) { f.rest -= dt; f.effort += (0.0 - f.effort) * Math.min(1, dt * 5); if (f.rest <= 0) f.v.set(0, 1.3, 0) }
      else {
        f.effort += (1 - f.effort) * Math.min(1, dt * 6)
        step.copy(f.goal).sub(f.p); const d = step.length()
        if (d < 0.07 && f.landing) { f.rest = rnd.range(1.5, 5); f.v.set(0, 0, 0); f.landing = false; f.p.copy(f.goal) }
        else {
          if (d < 0.5 && !f.landing || (f.lost = (f.lost || 0) + dt) > 7) {
            f.lost = 0
            const near = spots.filter((s) => Math.hypot(s[0] - cam.x, s[2] - cam.z) < 9)
            if (near.length && rnd() < 0.6 && night < 0.5) { f.goal.set(...rnd.pick(near)); f.landing = true }
            else { f.goal.copy(ahead(4, 10)); f.goal.y = height(f.goal.x, f.goal.z) + rnd.range(0.7, 2.4); f.landing = false }
          }
          const calm = f.landing ? Math.min(1, d) : 1
          f.v.addScaledVector(step.normalize(), dt * (2.6 + (1 - calm) * 3))
          // butterflies never fly straight: each beat throws them a little
          f.v.x += Math.sin(t * 5.3 + f.phase * 3) * dt * 3.2 * calm; f.v.z += Math.cos(t * 4.1 + f.phase * 5) * dt * 3.2 * calm
          f.v.y += Math.sin(t * 8.5 + f.phase) * dt * 5 * calm
          f.v.multiplyScalar(Math.exp(-dt * (1.5 + (1 - calm) * 3)))
          f.p.addScaledVector(f.v, dt)
          if (f.v.x * f.v.x + f.v.z * f.v.z > 0.01) f.dir.lerp(step.set(f.v.x, f.v.y * 0.3, f.v.z).normalize(), Math.min(1, dt * 5))
        }
      }
      face(B.mesh, k, f.p, f.dir, f.size * (1 - night * 0.999) * Math.min(1, Math.max(0.001, (f.p.distanceTo(cam) - 1) / 1.6))); B.flap.setXY(k, f.phase, f.effort)
    })
    darts.forEach((f, k) => {
      if (f.p.distanceTo(cam) > 16) { f.p.copy(ahead(2, 12)); f.p.x = centre(f.p.z) + rnd.range(-1, 1); f.p.y = 0.6; f.goal.copy(f.p) }
      f.wait -= dt
      if (f.wait < 0) { f.wait = rnd.range(0.7, 2.6); f.goal.set(0, rnd.range(0.35, 1.1), f.p.z + rnd.range(-4, 4)); f.goal.x = centre(f.goal.z) + rnd.range(-1.6, 1.6) }
      step.copy(f.goal).sub(f.p); f.v.addScaledVector(step, dt * 26).multiplyScalar(Math.exp(-dt * 6.5)); f.p.addScaledVector(f.v, dt)
      f.p.y += Math.sin(t * 3 + k) * 0.0012
      if (f.v.lengthSq() > 0.2) f.dir.lerp(step.set(f.v.x, 0, f.v.z).normalize(), Math.min(1, dt * 9))
      face(D.mesh, k, f.p, f.dir, 1.25 * (1 - night * 0.999) * Math.min(1, Math.max(0.001, (f.p.distanceTo(cam) - 0.8) / 1.4))); D.flap.setXY(k, k * 2, 1)
    })
    const a = t * 0.085
    leader.set(cam.x + Math.sin(a) * 34, 19 + Math.sin(a * 2.3) * 4, cam.z - 40 + Math.cos(a * 1.4) * 30)
    flock.forEach((f, k) => {
      if (f.p.distanceTo(leader) > 90) f.p.copy(leader).add(f.slot)
      const s = Math.atan2(f.v.x, f.v.z), c = Math.cos(s), sn = Math.sin(s)
      step.set(f.slot.x * c - f.slot.z * sn, f.slot.y, -f.slot.x * sn - f.slot.z * c).add(leader).sub(f.p)
      f.v.addScaledVector(step, dt * 0.35); f.v.x += Math.sin(t * 0.7 + f.phase) * dt * 0.7; f.v.y += Math.cos(t * 0.9 + f.phase * 2) * dt * 0.4
      f.v.multiplyScalar(Math.exp(-dt * 0.55)).clampLength(2.6, 7.5); f.p.addScaledVector(f.v, dt)
      // beat, then glide
      const glide = Math.sin(t * 0.55 + f.phase) > 0.35 ? 0.22 : 1
      f.effort = (f.effort ?? 1) + (glide - (f.effort ?? 1)) * Math.min(1, dt * 2)
      face(K.mesh, k, f.p, f.v, 1.25 * (1 - night * 0.999), Math.max(-0.6, Math.min(0.6, step.x * 0.03))); K.flap.setXY(k, f.phase, Math.max(0.55, f.effort))
    })
    const school = schools.reduce((b, s) => (Math.abs(s[1] - cam.z - dir.z * 4) < Math.abs(b[1] - cam.z - dir.z * 4) ? s : b))
    for (let k = 0; k < 20; k++) {
      const r = school[2] * (0.45 + 0.5 * ((k * 0.37) % 1)), sp = (k % 2 ? 1 : -1) * (0.16 + (k % 5) * 0.03), an = t * sp + k * 1.9
      step.set(school[0] + Math.cos(an) * r + Math.sin(t * 0.3 + k) * 0.3, -0.235, school[1] + Math.sin(an) * r * (k % 3 ? 1 : 1.6))
      tmp.s.set(1, 1, 1)
      face(koi, k, step, V(-Math.sin(an) * sp, 0, Math.cos(an) * sp), toWater(step.x, step.z) < -0.25 ? 0.75 + (k % 4) * 0.14 : 0.0001)
    }
    for (const m of [B.mesh, D.mesh, K.mesh, koi]) m.instanceMatrix.needsUpdate = true
    B.flap.needsUpdate = D.flap.needsUpdate = K.flap.needsUpdate = true
  }
  return { group, update, uScale }
}
