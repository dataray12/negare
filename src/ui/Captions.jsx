import { useEffect, useState } from 'react'
import { areas } from '../content/areas'
import { about, site } from '../content/site'
import { cases, works } from '../content/works'
import { live, openWorks, useStore } from '../lib/store'
import { LAST } from '../world/rail'
import { STEP } from '../lib/walk'
import Rise from './Rise'
import Contact from './Contact'

// which piece the visitor is passing: -1 while the area's name is showing
function useStop(area, active) {
  const [stop, setStop] = useState(-1)
  useEffect(() => {
    if (!active || !area.stops) return
    const id = setInterval(() => {
      const first = area.stops[0][0] - 0.42
      let now = -1
      if (live.step > first) area.stops.forEach(([t], i) => { if (Math.abs(live.step - t) < Math.abs(live.step - area.stops[Math.max(0, now)][0]) || now < 0) now = i })
      setStop(now)
    }, 120)
    return () => clearInterval(id)
  }, [active, area])
  return stop
}
const Name = ({ area, words = area.lines || area.name.split(' ') }) => <h2>{words.map((w, i) => <span className="line" key={i}><span data-rise="big">{w}</span></span>)}</h2>
const Place = ({ area }) => <p className="place" data-rise>{area.place}</p>

function Wheel({ area }) {
  const [front, setFront] = useState(0), n = area.works.length
  useEffect(() => {
    const id = setInterval(() => { const auto = Math.min(1, Math.max(0, (live.step - 2.3) / 2.1)) * 3; setFront((((Math.round(live.wheel + auto) % n) + n) % n)) }, 150)
    return () => clearInterval(id)
  }, [n])
  const w = works[area.works[front]]
  return (
    <div className="wheel" data-rise>
      <div className="wheel-now" aria-live="polite"><strong>{w.title}</strong><p>{w.note}</p></div>
      <div className="row">
        <button className="round" onClick={() => { live.wheel -= 1 }} aria-label="Previous logo"><Arrow flip /></button>
        <button className="round" onClick={() => { live.wheel += 1 }} aria-label="Next logo"><Arrow /></button>
        <button className="link" onClick={() => openWorks(area.works, front)}>Look closer</button>
      </div>
    </div>
  )
}
export const Arrow = ({ flip }) => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style={flip && { transform: 'scaleX(-1)' }}><path d="M4 12c5-.6 9-.6 15 0M13.5 6c1.5 3 3.2 4.8 5.5 6-2.3 1.2-4 3-5.5 6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>

function Area({ area, active }) {
  const stop = useStop(area, active)
  if (area.id === 'about') return (
    <Rise show={active} className="cap cap-about side-left" id={area.id} aria-label={area.name}>
      <Place area={area} />
      <h2 className="quiet"><span className="line"><span data-rise="big">A studio that starts</span></span><span className="line"><span data-rise="big">with a drawing.</span></span></h2>
      {about.text.map((t) => <p data-rise key={t}>{t}</p>)}
      <p className="skills" data-rise>{about.skills.join(', ')}.</p>
    </Rise>
  )
  if (area.id === 'contact') return (
    <Rise show={active} className="cap cap-contact side-left" id={area.id} aria-label={area.name}><Place area={area} /><Name area={area} /><Contact /></Rise>
  )
  return (
    <>
      <Rise show={active && stop < 0} className={`cap cap-${area.id} ${area.id === 'products' ? 'side-right' : area.stops ? 'side-low' : 'side-left'}`} id={area.id} aria-label={area.name}>
        <Place area={area} />
        <Name area={area} />
        <p data-rise>{area.text}</p>
        {area.id === 'branding' && <Wheel area={area} />}
        {(area.id === 'film' || area.id === 'products') && <ul className="list" data-rise>{area.works.map((id, i) => <li key={id}><button onClick={() => openWorks(area.works, i)}><strong>{works[id].title}</strong><span>{works[id].kind}</span></button></li>)}</ul>}
      </Rise>
      {area.stops?.map(([, side], i) => {
        const id = area.works[i], w = works[id], study = area.id === 'selected'
        return (
          <Rise key={id} show={active && stop === i} as="article" className={`cap piece side-${side} ${study ? 'piece-study' : ''}`} aria-label={w.title}>
            <p className="place" data-rise>{w.kind}</p>
            <h3><span className="line"><span data-rise="big">{w.title}</span></span></h3>
            <p data-rise>{w.note}</p>
            <button className="link" data-rise onClick={() => openWorks(area.works, i, study)}>{study && (DRAFT || cases[id]?.objective || cases[id]?.process || cases[id]?.result) ? 'Read the case' : w.type === 'video' ? 'Watch' : 'Look closer'}</button>
          </Rise>
        )
      })}
    </>
  )
}
// reminders for the owner, never shown on the live site
export const DRAFT = import.meta.env.DEV

export default function Captions() {
  const area = useStore((s) => s.area), phase = useStore((s) => s.phase)
  const [hint, setHint] = useState(true)
  useEffect(() => { if (area >= 0) setHint(false) }, [area])
  return (
    <main>
      <div className="walk" style={{ height: `${LAST * STEP + 100}vh` }} />
      <div className="captions">
        <div className={`scrim ${area >= 0 ? `on scrim-${areas[area].id}` : ''}`} />
        {areas.map((a, i) => <Area key={a.id} area={a} active={phase === 'walking' && area === i} />)}
        <Rise show={phase === 'walking' && hint} as="div" className="hint"><p data-rise>Scroll to follow the water</p><i data-rise aria-hidden="true" /></Rise>
      </div>
      <h1 className="sr">{site.name}, {site.category}</h1>
    </main>
  )
}
