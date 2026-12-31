// One day, one night and the next day, told through colour. Every station has
// its own sky; the camera's position blends between neighbours.
import { sunAt } from './layout'
import { mix } from '../lib/random'

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const S = (o) => ({
  zenith: rgb(o.sky[0]), middle: rgb(o.sky[1]), horizon: rgb(o.sky[2]), fog: rgb(o.fog), haze: o.haze,
  sun: rgb(o.sun).map((v) => v * o.power), sky: rgb(o.amb[0]), earth: rgb(o.amb[1]),
  root: rgb(o.grass[0]), tip: rgb(o.grass[1]), hills: rgb(o.hills),
  night: o.night || 0, lamp: o.lamp || 0, wind: o.wind ?? 0.8,
})
export const stations = [
  S({ sky: ['#5c6cb4', '#e79a96', '#ffdc9c'], fog: '#eeb79c', haze: 0.015, sun: '#ffc27e', power: 0.95, amb: ['#8d84b4', '#56505c'], grass: ['#1f4a44', '#93b45c'], hills: '#a784ba' }),
  S({ sky: ['#3d8cc8', '#a5d3d6', '#f6e9c0'], fog: '#cfe2cf', haze: 0.013, sun: '#ffe6ae', power: 0.85, amb: ['#8fb0c0', '#5c6a52'], grass: ['#17503f', '#a3cc58'], hills: '#8fb3bd' }),
  S({ sky: ['#2a78cc', '#7cc3e8', '#dff1e4'], fog: '#c2e2e6', haze: 0.011, sun: '#fff0c4', power: 0.88, amb: ['#93b4cc', '#6c7450'], grass: ['#1c5c3a', '#b2d857'], hills: '#8fb0d4' }),
  S({ sky: ['#3f7db4', '#f0c684', '#ffe3a2'], fog: '#f3d4a0', haze: 0.013, sun: '#ffcb74', power: 0.95, amb: ['#9d9f9c', '#6e6040'], grass: ['#3a5a30', '#d5c357'], hills: '#d59a76', wind: 1.9 }),
  S({ sky: ['#060b28', '#122152', '#33548f'], fog: '#142453', haze: 0.02, sun: '#86a8ff', power: 0.42, amb: ['#33467e', '#141c3c'], grass: ['#081f33', '#3d6f7c'], hills: '#1c2e66', night: 1, lamp: 1, wind: 0.5 }),
  S({ sky: ['#14265f', '#4763a6', '#dc99a8'], fog: '#5468a0', haze: 0.018, sun: '#ffa99a', power: 0.4, amb: ['#5b6ea8', '#2f3354'], grass: ['#103544', '#5f9478'], hills: '#54609e', night: 0.45, lamp: 1, wind: 0.6 }),
  S({ sky: ['#6f82ca', '#f3a7a4', '#ffe0ae'], fog: '#f5c4b0', haze: 0.0115, sun: '#ffbe90', power: 0.92, amb: ['#a795bc', '#6a5a62'], grass: ['#28524c', '#a9bd6a'], hills: '#c08cb4', wind: 0.6 }),
  S({ sky: ['#69b1b6', '#bfe2d0', '#f8f1d2'], fog: '#cbe3cf', haze: 0.015, sun: '#fff0be', power: 0.78, amb: ['#9cc0b4', '#5f7058'], grass: ['#1b5648', '#a4cf72'], hills: '#93c2b4' }),
  S({ sky: ['#2c2c70', '#d9506a', '#ffb545'], fog: '#cf6a72', haze: 0.0125, sun: '#ff9a4c', power: 0.95, amb: ['#7a5a94', '#4a3048'], grass: ['#2a3546', '#b98a4e'], hills: '#7b3f78', lamp: 0.7, wind: 0.7 }),
]
const keys = Object.keys(stations[0])

const out = { dir: [0, 1, 0] }
export function skyAt(s) {
  const i = Math.max(0, Math.min(stations.length - 2, Math.floor(s)))
  let t = Math.min(1, Math.max(0, s - i)); t = t * t * (3 - 2 * t)
  const a = stations[i], b = stations[i + 1]
  for (const k of keys) out[k] = Array.isArray(a[k]) ? a[k].map((v, n) => mix(v, b[k][n], t)) : mix(a[k], b[k], t)
  const d = sunAt[i].map((v, n) => mix(v, sunAt[i + 1][n], t)), l = Math.hypot(...d)
  out.dir = d.map((v) => v / l)
  return out
}
