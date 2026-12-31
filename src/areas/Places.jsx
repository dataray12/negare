// The eight places, and how the work is shown in each.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import Artwork, { AreaGroup, artMaterial, fit, useArea, useWorkTexture } from './Artwork'
import { areas } from '../content/areas'
import { live, openWorks } from '../lib/store'
import { Geo, blend, hex, paint } from '../world/paint'
import { centre, height, place } from '../world/layout'
import { makeCinema, makeGate, makeGlasshouse, makeHouse, makeMasts, makeMeadow, makePavilion, makeRail, makeRest, makeSlab, mugGeometry, shirtGeometry } from '../world/buildings'
import { hover } from '../ui/cursor'
import { clamp } from '../lib/random'

const TAU = Math.PI * 2
function Built({ make }) {
  const object = useMemo(() => make(), [make])
  useFrame((s, dt) => object.userData.update?.(s.clock.elapsedTime, Math.min(dt, 0.05)))
  return <primitive object={object} />
}
const at = (side, z, y = 0) => { const x = centre(z) + side; return [x, height(x, z) + y, z] }

// 01: a wheel of badges turns inside the pavilion
function Wheel() {
  const list = areas[0].works, n = list.length, ring = useRef(), turn = useRef(0), arms = useRef([])
  useFrame((_, dt) => {
    const auto = clamp((live.step - 2.3) / 2.1) * 3 // scrolling turns it a little too
    turn.current += (live.wheel + auto - turn.current) * Math.min(1, dt * 3.4)
    ring.current.rotation.y = (turn.current / n) * TAU
    arms.current.forEach((g, i) => {
      if (!g) return
      let d = Math.abs((((i - turn.current) % n) + n) % n); d = Math.min(d, n - d)
      const f = Math.max(0, 1 - d), k = f * f * (3 - 2 * f)
      g.position.x = 2.95 + k * 0.85; g.position.y = 1.72 + k * 0.05 + Math.sin(live.step * 2 + i) * 0.03; g.scale.setScalar(0.86 + k * 0.52)
    })
  })
  return (
    <group position={[place.pavilion[0], height(...place.pavilion), place.pavilion[1]]}>
      <group ref={ring}>
        {list.map((id, i) => {
          const [w, h] = fit(id, 1.95, 1.2)
          return (
            <group key={id} rotation-y={-(i / n) * TAU}>
              <group ref={(g) => (arms.current[i] = g)}>
                <Artwork id={id} size={[w, h]} rotation={[0, Math.PI / 2, 0]} list={list} index={i}
                  onSelect={() => { const now = Math.round(turn.current), off = ((i - now) % n + n) % n; if (off === 0) openWorks(list, i); else live.wheel += off > n / 2 ? off - n : off }}>
                  <mesh position={[0, 0, -0.03]} material={frameMat()}><boxGeometry args={[w + 0.09, h + 0.09, 0.05]} /></mesh>
                </Artwork>
              </group>
            </group>
          )
        })}
      </group>
    </group>
  )
}
let frame
const frameMat = () => (frame ||= (() => { const m = paint({ colors: false, glow: 0.05 }); m.vertexShader = m.vertexShader.replace('vCol = vec3(1.0);', 'vCol = vec3(0.89, 0.66, 0.23);'); return m })())

// 02: pictures that open like flowers
function bloomGeometry(ratio, tint, size) {
  const g = new Geo(), rx = ratio > 1 ? 1 : ratio, ry = ratio > 1 ? 1 / ratio : 1, base = hex(tint)
  const pale = blend(base, [1, 1, 1], 0.55)
  ;[[15, 0.5, 0.02, 0.62, 0.34, 0], [12, 0.44, 0.45, 0.46, 0.27, 0.21]].forEach(([n, start, to, length, width, off], ring) => {
    for (let k = 0; k < n; k++) g.petal(new THREE.Vector3(0, ring * 0.02, 0), ((k + off * n / TAU) / n) * TAU, { from: 0.35 + to, to: to - 0.35, length, width, cup: 0.16, inner: ring ? pale : base.map((v) => v * 0.62), outer: ring ? base : pale, sway: 0.02, rows: 5, point: 0.55, start })
  })
  const geo = g.build(); geo.rotateX(Math.PI / 2); geo.scale(rx * size, ry * size, size * 0.8)
  return geo
}
const BLOOMS = [
  ['crowned-soldier', -4.2, -92.3, 3.1, '#d8432c', 0.62], ['emote-rage', 6.2, -95.8, 2.1, '#f5a13c', -0.75],
  ['jaun', -4.6, -101.6, 2.9, '#7a4fc0', 0.62], ['emote-storm', 6.4, -105.8, 2.1, '#3f78e0', -0.75], ['emote-stitches', -4.4, -109.8, 2.1, '#f0703a', 0.62],
  ['where-imagination', 6.2, -115, 2.9, '#e8a63a', -0.75],
]
function Bloom({ id, side, z, size, tint, yaw, index }) {
  const list = areas[1].works, [w, h] = fit(id, size, size), ref = useRef(), open = useRef(0), pos = useMemo(() => at(side, z), [side, z])
  const lift = h / 2 + size * 0.3 + 0.35
  const parts = useMemo(() => {
    const stalk = new Geo(), v = (x, y, q) => new THREE.Vector3(x, y, q), green = hex('#2f7a45')
    stalk.tube([v(0.2, -0.2, -0.3), v(-0.12, lift * 0.4, -0.34), v(0, lift, -0.16)], [0.1, 0.075, 0.06], 8, (p) => blend(green.map((c) => c * 0.6), green, p.y / lift))
    for (let k = 0; k < 7; k++) stalk.petal(v(0.1 - (k % 2) * 0.15, 0.02 + k * 0.05, -0.3), k * 0.95, { from: 1.2, to: -0.25, length: size * 0.62, width: 0.34, cup: 0.2, inner: green.map((c) => c * 0.5), outer: hex('#8cc260'), rows: 6, point: 0.75 })
    return { bloom: bloomGeometry(w / h, tint, Math.max(w, h)), stalk: stalk.build(), mat: paint({ double: true, leaf: true, sway: true, glow: 0.24 }), green: paint({ double: true, leaf: true, sway: false }) }
  }, [])
  useFrame((s, dt) => {
    const near = Math.hypot(pos[0] - live.camera.x, pos[2] - live.camera.z) < 15 ? 1 : 0.25
    open.current += (near - open.current) * Math.min(1, dt * 1.5)
    const t = s.clock.elapsedTime, k = open.current
    ref.current.rotation.set(Math.sin(t * 0.6 + index) * 0.015, yaw + Math.sin(t * 0.45 + index * 2) * 0.03, Math.sin(t * 0.5 + index * 3) * 0.018)
    ref.current.children[1].scale.set(0.55 + k * 0.45, 0.55 + k * 0.45, 2.2 - k * 1.2)
  })
  return (
    <group position={pos}><group ref={ref} rotation-y={yaw}>
      <mesh geometry={parts.stalk} material={parts.green} />
      <mesh geometry={parts.bloom} material={parts.mat} position={[0, lift, -0.14]} />
      <Artwork id={id} size={[w, h]} position={[0, lift, Math.max(w, h) * 0.2]} list={list} index={index}>
        <mesh position={[0, 0, -0.025]} material={frameMat()}><boxGeometry args={[w + 0.07, h + 0.07, 0.03]} /></mesh>
      </Artwork>
    </group></group>
  )
}

// 03: films printed on sails
const SAILS = [['vtuber', 8, -148.6, 4.6, -0.85], ['overlay', -7, -155.6, 4.5, 0.8], ['chibi', 7.6, -162.4, 3.9, -0.8]]
function Sail({ id, side, z, width, yaw, index }) {
  const [w, h] = fit(id, width, width), masts = useMemo(() => makeMasts(w, h, 0.95), [w, h]), pos = useMemo(() => at(side, z), [side, z])
  return <group position={pos} rotation-y={yaw}><primitive object={masts} /><Artwork cloth id={id} size={[w, h]} position={[0, 0.95 + h / 2, 0]} list={areas[2].works} index={index} /></group>
}

// 05: a mug and a shirt you can turn
function Turnable({ children, position, title, rest = 0, hint = 'Drag to turn' }) {
  const ref = useRef(), s = useRef({ v: 0, drag: false, x: 0, still: 9 }).current
  useEffect(() => {
    const move = (e) => { if (!s.drag) return; s.v = (e.clientX - s.x) * 0.9; s.still = 0; ref.current.rotation.y += (e.clientX - s.x) * 0.011; s.x = e.clientX }
    const up = () => { s.drag = false }
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [])
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05), r = ref.current.rotation
    if (s.drag) return
    s.still += dt; s.v *= Math.exp(-dt * 1.6); r.y += s.v * dt
    // left alone for a while, it turns its printed side back to the visitor
    if (s.still > 2.5) { let off = (rest + Math.sin(clock.elapsedTime * 0.5) * 0.4 - r.y) % TAU; if (off > Math.PI) off -= TAU; if (off < -Math.PI) off += TAU; r.y += off * Math.min(1, dt * 1.2) }
  })
  return <group position={position} ref={ref} onPointerDown={(e) => { e.stopPropagation(); s.drag = true; s.x = e.clientX }} onPointerOver={(e) => { e.stopPropagation(); hover(`${title}: ${hint.toLowerCase()}`) }} onPointerOut={() => hover(null)}>{children}</group>
}
const MUG_FRONT = -0.35
function Mug({ position }) {
  const { near } = useArea(), tex = useWorkTexture('golden-state-retriever', near)
  const { body, wrap } = useMemo(mugGeometry, []), solid = useMemo(() => paint({ double: true, gloss: 0.4 }), [])
  const print = useMemo(() => {
    const m = paint({ colors: false, map: new THREE.Texture(), gloss: 0.35, glow: 0.35 })
    m.fragmentShader = m.fragmentShader.replace('texture2D(uTex, vUv2)', 'texture2D(uTex, vec2(fract(vUv2.x * 2.0), vUv2.y * 0.92 + 0.04))'); return m
  }, [])
  useEffect(() => { if (tex) print.uniforms.uTex.value = tex }, [tex])
  return <Turnable position={position} title="Golden State Retriever mug" rest={MUG_FRONT}><group scale={1.25}><mesh geometry={body} material={solid} />{tex && <mesh geometry={wrap} material={print} />}</group></Turnable>
}
function Shirt({ position }) {
  const { near } = useArea(), tex = useWorkTexture('shogunspudd', near), cloth = useMemo(() => paint({ double: true }), [])
  const geo = useMemo(shirtGeometry, []), rail = useMemo(makeRail, []), print = useMemo(() => artMaterial({ soft: true }), [])
  useEffect(() => { if (tex) { print.uniforms.uTex.value = tex; print.uniforms.uShow.value = 1 } }, [tex])
  return <Turnable position={position} title="ShogunSpudd shirt" rest={-Math.PI / 2}><mesh geometry={geo} material={cloth} /><mesh geometry={rail} material={cloth} />{tex && <mesh material={print} position={[0, 0.02, 0.092]}><planeGeometry args={[0.74, 0.42]} /></mesh>}</Turnable>
}
function Shelf({ id, size, position, index }) {
  const [w, h] = fit(id, ...size)
  return <Artwork id={id} size={[w, h]} position={position} rotation={[0, -Math.PI / 2, 0]} list={areas[4].works} index={index}><mesh position={[0, 0, -0.04]} material={frameMat()}><boxGeometry args={[w + 0.1, h + 0.1, 0.06]} /></mesh></Artwork>
}

// 06: slabs beside the long pool
const SLABS = [['grandlax', -4.9, -295.4, 3.9, 0.72], ['crowned-soldier', 4.9, -304.4, 3.4, -0.72], ['jaun', -4.8, -313.6, 3.1, 0.72], ['overlay', 4.9, -323.4, 3.9, -0.72]]
function Slab({ id, x, z, size, yaw, index }) {
  const [w, h] = fit(id, size, Math.min(size, 3.1)), slab = useMemo(() => makeSlab(w, h), [w, h])
  return <group position={[x, h / 2 + 0.6, z]} rotation-y={yaw}><primitive object={slab} /><Artwork id={id} size={[w, h]} position={[0, 0, 0.135]} list={areas[5].works} index={index} study /></group>
}

export default function Places() {
  const cinema = [place.cinema[0], height(...place.cinema) + 0.02, place.cinema[1]], glass = [place.glasshouse[0], height(...place.glasshouse) + 0.05, place.glasshouse[1]]
  return (
    <>
      <AreaGroup index={0}><Built make={makeGate} /></AreaGroup>
      <AreaGroup index={1}><Built make={makePavilion} /><Wheel /></AreaGroup>
      <AreaGroup index={2}>{BLOOMS.map(([id, side, z, size, tint, yaw], i) => <Bloom key={id} {...{ id, side, z, size, tint, yaw }} index={i} />)}</AreaGroup>
      <AreaGroup index={3}><Built make={makeMeadow} />{SAILS.map(([id, side, z, width, yaw], i) => <Sail key={id} {...{ id, side, z, width, yaw }} index={i} />)}</AreaGroup>
      <AreaGroup index={4}>
        <group position={cinema} rotation-y={0.95}>
          <Built make={makeCinema} />
          <Artwork id="cola" size={[2.6, 4.62]} position={[-1.52, 2.76, 0.02]} list={areas[3].works} index={0} />
          <Artwork id="runway" size={[2.6, 4.62]} position={[1.52, 2.76, 0.02]} list={areas[3].works} index={1} />
        </group>
      </AreaGroup>
      <AreaGroup index={5}>
        <Built make={makeGlasshouse} />
        <group position={glass}>
          <Shelf id="mucho" size={[1.86, 1.75]} position={[1.7, 1.9, -0.17]} index={0} />
          <Shelf id="etc-menu" size={[0.6, 0.62]} position={[-0.62, 1.24, 0.6]} index={1} />
          <Shelf id="seals" size={[0.88, 1.6]} position={[1.7, 1.77, 1.36]} index={2} />
          <Shelf id="saral-chai" size={[1.42, 0.81]} position={[1.7, 3.12, -0.39]} index={3} />
          <Shelf id="night-gardener" size={[1.36, 0.81]} position={[1.7, 3.12, 1.16]} index={4} />
          <Mug position={[-0.75, 1.17, -0.2]} />
          <Shirt position={[-0.55, 1.68, -1.35]} />
        </group>
      </AreaGroup>
      <AreaGroup index={6}>{SLABS.map(([id, x, z, size, yaw], i) => <Slab key={id} {...{ id, x, z, size, yaw }} index={i} />)}</AreaGroup>
      <AreaGroup index={7}><Built make={makeRest} /></AreaGroup>
      <AreaGroup index={8}><Built make={makeHouse} /></AreaGroup>
    </>
  )
}
