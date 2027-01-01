// The plan of the garden: where the water runs, how the ground rises, where
// trees stand. bake.js turns it into textures that the shaders read, so grass,
// ground and light all agree without real-time shadow maps.
import { seeded, smooth, mix, clamp } from '../lib/random'

export const AREA_Z = [0, -46, -98, -150, -202, -254, -312, -372, -424]
export const BOUNDS = { x: 64, near: 40, far: -500 }
export const WATER_Y = -0.16

const bump = (z, c, w) => Math.exp(-(((z - c) / w) ** 2))
// The rill wanders, but runs straight at the gate, the long pool and the lake.
// The bake asks for the same z a whole row at a time, so the last answer is kept.
const keep = (f) => { let at = NaN, v = 0; return (z) => (z === at ? v : (v = f((at = z)))) }
export const centre = keep((z) =>
  (6.5 * Math.sin(z * 0.046) + 2.2 * Math.sin(z * 0.103 + 1)) *
  clamp(1 - bump(z, 0, 26) - bump(z, -312, 40) - bump(z, -440, 38)))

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
  for (let i = 0; i < pools.length; i++) {
    const p = pools[i], dx = Math.abs(x - p.x), dz = Math.abs(z - p.z)
    if (p.box) { const e = Math.max(dx - p.rx, dz - p.rz); if (e < d) d = e; continue }
    const u = dx / p.rx, v = dz / p.rz, r = Math.min(p.rx, p.rz)
    if ((Math.max(u, v) - 1) * r >= d) continue // cannot be the nearest
    const e = (Math.sqrt(u * u + v * v) - 1) * r
    if (e < d) d = e
  }
  return d
}
// 1 on the walkway, 0 off it
const widen = keep((z) => Math.max(bump(z, -312, 30) * 2.4, bump(z, 13, 13) * 2.4))
export function onPath(x, z) {
  if (z > 24) return 0
  const s = Math.abs(x - centre(z) - PATH - widen(z))
  return 1 - smooth(0.75, 1.05, s)
}

const lattice = seeded(7)
const grid = Float64Array.from({ length: 4096 }, () => lattice())
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi
  const a = xi & 63, b = (xi + 1) & 63, c = (zi & 63) * 64, e = ((zi + 1) & 63) * 64
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz)
  return mix(mix(grid[a + c], grid[b + c], u), mix(grid[a + e], grid[b + e], u), v)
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
export const footprints = [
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
