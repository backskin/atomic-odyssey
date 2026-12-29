import { LatestRoute } from './cache.ts'
import { galleryLoading } from './loading.ts'
export function parseRoute(hash: string) {
  const [routeKey, rawId, back] = hash.slice(1).split('/')
  const legacySpecial = /^set10(?:-|$)/.test(routeKey)
  const raw = ['mojave-plot', 'mojave-g2quest'].includes(routeKey)
    ? 'mojave-quest'
    : routeKey === 'steel'
      ? 'set3'
      : legacySpecial
        ? routeKey.replace('set10', 'set6')
        : routeKey
  const nextNV = raw === 'mojave' || raw.startsWith('mojave-')
  const nextSet = /^set(\d+)(?:-(.+))?$/.exec(raw)
  const key = nextSet ? nextSet[2] || 'all' : nextNV ? raw.slice(7) || 'all' : raw
  const m = nextNV ? 0 : nextSet ? Number(nextSet[1]) : 2
  return { raw, rawId, routeKey, back, legacySpecial, nextNV, nextSet, key, m }
}
export type Route = ReturnType<typeof parseRoute>
export function connectRouter<T>(load: (r: Route) => Promise<T>, display: (r: Route, result: T) => unknown) {
  const latest = new LatestRoute()
  const error = document.createElement('div')
  error.className = 'routeError'
  error.hidden = true
  error.role = 'alert'
  const retry = document.createElement('button')
  retry.textContent = 'Повторить'
  error.append('Не удалось загрузить раздел. ', retry)
  document.body.append(error)
  function navigate() {
    const active = latest.start(),
      hash = location.hash,
      r = parseRoute(hash)
    error.hidden = true
    return galleryLoading.run(async () => {
      try {
        const result = await load(r)
        if (active() && hash === location.hash) await display(r, result)
      } catch (e) {
        if (!active()) return
        console.error(e)
        error.hidden = false
      }
    })
  }
  retry.onclick = navigate
  window.addEventListener('hashchange', navigate)
  return navigate()
}
