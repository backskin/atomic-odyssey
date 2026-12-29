import type { Card } from './model'
import { hw, nv, extras, radioCards, originName, resetPage, mobile, fold } from './app'
import { discussionId, discussionKey } from './feedback'

interface Thread {
  number: number
  title: string
  updated_at: string
  comments: number
}
interface Comment {
  id: number
  created_at: string
  user?: { login: string }
  body: string
  parent_id?: number
}
interface Target {
  href: string
  title: string
  name: string
}
interface Entry {
  comment: Comment
  thread: Thread
  target?: Target
}

const api = 'https://api.github.com/repos/backskin/atomic-odyssey/discussions'
const cache = new Map<number, { stamp: string; rows: Comment[] }>()
const date = new Intl.DateTimeFormat('ru-RU', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
let index: Promise<Map<string, Target>> | undefined
let panel: HTMLElement | undefined
let request: AbortController | undefined

// Build only when the feed has messages. Prefer original cards to their catalogue aliases.
async function components(): Promise<Map<string, Target>> {
  const decks: [number | null, Card[]][] = [
    [0, nv.cards],
    [2, hw.cards],
  ]
  for (const [m, deck] of extras) decks.push([m, deck.cards])
  decks.push([20, radioCards], [null, window.publicSet])
  const targets = new Map<string, Target>()
  for (const [m, rows] of decks) {
    const entries = await Promise.all(
      rows.map(async (c) => {
        const id = discussionId({ m: m ?? c.m!, raw: c, cat: c.cat }, c.keyBeforeG2 || c.id)
        const root =
          m === null ? 'all-' + c.cat : m === 0 ? 'mojave' : m === 2 ? 'all' : m === 20 ? 'radio' : 'set' + m
        const href = '#' + root + '/' + encodeURIComponent(c.id) + '/comments'
        const name = m === 20 ? 'Радио Пустоши' : originName(c)
        const code = ['quests', 'encounters', 'items'].includes(c.cat) ? c.id + ' · ' : ''
        return [await discussionKey(id), { href, name, title: code + c.title }] as const
      }),
    )
    for (const [k, v] of entries) if (!targets.has(k)) targets.set(k, v)
  }
  return targets
}

async function pages<T>(path: string, signal: AbortSignal): Promise<T[]> {
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const res = await fetch(api + path + '?per_page=100&page=' + page, { cache: 'no-cache', signal })
    if (!res.ok) {
      const reset = Number(res.headers.get('x-ratelimit-reset'))
      throw Error(
        reset && res.headers.get('x-ratelimit-remaining') === '0'
          ? 'Лимит GitHub. Повторите после ' + new Date(reset * 1000).toLocaleTimeString('ru-RU')
          : 'Не удалось получить данные GitHub.',
      )
    }
    const batch: T[] = await res.json()
    rows.push(...batch)
    if (batch.length < 100) return rows
  }
}

async function comments(thread: Thread, signal: AbortSignal) {
  const stamp = thread.updated_at + '/' + thread.comments
  const cached = cache.get(thread.number)
  if (cached?.stamp === stamp) return cached.rows
  const rows = await pages<Comment>('/' + thread.number + '/comments', signal)
  cache.set(thread.number, { stamp, rows })
  return rows
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') {
  const el = document.createElement(tag)
  el.className = cls
  el.textContent = text
  return el
}

// Render all externally authored text as plain text. Links come from the local inventory.
function entry({ comment: c, target, thread }: Entry) {
  const row = node('li'),
    meta = node('div', '', 'commentMeta')
  const who = node('strong', c.user?.login || 'Удалённый пользователь')
  const when = node('time', date.format(new Date(c.created_at)))
  when.dateTime = c.created_at
  meta.append(who, node('span', c.parent_id ? 'ответил' : 'оставил комментарий'), when)
  const link = node('a', target ? target.name + '  ›  ' + target.title : 'Обсуждение №' + thread.number)
  link.href = target?.href || 'https://github.com/backskin/atomic-odyssey/discussions/' + thread.number
  row.append(meta, link, node('p', c.body))
  return row
}

function render(view: HTMLElement, items: Entry[]) {
  const list = view.querySelector('ol')!,
    more = view.querySelector<HTMLButtonElement>('.moreComments')!
  items.sort(
    (a, b) => b.comment.created_at.localeCompare(a.comment.created_at) || b.comment.id - a.comment.id,
  )
  const position = view.scrollTop,
    previous = list.childElementCount
  let visible = 0
  function append(limit = 40) {
    const part = items.slice(visible, visible + limit)
    list.append(...part.map(entry))
    visible += part.length
    more.hidden = visible >= items.length
  }
  list.replaceChildren()
  more.onclick = () => append()
  append(Math.max(40, previous))
  view.scrollTop = position
}

async function load(view: HTMLElement) {
  request?.abort()
  request = new AbortController()
  const { signal } = request
  const status = view.querySelector<HTMLElement>('[role=status]')!,
    refresh = view.querySelector('button')!
  refresh.disabled = true
  status.textContent = 'Загружаем обсуждения…'
  try {
    const threads = await pages<Thread>('', signal)
    const pending = threads.filter((t) => /^\[AO-[a-f0-9]{16}\]$/i.test(t.title) && t.comments)
    const targets = pending.length ? await (index ??= components()) : undefined
    const items: Entry[] = []
    let failure = ''
    async function worker() {
      while (!signal.aborted && pending.length && !failure) {
        const thread = pending.pop()!
        try {
          const rows = await comments(thread, signal)
          const target = targets?.get(thread.title.slice(4, -1).toLowerCase())
          for (const comment of rows) items.push({ comment, thread, target })
        } catch (e) {
          failure = e.message
        }
      }
    }
    await Promise.all([worker(), worker(), worker()])
    if (signal.aborted) return
    render(view, items)
    status.textContent = failure
      ? 'История загружена частично. ' + failure
      : items.length
        ? ''
        : 'Комментариев пока нет.'
  } catch (e) {
    if (!signal.aborted) {
      index = undefined
      status.textContent = 'Не удалось загрузить историю. ' + e.message
    }
  } finally {
    if (!signal.aborted) refresh.disabled = false
  }
}

function createPanel() {
  const view = node('main')
  view.id = 'historyFeed'
  view.innerHTML =
    '<div><div class="feedHeading"><h1>История комментариев</h1><button type="button">Обновить</button></div><div role="status"></div><ol></ol><button class="moreComments" hidden>Показать ещё</button></div>'
  view.querySelector('button')!.onclick = () => load(view)
  document.querySelector('main')!.after(view)
  return view
}

export function showComments(): false | Promise<void> {
  if (location.hash !== '#comments') {
    request?.abort()
    if (panel) panel.hidden = true
    return false
  }
  panel ??= createPanel()
  document.querySelector('main')!.hidden = true
  const landing = document.getElementById('landing')
  if (landing) landing.hidden = true
  resetPage()
  const types = document.getElementById('types')!
  types.hidden = true
  types.previousElementSibling?.setAttribute('hidden', '')
  document.querySelectorAll('#sidebar [aria-current]').forEach((a) => a.removeAttribute('aria-current'))
  document.getElementById('commentLink')!.setAttribute('aria-current', 'page')
  if (mobile.matches) fold(true)
  panel.hidden = false
  return load(panel)
}
