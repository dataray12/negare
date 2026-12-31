// A piece of work placed in the garden. Images and films keep their exact
// colours; only haze (at a distance) and the reveal touch them.
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { G, common } from '../world/paint'
import { works } from '../content/works'
import { live, openWorks } from '../lib/store'
import { hover } from '../ui/cursor'
import { reducedMotion } from '../lib/quality'

// ---- each area only wakes up when the visitor is close
const Area = createContext({ near: false, index: 0 })
export const useArea = () => useContext(Area)
export function AreaGroup({ index, children }) {
  const ref = useRef(), [near, setNear] = useState(false)
  useFrame(() => {
    const d = live.station - index
    ref.current.visible = d > -1.55 && d < 0.75
    const now = d > -1.7 && d < 1.1
    if (now !== near) setNear(now)
  })
  return <group ref={ref} visible={false}><Area.Provider value={{ near, index }}>{children}</Area.Provider></group>
}

const cache = new Map()
export function useWorkTexture(id, wanted, play = true) {
  const [tex, setTex] = useState(() => cache.get(id) || null)
  useEffect(() => {
    if (!wanted || tex) return
    const w = works[id]; let dead = false
    const done = (t) => { t.anisotropy = 4; cache.set(id, t); if (!dead) setTex(t) }
    if (w.type === 'image') {
      new THREE.TextureLoader().load(w.src, (t) => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; done(t) })
    } else {
      const v = document.createElement('video')
      Object.assign(v, { src: w.src, muted: true, loop: true, playsInline: true, preload: 'auto' })
      v.addEventListener('loadeddata', () => { const t = new THREE.VideoTexture(v); t.generateMipmaps = false; done(t) }, { once: true })
      v.load()
    }
    return () => { dead = true }
  }, [id, wanted, tex])
  useEffect(() => {
    const v = tex?.image
    if (!(v instanceof HTMLVideoElement)) return
    if (wanted && play && !reducedMotion) v.play().catch(() => {}); else v.pause()
    return () => v.pause()
  }, [tex, wanted, play])
  return tex
}

export function artMaterial({ cloth, soft } = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: !!soft, depthWrite: !soft, defines: { ...(cloth && { CLOTH: '' }), ...(soft && { SOFT: '' }) },
    uniforms: { ...G, uTex: { value: null }, uShow: { value: 0 }, uHover: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) }, uDim: { value: 1 } },
    vertexShader: /* glsl */ `
      ${common}
      uniform vec2 uSize; varying vec2 vUv2; varying vec3 vPos; varying float vFold;
      void main() {
        vec3 p = position; vUv2 = uv; vFold = 0.0;
        #ifdef CLOTH
          vec2 at = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz; float gust = 0.35 + clamp(windAt(at).x, 0.0, 2.0) * 0.45;
          float hold = sin(uv.x * 3.14159) * (0.35 + 0.65 * (1.0 - uv.y)); // pinned at the corners
          float belly = hold * gust * 0.32, a = uv.x * 7.0 - uTime * 3.2 + uv.y * 2.0;
          p.z += belly * uSize.x * 0.35 + sin(a) * 0.05 * hold * gust + sin(uv.y * 9.0 - uTime * 2.3) * 0.02 * hold;
          vFold = cos(a) * hold * gust;
        #endif
        vec4 w = modelMatrix * vec4(p, 1.0); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${common}
      uniform sampler2D uTex; uniform float uShow, uHover, uDim; uniform vec2 uSize; varying vec2 vUv2; varying vec3 vPos; varying float vFold;
      void main() {
        // the picture soaks in like ink on damp paper
        float n = texture2D(uNoise, vUv2 * uSize * 0.32).r * 0.6 + distance(vUv2, vec2(0.5)) * 0.75;
        float ink = smoothstep(n, n + 0.12, uShow * 1.35);
        vec3 art = texture2D(uTex, vUv2).rgb;
        vec3 paper = vec3(0.95, 0.90, 0.81) * (uSky * 0.7 + uSunCol * 0.4 + 0.12) + uLampCol * 0.18;
        vec3 col = mix(paper, art * uDim, ink); float a = 1.0;
        #ifdef CLOTH
          col *= 1.0 + vFold * 0.16;
        #endif
        #ifdef SOFT
          vec2 q = abs(vUv2 - 0.5) * 2.0; a = (1.0 - smoothstep(0.62, 0.98, max(q.x, q.y))) * ink; col *= 0.92;
        #endif
        vec3 far = haze(col, vPos);
        gl_FragColor = vec4(mix(col, far, 0.75), a);
      }`,
  })
}

export const fit = (id, w, h) => { const r = works[id].ratio; return r > w / h ? [w, w / r] : [h * r, h] }

export default function Artwork({ id, size, list, index = 0, study, cloth, position, rotation, onSelect, dim = 1, children }) {
  const { near } = useArea(), tex = useWorkTexture(id, near), mesh = useRef(), over = useRef(false)
  const material = useMemo(() => artMaterial({ cloth }), [cloth])
  const [w, h] = size
  useEffect(() => { material.uniforms.uSize.value.set(w, h); material.uniforms.uDim.value = dim }, [w, h, dim])
  useEffect(() => () => material.dispose(), [material])
  const center = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    const u = material.uniforms
    if (tex) u.uTex.value = tex
    mesh.current.getWorldPosition(center)
    const close = Math.hypot(center.x - live.camera.x, center.z - live.camera.z) < 36
    u.uShow.value += ((tex && close ? 1 : 0) - u.uShow.value) * Math.min(1, dt * 1.5)
    const s = mesh.current.scale.x + ((over.current ? 1.025 : 1) - mesh.current.scale.x) * Math.min(1, dt * 7)
    mesh.current.scale.setScalar(s)
  })
  return (
    <group position={position} rotation={rotation}>
      {children}
      <mesh ref={mesh} material={material}
        onClick={(e) => { if (e.delta > 6) return; e.stopPropagation(); hover(null); onSelect ? onSelect() : openWorks(list || [id], index, study) }}
        onPointerOver={(e) => { e.stopPropagation(); over.current = true; hover(works[id].title) }}
        onPointerOut={() => { over.current = false; hover(null) }}>
        <planeGeometry args={[w, h, cloth ? 28 : 1, cloth ? 16 : 1]} />
      </mesh>
    </group>
  )
}
