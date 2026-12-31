// The garden's sound, made on the spot with the Web Audio API: wind, water,
// birds, crickets at night, and a slow plucked melody. No audio files, and
// nothing plays until the visitor asks for it.
import { G } from '../world/paint'
import { live, get, set } from './store'
import { toWater } from '../world/layout'

let ctx, out, layers, timer
const now = () => ctx.currentTime
function noiseLoop(seconds = 5) {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate), d = b.getChannelData(0)
  let p = 0, q = 0
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; p = 0.985 * p + 0.015 * w; q = 0.7 * q + 0.3 * w; d[i] = p * 5 + q * 0.12 }
  for (let i = 0, n = 6000; i < n; i++) { const t = i / n; d[i] = d[i] * t + d[d.length - n + i] * (1 - t) }
  const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = seconds - 6000 / ctx.sampleRate; s.start(); return s
}
const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g }
const filter = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n }

function setup() {
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  out = gain(0, ctx.destination)
  // a soft, open-air echo
  const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2 }
  const verb = ctx.createConvolver(); verb.buffer = ir; const wet = gain(0.5, out); verb.connect(wet)
  const n = noiseLoop(), wind = gain(0, out), windF = filter('lowpass', 420, 0.4, wind); n.connect(windF)
  const leaves = gain(0, out); n.connect(filter('bandpass', 3600, 0.6, leaves))
  const water = gain(0, out); n.connect(filter('bandpass', 1150, 1.1, water)); n.connect(filter('bandpass', 620, 2, water))
  layers = { wind, windF, leaves, water, verb }
}
function chirp() {
  const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8
  const g = gain(0, pan); pan.connect(out); pan.connect(layers.verb)
  const o = ctx.createOscillator(), t0 = now() + 0.05, base = 2300 + Math.random() * 1900, n = 2 + Math.floor(Math.random() * 5), style = Math.random(), vol = 0.012 + Math.random() * 0.022
  o.connect(g); let t = t0
  for (let i = 0; i < n; i++) {
    const d = 0.05 + Math.random() * 0.09, f = base * (style < 0.5 ? 1 + i * 0.06 : 1 - i * 0.04)
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (style < 0.3 ? 1.35 : 0.8), t + d * 0.5); o.frequency.exponentialRampToValueAtTime(f * 1.08, t + d)
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + d * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + d); t += d + 0.03 + Math.random() * 0.06
  }
  o.start(t0); o.stop(t + 0.1)
}
function cricket() {
  const g = gain(0, out), o = ctx.createOscillator(); o.frequency.value = 4300 + Math.random() * 500; o.connect(g); let t = now() + 0.05
  for (let i = 0; i < 9; i++) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.006, t + 0.012); g.gain.linearRampToValueAtTime(0, t + 0.03); t += 0.045 }
  o.start(); o.stop(t)
}
const scale = [0, 2, 3, 7, 8, 12, 14, 15, 19] // an open minor scale, no rush
let walk = 3
function pluck() {
  walk = Math.max(0, Math.min(scale.length - 1, walk + Math.round((Math.random() - 0.5) * 4)))
  const f = 220 * 2 ** (scale[walk] / 12), t = now() + 0.03, g = gain(0, layers.verb), dry = gain(0.35, out); g.connect(dry)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.055, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0002, t + 3.2)
  for (const [k, v] of [[1, 1], [2.003, 0.4], [3.01, 0.18], [4.98, 0.07]]) { const o = ctx.createOscillator(), a = gain(v, g); o.type = k === 1 ? 'triangle' : 'sine'; o.frequency.value = f * k; o.connect(a); o.start(t); o.stop(t + 3.4) }
}
function tick() {
  if (!get().sound || document.hidden) return
  const night = G.uNight.value, w = G.uWind.value, t = now(), s = 0.8, gust = 0.75 + 0.35 * Math.sin(t * 0.23) * Math.sin(t * 0.41)
  const near = Math.max(0, 1 - Math.max(0, toWater(live.camera.x, live.camera.z)) / 7)
  layers.wind.gain.setTargetAtTime(0.05 * w * gust, t, s); layers.windF.frequency.setTargetAtTime(260 + 330 * w * gust, t, s)
  layers.leaves.gain.setTargetAtTime(0.035 * w * gust, t, s); layers.water.gain.setTargetAtTime(0.05 + 0.13 * near, t, s)
  if (Math.random() < 0.2 * (1 - night)) chirp()
  if (Math.random() < 0.5 * night) cricket()
  if (Math.random() < 0.17) pluck()
}
export function startSound() {
  try { if (!ctx) setup() } catch { return }
  ctx.resume(); set({ sound: true }); out.gain.setTargetAtTime(0.9, now(), 0.9)
  timer ||= setInterval(tick, 420)
}
export function toggleSound() {
  if (!get().sound) return startSound()
  set({ sound: false }); out.gain.setTargetAtTime(0, now(), 0.25)
  setTimeout(() => { if (!get().sound) ctx.suspend() }, 1500)
}
document.addEventListener('visibilitychange', () => { if (ctx && get().sound) document.hidden ? ctx.suspend() : ctx.resume() })
