// For browsers that can't draw the garden: the same work as a simple page.
import { areas } from '../content/areas'
import { about, site } from '../content/site'
import { works } from '../content/works'
import { openWorks } from '../lib/store'
import { useEffect } from 'react'
import { cupFull } from './pour'
import Contact from './Contact'

export default function Plain() {
  useEffect(cupFull, [])
  return (
    <main className="plain">
      <header><h1>{site.name}</h1><p>{site.tagline}</p><p>{site.category}. This browser can’t show the 3D garden, so here is the work on its own.</p></header>
      {areas.slice(0, 5).map((a) => (
        <section key={a.id}><h2>{a.name}</h2><div className="plain-row">{a.works.map((id, i) => <button key={id} onClick={() => openWorks(a.works, i)}><img src={works[id].poster || works[id].src} alt={works[id].note} loading="lazy" /><strong>{works[id].title}</strong>{works[id].ai && <span> {works[id].kind}</span>}</button>)}</div></section>
      ))}
      <section><h2>About Me</h2>{about.text.map((t) => <p key={t}>{t}</p>)}</section>
      <section><h2>Let’s Work Together</h2><Contact /></section>
    </main>
  )
}
