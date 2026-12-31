// Takes pictures of the walk: node scripts/look.mjs <out folder> [WxH] [query] [step,step,...]
import { chromium } from 'playwright-core'
const [out, size = '1366x768', query = '', list = 'gate,0,2.9,6.2,8.6'] = process.argv.slice(2)
const [width, height] = size.split('x').map(Number)
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=0,0', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] })
const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 600, isMobile: width < 600 })
const seen = new Set()
const log = (t) => { const k = t.slice(0, 1500); if (!seen.has(k)) { seen.add(k); console.log(k) } }
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && log(`[${m.type()}] ${m.text()}`))
page.on('pageerror', (e) => log(`[pageerror] ${e.message}`))
page.on('requestfailed', (r) => log(`[failed] ${r.url()}`))
const t0 = Date.now()
await page.goto(`http://localhost:${process.env.PORT || 5199}/?debug&${query}`, { waitUntil: 'commit' })
try {
  await page.waitForFunction(() => window.__garden && document.querySelector('.entrance:not([inert])'), null, { timeout: 60000 })
  console.log('ready after', Date.now() - t0, 'ms; gpu', await page.evaluate(() => { const g = window.__garden.gl.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL) }), 'tier', await page.evaluate(() => window.__garden.tier))
  await page.waitForTimeout(4200)
  const steps = list.split(',')
  if (steps[0] === 'gate') { await page.screenshot({ path: `${out}/gate.png` }); steps.shift() }
  if (steps.length) {
    await page.getByRole('button', { name: 'Enter quietly' }).click()
    await page.waitForFunction(() => document.querySelector('.chrome.on'), null, { timeout: 40000 })
    for (const s of steps) {
      await page.evaluate((v) => scrollTo(0, (v / 36) * (document.documentElement.scrollHeight - innerHeight)), +s)
      await page.waitForTimeout(3300)
      const fps = await page.evaluate(() => new Promise((r) => { let n = 0, t = performance.now(); const f = () => { n++; const d = performance.now() - t; d > 1200 ? r((n / d) * 1000) : requestAnimationFrame(f) }; f() }))
      const i = await page.evaluate(() => { const g = window.__garden; return { step: +g.live.step.toFixed(2), calls: g.gl.info.render.calls, tris: g.gl.info.render.triangles, dpr: g.gl.getPixelRatio() } })
      console.log(s, 'fps', fps.toFixed(1), JSON.stringify(i))
      await page.screenshot({ path: `${out}/s${s}.png` })
    }
  }
} catch (e) { log('[look] ' + e.message); await page.screenshot({ path: `${out}/fail.png` }) }
await browser.close()
