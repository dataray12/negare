import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { site } from '../content/site'
import { useStore } from '../lib/store'
import { enterGarden } from '../lib/walk'
import { startSound } from '../lib/sound'
import { reducedMotion } from '../lib/quality'

export default function Entrance({ progress }) {
  const phase = useStore((s) => s.phase), root = useRef(), line = useRef()
  useEffect(() => { gsap.to(line.current, { strokeDashoffset: 1 - (phase === 'loading' ? progress * 0.94 : 1), duration: 0.9, ease: 'power2.out' }) }, [progress, phase])
  useEffect(() => {
    const q = gsap.utils.selector(root), k = reducedMotion ? 0.01 : 1
    if (phase === 'gate') gsap.timeline({ delay: 0.5 * k })
      .to(q('.loader'), { autoAlpha: 0, duration: 1.6 * k, ease: 'power2.inOut' })
      .set(q('.wordmark'), { visibility: 'visible' }, 0.5 * k)
      .fromTo(q('.letter'), { yPercent: 115, rotate: 7 }, { yPercent: 0, rotate: 0, duration: 1.7 * k, ease: 'power4.out', stagger: 0.07 * k }, 0.5 * k)
      .fromTo(q('.gate-text > *'), { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 1.1 * k, ease: 'power3.out', stagger: 0.12 * k }, 1.15 * k)
    if (phase === 'entering') gsap.timeline()
      .to(q('.gate-text > *'), { opacity: 0, y: -14, duration: 0.6 * k, stagger: 0.05 })
      .to(q('.letter'), { yPercent: -120, duration: 1.2 * k, ease: 'power3.in', stagger: 0.05 * k }, 0.1)
      .set(root.current, { autoAlpha: 0 })
  }, [phase])
  const go = (sound) => { if (sound) startSound(); enterGarden() }
  return (
    <div className="entrance" ref={root} inert={phase !== 'gate'}>
      <div className="gate-scrim" />
      <div className="loader" role="status" aria-label="Loading the garden">
        <svg viewBox="0 0 600 120" aria-hidden="true"><path ref={line} pathLength="1" d="M0 74C46 74 58 36 92 36s34 58 70 58 40-70 84-70 32 78 78 78 46-58 84-58 40 40 74 40 44-24 118-24" /></svg>
        <p>{site.name}</p>
      </div>
      <div className="gate">
        <p className="wordmark" aria-label={site.name}>{[...site.name].map((c, i) => <span className="clip" key={i} aria-hidden="true"><span className="letter">{c}</span></span>)}</p>
        <div className="gate-text">
          <p className="tagline">{site.tagline}</p>
          <p className="what">{site.category}. Our work grows in a garden; come and walk through it.</p>
          <div className="row"><button className="main" onClick={() => go(true)}>Enter with sound</button><button className="link" onClick={() => go(false)}>Enter quietly</button></div>
        </div>
      </div>
    </div>
  )
}
