// The quiet interface: name, sound, all work, and a plan of the garden.
import { useEffect, useRef } from 'react'
import { areas } from '../content/areas'
import { site } from '../content/site'
import { live, set, useStore } from '../lib/store'
import { goTo } from '../lib/walk'
import { AREA_Z, centre } from '../world/layout'
import { toggleSound } from '../lib/sound'

const H = 300, zy = (z) => ((-z + 4) / 452) * H, zx = (z) => 20 + centre(z) * 1.35
const rill = Array.from({ length: 90 }, (_, i) => { const z = -(i / 89) * 446; return `${i ? 'L' : 'M'}${zx(z).toFixed(1)} ${zy(z).toFixed(1)}` }).join('')

export default function Chrome() {
  const area = useStore((s) => s.area), phase = useStore((s) => s.phase), sound = useStore((s) => s.sound), me = useRef()
  useEffect(() => {
    const id = setInterval(() => { if (me.current) me.current.setAttribute('transform', `translate(${zx(live.camera.z)} ${zy(Math.min(0, live.camera.z))})`) }, 60)
    return () => clearInterval(id)
  }, [])
  const on = phase === 'walking'
  return (
    <>
      <header className={`chrome ${on ? 'on' : ''}`} inert={!on}>
        <button className="mark" onClick={() => goTo(0)} aria-label={`${site.name}, back to the gate`}>{site.name}</button>
        <div className="row">
          <button className="link" onClick={() => set({ panel: 'index' })}>All work</button>
          <SoundButton sound={sound} />
        </div>
      </header>
      <nav className={`plan ${on ? 'on' : ''} ${area >= 0 ? `at-${areas[area].id}` : ''}`} inert={!on} aria-label="Garden plan">
        <svg viewBox={`0 0 40 ${H}`} aria-hidden="true">
          <path d={rill} /><rect x={zx(-312) - 4} y={zy(-287)} width="8" height={zy(-337) - zy(-287)} rx="1.500" /><path className="lake" d={`M4 ${H + 2}a16 13 0 0 1 32 0z`} />
          <g ref={me} className="me"><circle r="5.500" /><circle r="2" /></g>
        </svg>
        <ol>{areas.map((a, i) => <li key={a.id} style={{ top: `${(zy(AREA_Z[i + 1]) / H) * 100}%` }}><button className={area === i ? 'now' : ''} aria-current={area === i ? 'location' : undefined} onClick={() => goTo(a.go)}><span>{a.short}</span></button></li>)}</ol>
      </nav>
      <div className="veil" aria-hidden="true" />
    </>
  )
}
export function SoundButton({ sound }) {
  return <button className={`sound ${sound ? 'playing' : ''}`} aria-pressed={sound} onClick={toggleSound}><i aria-hidden="true"><b /><b /><b /><b /></i>{sound ? 'Sound on' : 'Sound off'}</button>
}
