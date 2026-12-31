// The garden's architecture: gate, pavilion, cinema, glasshouse, willow seat,
// lake house. Each building is merged into two or three draw calls.
import * as THREE from 'three'
import { Geo, hex, blend, paint, G, common } from './paint'
import { AREA_Z, centre, height, place } from './layout'
import { seeded } from '../lib/random'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const TAU = Math.PI * 2
const C = {
  plaster: hex('#f1e2cf'), plasterLow: hex('#c9a68f'), marble: hex('#f6efe6'), lapis: hex('#24408e'), turquoise: hex('#2aa7a6'),
  gold: hex('#e3a83a'), vermilion: hex('#d8432c'), wood: hex('#8a5a3c'), woodDark: hex('#54342a'), cream: hex('#fff4df'), rose: hex('#e59a94'),
}
const rise = (a, b, h) => (p) => blend(a, b, Math.min(1, Math.max(0, p.y / h)))

// ---- tiles: an eight-pointed star field drawn once per colourway
function tiles(ground, star, line, dot) {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s
  const x = c.getContext('2d'); x.fillStyle = ground; x.fillRect(0, 0, s, s)
  const starAt = (cx, cy, r, fill) => {
    x.beginPath()
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU + Math.PI / 8, q = k % 2 ? r * 0.76 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q) }
    x.closePath(); x.fillStyle = fill; x.fill(); x.lineWidth = 5; x.strokeStyle = line; x.stroke()
  }
  const flower = (cx, cy, r) => {
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.42, r * 0.17, a, 0, TAU); x.fillStyle = k % 2 ? dot : '#fff6e6'; x.fill() }
    x.beginPath(); x.arc(cx, cy, r * 0.17, 0, TAU); x.fillStyle = '#e3a83a'; x.fill()
  }
  x.lineWidth = 4; x.strokeStyle = line
  for (const [a, b] of [[0, 128], [128, 0], [128, 256], [256, 128]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(128, 128); x.stroke() }
  for (const [cx, cy] of [[0, 0], [s, 0], [0, s], [s, s]]) { starAt(cx, cy, 74, star); flower(cx, cy, 50) }
  starAt(128, 128, 74, star); flower(128, 128, 50)
  for (const [cx, cy] of [[128, 0], [0, 128], [s, 128], [128, s]]) flower(cx, cy, 25)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.repeat.set(1, 1)
  return t
}
let shared
const kit = () => (shared ||= {
  stone: paint({ double: false }), both: paint({ double: true }), cloth: paint({ sway: true, double: true, leaf: true }),
  lapis: paint({ map: tiles('#1d357e', '#2f5fc0', '#e9d9b0', '#5fd0cc'), gloss: 0.35 }),
  sea: paint({ map: tiles('#13837f', '#2fb3ad', '#fbeccb', '#24408e'), gloss: 0.35 }),
  glow: paint({ glow: 1.1 }),
})
const mesh = (geo, material, at) => { const m = new THREE.Mesh(geo.build(), material); m.position.set(...at); return m }

export function archPath(w, spring, apex, shape = new THREE.Shape()) {
  const h = w / 2, r = apex - spring
  shape.moveTo(-h, 0); shape.lineTo(-h, spring)
  shape.bezierCurveTo(-h, spring + r * 0.58, -h * 0.45, apex - r * 0.2, 0, apex)
  shape.bezierCurveTo(h * 0.45, apex - r * 0.2, h, spring + r * 0.58, h, spring)
  shape.lineTo(h, 0); shape.closePath()
  return shape
}
const facade = (w, h, hole, depth, bevel = false) => {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, h), new THREE.Vector2(-w / 2, h)])
  if (hole) s.holes.push(archPath(...hole, new THREE.Path()))
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel, curveSegments: 14 }).translate(0, 0, -depth / 2)
}
// a raised band that follows an arch
const archBand = (w, spring, apex, thick, depth) => {
  const s = archPath(w + thick * 2, spring, apex + thick * 1.4)
  s.holes.push(archPath(w, spring, apex, new THREE.Path()))
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 18 })
}
const dome = (r, h, n = 24) => new THREE.LatheGeometry(Array.from({ length: 15 }, (_, k) => {
  const t = k / 14, bulge = Math.cos(t * Math.PI * 0.5) ** 0.72 * (1 + 0.16 * Math.sin(t * Math.PI))
  return new THREE.Vector2(Math.max(0.001, r * bulge), h * Math.sin(t * Math.PI * 0.5) ** 0.92 + (t === 1 ? h * 0.07 : 0))
}), n)
const lantern = (body, light, x, y, z, s = 1) => {
  light.add(new THREE.SphereGeometry(0.11 * s, 8, 6), { at: [x, y, z], size: [1, 1.35, 1], color: hex('#ffd27a') })
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; body.box(0.012 * s, 0.34 * s, 0.012 * s, [x + Math.cos(a) * 0.125 * s, y, z + Math.sin(a) * 0.125 * s], C.woodDark) }
  body.add(new THREE.ConeGeometry(0.16 * s, 0.16 * s, 6), { at: [x, y + 0.24 * s, z], color: C.gold })
  body.add(new THREE.CylinderGeometry(0.1 * s, 0.06 * s, 0.05 * s, 6), { at: [x, y - 0.18 * s, z], color: C.gold })
}
const rug = (w, d, seed) => {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round((256 * d) / w); const x = c.getContext('2d'), rnd = seeded(seed), H = c.height
  const pal = rnd.pick([['#a62a2a', '#1d2f63', '#e9c98d'], ['#1d3f6e', '#a62a2a', '#efdcae'], ['#7a2140', '#1f6a68', '#f0cf94']])
  x.fillStyle = pal[1]; x.fillRect(0, 0, 256, H); x.fillStyle = pal[0]; x.fillRect(26, 26, 204, H - 52)
  x.strokeStyle = pal[2]; x.lineWidth = 3; for (const i of [8, 20, 30]) x.strokeRect(i, i, 256 - i * 2, H - i * 2)
  x.fillStyle = pal[2]
  for (let i = 0; i < 256; i += 16) for (const y of [14, H - 14]) { x.beginPath(); x.arc(i + 8, y, 3, 0, TAU); x.fill() }
  x.save(); x.translate(128, H / 2)
  for (const [r, f] of [[62, pal[1]], [46, pal[2]], [34, pal[0]], [16, pal[2]]]) { x.beginPath(); for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, q = (k % 2 ? 0.72 : 1) * r; x.lineTo(Math.cos(a) * q, Math.sin(a) * q * 1.2) } x.fillStyle = f; x.fill() }
  x.restore()
  for (let k = 0; k < 46; k++) { const a = 44 + rnd() * 168, b = 42 + rnd() * (H - 84); if (Math.hypot(a - 128, (b - H / 2) / 1.2) < 68) continue; x.fillStyle = rnd.pick([pal[2], pal[1]]); x.beginPath(); x.ellipse(a, b, 5, 2.4, rnd() * 3, 0, TAU); x.fill() }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4
  return new THREE.Mesh(Object.assign(new Geo().add(new THREE.BoxGeometry(w, 0.03, d)).build()), paint({ map: t }))
}
const cushion = (g, x, y, z, turn, color, s = 1) => g.add(new THREE.SphereGeometry(0.3 * s, 12, 8), { at: [x, y + 0.11 * s, z], turn: [0, turn, 0], size: [1.15, 0.42, 0.85], color: (p) => blend(color.map((v) => v * 0.6), color, Math.min(1, (p.y - y) / (0.2 * s))) })

// ---- the marble edge of the rill and the formal pools --------------------
export function makeEdges() {
  const group = new THREE.Group(), stone = paint({ grounded: true })
  const strip = (pts, closed) => {
    const g = new Geo(), w = 0.13
    const ring = pts.map((p, i) => {
      const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length]
      const d = closed ? V(b[0] - a[0], 0, b[1] - a[1]).normalize() : V(0, 0, -1)
      const n = V(-d.z, 0, d.x), at = V(p[0], 0, p[1]), c = C.marble
      const v = (s, y, nn) => g.vert(at.clone().addScaledVector(n, s * w).add(V(0, y, 0)), nn, y > 0 ? c : blend(c, C.plasterLow, 0.6))
      return [v(1, -0.3, n), v(1, 0.055, n), v(1, 0.06, V(0, 1, 0)), v(-1, 0.06, V(0, 1, 0)), v(-1, 0.055, n.clone().negate()), v(-1, -0.3, n.clone().negate())]
    })
    for (let i = 0; i < ring.length - (closed ? 0 : 1); i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; for (const k of [0, 2, 4]) g.quad(a[k], b[k], b[k + 1], a[k + 1]) }
    const m = new THREE.Mesh(g.build(), stone); m.material.side = THREE.DoubleSide; group.add(m)
  }
  const line = (s, z0, z1) => { const p = []; for (let z = z0; z >= z1; z -= 0.8) p.push([centre(z) + s, z]); strip(p) }
  const skip = [[-111.5, -121.5], [-366.5, -375.5]]
  for (const s of [-0.88, 0.88]) {
    let from = 4.4
    for (const [a, b] of [...skip, [-286.8, -337.2]]) { line(s, from, a); from = b }
    line(s, from, -436)
  }
  const rect = (cx, cz, rx, rz) => strip([[cx - rx, cz - rz], [cx + rx, cz - rz], [cx + rx, cz + rz], [cx - rx, cz + rz]].flatMap(([x, z], i, all) => { const [x2, z2] = all[(i + 1) % 4]; return Array.from({ length: 12 }, (_, k) => [x + ((x2 - x) * k) / 12, z + ((z2 - z) * k) / 12]) }), true)
  rect(0, 13, 3.6, 8.5); rect(0, -312, 3.4, 25)
  // round pools are ringed with loose stones instead
  const g = new Geo(), rnd = seeded(9)
  for (const [cx, cz, rx, rz] of [[centre(-117) - 2.6, -117, 3.75, 3.75], [centre(-371) - 2.8, -371, 3.45, 2.85]])
    for (let a = 0; a < TAU; a += rnd.range(0.1, 0.17)) {
      const x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz
      if (Math.abs(x - centre(z)) < 0.75) continue
      g.add(new THREE.IcosahedronGeometry(rnd.range(0.17, 0.32), 1), { at: [x, 0.0, z], turn: [rnd(), rnd() * 6, 0], size: [1.25, 0.62, 1], color: blend(hex('#c9a9b8'), hex('#f0d8c4'), rnd()) })
    }
  group.add(new THREE.Mesh(g.build(), stone))
  return group
}

// ---- gate ---------------------------------------------------------------
export function makeGate() {
  const k = kit(), stone = new Geo(), lapis = new Geo(), sea = new Geo(), light = new Geo(), group = new THREE.Group()
  const wall = rise(C.plasterLow, C.plaster, 4)
  stone.add(facade(9.6, 10.6, [5, 4.4, 7.4], 1.5), { color: wall })
  stone.add(archBand(5, 4.4, 7.4, 0.2, 0.16), { at: [0, 0, 0.72], color: C.marble })
  stone.add(archBand(5, 4.4, 7.4, 0.2, 0.16), { at: [0, 0, -0.88], color: C.marble })
  // tile: a frame around the arch, and the two spandrels above it
  const spandrel = new THREE.Shape([new THREE.Vector2(-3.05, 4.4), new THREE.Vector2(3.05, 4.4), new THREE.Vector2(3.05, 8.4), new THREE.Vector2(-3.05, 8.4)])
  spandrel.holes.push(archPath(5.4, 4.4, 7.68, new THREE.Path()))
  const flat = (shape, geo, z, scale, x = 0) => { const s = new THREE.ShapeGeometry(shape, 18); const u = s.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * scale, u.getY(i) * scale); geo.add(s, { at: [x, 0, z] }) }
  flat(spandrel, lapis, 0.77, 0.62)
  const frame = new THREE.Shape([new THREE.Vector2(-4.25, 0.6), new THREE.Vector2(4.25, 0.6), new THREE.Vector2(4.25, 9.75), new THREE.Vector2(-4.25, 9.75)])
  frame.holes.push(new THREE.Path([new THREE.Vector2(-3.4, 0.6), new THREE.Vector2(3.4, 0.6), new THREE.Vector2(3.4, 8.8), new THREE.Vector2(-3.4, 8.8)]))
  flat(frame, sea, 0.775, 1.18)
  for (const s of [-1, 1]) {
    // wings with a blind arch, then the long garden wall
    stone.add(facade(3.4, 7.2, [2, 3.2, 5], 1.1), { at: [s * 6.4, 0, -0.1], color: wall })
    flat(archPath(2, 3.2, 5), lapis, 0, 0.62, s * 6.4)
    stone.add(archBand(2, 3.2, 5, 0.12, 0.1), { at: [s * 6.4, 0, 0.44], color: C.marble })
    stone.box(30, 3, 0.5, [s * 23, 1.5, -0.3], wall); stone.box(30, 0.16, 0.72, [s * 23, 3.05, -0.3], C.marble)
    sea.add(new THREE.PlaneGeometry(30, 0.42), { at: [s * 23, 2.6, -0.04] })
    stone.add(new THREE.CylinderGeometry(0.42, 0.5, 11.6, 10), { at: [s * 4.95, 5.8, 0.2], color: wall })
    stone.add(dome(0.46, 1.1, 10), { at: [s * 4.95, 11.6, 0.2], color: C.turquoise })
    lantern(stone, light, s * 3.0, 3.6, 1.35, 1.7)
    stone.box(0.05, 0.05, 0.75, [s * 3.0, 4.15, 1.05], C.woodDark)
  }
  for (let x = -4.4; x <= 4.41; x += 0.88) { stone.box(0.5, 0.55, 1.5, [x, 10.88, 0], C.plaster); stone.add(new THREE.ConeGeometry(0.36, 0.34, 4), { at: [x, 11.3, 0], turn: [0, Math.PI / 4, 0], color: C.turquoise }) }
  group.add(mesh(stone, k.stone, [0, 0, 0]), mesh(lapis, k.lapis, [0, 0, 0]), mesh(sea, k.sea, [0, 0, 0]), mesh(light, k.glow, [0, 0, 0]))
  return group
}

// ---- pavilion -----------------------------------------------------------
export function makePavilion() {
  const k = kit(), g = new Geo(), tile = new Geo(), light = new Geo(), group = new THREE.Group(), R = 5, y0 = 0.28
  g.add(new THREE.CylinderGeometry(R + 0.9, R + 1.15, 0.3, 8), { at: [0, 0.08, 0], turn: [0, Math.PI / 8, 0], color: C.marble })
  tile.add(new THREE.CylinderGeometry(R + 0.55, R + 0.6, 0.08, 8), { at: [0, y0, 0], turn: [0, Math.PI / 8, 0] })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + Math.PI / 8, x = Math.cos(a) * R, z = Math.sin(a) * R
    g.add(new THREE.CylinderGeometry(0.11, 0.14, 3, 9), { at: [x, y0 + 1.6, z], color: rise(C.vermilion, C.rose, 3.4) })
    g.add(new THREE.CylinderGeometry(0.27, 0.12, 0.34, 9), { at: [x, y0 + 3.22, z], color: C.gold }); g.add(new THREE.CylinderGeometry(0.2, 0.26, 0.22, 9), { at: [x, y0 + 0.12, z], color: C.marble })
    const m = (i / 8) * TAU, w = 2 * R * Math.sin(Math.PI / 8), d = R * Math.cos(Math.PI / 8)
    g.add(facade(w, 1.75, [w - 0.3, 0.05, 1.25], 0.14), { at: [Math.cos(m) * d, y0 + 3.2, Math.sin(m) * d], turn: [0, Math.PI / 2 - m, 0], color: C.plaster })
    tile.add(new THREE.PlaneGeometry(w, 0.36), { at: [Math.cos(m) * (d + 0.09), y0 + 4.72, Math.sin(m) * (d + 0.09)], turn: [0, Math.PI / 2 - m, 0] })
  }
  g.add(new THREE.CylinderGeometry(R + 0.75, R + 0.95, 0.16, 8), { at: [0, y0 + 5.02, 0], turn: [0, Math.PI / 8, 0], color: C.gold })
  g.add(new THREE.CylinderGeometry(3, 3.4, 0.9, 16), { at: [0, y0 + 5.5, 0], color: C.plaster })
  tile.add(dome(3.15, 3.7), { at: [0, y0 + 5.95, 0] })
  { const u = tile.u; for (let i = u.length - 2 * 15 * 25; i < u.length; i += 2) { u[i] *= 9; u[i + 1] *= 3.4 } }
  g.add(new THREE.SphereGeometry(0.16, 8, 6), { at: [0, y0 + 10.05, 0], color: C.gold }); g.add(new THREE.ConeGeometry(0.06, 0.8, 6), { at: [0, y0 + 10.5, 0], color: C.gold })
  lantern(g, light, 0, 3.5, 0, 2.2); g.box(0.02, 1.4, 0.02, [0, 4.8, 0], C.woodDark)
  group.add(mesh(g, k.both, [0, 0, 0]), mesh(tile, k.sea, [0, 0, 0]), mesh(light, k.glow, [0, 0, 0]))
  group.position.set(place.pavilion[0], height(...place.pavilion), place.pavilion[1])
  return group
}

// ---- windy meadow: spinning wheels, streamers and a hanging mobile -------
// keeps poles out of the view between the visitor and each sail
const VIEWS = [[2.4, -142, 8, -148.6], [-0.4, -148.6, -7, -155.6], [2, -155.4, 7.6, -162.4]]
const blocks = (s, z) => VIEWS.some(([ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1.05, Math.max(0, ((s - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(s - ax - dx * t, z - az - dz * t) < 0.9 + 2.3 * t })
export function makeMeadow() {
  const group = new THREE.Group(), k = kit(), rnd = seeded(31), poles = new Geo(), spin = [], z0 = AREA_Z[3]
  const colors = ['#e8402f', '#ffd23f', '#2aa7a6', '#f7a8b8', '#3f64d8', '#fff4df'].map(hex)
  for (let i = 0; i < 17; i++) {
    let z, s; do { z = z0 + rnd.range(-17, 15); s = rnd.pick([-1, 1]) * rnd.range(4.2, 14) } while (blocks(s, z))
    const x = centre(z) + s, y = height(x, z), h = rnd.range(1.2, 3.6), r = rnd.range(0.26, 0.62), g = new Geo()
    poles.tube([V(x, y - 0.1, z), V(x + 0.02, y + h, z)], [0.035, 0.022], 6, C.cream)
    const a = rnd.pick(colors), b = rnd.pick(colors), n = 6
    for (let q = 0; q < n; q++) {
      const t = (q / n) * TAU, u = V(Math.cos(t), Math.sin(t), 0), w = V(-u.y, u.x, 0), c = q % 2 ? a : b
      const o = g.vert(V(0, 0, 0), V(0, 0, 1), c), p1 = g.vert(u.clone().multiplyScalar(r), V(0, 0, 1), c), p2 = g.vert(u.clone().multiplyScalar(r * 0.62).addScaledVector(w, r * 0.5).add(V(0, 0, r * 0.28)), w, c.map((v) => v * 0.82))
      g.i.push(o, p1, p2)
    }
    g.add(new THREE.SphereGeometry(r * 0.12, 8, 6), { color: C.gold })
    const m = mesh(g, k.both, [x, y + h, z + 0.05]); m.rotation.y = rnd.range(-0.5, 0.5); spin.push({ m, s: rnd.range(1.6, 3.6) * (rnd() < 0.5 ? -1 : 1) }); group.add(m)
  }
  // streamers: long strips that ripple along their length
  const silk = new Geo()
  for (let i = 0; i < 9; i++) {
    let z = z0 + 14 - i * 4.1, s = i % 2 ? 4.4 : -3.9; while (blocks(s, z) || blocks(s + 1.5, z)) s += Math.sign(s) * 0.5
    const x = centre(z) + s, y = height(x, z), h = 4.4 + (i % 3) * 0.7
    poles.tube([V(x, y - 0.1, z), V(x, y + h, z)], [0.05, 0.03], 7, rise(C.vermilion, C.cream, h)); poles.add(new THREE.SphereGeometry(0.09, 8, 6), { at: [x, y + h, z], color: C.gold })
    for (let q = 0; q < 2; q++) {
      const c = colors[(i + q * 3) % 6], n = 22, L = 3.4 - q * 0.7; let last
      for (let j = 0; j <= n; j++) {
        const t = j / n, w = 0.17 * (1 - t * 0.75), at = V(x + t * L, y + h - 0.2 - q * 0.42, z), nn = V(0, 0.2, 1).normalize()
        const a = silk.vert(at.clone().add(V(0, w, 0)), nn, c, t, [t, i + q * 0.37]), b = silk.vert(at.add(V(0, -w, 0)), nn, c, t, [t, i + q * 0.37])
        if (last) silk.quad(last[0], a, b, last[1]); last = [a, b]
      }
    }
  }
  const ripple = paint({ double: true, leaf: true })
  ripple.vertexShader = ripple.vertexShader.replace('vCol = vec3(1.0);', `
    float g1 = clamp(windAt(w.xz).x * 0.6 + 0.35, 0.15, 1.4), tt = uTime * 5.5 - aSway * 9.0 + uv.y * 7.0;
    w.y += sin(tt) * 0.26 * aSway + (g1 - 1.0) * aSway * 1.5; w.z += cos(tt * 0.8) * 0.42 * aSway; w.x -= (1.0 - g1) * aSway * 0.9;
    n = normalize(vec3(cos(tt) * 0.8, 0.3, 1.0)); vCol = vec3(1.0);`)
  group.add(mesh(silk, ripple, [0, 0, 0]), mesh(poles, k.stone, [0, 0, 0]))
  group.userData.update = (t, dt) => { for (const { m, s } of spin) m.rotation.z += s * dt * G.uWind.value * 1.5 }
  return group
}
// masts that hold a sail of the given size; the sail itself is an Artwork
export function makeMasts(w, h, lift) {
  const g = new Geo()
  for (const s of [-1, 1]) {
    g.tube([V(s * (w / 2 + 0.28), -0.3, 0), V(s * (w / 2 + 0.2), lift + h + 0.55, 0)], [0.075, 0.045], 8, rise(C.woodDark, C.wood, 3)); g.add(new THREE.SphereGeometry(0.11, 8, 6), { at: [s * (w / 2 + 0.2), lift + h + 0.6, 0], color: C.gold })
    for (const y of [lift + h - 0.04, lift + 0.06]) g.tube([V(s * (w / 2 + 0.22), y + 0.1, 0), V(s * (w / 2 - 0.02), y, 0)], [0.012, 0.012], 4, C.cream)
  }
  return mesh(g, kit().stone, [0, 0, 0])
}

// ---- night cinema -------------------------------------------------------
export function makeCinema() {
  const group = new THREE.Group(), k = kit(), g = new Geo(), light = new Geo(), soft = new Geo(), rnd = seeded(12)
  // one folding frame with two tall leaves, on a low stage
  g.box(7.4, 0.3, 2.2, [0, 0.12, -0.3], rise(C.woodDark, C.wood, 0.3))
  for (const s of [-1, 1]) {
    const x = s * 1.52
    for (const [w, h, ax, ay] of [[0.12, 5, -1.36, 2.76], [0.12, 5, 1.36, 2.76], [2.84, 0.12, 0, 5.22], [2.84, 0.12, 0, 0.36]]) g.box(w, h, 0.14, [x + ax, ay, 0], C.woodDark)
    g.add(archBand(2.6, 0.1, 0.75, 0.09, 0.1), { at: [x, 5.25, -0.05], color: C.gold })
  }
  // strings of lanterns from the frame to the trees
  const poles = [[-4.6, 7, 1], [4.9, 6.8, 1.5], [-5.3, 6, 8.2], [6.1, 6.2, 8]]
  for (const [x, h, z] of poles) g.tube([V(x, -0.4, z), V(x, h, z)], [0.06, 0.04], 6, C.woodDark)
  for (const [a, b] of [[0, 2], [1, 3], [0, 1], [2, 3]]) {
    const A = V(poles[a][0], poles[a][1], poles[a][2]), B = V(poles[b][0], poles[b][1], poles[b][2]), pts = Array.from({ length: 13 }, (_, i) => { const p = A.clone().lerp(B, i / 12); p.y -= Math.sin((i / 12) * Math.PI) * 0.8; return p })
    g.tube(pts, pts.map(() => 0.008), 3, C.woodDark)
    for (let i = 1; i < 12; i += 2) lantern(g, light, pts[i].x, pts[i].y - 0.3, pts[i].z, 0.72)
  }
  const colors = [C.vermilion, C.lapis, C.turquoise, C.gold, C.rose]
  for (let i = 0; i < 13; i++) cushion(soft, -3 + (i % 5) * 1.45 + rnd.range(-0.2, 0.2), 0.05, 3.3 + Math.floor(i / 5) * 1.25 + rnd.range(-0.15, 0.15), rnd() * 6, colors[i % 5], rnd.range(0.95, 1.3))
  for (const [x, z, s] of [[-1.7, 4.3, 1], [1.8, 4.5, 2]]) { const r = rug(3.3, 2.5, s); r.position.set(x, 0.05, z); r.rotation.y = 0.08 * (s - 1.5); group.add(r) }
  // tea on a low brass tray
  g.add(new THREE.CylinderGeometry(0.42, 0.38, 0.05, 18), { at: [0.1, 0.32, 3.1], color: C.gold }); g.add(new THREE.CylinderGeometry(0.05, 0.12, 0.28, 8), { at: [0.1, 0.16, 3.1], color: C.woodDark })
  g.add(new THREE.SphereGeometry(0.12, 10, 8), { at: [0.05, 0.45, 3.05], color: C.cream }); for (const [x, z] of [[0.3, 3.2], [0.28, 2.95], [-0.15, 3.3]]) g.add(new THREE.CylinderGeometry(0.045, 0.03, 0.08, 8), { at: [x, 0.39, z], color: C.turquoise })
  group.add(mesh(g, k.stone, [0, 0, 0]), mesh(soft, k.stone, [0, 0, 0]), mesh(light, k.glow, [0, 0, 0]))
  return group
}

// ---- glasshouse ---------------------------------------------------------
export function makeGlasshouse() {
  const group = new THREE.Group(), k = kit(), g = new Geo(), light = new Geo(), glass = new Geo(), W = 4.2, D = 5.6, H = 3.1, iron = hex('#e9e4d6'), rnd = seeded(8)
  // the long side faces the walk (-x); it has an open bay in the middle
  const bar = (a, b, r = 0.035) => g.tube([a, b], [r, r], 4, iron)
  const roof = (x) => H + 1.75 * Math.sqrt(Math.max(0, 1 - (x / W) ** 2))
  const xs = Array.from({ length: 13 }, (_, i) => -W * Math.cos((i / 12) * Math.PI))
  for (let i = 0; i <= 8; i++) {
    const z = -D + (i / 8) * D * 2, end = i % 8 === 0
    bar(V(-W, 0, z), V(-W, H, z), i === 3 || i === 5 ? 0.06 : 0.04); bar(V(W, 0, z), V(W, H, z))
    for (let j = 0; j < 12; j++) bar(V(xs[j], roof(xs[j]), z), V(xs[j + 1], roof(xs[j + 1]), z), end ? 0.05 : 0.03)
    if (end) for (let j = 1; j < 12; j++) bar(V(xs[j], 0, z), V(xs[j], roof(xs[j]), z), 0.026)
  }
  for (const y of [0.75, H]) { bar(V(W, y, -D), V(W, y, D)); for (const s of [-1, 1]) bar(V(-W, y, s * D), V(-W, y, y === H ? 0 : (s * D) / 4)); for (const s of [-1, 1]) bar(V(-W, y, s * D), V(W, y, s * D)) }
  for (let j = 1; j < 12; j += 1) bar(V(xs[j], roof(xs[j]), -D), V(xs[j], roof(xs[j]), D), 0.022)
  g.box(W * 2 + 0.4, 0.16, D * 2 + 0.4, [0, 0.0, 0], C.marble)
  for (const s of [-1, 1]) g.box(0.16, 0.5, D * 0.74, [-W, 0.3, s * D * 0.63], C.plaster)
  g.box(0.16, 0.5, D * 2, [W, 0.3, 0], C.plaster); for (const s of [-1, 1]) g.box(W * 2, 0.5, 0.16, [0, 0.3, s * D], C.plaster)
  const pane = (a, b, c, d, n) => { const v = [a, b, c, d].map((p) => glass.vert(p, n, [1, 1, 1])); glass.quad(...v) }
  for (let j = 0; j < 12; j++) { const n = V(xs[j] / W, 1, 0).normalize(); pane(V(xs[j], roof(xs[j]), -D), V(xs[j + 1], roof(xs[j + 1]), -D), V(xs[j + 1], roof(xs[j + 1]), D), V(xs[j], roof(xs[j]), D), n) }
  for (const s of [-1, 1]) pane(V(-W, 0.5, s * D), V(W, 0.5, s * D), V(W, H, s * D), V(-W, H, s * D), V(0, 0, s))
  // work table, shelf, pots and hanging baskets
  g.box(1.1, 0.07, 3.6, [-0.6, 0.86, 0.1], C.wood); for (const [x, z] of [[-1.05, -1.6], [-0.15, -1.6], [-1.05, 1.8], [-0.15, 1.8]]) g.box(0.07, 0.8, 0.07, [x, 0.45, z], C.woodDark)
  g.box(0.5, 0.06, 8.6, [3.3, 0.8, 0], C.wood)
  for (let i = 0; i < 26; i++) {
    const shelf = i < 14, z = shelf ? -4.2 + i * 0.65 : rnd.range(-5, 5), x = shelf ? 3.3 : rnd.pick([-3.4, -2.9, 2.5]), y = shelf ? 0.83 : 0.08, r = rnd.range(0.1, 0.2) * (shelf ? 1 : 1.5)
    if (!shelf && x < 0 && Math.abs(z) < 2.6) continue
    g.add(new THREE.CylinderGeometry(r, r * 0.7, r * 1.7, 10), { at: [x, y + r * 0.85, z], color: rnd.pick([hex('#c4694a'), C.turquoise, C.cream, C.lapis]) })
    const n = Math.round(rnd.range(7, 13)), tall = rnd.range(0.35, 0.85) * (shelf ? 0.8 : 1.6), c = rnd.pick(['#2f7a4a', '#4c9a4e', '#79b24f', '#1f6a58'].map(hex))
    for (let q = 0; q < n; q++) g.petal(V(x, y + r * 1.6, z), (q / n) * TAU + rnd(), { from: rnd.range(0.9, 1.45), to: rnd.range(-0.5, 0.5), length: tall * rnd.range(0.7, 1.1), width: 0.1 * (shelf ? 1 : 1.7), cup: 0.2, inner: c.map((v) => v * 0.55), outer: c, rows: 4, point: 0.8 })
  }
  for (const [z, x] of [[-3.6, 1.2], [-1.9, 2.2], [2.1, 2], [3.7, 1]]) {
    const y = 3.1; g.box(0.012, 1.5, 0.012, [x, y + 0.75, z], C.woodDark); g.add(new THREE.SphereGeometry(0.22, 10, 6, 0, TAU, Math.PI / 2, Math.PI / 2), { at: [x, y, z], color: C.wood })
    for (let q = 0; q < 16; q++) g.petal(V(x, y, z), q * 0.7, { from: 0.8, to: -1.5, length: rnd.range(0.5, 1), width: 0.08, cup: 0.15, inner: hex('#2f7a4a'), outer: hex('#9ccf72'), rows: 5, point: 0.8 })
  }
  for (const z of [-2.6, 0, 2.6]) { lantern(g, light, 0.2, 3.35, z, 1.5); g.box(0.012, 1.2, 0.012, [0.2, 4.15, z], C.woodDark) }
  const pane2 = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: G,
    vertexShader: 'varying vec3 vPos, vNor; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vPos = w.xyz; vNor = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${common} varying vec3 vPos, vNor; void main() { vec3 v = normalize(vPos - cameraPosition), n = normalize(vNor); if (dot(n, v) > 0.0) n = -n; float f = pow(1.0 - abs(dot(v, n)), 3.0); vec3 r = reflect(v, n); vec3 c = mix(uHorizon, uZenith, clamp(r.y, 0.0, 1.0)) + uSunCol * pow(max(dot(r, uSun), 0.0), 40.0); float streak = smoothstep(0.56, 0.62, texture2D(uNoise, vPos.zy * 0.12).r) * 0.06; gl_FragColor = vec4(haze(c, vPos), 0.08 + 0.5 * f + streak); }`,
  })
  const gm = mesh(glass, pane2, [0, 0, 0]); gm.renderOrder = 7
  group.add(mesh(g, k.both, [0, 0, 0]), mesh(light, k.glow, [0, 0, 0]), gm)
  group.position.set(place.glasshouse[0], height(...place.glasshouse) + 0.05, place.glasshouse[1])
  return group
}
// a mug and a T-shirt that carry the studio's own artwork
export function mugGeometry() {
  const body = new Geo(), wrap = new THREE.CylinderGeometry(0.2, 0.19, 0.42, 40, 1, true)
  body.add(new THREE.CylinderGeometry(0.188, 0.18, 0.41, 32, 1, true), { color: C.cream }); body.add(new THREE.CircleGeometry(0.19, 32), { at: [0, -0.2, 0], turn: [Math.PI / 2, 0, 0], color: C.cream })
  body.add(new THREE.TorusGeometry(0.194, 0.009, 6, 40), { at: [0, 0.21, 0], turn: [Math.PI / 2, 0, 0], color: hex('#2a1013') })
  body.add(new THREE.TorusGeometry(0.115, 0.024, 8, 20, Math.PI * 1.1), { at: [0, 0, 0.17], turn: [0, -Math.PI / 2, Math.PI * 1.45], size: [1, 1.1, 1], color: hex('#2a1013') })
  body.add(new THREE.CircleGeometry(0.184, 28), { at: [0, 0.13, 0], turn: [-Math.PI / 2, 0, 0], color: hex('#3c1d12') })
  return { body: body.build(), wrap }
}
export function shirtGeometry() {
  const s = new THREE.Shape(), P = [[-0.2, 0.62], [-0.32, 0.58], [-0.68, 0.34], [-0.55, 0.1], [-0.38, 0.2], [-0.37, -0.62], [0.37, -0.62], [0.38, 0.2], [0.55, 0.1], [0.68, 0.34], [0.32, 0.58], [0.2, 0.62]]
  P.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.quadraticCurveTo(0, 0.44, -0.2, 0.62)
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.03, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -0.01)
  return new Geo().add(g, { color: hex('#1a1216') }).build()
}
export function makeRail() { // the rail and hanger for the shirt, and the mug's plinth
  const g = new Geo()
  g.tube([V(0, 0.95, 0), V(0, 0.75, 0)], [0.012, 0.012], 5, C.gold); g.tube([V(-0.3, 0.6, 0), V(0, 0.76, 0), V(0.3, 0.6, 0)], [0.016, 0.02, 0.016], 6, C.wood)
  return g.build()
}

// ---- the long pool: a slab of stone for each selected project ------------
export function makeSlab(w, h) {
  const g = new Geo(), t = 0.24
  g.box(w + 0.7, h + 0.75, t, [0, 0, 0], (p) => blend(hex('#3a3350'), hex('#59486a'), p.y / h + 0.5)); g.box(w + 1.2, 0.34, 1.1, [0, -h / 2 - 0.5, 0], C.marble)
  g.box(w + 0.78, 0.07, t + 0.08, [0, h / 2 + 0.4, 0], C.gold)
  return mesh(g, kit().stone, [0, 0, 0])
}

// ---- under the willow ---------------------------------------------------
export function makeRest() {
  const group = new THREE.Group(), k = kit(), g = new Geo(), light = new Geo(), rnd = seeded(4)
  // a low wooden daybed, a drawing board, brushes and tea
  g.box(3.1, 0.12, 2.1, [0, 0.42, 0], C.wood)
  for (const [x, z] of [[-1.4, -0.9], [1.4, -0.9], [-1.4, 0.9], [1.4, 0.9]]) g.add(new THREE.CylinderGeometry(0.09, 0.06, 0.42, 8), { at: [x, 0.2, z], color: C.vermilion })
  for (let i = 0; i < 13; i++) g.add(new THREE.CylinderGeometry(0.026, 0.026, 0.42, 6), { at: [-1.45 + i * 0.242, 0.68, -0.98], color: C.woodDark })
  g.box(3.1, 0.07, 0.09, [0, 0.9, -0.98], C.wood)
  const r = rug(2.9, 1.9, 3); r.position.y = 0.5; group.add(r)
  cushion(g, -1.05, 0.52, -0.55, 0.2, C.lapis, 1.2); cushion(g, -0.45, 0.52, -0.62, -0.3, C.gold, 1.05); cushion(g, 1.1, 0.52, -0.55, 0.5, C.rose, 1.1)
  g.box(0.72, 0.03, 0.52, [0.35, 0.68, 0.25], C.cream, [-0.35, 0.35, 0]); g.box(0.76, 0.03, 0.56, [0.345, 0.66, 0.245], C.woodDark, [-0.35, 0.35, 0])
  g.add(new THREE.CylinderGeometry(0.07, 0.06, 0.17, 10), { at: [1.05, 0.6, 0.35], color: C.turquoise })
  for (let i = 0; i < 6; i++) { const a = i * 1.1; g.tube([V(1.05, 0.62, 0.35), V(1.05 + Math.cos(a) * 0.06, 0.92 + rnd() * 0.1, 0.35 + Math.sin(a) * 0.06)], [0.007, 0.006], 4, C.wood); g.add(new THREE.ConeGeometry(0.013, 0.05, 5), { at: [1.05 + Math.cos(a) * 0.063, 0.96, 0.35 + Math.sin(a) * 0.063], color: rnd.pick([C.vermilion, C.lapis, C.gold]) }) }
  g.add(new THREE.CylinderGeometry(0.24, 0.22, 0.03, 16), { at: [-0.55, 0.53, 0.5], color: C.gold }); g.add(new THREE.SphereGeometry(0.1, 10, 8), { at: [-0.6, 0.63, 0.48], color: C.lapis }); g.add(new THREE.CylinderGeometry(0.04, 0.028, 0.07, 8), { at: [-0.42, 0.58, 0.58], color: C.cream })
  g.box(0.9, 0.12, 0.45, [0.9, 0.14, 1.45], C.marble)
  lantern(g, light, -1.9, 1.55, 0.7, 1.1)
  g.tube([V(-2.2, -0.2, 0.7), V(-2.18, 1.9, 0.7), V(-1.9, 2.0, 0.7)], [0.04, 0.03, 0.02], 6, C.woodDark)
  group.add(mesh(g, k.both, [0, 0, 0]), mesh(light, k.glow, [0, 0, 0]))
  const x = centre(-377) - 6.4; group.position.set(x, height(x, -377), -377); group.rotation.y = 0.95
  return group
}

// ---- the house by the lake ----------------------------------------------
export function makeHouse() {
  const group = new THREE.Group(), k = kit(), g = new Geo(), tile = new Geo(), light = new Geo(), W = 3.1, D = 2.6
  const at = place.house, wall = rise(C.plasterLow, C.plaster, 2.5)
  g.box(W * 2 + 1.6, 0.22, D * 2 + 1.6, [0, 0.35, 0], C.wood)
  for (let x = -3.6; x <= 3.61; x += 1.8) for (const z of [-3, 0, 3]) g.add(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 7), { at: [x, -0.7, z], color: C.woodDark })
  for (const s of [-1, 1]) {
    g.add(facade(W * 2, 3.1, null, 0.18), { at: [0, 0.45, s * D], color: wall }); g.add(facade(D * 2, 3.1, null, 0.18), { at: [s * W, 0.45, 0], turn: [0, Math.PI / 2, 0], color: wall })
  }
  const window3 = (w, sp, ap, pos, turn) => {
    light.add(new THREE.ShapeGeometry(archPath(w, sp, ap), 12), { at: pos, turn, color: hex('#ffb95c') })
    g.add(archBand(w, sp, ap, 0.1, 0.09), { at: pos, turn, color: C.turquoise })
    const out = V(0, 0, 0.05).applyEuler(new THREE.Euler(...turn)), side = V(1, 0, 0).applyEuler(new THREE.Euler(...turn))
    for (const x of [-w / 4, 0, w / 4]) g.box(0.03, ap * 0.93, 0.03, [pos[0] + out.x + side.x * x, pos[1] + ap * (x ? 0.42 : 0.48), pos[2] + out.z + side.z * x], C.woodDark, turn)
    for (const y of [0.35, 0.65]) g.box(w, 0.03, 0.03, [pos[0] + out.x, pos[1] + ap * y, pos[2] + out.z], C.woodDark, turn)
  }
  for (const x of [-1.9, 1.9]) window3(1, 1.05, 1.6, [x, 1.05, D + 0.1], [0, 0, 0])
  window3(1.25, 1.65, 2.35, [0, 0.47, D + 0.1], [0, 0, 0])
  for (const z of [-1.25, 1.25]) window3(1.05, 1.05, 1.6, [W + 0.1, 1.05, z], [0, Math.PI / 2, 0])
  // wide eaves on slim posts, tiled roof, small lantern room
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(new THREE.CylinderGeometry(0.06, 0.08, 3.1, 7), { at: [x * (W + 0.65), 2, z * (D + 0.65)], color: C.vermilion })
  g.box(W * 2 + 1.9, 0.14, D * 2 + 1.9, [0, 3.62, 0], C.gold)
  tile.add(new THREE.CylinderGeometry(2.0, 5.3, 1.35, 4, 1), { at: [0, 4.36, 0], turn: [0, Math.PI / 4, 0], size: [1, 1, 0.88] })
  { const u = tile.u; for (let i = 0; i < u.length; i += 2) { u[i] *= 16; u[i + 1] *= 2.2 } }
  g.add(new THREE.CylinderGeometry(1.1, 1.2, 0.9, 8), { at: [0, 5.4, 0], color: C.plaster }); g.add(new THREE.CylinderGeometry(1.35, 1.35, 0.1, 8), { at: [0, 5.86, 0], color: C.gold })
  g.add(dome(1.2, 1.5, 16), { at: [0, 5.9, 0], color: C.turquoise }); g.add(new THREE.ConeGeometry(0.05, 0.6, 6), { at: [0, 7.75, 0], color: C.gold })
  for (const [x, z] of [[-3.7, 3.2], [3.7, 3.2], [3.7, -3.2], [0, 3.35]]) lantern(g, light, x, 3.05, z, 1)
  group.add(mesh(g, k.both, [0, 0, 0]), mesh(tile, k.sea, [0, 0, 0]), mesh(light, k.glow, [0, 0, 0]))
  group.position.set(at[0], 0, at[1]); group.rotation.y = 0.12
  // the jetty, and paper boats carrying candles
  const p = new Geo(), boats = new THREE.Group(), glow = new Geo()
  for (let z = -429.5; z > -446; z -= 0.34) p.box(2.1, 0.07, 0.3, [2.7, 0.2, z], blend(C.wood, C.plasterLow, (Math.abs(z * 3.7) % 1) * 0.5))
  for (let z = -431; z > -446; z -= 3) for (const s of [-1, 1]) { p.add(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 7), { at: [2.7 + s * 1.05, -0.35, z], color: C.woodDark }) }
  const rnd = seeded(15), hull = new Geo()
  for (const s of [-1, 1]) { hull.leaf(V(0, 0.02, -0.26), V(s * 0.05, 0.18, 1).normalize(), V(s * 0.6, 0.8, 0).normalize(), 0.55, 0.3, C.cream, 0) }
  hull.leaf(V(0, 0.02, -0.24), V(0, 0, 1), V(1, 0, 0), 0.48, 0.26, hex('#ffd9a0'), 0)
  glow.add(new THREE.SphereGeometry(0.05, 7, 5), { at: [0, 0.12, 0], size: [1, 1.5, 1], color: hex('#ffd27a') })
  const hg = hull.build(), gg = glow.build()
  for (let i = 0; i < 16; i++) { const b = new THREE.Group(); b.add(new THREE.Mesh(hg, k.both), new THREE.Mesh(gg, k.glow)); b.position.set(rnd.range(-13, 17), -0.14, rnd.range(-441, -462)); if (Math.abs(b.position.x - 2.7) < 1.6 && b.position.z > -447) b.position.x += 3.4; b.rotation.y = rnd() * 6; b.userData.k = rnd() * 6; boats.add(b) }
  const whole = new THREE.Group(); whole.add(group, mesh(p, k.stone, [0, 0, 0]), boats)
  whole.userData.update = (t) => boats.children.forEach((b) => { const q = b.userData.k; b.position.y = -0.14 + Math.sin(t * 0.9 + q) * 0.012; b.rotation.z = Math.sin(t * 0.8 + q) * 0.05; b.rotation.y += Math.sin(t * 0.1 + q) * 0.0006 })
  return whole
}
