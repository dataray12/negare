import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The garden is its own file, and the browser would only learn of it after
// reading the first one. Naming it in the page lets both arrive together.
const early = {
  name: 'early',
  transformIndexHtml: { order: 'post', handler: (_, { bundle }) => Object.values(bundle || {}).flatMap((f) => {
    if (f.type === 'chunk' && f.name === 'Garden') return { tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: '/' + f.fileName }, injectTo: 'head' }
    if (/aref-ruqaa-latin-400.*woff2$/.test(f.fileName)) return { tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: true, href: '/' + f.fileName }, injectTo: 'head' }
    return []
  }) },
}

export default defineConfig({ plugins: [react(), early], build: { chunkSizeWarningLimit: 1200 } })
