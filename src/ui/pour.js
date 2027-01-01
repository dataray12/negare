// The kettle and the cup. They live in index.html, so they are on screen
// before any of this code arrives; here we only raise the tea.
import { reducedMotion } from '../lib/quality'

const el = document.getElementById('pour'), tea = el?.querySelector('.tea')
let level = 0
const rise = (to, duration, easing) => {
  const now = getComputedStyle(tea).transform
  tea.style.animation = 'none'
  // runs on the compositor: the tea keeps rising even while the page is busy
  return tea.animate([{ transform: now }, { transform: `translateY(${(1 - to) * 100}%)` }], { duration, easing, fill: 'forwards' })
}
export function pour(v) {
  if (!tea || v <= level) return
  level = v; rise(v * 0.9, 2200, 'cubic-bezier(.2,.7,.3,1)')
}
// fills the cup, lifts the kettle, then opens the garden
export function cupFull() {
  if (!el || el.classList.contains('full')) return
  const k = reducedMotion ? 0.01 : 1
  level = 1; rise(1, 420 * k, 'cubic-bezier(.3,.1,.3,1)')
  setTimeout(() => el.classList.add('full'), 260 * k)
  setTimeout(() => el.classList.add('gone'), 620 * k)
  setTimeout(() => el.remove(), 1700)
}
