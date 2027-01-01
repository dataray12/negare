// Draws the plan of the garden into three pictures: what grows where, how high
// the ground is, and a soft noise. Heavy work, so bake.worker.js runs it beside
// the page while everything else loads.
import { DataUtils } from 'three/src/extras/DataUtils.js'
import { seeded, smooth, mix, clamp } from '../lib/random'
import { BOUNDS, areaOf, footprints, height, noise, onPath, sunAt, toWater, trees } from './layout'

export function bake() {
  const depth = BOUNDS.near - BOUNDS.far, width = BOUNDS.x * 2
  const hw = 256, hh = Math.round(depth * 2)
  const heights = new Uint16Array(hw * hh)
  for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++)
    heights[j * hw + i] = DataUtils.toHalfFloat(height(((i + 0.5) / hw) * width - BOUNDS.x, BOUNDS.near - ((j + 0.5) / hh) * depth))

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
  return { map: { data: px, w, h }, ground: { data: heights, w: hw, h: hh }, noise: { data: np, w: ns, h: ns } }
}
