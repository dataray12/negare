import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { cases, notes, works } from '../content/works'
import { live, set } from '../lib/store'
import { areas } from '../content/areas'
import { holdWalk } from '../lib/walk'
import { Arrow, DRAFT } from './Captions'

const parts = [['objective', 'Objective', 'What the client asked for'], ['process', 'Process', 'Sketches, versions, decisions'], ['tools', 'Tools', 'For example Illustrator, Photoshop, After Effects'], ['result', 'Result', 'What happened once it was in use']]

export default function Viewer({ ids, index, study }) {
  const w = works[ids[index]], c = study && cases[w.id], told = c ? parts.filter(([k]) => c[k] || DRAFT) : [], n = !c && notes[w.id], box = useRef(), before = useRef(document.activeElement)
  const close = () => set({ viewer: null })
  const step = (d) => { const i = (index + d + ids.length) % ids.length; if (ids === areas[0].works) live.wheel += d; set({ viewer: { ids, index: i, study } }) }
  const latest = useRef(); latest.current = { close, step }
  useEffect(() => {
    holdWalk(true); box.current.focus()
    const key = (e) => {
      if (e.key === 'Escape') latest.current.close()
      if (e.target.tagName !== 'VIDEO' && e.key === 'ArrowRight') latest.current.step(1)
      if (e.target.tagName !== 'VIDEO' && e.key === 'ArrowLeft') latest.current.step(-1)
    }
    addEventListener('keydown', key)
    return () => { removeEventListener('keydown', key); holdWalk(false); before.current?.focus?.({ preventScroll: true }) }
  }, [])
  return (
    <motion.div className={`viewer ${c || n ? 'with-case' : ''}`} role="dialog" aria-modal="true" aria-label={w.title} tabIndex="-1" ref={box} data-lenis-prevent
      initial={{ clipPath: 'inset(100% 0% 0% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ clipPath: 'inset(0% 0% 100% 0%)' }} transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1] }}>
      <div className="viewer-top">
        <span aria-live="polite">{index + 1} of {ids.length}</span>
        <button className="link" onClick={close}>Close</button>
      </div>
      <AnimatePresence mode="wait">
        <motion.div className="viewer-body" key={w.id} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] } }} exit={{ opacity: 0, transition: { duration: 0.18 } }}>
          <figure style={{ '--r': w.ratio }}>
            {w.type === 'video' ? <video src={w.full} poster={w.poster} controls autoPlay={!w.sound} loop playsInline muted={!w.sound} preload="metadata" /> : <img src={w.full} alt={`${w.title}. ${w.note}`} />}
          </figure>
          <div className="viewer-text">
            <p className="place">{w.kind}</p>
            <h2>{w.title}</h2>
            <p>{c ? c.seen : w.note}</p>
            {told.length > 0 && <dl>{told.map(([k, name, hint]) => <div key={k}><dt>{name}</dt><dd>{c[k] || <span className="todo"><b>To write</b> {hint}</span>}</dd></div>)}</dl>}
            {n && <dl>{n.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>}
          </div>
        </motion.div>
      </AnimatePresence>
      {ids.length > 1 && <div className="viewer-nav"><button className="round" onClick={() => step(-1)} aria-label="Previous"><Arrow flip /></button><button className="round" onClick={() => step(1)} aria-label="Next"><Arrow /></button></div>}
    </motion.div>
  )
}
