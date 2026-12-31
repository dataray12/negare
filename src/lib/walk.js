// Turns scrolling into walking.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { LAST } from '../world/rail'
import { get, live, set } from './store'
import { reducedMotion } from './quality'

gsap.registerPlugin(ScrollTrigger)
let lenis, target = 0
export const STEP = 62 // how tall one step is, in % of the window height

export function startWalk() {
  history.scrollRestoration = 'manual'; scrollTo(0, 0)
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9, smoothWheel: !reducedMotion, autoRaf: false })
  lenis.on('scroll', ScrollTrigger.update); lenis.stop()
  const trigger = ScrollTrigger.create({ trigger: '.walk', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { target = s.progress * LAST } })
  const tick = (time, delta) => {
    lenis.raf(time * 1000)
    live.step += (target - live.step) * Math.min(1, delta * 0.006)
    if (Math.abs(target - live.step) < 0.0005) live.step = target
  }
  gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0)
  return () => { gsap.ticker.remove(tick); trigger.kill(); lenis.destroy() }
}
export function enterGarden() {
  if (get().phase !== 'gate') return
  set({ phase: 'entering' })
  gsap.to(live, { enter: 1, duration: reducedMotion ? 0.01 : 5.2, ease: 'power1.inOut', onComplete: () => { set({ phase: 'walking' }); lenis.start(); ScrollTrigger.refresh() } })
}
export function goTo(step, instant = false) {
  if (get().phase !== 'walking') return
  const y = (step / LAST) * (document.documentElement.scrollHeight - innerHeight), far = Math.abs(step - live.step) > 4.5
  if (!far && !instant) return lenis.scrollTo(y, { duration: 1.8, force: true })
  // a long way: let the mist close, and open it again at the new place
  const veil = document.querySelector('.veil')
  gsap.timeline().to(veil, { autoAlpha: 1, duration: 0.55, ease: 'power2.in' })
    .add(() => { lenis.scrollTo(y, { immediate: true, force: true }); ScrollTrigger.update(); target = step; live.step = step })
    .to(veil, { autoAlpha: 0, duration: 1, ease: 'power2.out' }, '+=0.25')
}
export const holdWalk = (hold) => { if (get().phase === 'walking') hold ? lenis?.stop() : lenis?.start() }
