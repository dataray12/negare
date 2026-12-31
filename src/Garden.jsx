// The garden itself: the 3D scene behind, a tall scrolling page in front.
import { Component, useEffect, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { growGarden } from './world/build'
import Director from './world/Director'
import Places from './areas/Places'
import { get, live, set } from './lib/store'
import { startWalk } from './lib/walk'
import Entrance from './ui/Entrance'
import Captions from './ui/Captions'
import Chrome from './ui/Chrome'
import Plain from './ui/Plain'
import CursorTag from './ui/cursor'

THREE.ColorManagement.enabled = false // colours stay exactly as painted

function Warm({ world }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let dead = false
    // compile every shader now, so the walk never stutters
    const shown = []
    world.areas.forEach((g) => { shown.push([g, g.visible]); g.visible = true })
    const ready = gl.compileAsync ? gl.compileAsync(scene, camera) : Promise.resolve()
    shown.forEach(([g, v]) => { g.visible = v })
    Promise.race([ready, new Promise((r) => setTimeout(r, 6000))]).catch(() => {}).then(() => setTimeout(() => { if (!dead && get().phase === 'loading') set({ phase: 'gate' }) }, 350))
    return () => { dead = true }
  }, [])
  return null
}
class Safe extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e) { console.error(e) }
  render() { return this.state.failed ? <Plain /> : this.props.children }
}

export default function Garden() {
  const [world, setWorld] = useState(null), [progress, setProgress] = useState(0), [lost, setLost] = useState(false), root = useRef()
  useEffect(() => { growGarden(setProgress).then(setWorld, (e) => { console.error(e); setLost(true) }) }, [])
  useEffect(() => startWalk(), [])
  useEffect(() => {
    const move = (e) => { live.pointer.x = (e.clientX / innerWidth) * 2 - 1; live.pointer.y = (e.clientY / innerHeight) * 2 - 1 }
    addEventListener('pointermove', move, { passive: true })
    return () => removeEventListener('pointermove', move)
  }, [])
  if (lost) return <Plain />
  return (
    <Safe>
      <div ref={root}>
        <div className="scene" aria-hidden="true">
          {world && (
            <Canvas eventSource={root} eventPrefix="client" flat linear dpr={1} gl={{ antialias: true, powerPreference: 'high-performance', stencil: false, alpha: false }}
              camera={{ fov: 48, near: 0.08, far: 420 }} frameloop="always"
              onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setLost(true) })}>
              <primitive object={world.root} />
              <Places />
              <Director world={world} />
              <Warm world={world} />
            </Canvas>
          )}
        </div>
        <Captions />
        <Chrome />
        <Entrance progress={progress} />
        <CursorTag />
      </div>
    </Safe>
  )
}
