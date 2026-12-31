// Runs once per frame: moves the camera along the rail, sets the light of the
// hour, and keeps the frame rate steady.
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { G } from './paint'
import { skyAt } from './light'
import { OUTSIDE, railAt, stationOf } from './rail'
import { areaOf, place } from './layout'
import { get, live, set } from '../lib/store'
import { areas } from '../content/areas'
import { clamp, mix, smooth } from '../lib/random'
import { quality, reducedMotion, tier } from '../lib/quality'

const dir = new THREE.Vector3(), look = new THREE.Vector3(), touch = new THREE.Vector3(), swing = { x: 0, y: 0 }
const lamps = { 4: [place.cinema[0] + 1.5, 3.6, place.cinema[1] + 4, 15], 5: [place.glasshouse[0], 3.2, place.glasshouse[1], 13], 8: [place.house[0] + 2.5, 3, place.house[1] + 4.5, 17] }
const lampCol = [1.0, 0.62, 0.28]

export default function Director({ world }) {
  const { camera, gl, size, setDpr } = useThree()
  const clock = useRef({ t: 0, slow: 0, fast: 0, dpr: 1, frames: 0, sum: 0, warm: 0 }).current

  useEffect(() => {
    const max = Math.min(devicePixelRatio || 1, quality.dpr[1])
    clock.dpr = max; setDpr(max)
    if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) window.__garden = { live, G, world, gl, clock, camera, tier }
  }, [])
  useEffect(() => {
    const portrait = size.width / size.height < 0.95
    camera.fov = portrait ? clamp((Math.atan((Math.tan(0.42) * 1.12) / (size.width / size.height)) * 360) / Math.PI, 48, 80) : 48
    camera.near = 0.08; camera.far = 420
  }, [size])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05), c = clock
    c.t += dt * (reducedMotion ? 0.35 : 1)
    // ---- camera
    const s = railAt(live.step), e = live.enter, still = reducedMotion ? 0 : 1
    swing.x += (live.pointer.x - swing.x) * Math.min(1, dt * 2.6); swing.y += (live.pointer.y - swing.y) * Math.min(1, dt * 2.6)
    const ease = e * e * (3 - 2 * e)
    const x = mix(OUTSIDE.eye[0], s[1], smooth(0.35, 1, e)), y = mix(OUTSIDE.eye[1], s[2], ease) + Math.sin(ease * Math.PI) * 0.7, z = mix(OUTSIDE.eye[2], s[3], ease)
    look.set(mix(OUTSIDE.look[0], s[4], ease), mix(OUTSIDE.look[1], s[5], ease), mix(OUTSIDE.look[2], s[6], smooth(0, 0.8, e)))
    const breath = still * 0.025
    camera.position.set(x + Math.sin(c.t * 0.31) * breath + swing.x * 0.22 * still, y + Math.sin(c.t * 0.43) * breath - swing.y * 0.1 * still, z)
    camera.lookAt(look)
    camera.rotateY(-swing.x * 0.045 * still); camera.rotateX(-swing.y * 0.028 * still)
    const wide = size.width / size.height > 1.15
    const dx = wide ? s[7] * ease : 0, dy = wide ? 0 : 0.13 * ease * (get().area >= 0 ? 1 : 0.4)
    c.dx = (c.dx ?? 0) + (dx - (c.dx ?? 0)) * Math.min(1, dt * 3); c.dy = (c.dy ?? 0) + (dy - (c.dy ?? 0)) * Math.min(1, dt * 3)
    camera.setViewOffset(size.width, size.height, -c.dx * size.width, c.dy * size.height, size.width, size.height)
    camera.updateMatrixWorld(); camera.getWorldDirection(dir)
    live.camera.x = camera.position.x; live.camera.y = camera.position.y; live.camera.z = camera.position.z
    live.station = stationOf(camera.position.z + Math.min(0, dir.z) * 3)

    // ---- light of the hour
    const sky = skyAt(live.station), v = (u, a) => u.value.set(a[0], a[1], a[2])
    v(G.uSun, sky.dir); v(G.uSunCol, sky.sun); v(G.uSky, sky.sky); v(G.uEarth, sky.earth); v(G.uFog, sky.fog); v(G.uHorizon, sky.horizon)
    v(G.uMiddle, sky.middle); v(G.uZenith, sky.zenith); v(G.uHills, sky.hills); v(G.uRoot, sky.root); v(G.uTip, sky.tip)
    G.uHaze.value = sky.haze; G.uNight.value = sky.night; G.uWind.value = sky.wind; G.uTime.value = c.t
    const lamp = lamps[areaOf(camera.position.z + dir.z * 8)]
    if (lamp) G.uLamp.value.set(...lamp)
    const flick = sky.lamp * (0.92 + 0.08 * Math.sin(c.t * 9) * Math.sin(c.t * 5.3))
    G.uLampCol.value.set(lampCol[0] * flick, lampCol[1] * flick, lampCol[2] * flick)

    // ---- where the pointer touches the ground: grass leans away from it
    touch.set(live.pointer.x, -live.pointer.y, 0.5).unproject(camera).sub(camera.position).normalize()
    const reach = touch.y < -0.03 ? Math.min(14, (camera.position.y - 0.1) / -touch.y) : 0
    const tx = camera.position.x + touch.x * reach, tz = camera.position.z + touch.z * reach, T = G.uTouch.value
    T.x += (tx - T.x) * Math.min(1, dt * 7); T.z += (tz - T.z) * Math.min(1, dt * 7)
    T.w += ((reach > 0 && reach < 13 ? 1 : 0) - T.w) * Math.min(1, dt * 4)

    // ---- world
    world.water.userData.z = camera.position.z - 12
    const { grass, sky: dome, life, areas: groups, ground, water } = world
    dome.position.set(camera.position.x, 0, camera.position.z)
    grass.update(camera, dir)
    groups.forEach((g) => { const d = g.userData.z - camera.position.z; g.visible = d < 30 && d > -quality.view })
    ground.children.forEach((m, i) => { const zc = 40 - i * 45 - 22; m.visible = zc - camera.position.z < 40 && zc - camera.position.z > -160 })
    life.uScale.value = gl.domElement.height * 0.9
    life.update(c.t, dt, camera, dir)
    const near = Math.max(1 - Math.abs(camera.position.z - 14) / 26, 1 - Math.abs(camera.position.z + 308) / 38, 1 - Math.abs(camera.position.z + 440) / 34)
    const m = water.material.uniforms.uMirror
    m.value = quality.mirror && !c.noMirror ? smooth(0, 0.3, near) * 0.92 : 0
    water.material.uniforms.uCalm.value = 0.55 + G.uWind.value * 0.4

    // ---- interface: which area are we in?
    if (get().phase === 'walking') {
      const i = areas.findIndex((a) => live.step >= a.t[0] && live.step <= a.t[1])
      if (i !== get().area) set({ area: i })
    }

    // ---- governor: trade pixels, then grass and reflections, for smoothness
    if (document.hidden || delta > 0.4 || live.hold) return
    c.warm += delta
    if (c.warm < 2.5) return
    c.sum += delta; c.frames++
    if (c.sum > 1.2) {
      const ms = (c.sum / c.frames) * 1000; c.ms = ms; c.sum = 0; c.frames = 0
      if (ms > 19.5) { c.slow++; c.fast = 0 } else if (ms < 17.6) { c.fast++; c.slow = 0 } else { c.slow = c.fast = 0 }
      const [lo, hi] = quality.dpr, top = Math.min(devicePixelRatio || 1, hi)
      if (c.slow >= 2) {
        c.slow = 0; c.wait = c.tried ? Math.min(40, (c.wait || 2) * 2) : c.wait; c.tried = false // the last raise was too much: wait longer before the next
        if (c.dpr > lo + 0.02) { c.dpr = Math.max(lo, c.dpr * (ms > 28 ? 0.8 : 0.9)); setDpr(c.dpr) }
        else if (!c.noMirror && quality.mirror) c.noMirror = true
        else grass.geometry.instanceCount = Math.max(3500, Math.round(grass.geometry.instanceCount * 0.8))
      } else if (c.fast >= (c.wait || 2) && c.dpr < top) { c.fast = 0; c.tried = true; c.dpr = Math.min(top, c.dpr * 1.12); setDpr(c.dpr) }
    }
  }, -1)
  return null
}
