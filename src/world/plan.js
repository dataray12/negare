// Starts drawing the plan in the background as soon as the page opens. If the
// browser refuses a worker, the page draws it itself.
let plan
export const startPlan = () => (plan ||= new Promise((done, fail) => {
  const worker = new Worker(new URL('./bake.worker.js', import.meta.url), { type: 'module' })
  worker.onmessage = (e) => { done(e.data); worker.terminate() }
  worker.onerror = (e) => { e.preventDefault(); fail(e) }
}).catch(() => import('./bake').then((m) => m.bake())))
