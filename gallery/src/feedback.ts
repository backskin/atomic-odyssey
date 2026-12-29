import type { Card } from './model'

type Component = { cat: string; m: number; raw?: Card }
type Thread = { id: string; title: string; url: string }
type WidgetMessage = {
  error?: string
  resizeHeight?: number
  signOut?: boolean
  discussion?: { totalCommentCount?: number; comments?: { totalCount?: number } }
}

const repo = 'backskin/atomic-odyssey'
const origin = 'https://giscus.app'
const sessionKey = 'giscus-session',
  routeKey = 'ao-feedback-route'
const box = document.getElementById('feedback')!
const toggle = document.getElementById('discuss')!
const keys = new Map<string, Promise<string>>()
let active: Thread | undefined, frame: HTMLIFrameElement | undefined
let generation = 0,
  timeout: number

// Both gallery routes and both sides of the physical component share this stable key.
const sheets: Record<number, (number | string)[]> = {
  0: [69, 69, 68, 68, 70, 70],
  1: [127, 127, 129, 129],
  2: [174, 174, 177, 177],
  3: [271, 271, 270, 272, 272],
  4: [424, 424, 423, 421, 421],
  5: ['RM-Лицо', 'RM-Лицо'],
}
export function discussionId({ cat, m, raw }: Component, code: string): string {
  if (cat === 'radio') return 'radio/' + code
  if (cat === 'postcards') return 'postcards/' + code.replace(/^postcard-/, '')
  if (cat === 'sheets' && code.startsWith('map-')) {
    const sheet = sheets[m]?.[Number(code.split('-').pop())]
    if (sheet !== undefined) return m + '/sheets/sheet' + sheet
  }
  const owner = code === 'stands-7748ff0489' ? 7 : raw?.mediaSet === 10 ? 10 : m
  return [owner, cat, code].join('/')
}
export function discussionKey(id: string): Promise<string> {
  const cached = keys.get(id)
  if (cached) return cached
  const key = crypto.subtle
    .digest('SHA-256', new TextEncoder().encode(id))
    .then((bytes) => Array.from(new Uint8Array(bytes, 0, 8), (v) => v.toString(16).padStart(2, '0')).join(''))
  keys.set(id, key)
  key.catch(() => keys.delete(id))
  return key
}

// Consume and strip OAuth credentials before restoring the original route.
const here = new URL(location.href)
let restoring = here.searchParams.has('giscus')
if (restoring) {
  const token = here.searchParams.get('giscus')
  here.searchParams.delete('giscus')
  try {
    const route = sessionStorage.getItem(routeKey)
    if (route?.startsWith('#')) here.hash = route
    if (token) localStorage.setItem(sessionKey, JSON.stringify(token))
  } catch {
    /* Storage may be disabled. Never keep credentials in the share URL. */
  }
  history.replaceState(null, '', here)
}
function session(): string {
  try {
    return JSON.parse(localStorage.getItem(sessionKey) || 'null') || ''
  } catch {
    return ''
  }
}
function remember() {
  try {
    sessionStorage.setItem(routeKey, location.hash)
  } catch {
    /* optional */
  }
}
function clear() {
  generation++
  window.clearTimeout(timeout)
  if (frame) frame.onerror = null
  frame = undefined
  box.replaceChildren()
}
function fallback() {
  clear()
  const hint = document.createElement('p'),
    go = document.createElement('a'),
    retry = document.createElement('button')
  hint.textContent = 'Встроенная форма пока недоступна.'
  go.href = 'https://github.com/' + repo + '/discussions'
  go.textContent = 'Открыть обсуждения на GitHub ↗'
  go.target = '_blank'
  go.rel = 'noopener noreferrer'
  retry.textContent = 'Попробовать ещё раз'
  retry.onclick = mount
  box.append(hint, retry, ' ', go)
}

// Do not hash a card, open an iframe or read session data until comments are requested.
async function mount() {
  if (!active || box.hidden) return
  clear()
  remember()
  box.scrollTop = 0
  const run = generation
  const hint = document.createElement('p')
  hint.setAttribute('aria-hidden', 'true')
  hint.style.cssText =
    'width:84%;height:14px;border-radius:4px;background:#39534f;box-shadow:0 28px #39534f,0 56px #39534f;margin:18px 0 76px'
  box.append(hint)
  let key: string
  try {
    key = await discussionKey(active.id)
  } catch {
    if (run === generation) fallback()
    return
  }
  if (run !== generation || box.hidden) return
  const params = new URLSearchParams({
    origin: location.origin + location.pathname,
    backLink: active.url,
    repo,
    repoId: 'R_kgDOWSRrqg',
    category: 'General',
    categoryId: 'DIC_kwDOWSRrqs4DOq_1',
    term: '[AO-' + key + ']',
    description: active.title,
    strict: '1',
    theme: 'https://backskin.github.io/atomic-odyssey/gallery/discussion.css?v=8',
    reactionsEnabled: '0',
    emitMetadata: '1',
    inputPosition: 'bottom',
    session: session(),
  })
  frame = document.createElement('iframe')
  frame.title = 'Комментарии к компоненту'
  frame.allow = 'clipboard-write'
  frame.src = origin + '/ru/widget?' + params
  frame.onerror = fallback
  box.append(frame)
  timeout = window.setTimeout(fallback, 22000)
}
window.addEventListener('message', (e: MessageEvent<{ giscus?: WidgetMessage }>) => {
  if (e.origin !== origin || !frame || e.source !== frame.contentWindow) return
  const g = e.data?.giscus
  if (!g) return
  if (g.signOut || /Bad credentials|Invalid state value|State has expired/i.test(g.error || '')) {
    const retry = !!session()
    try {
      localStorage.removeItem(sessionKey)
    } catch {
      fallback()
      return
    }
    if (retry) void mount()
    else fallback()
    return
  }
  if (g.error && !/Discussion not found/i.test(g.error)) return fallback()
  if (Number.isFinite(g.resizeHeight) && g.resizeHeight! > 0) {
    window.clearTimeout(timeout)
    box.querySelector('p')?.remove()
    frame.style.height = Math.ceil(g.resizeHeight!) + 'px'
  }
  if (g.discussion) {
    const n = g.discussion.totalCommentCount ?? g.discussion.comments?.totalCount
    toggle.textContent = 'Комментарии' + (n ? ' · ' + n : '')
  }
})
function visible(open: boolean) {
  box.hidden = !open
  toggle.setAttribute('aria-expanded', String(open))
  if (open && !frame) void mount()
}
toggle.onclick = () => visible(box.hidden)
document.getElementById('hideDiscussion')!.onclick = () => {
  visible(false)
  toggle.focus()
}
document.getElementById('viewer')!.addEventListener('close', () => {
  visible(false)
  clear()
  active = undefined
  toggle.textContent = 'Комментарии'
})

export function feedback(x: Component & { code: string; title: string }, url: string) {
  const id = discussionId(x, x.raw?.keyBeforeG2 || x.code)
  if (active?.id === id) {
    active.url = url
    remember()
    return
  }
  clear()
  active = { id, title: document.getElementById('title')!.textContent || x.title, url }
  toggle.textContent = 'Комментарии'
  if (restoring) {
    restoring = false
    visible(true)
  } else if (!box.hidden) void mount()
}
