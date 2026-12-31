// Grows the whole garden, piece by piece, so the loading line can move.
import * as THREE from 'three'
import { bake } from './layout'
import { G } from './paint'
import { makeGround, makeGrass, makeSky, makeWater } from './land'
import { makePlants } from './plants'
import { makeLife } from './life'
import { makeEdges } from './buildings'

let growing
export function growGarden(onProgress) {
  return (growing ||= (async () => {
    // wait for a paint, but never stall in a background tab
    const breathe = (v) => new Promise((r) => { onProgress(v); const id = setTimeout(r, 60); requestAnimationFrame(() => setTimeout(() => { clearTimeout(id); r() }, 0)) })
    await breathe(0.04)
    const tex = bake(); G.uMap.value = tex.map; G.uGround.value = tex.ground; G.uNoise.value = tex.noise
    await breathe(0.35)
    const root = new THREE.Group(), ground = makeGround(); await breathe(0.48)
    const { areas, perches } = makePlants(); await breathe(0.8)
    const grass = makeGrass(), water = makeWater(), sky = makeSky(), life = makeLife(perches), edges = makeEdges()
    // the pools mirror only what is near and tall: grass and insects are left out
    let kept = []
    water.hidden = (on) => {
      grass.visible = life.group.visible = !on
      if (on) { kept = areas.filter((g) => g.visible && Math.abs(g.userData.z - water.userData.z) > 48); kept.forEach((g) => { g.visible = false }) }
      else kept.forEach((g) => { g.visible = true })
    }
    root.add(ground, grass, water, sky, life.group, edges, ...areas)
    await breathe(0.92)
    return { root, ground, grass, water, sky, life, areas }
  })())
}
