// Trees, flowers, mushrooms and rocks, all grown from code.
import * as THREE from 'three'
import { Geo, hex, blend, paint } from './paint'
import { AREA_Z, areaOf, centre, height, isClear, noise, onPath, toWater, trees } from './layout'
import { seeded } from '../lib/random'
import { quality } from '../lib/quality'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)
const around = (rnd) => { const a = rnd() * 6.283, u = rnd() * 2 - 1, r = Math.sqrt(1 - u * u); return V(Math.cos(a) * r, u, Math.sin(a) * r) }

// ---- trees --------------------------------------------------------------
function branches(geo, rnd, { bark, trunk, girth, spread, levels, lift = 0.35 }) {
  const tips = []
  const grow = (from, dir, length, radius, level) => {
    const pts = [from], rad = [radius], n = level === 0 ? 5 : 3
    let p = from.clone(), d = dir.clone()
    for (let k = 1; k <= n; k++) {
      d.add(around(rnd).multiplyScalar(0.24)).addScaledVector(UP, lift * 0.12).normalize()
      p = p.clone().addScaledVector(d, length / n); pts.push(p); rad.push(radius * (1 - (k / n) * 0.45))
    }
    geo.tube(pts, rad, level === 0 ? 7 : level === 1 ? 5 : 3, (q) => blend(bark[0], bark[1], 0.5 + 0.5 * Math.sin(q.y * 7 + q.x * 9)), (q) => Math.max(0, q.y - 1.2) * 0.022)
    if (level >= levels) { tips.push({ p, d }); return }
    const kids = level === 0 ? 5 : 3
    for (let k = 0; k < kids; k++) {
      const a = (k / kids) * 6.283 + rnd() * 1.1
      const nd = V(Math.cos(a) * spread, lift + rnd() * 0.45, Math.sin(a) * spread).addScaledVector(d, 0.55).normalize()
      grow(pts[n - (k % 2)].clone(), nd, length * rnd.range(0.55, 0.75), rad[n] * 0.72, level + 1)
    }
    if (level > 0) tips.push({ p, d })
  }
  grow(V(0, -0.2, 0), V(rnd.range(-0.12, 0.12), 1, rnd.range(-0.12, 0.12)).normalize(), trunk, girth, 0)
  return tips
}
const leafy = (geo, rnd, tips, { count, radius, size, colors, mid, sway = 0.2, flat = 0.75 }) => {
  const n = Math.round(count * quality.leaves), big = size / Math.sqrt(quality.leaves)
  for (let k = 0; k < n; k++) {
    const t = tips[k % tips.length], o = around(rnd).multiplyScalar(radius * Math.cbrt(rnd()))
    o.y *= flat
    const p = t.p.clone().add(o)
    // one rounded normal per clump makes the crown catch light like a painted mass
    const n1 = p.clone().sub(mid).normalize().lerp(o.clone().normalize(), 0.45).normalize()
    const dir = around(rnd).addScaledVector(n1, 0.6).normalize(), side = around(rnd).cross(dir).normalize()
    const s = big * rnd.range(0.7, 1.3)
    const c = rnd.pick(colors), depth = Math.min(1, o.length() / radius)
    geo.leaf(p, dir, side, s, s * 0.62, blend(c.map((v) => v * 0.55), c, 0.3 + depth * 0.7), sway + rnd() * 0.12, n1)
  }
}
const SPECIES = {
  cypress(rnd) {
    const g = new Geo(), H = 7.6
    g.tube([V(0, -0.2, 0), V(0, 0.9, 0)], [0.16, 0.13], 6, hex('#6b4a3c'))
    const body = (y) => 0.86 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, (y - 0.55) / (H - 0.55))), 0.62)), 0.75)
    const lathe = Array.from({ length: 12 }, (_, k) => { const y = 0.55 + (k / 11) * (H - 0.55); return new THREE.Vector2(Math.max(0.01, body(y) * 0.82), y) })
    g.add(new THREE.LatheGeometry(lathe, 10), { color: hex('#123c34'), sway: (p) => Math.max(0, p.y - 1.5) * 0.055 })
    const n = Math.round(1150 * quality.leaves)
    for (let k = 0; k < n; k++) {
      const y = 0.6 + Math.pow(rnd(), 0.85) * (H - 0.75), a = rnd() * 6.283, r = body(y)
      const o = V(Math.cos(a), 0, Math.sin(a)), p = o.clone().multiplyScalar(r * rnd.range(0.82, 1.05)); p.y = y
      const dir = V(o.x * 0.35, 1, o.z * 0.35).normalize(), side = V(-o.z, rnd.range(-0.4, 0.4), o.x).normalize()
      const s = rnd.range(0.34, 0.62) / Math.sqrt(quality.leaves)
      g.leaf(p, dir, side, s, s * 0.34, blend(hex('#17503f'), hex('#3f8a5c'), rnd() ** 1.5), Math.max(0, y - 1.5) * 0.055, V(o.x, 0.3, o.z).normalize())
    }
    return g.build()
  },
  blossom(rnd) {
    const g = new Geo()
    const tips = branches(g, rnd, { bark: [hex('#4d3440'), hex('#6d4c50')], trunk: 1.9, girth: 0.2, spread: 0.95, levels: 2 })
    leafy(g, rnd, tips, { count: 2100, radius: 0.95, size: 0.2, mid: V(0, 2.4, 0), colors: ['#ffd9dc', '#ffb8c4', '#f58fa8', '#fff1ec', '#ffc9b8'].map(hex), sway: 0.16 })
    leafy(g, rnd, tips, { count: 220, radius: 1.0, size: 0.24, mid: V(0, 2.4, 0), colors: ['#a9c26a', '#7faa5b'].map(hex), sway: 0.18 })
    return g.build()
  },
  plane(rnd) {
    const g = new Geo()
    const tips = branches(g, rnd, { bark: [hex('#8d7a69'), hex('#c4b49b')], trunk: 3.1, girth: 0.34, spread: 1.0, levels: 2 })
    leafy(g, rnd, tips, { count: 2500, radius: 1.5, size: 0.42, mid: V(0, 3.6, 0), colors: ['#2f7a4a', '#4c9a4e', '#79b24f', '#c0c257', '#3b8a5e'].map(hex), sway: 0.24, flat: 0.62 })
    return g.build()
  },
  willow(rnd) {
    const g = new Geo()
    const tips = branches(g, rnd, { bark: [hex('#5c4a3e'), hex('#80684f')], trunk: 2.9, girth: 0.4, spread: 1.15, levels: 2, lift: 0.55 })
    const strands = Math.round(210 * quality.leaves)
    for (let k = 0; k < strands; k++) {
      const t = tips[k % tips.length], o = around(rnd).multiplyScalar(0.9)
      let p = t.p.clone().add(o); const out = V(p.x, 0, p.z).normalize(), n = Math.round(rnd.range(9, 17))
      let d = out.clone().multiplyScalar(0.7).addScaledVector(UP, 0.35).normalize()
      for (let q = 0; q < n && p.y > 0.7; q++) {
        d.lerp(V(out.x * 0.05, -1, out.z * 0.05), 0.3).normalize()
        const next = p.clone().addScaledVector(d, 0.27), sw = 0.1 + q * 0.055
        const c = blend(hex('#4f8f4e'), hex('#c4d56c'), q / n)
        for (const s of [-1, 1]) {
          const side = V(-out.z * s, 0, out.x * s)
          g.leaf(p, d.clone().addScaledVector(side, 0.55).normalize(), out, 0.33, 0.085, c, sw, out.clone().addScaledVector(UP, 0.4).normalize())
        }
        p = next
      }
    }
    return g.build()
  },
}

// ---- flowers ------------------------------------------------------------
const stem = (g, h, lean, leaves, rnd, col = hex('#2f7a45')) => {
  const top = V(lean, h, lean * 0.4)
  g.tube([V(0, 0, 0), V(lean * 0.3, h * 0.55, 0.01), top], [0.011, 0.009, 0.007], 3, (p) => blend(col.map((v) => v * 0.6), col, p.y / h), (p) => (p.y / h) ** 2 * h * 0.8)
  for (let k = 0; k < leaves; k++) {
    const a = k * 2.4 + rnd() * 0.7
    g.petal(V(0, h * (0.05 + k * 0.1), 0), a, { from: 1.25, to: 0.35, length: h * 0.62, width: 0.055, cup: 0.25, inner: col.map((v) => v * 0.55), outer: blend(col, hex('#9fcf6a'), 0.5), sway: h * 0.18, rows: 3, point: 0.9 })
  }
  return top
}
// Blooms are white-based so each plant can carry its own tint.
const FLOWERS = {
  tulip(rnd) {
    const g = new Geo(), h = 0.62, top = stem(g, h, 0.03, 3, rnd)
    for (let k = 0; k < 6; k++) g.petal(top, (k / 6) * 6.283, { from: 0.55, to: k % 2 ? 1.72 : 1.5, length: 0.2, width: 0.13, cup: 0.42, inner: hex('#ffd98a'), outer: [1, 1, 1], sway: h * 0.8, rows: 4, point: 0.6 })
    return g.build()
  },
  poppy(rnd) {
    const g = new Geo(), h = 0.7, top = stem(g, h, 0.06, 2, rnd)
    for (let k = 0; k < 5; k++) g.petal(top, (k / 5) * 6.283, { from: 0.95, to: 0.28, length: 0.18, width: 0.21, cup: 0.3, inner: hex('#40203a'), outer: [1, 1, 1], sway: h * 0.8, rows: 3, point: 0.45 })
    g.add(new THREE.SphereGeometry(0.03, 6, 4), { at: [top.x, top.y + 0.03, top.z], color: hex('#2f3a2c'), sway: h * 0.8 })
    return g.build()
  },
  daisy(rnd) {
    const g = new Geo(), h = 0.44, top = stem(g, h, 0.03, 2, rnd)
    for (let k = 0; k < 11; k++) g.petal(top, (k / 11) * 6.283, { from: 0.35, to: -0.12, length: 0.115, width: 0.045, cup: 0.18, inner: [0.95, 0.9, 0.8], outer: [1, 1, 1], sway: h * 0.8, rows: 2 })
    g.add(new THREE.SphereGeometry(0.034, 7, 4), { at: [top.x, top.y + 0.008, top.z], size: [1, 0.6, 1], color: hex('#f2b233'), sway: h * 0.8 })
    return g.build()
  },
  iris(rnd) {
    const g = new Geo(), h = 0.86, top = stem(g, h, 0.02, 4, rnd, hex('#3b8060'))
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * 6.283
      g.petal(top, a, { from: 0.7, to: -1.25, length: 0.24, width: 0.13, cup: 0.12, inner: hex('#ffe08a'), outer: [1, 1, 1], sway: h * 0.7, rows: 5, point: 0.55 })
      g.petal(top, a + 1.047, { from: 0.9, to: 1.9, length: 0.2, width: 0.1, cup: 0.3, inner: [0.85, 0.85, 0.95], outer: [0.92, 0.95, 1], sway: h * 0.7, rows: 4 })
    }
    return g.build()
  },
  peony(rnd) {
    const g = new Geo(), h = 0.6, top = stem(g, h, 0.05, 3, rnd)
    ;[[9, 0.35, 0.75, 0.17, 0.12], [7, 0.8, 1.25, 0.14, 0.11], [5, 1.1, 1.7, 0.11, 0.09]].forEach(([n, from, to, length, width], ring) => {
      for (let k = 0; k < n; k++) g.petal(top, (k / n) * 6.283 + ring * 0.4, { from, to, length, width, cup: 0.45, inner: hex('#ffb0a8'), outer: blend([1, 1, 1], [1, 0.92, 0.88], ring / 2), sway: h * 0.8, rows: 3, point: 0.5 })
    })
    return g.build()
  },
  bell(rnd) { // small ground cover, cheap enough to scatter by the hundred
    const g = new Geo()
    for (let k = 0; k < 4; k++) {
      const a = rnd() * 6.283, r = rnd.range(0.02, 0.14), h = rnd.range(0.14, 0.28), p = V(Math.cos(a) * r, 0, Math.sin(a) * r), t = p.clone().add(V(rnd.range(-0.03, 0.03), h, 0))
      g.leaf(p, t.clone().sub(p).normalize(), V(1, 0, 0), h, 0.02, hex('#3f8a4c'), h * 0.4, UP)
      for (let q = 0; q < 5; q++) g.petal(t, (q / 5) * 6.283, { from: 0.35, to: 0.1, length: 0.055, width: 0.045, cup: 0.1, inner: hex('#ffe9a0'), outer: [1, 1, 1], sway: h * 0.7, rows: 1, point: 0.4 })
    }
    return g.build()
  },
  lotus() {
    const g = new Geo(), c = V(0, 0.05, 0)
    ;[[10, 0.35, 0.8, 0.24, 0.12], [8, 0.8, 1.15, 0.2, 0.11], [5, 1.15, 1.5, 0.15, 0.08]].forEach(([n, from, to, length, width], ring) => {
      for (let k = 0; k < n; k++) g.petal(c, (k / n) * 6.283 + ring * 0.3, { from, to, length, width, cup: 0.35, inner: hex('#fff3d8'), outer: [1, 1, 1], rows: 3, point: 0.8 })
    })
    g.add(new THREE.CylinderGeometry(0.05, 0.03, 0.06, 7), { at: [0, 0.11, 0], color: hex('#e9b93f') })
    return g.build()
  },
  pad() {
    const g = new Geo(), n = 14, c = g.vert(V(0, 0.012, 0), UP, hex('#7fb865'))
    const rim = Array.from({ length: n }, (_, k) => { const a = 0.18 + (k / (n - 1)) * 5.92; return g.vert(V(Math.cos(a) * 0.42, 0.02 + Math.sin(a * 3) * 0.008, Math.sin(a) * 0.42), UP, hex(k % 2 ? '#3f8a55' : '#4d9a5a')) })
    for (let k = 0; k < n - 1; k++) g.i.push(c, rim[k + 1], rim[k])
    return g.build()
  },
  reed(rnd) {
    const g = new Geo()
    for (let k = 0; k < 9; k++) {
      const a = rnd() * 6.283, h = rnd.range(0.7, 1.5)
      g.petal(V(Math.cos(a) * 0.12, -0.2, Math.sin(a) * 0.12), a, { from: 1.52, to: rnd.range(0.7, 1.35), length: h, width: 0.045, cup: 0.2, inner: hex('#1f5a48'), outer: hex('#9cc070'), sway: h * 0.35, rows: 4, point: 0.8 })
    }
    return g.build()
  },
  mushroom(rnd) {
    const g = new Geo()
    for (let k = 0; k < 3; k++) {
      const h = rnd.range(0.09, 0.2), a = k * 2.2, x = Math.cos(a) * 0.09, z = Math.sin(a) * 0.09, r = h * 0.62
      g.tube([V(x, -0.02, z), V(x + 0.01, h, z)], [r * 0.3, r * 0.22], 6, hex('#f3e6cf'))
      const cap = [[0.01, 0.62], [0.5, 0.5], [0.85, 0.22], [1, -0.05], [0.6, 0.02], [0.2, 0.04]].map(([q, y]) => new THREE.Vector2(q * r, y * r)).reverse()
      g.add(new THREE.LatheGeometry(cap, 10), { at: [x + 0.01, h, z], color: (p) => (Math.sin(p.x * 160) * Math.sin(p.z * 160) > 0.62 && p.y > h ? [1, 0.95, 0.88] : hex('#ffffff')) })
    }
    return g.build()
  },
  fern(rnd) {
    const g = new Geo()
    for (let k = 0; k < 9; k++) g.petal(V(0, 0, 0), k * 0.7 + rnd() * 0.3, { from: 1.15, to: -0.35, length: rnd.range(0.45, 0.75), width: 0.15, cup: 0.12, inner: hex('#17503a'), outer: hex('#7fb35a'), sway: 0.22, rows: 5, point: 0.9 })
    return g.build()
  },
  rock(rnd) { // rounded, stacked lobes in the coral and lilac of miniature paintings
    const g = new Geo()
    for (let k = 0; k < 5; k++) {
      const r = rnd.range(0.35, 0.75) * (1 - k * 0.09), geo = new THREE.IcosahedronGeometry(r, 2), P = geo.attributes.position
      const at = [rnd.range(-0.55, 0.55), k * 0.24, rnd.range(-0.45, 0.45)]
      for (let q = 0; q < P.count; q++) {
        const p = V(0, 0, 0).fromBufferAttribute(P, q), f = 1 + 0.22 * (noise(p.x * 3.1 + k * 9, p.y * 3.1 + p.z * 2.3) - 0.5)
        P.setXYZ(q, p.x * f, p.y * f * 0.92, p.z * f)
      }
      geo.computeVertexNormals()
      g.add(geo, { at, color: (p) => { const t = Math.min(1, Math.max(0, p.y * 0.62 + 0.12)); return blend(blend(hex('#5b6f9c'), hex('#b18fc0'), Math.min(1, t * 1.8)), hex('#f0a896'), Math.max(0, t * 1.6 - 0.6)) } })
    }
    return g.build()
  },
}
const TINTS = {
  tulip: ['#e8402f', '#f2643a', '#d92b4b', '#ffd23f', '#f7a8b8'], poppy: ['#ee3b24', '#ff5a36', '#f58a5c'], daisy: ['#ffffff', '#fff0f5', '#ffe6a8'],
  iris: ['#5a4fcf', '#7f6be0', '#3f64d8', '#b48be8'], peony: ['#f7a1b5', '#ffd0d0', '#e86a92', '#fff0e6'], bell: ['#ffffff', '#9fb4ff', '#ffc4d8', '#ffdf7a'],
  lotus: ['#ffb8cc', '#fff0f2', '#f58fb0'], pad: ['#ffffff'], reed: ['#ffffff'], mushroom: ['#e0452f', '#d98a4a', '#f3d9a8'], fern: ['#ffffff', '#d8f0c8'], rock: ['#ffffff', '#ffe9e0', '#dfe6ff'],
}
// which flowers belong to which area (relative amounts)
const BEDS = [
  { tulip: 6, bell: 4, iris: 2 }, { tulip: 5, daisy: 3, bell: 4, peony: 2 },
  { poppy: 6, tulip: 5, iris: 4, peony: 5, daisy: 5, bell: 3 }, { poppy: 7, daisy: 5, bell: 3 },
  { iris: 5, bell: 6, daisy: 2 }, { peony: 4, iris: 3, bell: 4 }, { peony: 5, tulip: 3, bell: 3 },
  { daisy: 5, bell: 5, iris: 3, peony: 1 }, { poppy: 4, tulip: 3, bell: 4 },
]

export function makePlants() {
  const areas = AREA_Z.map((z, i) => { const g = new THREE.Group(); g.name = `plants-${i}`; g.userData.z = z; return g })
  const perches = AREA_Z.map(() => []) // where butterflies like to sit
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color()
  const plant = (geometry, material, list, area, name) => {
    if (!list.length) return
    const mesh = new THREE.InstancedMesh(geometry, material, list.length)
    list.forEach((o, k) => {
      e.set(o.tilt || 0, o.turn, 0); q.setFromEuler(e)
      m.compose(V(o.x, o.y, o.z), q, V(o.scale, o.scale * (o.tall || 1), o.scale)); mesh.setMatrixAt(k, m)
      if (o.tint) { const [r, g, b] = o.tint; col.r = r; col.g = g; col.b = b; mesh.setColorAt(k, col) }
    })
    mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 2; mesh.name = name
    areas[area].add(mesh)
  }

  const bark = paint({ sway: true, leaf: true, double: true })
  for (const kind of Object.keys(SPECIES)) for (const variant of [0, 1]) {
    const mine = trees.filter((t) => t.kind === kind && t.variant === variant)
    if (!mine.length) continue
    const geometry = SPECIES[kind](seeded(100 + variant * 17 + kind.length))
    AREA_Z.forEach((_, i) => plant(geometry, bark, mine.filter((t) => areaOf(t.z) === i).map((t) => ({ ...t, y: height(t.x, t.z), tall: 0.92 + ((t.turn * 7) % 1) * 0.2 })), i, kind))
  }

  const petals = paint({ sway: true, touch: true, leaf: true, double: true, grounded: true })
  const solid = paint({ grounded: true })
  const shapes = {}
  const shape = (kind) => (shapes[kind] ||= FLOWERS[kind](seeded(40 + kind.length * 3)))
  const tint = (kind, rnd) => hex(rnd.pick(TINTS[kind]))

  AREA_Z.forEach((z0, i) => {
    const rnd = seeded(300 + i), kinds = Object.entries(BEDS[i]).flatMap(([k, w]) => Array(w).fill(k)), lists = {}
    const total = Math.round((i === 2 ? 1500 : i === 6 ? 520 : 620) * quality.plants)
    const push = (kind, o) => (lists[kind] ||= []).push(o)
    for (let n = 0, tries = 0; n < total && tries < total * 9; tries++) {
      const z = z0 + rnd.range(-26, i === 0 ? 30 : 26), field = i === 2 && rnd() < 0.75
      const s = field ? rnd.range(-15, 17) : (rnd() < 0.72 ? rnd.pick([rnd.range(-3.4, -1.3), rnd.range(3.9, 6.4)]) : rnd.range(-13, 14))
      const x = centre(z) + s, w = toWater(x, z)
      if (w < 0.42 || onPath(x, z) > 0.05 || isClear(x, z, 0.1)) continue
      // flowers grow in drifts of one kind, not as confetti
      const drift = noise(x * 0.34 + i * 13, z * 0.34), pick = kinds[Math.floor((noise(x * 0.2 + 40, z * 0.2 + i * 7) * 1.5 % 1) * kinds.length)]
      if (drift < (field ? 0.3 : 0.42)) continue
      const y = height(x, z), scale = rnd.range(0.75, 1.3) * (field ? 1.15 : 1)
      push(pick, { x, y, z, scale, turn: rnd() * 6.283, tilt: rnd.range(-0.12, 0.12), tint: tint(pick, rnd) })
      if (Math.abs(s) < 8 && pick !== 'bell' && rnd() < 0.2) perches[i].push([x, y + 0.6 * scale, z])
      n++
    }
    const extra = (kind, count, range, test, o = () => ({})) => {
      for (let n = 0, tries = 0; n < count * quality.plants && tries < count * 60; tries++) {
        const z = z0 + rnd.range(-25, i === 0 ? 30 : 25), x = centre(z) + rnd.range(-range, range)
        if (!test(x, z)) continue
        push(kind, { x, z, y: height(x, z), scale: rnd.range(0.7, 1.3), turn: rnd() * 6.283, tint: tint(kind, rnd), ...o(x, z) }); n++
      }
    }
    const dry = (x, z) => toWater(x, z) > 1 && onPath(x, z) < 0.02 && !isClear(x, z, 0.6)
    extra('fern', 34, 18, (x, z) => dry(x, z) && Math.abs(x - centre(z)) > 5)
    extra('mushroom', 16, 12, dry, () => ({ scale: rnd.range(0.8, 1.7) }))
    extra('rock', 9, 24, (x, z) => dry(x, z) && Math.abs(x - centre(z)) > 7.5, () => ({ scale: rnd.range(0.6, 2.1), tall: rnd.range(0.9, 1.5) }))
    extra('reed', 22, 12, (x, z) => { const w = toWater(x, z); return w > 0.02 && w < 0.5 && Math.abs(x - centre(z)) > 2 && ![0, 6].includes(i) }, () => ({ y: 0 }))
    if ([0, 2, 6, 7, 8].includes(i)) {
      const pond = (x, z) => toWater(x, z) < -0.75 && (i !== 8 || z > -458) && (i !== 6 || Math.abs(x) > 1.4)
      extra('pad', 40, i === 8 ? 24 : 9, (x, z) => pond(x, z) && noise(x * 0.5, z * 0.5) > 0.45, () => ({ y: -0.155, tall: 1 }))
      extra('lotus', 15, i === 8 ? 20 : 9, pond, () => ({ y: -0.15, scale: rnd.range(0.8, 1.3) }))
    }
    for (const [kind, list] of Object.entries(lists)) plant(shape(kind), kind === 'mushroom' || kind === 'rock' ? solid : petals, list, i, kind)
  })
  return { areas, perches }
}
