import { useState } from 'react'
import { areas } from '../content/areas'
import { site } from '../content/site'

const kinds = [...areas.slice(0, 5).map((a) => a.short), 'Something else']
export default function Contact() {
  const [kind, setKind] = useState([]), [state, setState] = useState('idle'), [gmail, setGmail] = useState('')
  async function send(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (f.get('website')) return // a bot filled the hidden field
    const data = { name: f.get('name'), contact: f.get('contact'), about: kind.join(', ') || 'Not chosen', message: f.get('message') }
    if (site.formEndpoint) {
      setState('sending')
      try {
        const r = await fetch(site.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        setState(r.ok ? 'sent' : 'failed')
      } catch { setState('failed') }
      return
    }
    const text = `Hi ${site.name}, I'm ${data.name}.\nProject: ${data.about}\n\n${data.message}\n\nReach me at: ${data.contact}`
    const subject = encodeURIComponent(`Project for ${site.name}: ${data.about === 'Not chosen' ? data.name : data.about}`), body = encodeURIComponent(text.replaceAll('\n', '\r\n'))
    setGmail(`https://mail.google.com/mail/?view=cm&fs=1&to=${site.email}&su=${subject}&body=${body}`)
    let copied = true
    try { await navigator.clipboard.writeText(text) } catch { copied = false }
    setState(copied ? 'copied' : 'manual')
    location.href = `mailto:${site.email}?subject=${subject}&body=${body}`
  }
  return (
    <>
      <form onSubmit={send} data-rise>
        <fieldset><legend>What do you need?</legend>
          {kinds.map((k) => <label key={k} className="chip"><input type="checkbox" checked={kind.includes(k)} onChange={(e) => setKind(e.target.checked ? [...kind, k] : kind.filter((x) => x !== k))} /><span>{k}</span></label>)}
        </fieldset>
        <div className="two">
          <label>Your name<input name="name" required autoComplete="name" maxLength="80" /></label>
          <label>Email or Instagram<input name="contact" required autoComplete="email" maxLength="120" /></label>
        </div>
        <label>What are you imagining?<textarea name="message" required rows="3" maxLength="2000" /></label>
        <input name="website" tabIndex="-1" autoComplete="off" className="sr" aria-hidden="true" />
        <button className="main" disabled={state === 'sending'}>{state === 'sending' ? 'Sending' : 'Send message'}</button>
        <div role="status" className="status">
          {state === 'sent' && 'Sent. You’ll get a reply soon.'}
          {state === 'failed' && <>That didn’t go through. Please write to <a href={`mailto:${site.email}`}>{site.email}</a> instead.</>}
          {state === 'copied' && <>Your message is ready in your email app: press send there. Nothing opened? <a href={gmail} target="_blank" rel="noreferrer">Use Gmail</a>, or paste it in our <a href={site.instagram.dm} target="_blank" rel="noreferrer">Instagram chat</a>; it’s already copied.</>}
          {state === 'manual' && <>Your message is ready in your email app: press send there. Nothing opened? <a href={gmail} target="_blank" rel="noreferrer">Use Gmail</a>.</>}
        </div>
      </form>
      <p className="direct" data-rise>
        <a href={`mailto:${site.email}`}>{site.email}</a>
        <a href={site.instagram.url} target="_blank" rel="noreferrer" aria-label={`Instagram ${site.instagram.handle}`}>Instagram</a>
        <a href={site.bluesky.url} target="_blank" rel="noreferrer" aria-label={`Bluesky ${site.bluesky.handle}`}>Bluesky</a>
      </p>
    </>
  )
}
