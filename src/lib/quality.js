// Picks a starting quality, then keeps the frame rate by adjusting resolution
// and grass. Add ?quality=low, medium or high to the address to force one.
const params = new URLSearchParams(location.search)
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
export const isTouch = matchMedia('(pointer: coarse)').matches
export const isPhone = isTouch && Math.min(innerWidth, innerHeight) < 600

function gpuName() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return null
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return name
  } catch { return null }
}
export const gpu = gpuName()
export const hasWebGL = gpu !== null && !params.has('nogl')

function guess() {
  const forced = params.get('quality')
  if (['low', 'medium', 'high'].includes(forced)) return forced
  if (/swiftshader|llvmpipe|basic render/i.test(gpu || '')) return 'low'
  if (isPhone) return 'low'
  if (/intel(?!.*arc)|mali|adreno|powervr/i.test(gpu || '') || isTouch) return 'medium'
  return 'high'
}
export const tier = guess()

export const quality = {
  low:    { dpr: [0.6, 1],    grass: 7000,  grassSize: 34, plants: 0.45, leaves: 0.5,  mirror: 0,   view: 72, butterflies: 10, motes: 120 },
  medium: { dpr: [0.6, 1],    grass: 12000, grassSize: 40, plants: 0.7,  leaves: 0.7,  mirror: 224, view: 76, butterflies: 18, motes: 220 },
  high:   { dpr: [0.8, 1.75], grass: 30000, grassSize: 52, plants: 1,    leaves: 1,    mirror: 640, view: 92, butterflies: 30, motes: 420 },
}[tier]
