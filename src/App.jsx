import { lazy, Suspense } from 'react'
import { AnimatePresence, MotionConfig } from 'motion/react'
import { hasWebGL } from './lib/quality'
import { useStore } from './lib/store'
import Viewer from './ui/Viewer'
import AllWork from './ui/AllWork'
import Plain from './ui/Plain'

const Garden = lazy(() => import('./Garden'))

export default function App() {
  const viewer = useStore((s) => s.viewer), panel = useStore((s) => s.panel)
  return (
    <MotionConfig reducedMotion="user">
      <div inert={!!(viewer || panel)}>{hasWebGL ? <Suspense fallback={<div className="loader" />}><Garden /></Suspense> : <Plain />}</div>
      <AnimatePresence>{panel === 'index' && <AllWork key="index" hidden={!!viewer} />}</AnimatePresence>
      <AnimatePresence>{viewer && <Viewer key="viewer" {...viewer} />}</AnimatePresence>
    </MotionConfig>
  )
}
