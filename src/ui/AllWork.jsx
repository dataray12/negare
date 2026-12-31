// Every piece as a plain list, for visitors in a hurry.
import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { areas } from '../content/areas'
import { works } from '../content/works'
import { openWorks, set } from '../lib/store'
import { holdWalk } from '../lib/walk'

export default function AllWork({ hidden }) {
  const groups = areas.slice(0, 5), all = groups.flatMap((a) => a.works), [show, setShow] = useState(all[0]), box = useRef()
  const open = useRef(hidden); open.current = hidden
  useEffect(() => {
    holdWalk(true); box.current.focus()
    const key = (e) => { if (e.key === 'Escape' && !open.current) set({ panel: null }) }
    addEventListener('keydown', key)
    return () => { removeEventListener('keydown', key); holdWalk(false) }
  }, [])
  useEffect(() => { if (!hidden) holdWalk(true) }, [hidden])
  const w = works[show]
  return (
    <motion.div className="all" role="dialog" aria-modal="true" aria-label="All work" tabIndex="-1" ref={box} inert={hidden} data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <div className="viewer-top"><span>All work</span><button className="link" onClick={() => set({ panel: null })}>Back to the garden</button></div>
      <div className="all-body">
        <div>{groups.map((a) => (
          <section key={a.id}><h2>{a.name}</h2>
            <ul>{a.works.map((id) => <li key={id}><button onPointerEnter={() => setShow(id)} onFocus={() => setShow(id)} onClick={() => openWorks(all, all.indexOf(id))}><img className="thumb" src={works[id].poster || works[id].src} alt="" loading="lazy" /><strong>{works[id].title}</strong><span>{works[id].kind}</span></button></li>)}</ul>
          </section>))}
        </div>
        <div className="peek" aria-hidden="true"><img key={show} src={w.poster || w.src} alt="" /></div>
      </div>
    </motion.div>
  )
}
