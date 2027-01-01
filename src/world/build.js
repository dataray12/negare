// Grows the whole garden, piece by piece, so the cup can fill.
import * as THREE from 'three'
import { G } from './paint'
import { startPlan } from './plan'
import { makeGround, makeGrass, makeSky, makeWater } from './land'
import { makePlants } from './plants'
import { makeLife } from './life'
import { makeEdges } from './buildings'

function textures({ map, ground, noise }) {
  const m = new THREE.DataTexture(map.data, map.w, map.h, THREE.RGBAFormat)
  const g = new THREE.DataTexture(ground.data, ground.w, ground.h, THREE.RedFormat, THREE.HalfFloatType)
  const n = new THREE.DataTexture(noise.data, noise.w, noise.h, THREE.RGBAFormat)
  for (const t of [m, g]) t.minFilter = t.magFilter = THREE.LinearFilter
  n.wrapS = n.wrapT = THREE.RepeatWrapping; n.magFilter = THREE.LinearFilter; n.minFilter = THREE.LinearMipmapLinearFilter; n.generateMipmaps = true
  for (const t of [m, g, n]) t.needsUpdate = true
  G.uMap.value = m; G.uGround.value = g; G.uNoise.value = n
}

let growing
export function growGarden(onProgress) {
  return (growing ||= (async () => {
    const plan = startPlan()
    // wait for a paint, but never stall in a background tab
    const breathe = (v) => new Promise((r) => { onProgress(v); const id = setTimeout(r, 60); requestAnimationFrame(() => setTimeout(() => { clearTimeout(id); r() }, 0)) })
    await breathe(0.3)
    const root = new THREE.Group(), ground = makeGround(); await breathe(0.4)
    const { areas, perches } = makePlants(); await breathe(0.6)
    const grass = makeGrass(), water = makeWater(), sky = makeSky(), life = makeLife(perches), edges = makeEdges()
    // the pools mirror only what is near and tall: grass and insects are left out
    let kept = []
    water.hidden = (on) => {
      grass.visible = life.group.visible = !on
      if (on) { kept = areas.filter((g) => g.visible && Math.abs(g.userData.z - water.userData.z) > 48); kept.forEach((g) => { g.visible = false }) }
      else kept.forEach((g) => { g.visible = true })
    }
    root.add(ground, grass, water, sky, life.group, edges, ...areas)
    await breathe(0.75)
    textures(await plan)
    await breathe(0.88)
    return { root, ground, grass, water, sky, life, areas }
  })())
}
