// Text that rises into place, line by line, and sinks away again.
import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { reducedMotion } from '../lib/quality'

export default function Rise({ show, as: Tag = 'section', className, children, ...rest }) {
  const ref = useRef(), first = useRef(true)
  useEffect(() => {
    const el = ref.current, parts = el.querySelectorAll('[data-rise]')
    gsap.killTweensOf([el, ...parts])
    if (show) {
      gsap.set(el, { autoAlpha: 1 })
      gsap.fromTo(parts, { y: reducedMotion ? 0 : (i, t) => (t.dataset.rise === 'big' ? 70 : 26), opacity: 0, rotate: (i, t) => (t.dataset.rise === 'big' && !reducedMotion ? 2.5 : 0) }, { y: 0, opacity: 1, rotate: 0, duration: 1.15, ease: 'power3.out', stagger: 0.075, delay: 0.05 })
    } else if (first.current) gsap.set(el, { autoAlpha: 0 })
    else gsap.to(el, { autoAlpha: 0, duration: 0.4, ease: 'power1.in' })
    first.current = false
  }, [show])
  return <Tag ref={ref} className={className} inert={!show} {...rest}>{children}</Tag>
}
