import { useSyncExternalStore } from 'react'

// What the interface reacts to.
let state = {
  phase: 'loading', // loading, gate, entering, walking
  area: -1,         // index in areas.js, -1 before the first
  viewer: null,     // { ids, index, study }
  panel: null,      // 'index'
  sound: false,
}
const listeners = new Set()
export const get = () => state
export const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()) }
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const useStore = (pick) => useSyncExternalStore(subscribe, () => pick(state))

export const openWorks = (ids, index = 0, study = false) => set({ viewer: { ids, index, study } })

// What changes every frame. Read it, never subscribe to it.
export const live = {
  step: 0,              // where the visitor is on the rail
  enter: 0,             // 0 outside the gate, 1 inside
  pointer: { x: 0, y: 0 },
  camera: { x: 0, y: 0, z: 26 },
  station: 0,           // like step, but 1 = at area 1, 2 = at area 2...
  wheel: 0,             // the pavilion's turn, in panels
}
