// The plan of the garden: where the water runs, how the ground rises, where
// trees stand. One bake turns it into two textures that the shaders read, so
// grass, ground and light all agree without real-time shadow maps.
import * as THREE from 'three'
import { seeded, smooth, mix, clamp } from '../lib/random'

export const AREA_Z = [0, -46, -98, -150, -202, -254, -312, -372, -424]
export const BOUNDS = { x: 64, near: 40, far: -500 }
export const WATER_Y = -0.16

const bump = (z, c, w) => Math.exp(-(((z - c) / w) ** 2))
// The rill wanders, but runs straight at the gate, the long pool and the lake.
export const centre = (z) =>
  (6.5 * Math.sin(z * 0.046) + 2.2 * Math.sin(z * 0.103 + 1)) *
  clamp(1 - bump(z, 0, 26) - bump(z, -312, 40) - bump(z, -440, 38))

const RILL = 0.8
export const PATH = 2.7 // the walkway runs this far to the right of the water
export const pools = [
  { x: 0, z: 13, rx: 3.6, rz: 8.5, box: true },
  { x: 0, z: -312, rx: 3.4, rz: 25, box: true },
  { x: centre(-117) - 2.6, z: -117, rx: 3.6, rz: 3.6 },
  { x: centre(-371) - 2.8, z: -371, rx: 3.3, rz: 2.7 },
  { x: 0, z: -468, rx: 46, rz: 33 },
]
// metres to the water's edge, negative inside
export function toWater(x, z) {
  let d = z > 22 || z < -440 ? 99 : Math.abs(x - centre(z)) - RILL
  for (const p of pools) {
    const dx = Math.abs(x - p.x), dz = Math.abs(z - p.z)
    const e = p.box
      ? Math.max(dx - p.rx, dz - p.rz)
      : (Math.hypot(dx / p.rx, dz / p.rz) - 1) * Math.min(p.rx, p.rz)
    d = Math.min(d, e)
  }
  return d
}
// 1 on the walkway, 0 off it
export function onPath(x, z) {
  if (z > 24) return 0
  const wide = Math.max(bump(z, -312, 30) * 2.4, bump(z, 13, 13) * 2.4)
  const s = Math.abs(x - centre(z) - PATH - wide)
  return 1 - smooth(0.75, 1.05, s)
}

const lattice = seeded(7)
const grid = Array.from({ length: 4096 }, () => lattice())
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi
  const g = (a, b) => grid[((a & 63) + (b & 63) * 64)]
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz)
  return mix(mix(g(xi, zi), g(xi + 1, zi), u), mix(g(xi, zi + 1), g(xi + 1, zi + 1), u), v)
}
export function height(x, z) {
  const s = Math.abs(x - centre(z))
  const water = toWater(x, z)
  const lake = smooth(-425, -445, z)
  let h = noise(x * 0.16, z * 0.16) * 0.35 * smooth(3.5, 9, s)
  h += smooth(13, 52, s) * (6 + 7 * noise(x * 0.05 + 9, z * 0.05)) * (1 - lake * 0.85)
  h = mix(h, 0, smooth(2.2, 0.2, water))
  return water < 0 ? mix(h, -0.75, smooth(0, -0.5, water)) : h
}

// Flat ground kept clear for buildings: x, z, half sizes, soft shadow strength
const at = (i, side, dz = 0) => [centre(AREA_Z[i] + dz) + side, AREA_Z[i] + dz]
export const place = {
  gate: [0, 0], pavilion: at(1, -9.5, -4), cinema: at(4, -10.5, -6), glasshouse: at(5, 11, -4),
  willow: at(7, -7.5, -7), house: [-7.5, -437],
}
const footprints = [
  { p: [-6.2, 0], w: 3.6, d: 1.4 }, { p: [6.2, 0], w: 3.6, d: 1.4 },
  { p: place.pavilion, w: 5.6, d: 5.6, round: true },
  { p: [place.cinema[0], place.cinema[1]], w: 6.4, d: 4.4 },
  { p: place.glasshouse, w: 4.3, d: 5.8 },
  { p: place.house, w: 3.6, d: 3.2 },
]
export const isClear = (x, z, margin = 0) =>
  footprints.some((f) => Math.abs(x - f.p[0]) < f.w + margin && Math.abs(z - f.p[1]) < f.d + margin)

// ---- planting -----------------------------------------------------------
// species weights per area; index 0 is the forecourt outside the gate
const groves = [
  { cypress: 5, blossom: 2, plane: 1, n: 26 },
  { cypress: 5, plane: 3, blossom: 2, n: 26 },
  { blossom: 6, plane: 1, cypress: 1, n: 18 },
  { plane: 4, cypress: 1, n: 14 },
  { cypress: 6, plane: 2, n: 28 },
  { plane: 3, blossom: 2, cypress: 2, n: 24 },
  { cypress: 1, n: 0 },
  { plane: 2, blossom: 2, n: 22 },
  { cypress: 3, blossom: 1, n: 14 },
]
function plantTrees() {
  const list = [], rnd = seeded(21)
  const free = (x, z, r) => list.every((t) => Math.hypot(t.x - x, t.z - z) > r)
  const add = (kind, x, z, scale) => list.push({ kind, x, z, scale, turn: rnd() * 6.283, variant: Math.floor(rnd() * 2) })
  groves.forEach((g, i) => {
    const kinds = Object.entries(g).filter(([k]) => k !== 'n').flatMap(([k, w]) => Array(w).fill(k))
    for (let n = 0, tries = 0; n < g.n && tries < 900; tries++) {
      const z = AREA_Z[i] + rnd.range(-25, i === 0 ? 34 : 25)
      const near = rnd() < 0.45
      const side = rnd.pick([-1, 1]) * (near ? rnd.range(6.5, 13) : rnd.range(13, 34))
      const x = centre(z) + side, kind = rnd.pick(kinds)
      if (toWater(x, z) < 2.4 || isClear(x, z, 3.2) || !free(x, z, kind === 'cypress' ? 2.6 : 5.2)) continue
      // keep the views to the work open
      if (i === 3 && x > centre(z) + 4 && x < centre(z) + 20 && Math.abs(z + 154) < 13) continue
      if (i === 2 && Math.abs(side) < 9) continue
      if ((i === 1 || i === 4) && side < 0 && side > -18 && z > AREA_Z[i] - 4 && z < AREA_Z[i] + 14) continue
      if (i === 5 && side > 0 && side < 17 && z > AREA_Z[i] - 2 && z < AREA_Z[i] + 14) continue
      if (i === 7 && side < 0 && side > -15 && z > AREA_Z[i] - 6 && z < AREA_Z[i] + 12) continue
      if (z < -434 || (i === 8 && Math.abs(side) < 10 && z < -414)) continue
      add(kind, x, z, rnd.range(0.8, 1.25)); n++
    }
  })
  // formal rows: the gate avenue, the cinema wings, the long pool
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) add('cypress', s * 9.2, 21 - k * 5.4, 1.05)
  for (let k = 0; k < 8; k++) for (const s of [-1, 1]) {
    add('cypress', s * 12.4, -285 - k * 7.6, 1.2)
    if (k % 2) add('blossom', s * 18.5, -287 - k * 7.6, 1.1)
  }
  add('willow', place.willow[0], place.willow[1], 1.2)
  return list
}
export const trees = plantTrees()

// direction the sun comes from at each area (see world/light.js)
export const sunAt = [
  [-0.34, 0.34, -1], [0.75, 0.62, -0.35], [0.45, 1.1, -0.25], [-0.8, 0.5, -0.45], [0.5, 0.8, -0.6],
  [-0.6, 0.45, -0.7], [0.5, 0.3, -1], [0.7, 0.85, 0.1], [0.16, 0.13, -1],
]
export const areaOf = (z) => {
  let best = 0
  AREA_Z.forEach((a, i) => { if (Math.abs(a - z) < Math.abs(AREA_Z[best] - z)) best = i })
  return best
}

// ---- the bake -----------------------------------------------------------
export function bake() {
  const depth = BOUNDS.near - BOUNDS.far, width = BOUNDS.x * 2
  const hw = 256, hh = Math.round(depth * 2)
  const heights = new Uint16Array(hw * hh)
  for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++)
    heights[j * hw + i] = THREE.DataUtils.toHalfFloat(height(((i + 0.5) / hw) * width - BOUNDS.x, BOUNDS.near - ((j + 0.5) / hh) * depth))

  // red: grass, green: wet edge, blue: path, alpha: shade
  const w = 512, h = Math.round(depth * 4), px = new Uint8Array(w * h * 4), S = w / width
  for (let j = 0; j < h; j++) {
    const z = BOUNDS.near - (j + 0.5) / S
    for (let i = 0; i < w; i++) {
      const x = (i + 0.5) / S - BOUNDS.x, o = (j * w + i) * 4
      const water = toWater(x, z), path = onPath(x, z), n = noise(x * 1.7, z * 1.7)
      px[o] = 255 * smooth(0.3, 0.7, water) * (1 - path) * clamp(0.55 + n * 0.8)
      px[o + 1] = 255 * (1 - smooth(-0.1, 1.1, water))
      px[o + 2] = 255 * path
      px[o + 3] = 255
    }
  }
  const stamp = (x, z, rx, rz, strength, round = true, clearGrass = false) => {
    const pad = 1.6, ci = (x + BOUNDS.x) * S, cj = (BOUNDS.near - z) * S
    for (let j = Math.max(0, Math.floor(cj - rz * pad * S)); j < Math.min(h, cj + rz * pad * S); j++)
      for (let i = Math.max(0, Math.floor(ci - rx * pad * S)); i < Math.min(w, ci + rx * pad * S); i++) {
        const dx = Math.abs(i - ci) / S / rx, dz = Math.abs(j - cj) / S / rz
        const d = round ? Math.hypot(dx, dz) : Math.max(dx, dz)
        const o = (j * w + i) * 4
        px[o + 3] *= 1 - strength * (1 - smooth(round ? 0.25 : 0.75, round ? 1.15 : 1.3, d))
        if (clearGrass && d < 1.02) px[o] = 0
      }
  }
  for (const t of trees) {
    const [sx, sy, sz] = sunAt[areaOf(t.z)]
    const canopy = { cypress: [1, 3], blossom: [2.5, 3.4], plane: [3.4, 5], willow: [4.2, 4] }[t.kind]
    const throwBy = Math.min(1.5, canopy[1] / Math.max(0.35, sy * 3)) // low sun, longer shadow
    const n = 3
    for (let k = 0; k <= n; k++) {
      const f = (k / n) * throwBy * 2.2
      stamp(t.x - sx * f, t.z - sz * f, canopy[0] * t.scale, canopy[0] * t.scale, k ? 0.24 : 0.34)
    }
  }
  for (const f of footprints) stamp(f.p[0], f.p[1], f.w, f.d, 0.5, !!f.round, true)

  const map = new THREE.DataTexture(px, w, h, THREE.RGBAFormat)
  const ground = new THREE.DataTexture(heights, hw, hh, THREE.RedFormat, THREE.HalfFloatType)
  for (const t of [map, ground]) { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true }

  const ns = 256, np = new Uint8Array(ns * ns * 4), rnd = seeded(3)
  const base = [8, 16, 32].map((c) => ({ c, v: Array.from({ length: c * c * 4 }, () => rnd()) }))
  for (let j = 0; j < ns; j++) for (let i = 0; i < ns; i++) for (let ch = 0; ch < 4; ch++) {
    let v = 0
    base.forEach(({ c, v: g }, o) => {
      const x = (i / ns) * c, y = (j / ns) * c, xi = Math.floor(x), yi = Math.floor(y)
      const fx = smooth(0, 1, x - xi), fy = smooth(0, 1, y - yi)
      const q = (a, b) => g[(((b % c) * c) + (a % c)) * 4 + ch]
      v += mix(mix(q(xi, yi), q(xi + 1, yi), fx), mix(q(xi, yi + 1), q(xi + 1, yi + 1), fx), fy) * [0.55, 0.3, 0.15][o]
    })
    np[(j * ns + i) * 4 + ch] = 255 * clamp((v - 0.5) * 1.5 + 0.5)
  }
  const noiseTex = new THREE.DataTexture(np, ns, ns, THREE.RGBAFormat)
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping
  noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearMipmapLinearFilter
  noiseTex.generateMipmaps = true; noiseTex.needsUpdate = true
  return { map, ground, noise: noiseTex }
}
