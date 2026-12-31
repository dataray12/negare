// A small label that follows the pointer over a piece of work.
import { useEffect, useRef } from 'react'
let el, text
export function hover(label) {
  document.documentElement.classList.toggle('over-work', !!label)
  if (!el) return
  if (label) text.textContent = label
  el.classList.toggle('on', !!label)
}
export default function CursorTag() {
  const ref = useRef()
  useEffect(() => {
    el = ref.current; text = el.firstChild
    const move = (e) => { el.style.transform = `translate(${Math.min(e.clientX + 18, innerWidth - el.offsetWidth - 12)}px, ${e.clientY + 20}px)` }
    addEventListener('pointermove', move, { passive: true })
    return () => { removeEventListener('pointermove', move); el = null }
  }, [])
  return <div className="cursor-tag" ref={ref} aria-hidden="true"><span /></div>
}
