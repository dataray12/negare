import { bake } from './bake'

const out = bake()
postMessage(out, Object.values(out).map((t) => t.data.buffer))
