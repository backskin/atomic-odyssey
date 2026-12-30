import { attachLegend } from './legend'
import { markCopies } from './physical'
import {
  $,
  viewer,
  hw,
  nv,
  extras,
  radioCards,
  path,
  group,
  globalTypes,
  collection,
  isRadio,
  inCatalog,
  sectionHash,
  notice,
  setCurrent,
  current,
  extra,
  hasGraph,
  closeView,
  isNV,
  shown,
  data,
} from './app'
import { questFaceCut, questModalTitle, questVariant } from './face'
import { ResourceCache } from './cache'
import { feedback } from './feedback'
import type { Card, Deck } from './model'

interface Face {
  label: string
  p: { src: string; cache: string; preview: string }
}
interface Model {
  raw: Card
  code: string
  cat: string
  title: string
  type: string
  group: string
  m: number
  faces: Face[]
}
interface Transition {
  target: Model
  reason: string
}
interface ReturnPoint {
  x: Model
  first: boolean
  side: number
  open: boolean[]
  scroll: number
}
const make = <T extends keyof HTMLElementTagNameMap>(tag: T, cl = '', text = '') => {
  const n = document.createElement(tag)
  n.className = cl
  n.textContent = text
  return n
}
const button = (label: string, fn: () => void) => {
  const b = make('button', '', label)
  b.type = 'button'
  b.onclick = fn
  return b
}
const deckCard = (x: Pick<Card, 'cat'>) => ['quests', 'encounters', 'items', 'perks', 'radio'].includes(x.cat)
const story = (x: Model) => x.cat === 'quests' || x.cat === 'encounters'
const key = (x: Model) => x.m + '/' + x.code
const kind = (x: Model) =>
  x.cat === 'sheets'
    ? 'Лист сценария'
    : x.cat === 'references'
      ? 'Памятка'
      : x.cat === 'quests'
        ? 'Задание'
        : x.cat === 'encounters'
          ? ['Встречи', 'Встреча'].includes(x.type)
            ? 'Встреча'
            : 'Встреча · ' + x.type.replace(' · Встречи', '')
          : x.type

// Build both indexes in linear time. All transitions come from the loaded deck.
function indexDecks(decks: Deck[]) {
  const byId = new Map<string, Model>(),
    models = new Map<Card, Model>()
  const incoming = new Map<Model, Transition[]>(),
    outgoing = new Map<Model, Transition[]>()
  function add(raw: Card, m: number, local: boolean) {
    if (models.has(raw)) return
    const entry: Model = {
      raw,
      m,
      code: raw.id,
      cat: raw.cat,
      title: raw.title,
      type: raw.label || '',
      group: raw.group || raw.label || '',
      faces: raw.faces.map((file, i) => ({
        label: raw.faceLabels?.[i] || (i ? (deckCard(raw) ? 'Рубашка' : 'Оборот') : raw.title),
        p: {
          src: raw.cat === 'postcards' && i ? raw.id + '-e1.png' : file,
          cache: path(raw, i),
          preview: path(raw, i, true),
        },
      })),
    }
    models.set(raw, entry)
    if (local) byId.set(key(entry), entry)
  }
  for (const deck of decks) {
    for (const c of deck.cards) add(c, deck.m, true)
    for (const [a, b, reason] of deck.relations ?? []) {
      const start = byId.get(deck.m + '/' + a),
        end = byId.get(deck.m + '/' + b)
      if (!start || !end) continue
      if (!incoming.has(end)) incoming.set(end, [])
      if (!outgoing.has(start)) outgoing.set(start, [])
      incoming.get(end).push({ target: start, reason })
      outgoing.get(start).push({ target: end, reason })
    }
  }
  for (const c of window.publicSet ?? []) add(c, c.m, false)
  for (const c of radioCards ?? []) add(c, c.m ?? 20, false)
  return { byId, models, incoming, outgoing }
}

function printedCardCode(x: Model) {
  if (x.cat === 'items') return ''
  if (x.raw.variant) return questVariant(x.code) || 'NV21 · ' + x.raw.variant
  if ((x.m === 2 && /^H[1-9]$/.test(x.code)) || (x.m === 3 && /^FT[1-9]$/.test(x.code)))
    return x.code.slice(0, -1) + '0' + x.code.slice(-1)
  return x.code
}
function pathButton({ target, reason }: Transition, go: () => void) {
  const link = button('', go)
  link.className = 'pathJump'
  link.dataset.target = key(target)
  const code = printedCardCode(target)
  link.append(make('b', '', code || target.title), make('span', '', kind(target)))
  const name = target.cat === 'sheets' ? target.faces[0].label : target.title
  if (code && name && ![target.type, 'Задания', 'Встречи', 'Встреча', target.code].includes(name))
    link.append(make('small', '', name))
  if (reason) link.append(make('small', 'reason', reason))
  return link
}

let zoomInstalled = false
function installZoom() {
  if (zoomInstalled) return
  zoomInstalled = true
  const frame = document.querySelector<HTMLElement>('dialog #stage,dialog #zoom')
  if (!frame) return
  const dialog = frame.closest('dialog')
  const selector = ':scope > :is(.art,.hexDuo,.clip,.atlas,img:not([hidden]))'
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
  let scale = 1,
    x = 0,
    y = 0
  let drag: { id: number; left: number; top: number } | undefined
  let parts: { node: HTMLElement; cx: number; cy: number }[] = []
  let left = 0,
    right = 0,
    top = 0,
    bottom = 0
  function stop() {
    const id = drag?.id
    drag = undefined
    frame.removeAttribute('data-dragging')
    if (id !== undefined && frame.hasPointerCapture(id)) frame.releasePointerCapture(id)
  }
  function reset() {
    stop()
    for (const { node } of parts) {
      node.style.translate = ''
      node.style.scale = ''
    }
    parts = []
    scale = 1
    x = y = 0
  }
  function measure() {
    if (parts.length) return true
    const r = frame.getBoundingClientRect()
    left = top = Infinity
    right = bottom = -Infinity
    for (const node of frame.querySelectorAll<HTMLElement>(selector)) {
      const b = node.getBoundingClientRect()
      if (!b.width || !b.height) continue
      const l = b.left - r.left,
        t = b.top - r.top
      left = Math.min(left, l)
      right = Math.max(right, l + b.width)
      top = Math.min(top, t)
      bottom = Math.max(bottom, t + b.height)
      parts.push({ node, cx: l + b.width / 2, cy: t + b.height / 2 })
    }
    return !!parts.length
  }
  // Keep the whole image inside the frame on each axis until it fills that axis.
  function limit(offset: number, start: number, end: number, size: number) {
    const a = -start * scale,
      b = size - end * scale
    return clamp(offset, Math.min(a, b), Math.max(a, b))
  }
  function paint() {
    x = limit(x, left, right, frame.clientWidth)
    y = limit(y, top, bottom, frame.clientHeight)
    for (const { node, cx, cy } of parts) {
      node.style.translate = x + cx * (scale - 1) + 'px ' + (y + cy * (scale - 1)) + 'px'
      node.style.scale = String(scale)
    }
  }
  function zoom(next: number, px: number, py: number) {
    if (!measure()) return
    next = clamp(next, 1, 10)
    if (next <= 1.00001) {
      reset()
      return
    }
    x = px - ((px - x) * next) / scale
    y = py - ((py - y) * next) / scale
    scale = next
    paint()
  }
  frame.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey || !e.deltaY || !measure()) return
      e.preventDefault()
      const r = frame.getBoundingClientRect()
      const delta = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1)
      zoom(scale * Math.exp(-clamp(delta, -240, 240) * 0.002), e.clientX - r.left, e.clientY - r.top)
    },
    { passive: false },
  )
  frame.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || drag || !measure()) return
    e.preventDefault()
    frame.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, left: e.clientX - x, top: e.clientY - y }
    frame.dataset.dragging = ''
  })
  frame.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    if (!(e.buttons & 1)) {
      stop()
      return
    }
    x = e.clientX - drag.left
    y = e.clientY - drag.top
    paint()
  })
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    frame.addEventListener(event, (e) => {
      if (drag?.id === e.pointerId) stop()
    })
  window.addEventListener('blur', stop)
  dialog.addEventListener('close', reset)
  new ResizeObserver(reset).observe(frame)
  new MutationObserver(() => {
    // A radio flip swaps the artwork, but keeps the same viewport and zoom.
    const current = frame.firstElementChild as HTMLElement
    if (
      parts.length === 1 &&
      current?.dataset.radio &&
      current.dataset.radio === parts[0].node.dataset.radio
    ) {
      parts[0].node = current
      paint()
    } else reset()
  }).observe(frame, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'hidden'] })
  dialog.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !['+', '=', '-', '0'].includes(e.key) || !measure()) return
    e.preventDefault()
    zoom(
      e.key === '0' ? 1 : scale * (e.key === '-' ? 1 / 1.25 : 1.25),
      frame.clientWidth / 2,
      frame.clientHeight / 2,
    )
  })
}

// Keep reader preferences across incremental deck loads. Weak keys permit eviction.
const side = new WeakMap<Card, number>(),
  idx = (x: Model) => side.get(x.raw) ?? 0
const turned = new Set<string>(),
  upright = new Set<string>()
let compare = false
let disposeReader: (() => void) | undefined
export function createReader() {
  installZoom()
  disposeReader?.()
  const dialog = viewer as HTMLDialogElement,
    main = document.querySelector('main')

  const decks: Deck[] = []
  if (hw) decks.push({ ...hw, m: 2 })
  if (nv) decks.push({ ...nv, m: 0 })
  decks.push(...extras.values())
  const { models, byId, incoming, outgoing } = indexDecks(decks)

  function pathsFor(x: Model) {
    if (x.raw.thumbs || !byId.has(key(x))) return
    const box = make('div', 'cardPaths')
    box.dataset.source = key(x)
    for (const [direction, transitions, label] of [
      ['in', incoming.get(x), 'Как попасть на эту карту'],
      ['out', outgoing.get(x), 'Куда ведёт и что даёт эта карта?'],
    ] as const) {
      if (!transitions?.length) continue
      const details = make('details', 'pathList')
      details.dataset.direction = direction
      details.append(make('summary', '', label))
      for (const edge of transitions) details.append(pathButton(edge, () => jump(edge.target, x)))
      box.append(details)
    }
    if (box.childElementCount) return box
  }

  const pairs = new Map<string, Promise<Blob>>()
  function pairPNG(f: Face) {
    const key = f.p.cache
    if (pairs.has(key)) return pairs.get(key)
    const job = png(f).then(async (blob) => {
      const bitmap = await createImageBitmap(blob)
      const canvas = make('canvas'),
        ctx = canvas.getContext('2d')
      const w = (canvas.width = bitmap.width),
        h = (canvas.height = bitmap.height)
      ctx.drawImage(bitmap, 0, 0, w, h / 2, 0, 0, w, h / 2)
      ctx.translate(w, h)
      ctx.rotate(Math.PI)
      ctx.drawImage(bitmap, 0, h / 2, w, h / 2, 0, 0, w, h / 2)
      bitmap.close()
      return encode(canvas)
    })
    pairs.set(key, job)
    job.catch(() => pairs.delete(key))
    return job
  }
  const isEpilogue = (face: Face) => /-e[0-9]+[.]png$/i.test(face.p.src)
  const canTurn = (x: Model) => x.cat === 'postcards' && isEpilogue(x.faces[idx(x)])
  const tiles = new Map<Model, HTMLElement>()
  function turnCard(x: Model) {
    if (!canTurn(x)) return
    const f = x.faces[idx(x)],
      active = !turned.has(f.p.cache)
    if (active) turned.add(f.p.cache)
    else turned.delete(f.p.cache)
    if (upright.delete(f.p.cache)) {
      refresh(x)
      if (dialog.open) show()
      return
    }
    const tile = tiles.get(x)
    tile?.querySelector('.art')?.classList.toggle('turned', active)
    tile?.querySelector('.rotate180')?.setAttribute('aria-pressed', String(active))
    if (dialog.open) {
      $('stage').classList.toggle('turned', active)
      dialog.querySelector('.rotate180')?.setAttribute('aria-pressed', String(active))
    }
  }
  function tools(x: Model, inDialog = false) {
    const bar = make('div', 'actions')
    if (x.cat === 'radio') bar.classList.add('radioActions')
    const sheet = x.cat === 'sheets'
    if (sheet) bar.classList.add('sheetActions')
    if (x.cat === 'postcards') bar.classList.add('postActions')
    const count = x.faces.length
    if (count > 1) {
      const next = (idx(x) + 1) % count
      const peek = deckCard(x) && x.faces[1]?.label.startsWith('Рубашка')
      const flip = button(
        count > 2
          ? '↻ ' + (x.raw.faceLabels?.[next] || idx(x) + 1 + ' из ' + count)
          : peek
            ? next
              ? '↻ Рубашка'
              : '↻ Лицо'
            : '↻ Перевернуть',
        () => {
          const owner = inDialog ? dialog : tiles.get(x)
          const selector = inDialog ? '#stage .art' : '.open .art'
          const old = owner?.querySelector<HTMLElement>(selector)
          const rect = old?.getBoundingClientRect()
          side.set(x.raw, next)
          updateTools()
          refresh(x)
          if (inDialog) show()
          owner?.querySelector<HTMLElement>('.cardFlip')?.focus({ preventScroll: true })
          const art = owner?.querySelector<HTMLElement>(selector)
          if (
            old &&
            art &&
            rect?.width &&
            art.animate &&
            !matchMedia('(prefers-reduced-motion: reduce)').matches
          ) {
            const ghost = make('div', 'flipGhost')
            ghost.setAttribute('aria-hidden', 'true')
            Object.assign(ghost.style, {
              position: 'fixed',
              pointerEvents: 'none',
              zIndex: '999',
              left: rect.left + 'px',
              top: rect.top + 'px',
              width: rect.width + 'px',
              height: rect.height + 'px',
            })
            old.style.cssText += ';width:100%;height:100%;margin:0'
            if (inDialog && old.classList.contains('turned')) old.style.transform = 'rotate(180deg)'
            ghost.append(old)
            const host = inDialog ? dialog : document.body
            host.querySelector('.flipGhost')?.remove()
            host.append(ghost)
            ghost.animate([{ transform: 'none' }, { transform: 'perspective(1000px) rotateY(90deg)' }], {
              duration: 125,
              easing: 'ease-in',
              fill: 'forwards',
            }).onfinish = () => ghost.remove()
            art.animate([{ rotate: 'y -90deg' }, { rotate: 'y 0deg' }], {
              duration: 150,
              delay: 125,
              fill: 'backwards',
              easing: 'ease-out',
            })
          }
        },
      )
      flip.className = 'cardFlip'
      if (peek) flip.classList.add('peekBack')
      flip.title =
        'Показать другую сторону · ' + (sheet ? x.faces[next].label : x.faces[next].label) + ' · ' + x.title
      bar.append(flip)
    }
    if (x.cat === 'postcards' && x.faces.some(isEpilogue)) {
      const front = !canTurn(x)
      bar.classList.toggle('prologue', front)
      const turn = button('↻ 180°', () => turnCard(x))
      turn.className = 'rotate180'
      turn.title = 'Повернуть на 180° только для чтения. Ориентация PNG сохраняется'
      turn.setAttribute('aria-label', 'Повернуть на 180°')
      turn.setAttribute('aria-pressed', String(turned.has(x.faces[idx(x)].p.cache)))
      const f = x.faces[idx(x)]
      const both = button('Оба прямо', () => {
        turned.delete(f.p.cache)
        if (upright.has(f.p.cache)) upright.delete(f.p.cache)
        else upright.add(f.p.cache)
        refresh(x)
        if (inDialog) show()
        ;(inDialog ? dialog : tiles.get(x))
          ?.querySelector<HTMLElement>('.bothUp')
          ?.focus({ preventScroll: true })
      })
      both.className = 'bothUp'
      both.title = 'Показать и копировать оба эпилога текстом вверх'
      both.setAttribute('aria-pressed', String(upright.has(f.p.cache)))
      turn.disabled = both.disabled = front
      bar.append(turn, both)
    }
    const b = button('Копировать PNG', () => copy(b, x))
    bar.append(b)
    return bar
  }

  const compareButtons: HTMLButtonElement[] = []
  function compareButton() {
    const b = button(compare ? 'Скрыть стартовую карту' : 'Показать стартовую карту', () => {
      compare = !compare
      for (const el of compareButtons) {
        el.setAttribute('aria-pressed', String(compare))
        el.textContent = compare ? 'Скрыть стартовую карту' : 'Показать стартовую карту'
      }
      main.classList.toggle('compare', compare)
      tiles.forEach((_, x) => refresh(x))
      if (dialog.open) show()
    })
    b.className = 'compareToggle'
    b.setAttribute('aria-pressed', String(compare))
    compareButtons.push(b)
    return b
  }

  const paired = compareButton(),
    modalPair = compareButton()
  const deckFlip = button('Обороты', () => {
    const value = !Array.from(tiles.keys()).every((x) => x.faces.length < 2 || idx(x))
    for (const x of tiles.keys())
      if (x.faces.length > 1) {
        side.set(x.raw, Number(value))
        refresh(x)
      }
    updateTools()
  })
  deckFlip.id = 'flip'
  $('tools').append(deckFlip, paired)
  const stage = $('stage'),
    stack: ReturnPoint[] = [],
    faceUrls = new Map<Face, Promise<string>>()
  const pngCache = new ResourceCache<Blob>()
  function encode(canvas: HTMLCanvasElement) {
    return new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(Error('PNG'))), 'image/png'))
  }
  disposeReader = () => {
    deckFlip.remove()
    paired.remove()
    for (const url of faceUrls.values())
      url.then(
        (u) => URL.revokeObjectURL(u),
        () => {},
      )
    tiles.clear()
  }
  let active: Model = null,
    first = false
  const locationOf = (x: Model) =>
    group === 'all-references' ||
    group === 'all-stands' ||
    (x.m === 20 && x.raw.aid) ||
    group === 'all-hexes' ||
    x.raw?.thumbs ||
    x.cat === 'radio'
      ? group
      : isRadio() || inCatalog()
        ? 'all'
        : group
  const stateUrl = (x: Model) =>
    (globalTypes.has(group)
      ? collection().includes(x.raw)
        ? '#' + group + '/' + x.m + '~'
        : '#' + (x.m === 0 ? 'mojave' : x.m === 2 ? 'all' : 'set' + x.m) + '/'
      : '#' + sectionHash(locationOf(x)) + '/') +
    encodeURIComponent(x.code) +
    (idx(x) === 2 ? '/3' : idx(x) ? '/back' : group === 'quest' ? '/view' : '')
  let pending = false
  function scheduleTools() {
    if (pending) return
    pending = true
    queueMicrotask(() => {
      pending = false
      updateTools()
    })
  }
  function updateTools() {
    const allBack = [...tiles.keys()].every((x) => x.faces.length < 2 || idx(x))
    deckFlip.hidden = ![...tiles.keys()].some((x) => x.faces.length > 1)
    paired.hidden = ![...tiles.keys()].some((x) => !!starter(x))
    deckFlip.textContent = ['postcards', 'all-postcards'].includes(group)
      ? allBack
        ? 'Прологи'
        : 'Эпилоги'
      : allBack
        ? 'Лица'
        : 'Обороты'
    deckFlip.setAttribute('aria-pressed', String(allBack))
  }
  function png(f: Face) {
    const url = f.p.cache
    return pngCache.get(url, async () => {
      const response = await fetch(url)
      if (!response.ok) throw Error(url)
      const blob = await response.blob()
      if (blob.type === 'image/png') return blob
      const bm = await createImageBitmap(blob),
        canvas = make('canvas')
      canvas.width = bm.width
      canvas.height = bm.height
      canvas.getContext('2d').drawImage(bm, 0, 0)
      bm.close()
      return encode(canvas)
    })
  }
  async function copy(b: HTMLButtonElement, x: Model) {
    const f = x.faces[idx(x)],
      job = upright.has(f.p.cache) ? pairPNG(f) : png(f)
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': job })])
      notice(b, '✓ PNG')
    } catch {
      const a = make('a')
      a.download = x.code + (idx(x) ? '-back' : '') + '.png'
      a.href = URL.createObjectURL(await job)
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
    }
  }
  // Derivatives with print bleed need a centered crop. Already trimmed cards keep all their pixels.
  function standLayers(wide: boolean) {
    const W = wide ? 1214 : 816,
      H = wide ? 892 : 1280
    const w = wide ? 1080 : 672,
      h = wide ? 672 : 1080
    const path = 'M0 ' + h + 'V106Q0 0 106 0H' + (w - 106) + 'Q' + w + ' 0 ' + w + ' 106V' + h + 'Z'

    const gradient = (id: string, colors: string[], vertical = false) =>
      '<linearGradient id="' +
      id +
      '" ' +
      (vertical ? 'x2="0" y2="1"' : '') +
      '>' +
      colors
        .map((val, i) => {
          const [color, alpha] = val.split('/')
          return (
            '<stop offset="' +
            i / (colors.length - 1) +
            '" stop-color="#' +
            color +
            '" stop-opacity="' +
            (alpha || 1) +
            '"/>'
          )
        })
        .join('') +
      '</linearGradient>'
    const head = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${wide ? 1214 : 816}" height="${wide ? 892 : 1280}">
 <defs>
 <clipPath id="top"><path d="${path}"/></clipPath>
 ${gradient('edge', ['dcd6c7', 'b6ac98', '877e6d', '6b6152', 'a39883'], true)}
 ${gradient('rim', ['e1ffff/.92', '172b34/.7', 'b4dce4/.9', 'faffff', '54717b/.7', '163342/.58', 'b4d6e0/.68', 'f8ffff', '87abb6/.78', '2a4957/.84', 'ecffff'])}
 ${gradient('surface', ['71909c/.53', 'edfaff/.28', '9dc7d4/.1', 'faffff/.35', '537685/.47'], true)}
 ${gradient('lip', ['faffff/.95', '678795/.45', 'd5e7ee/.32', 'ffffff/.5', '163241/.55', 'e0fcff/.8'], true)}
 ${gradient('gleam', ['ffffff/.12', 'ffffff/0', 'ffffff/0', '2b3c44/.14'], true)}
 <radialGradient id="shadow"><stop stop-color="#030607" stop-opacity=".85"/><stop offset=".68" stop-color="#020607" stop-opacity=".52"/><stop offset="1" stop-color="#020607" stop-opacity="0"/></radialGradient>
 </defs>`
    const base =
      head +
      `
 <g transform="translate(${wide ? '199 -387' : '0 0'})"><ellipse cx="410" cy="1144" rx="405" ry="127" fill="url(#shadow)"/>
 <path d="M37 1101v43a371 91 0 0 0 742 0v-43a371 91 0 0 1-742 0Z" fill="url(#rim)" stroke="#d3edf5" stroke-opacity=".65" stroke-width="2"/>
 <ellipse cx="408" cy="1144" rx="370" ry="90" fill="none" stroke="#dcfaff" stroke-width="3" opacity=".58"/>
 <ellipse cx="408" cy="1101" rx="371" ry="91" fill="url(#surface)" stroke="#e8ffff" stroke-width="4" stroke-opacity=".88"/>
 <ellipse cx="408" cy="1101" rx="360" ry="85" fill="none" stroke="#9eb9c4" stroke-width="2"/>
 <path d="M81 1138Q137 1171 265 1179M519 1185Q692 1167 748 1133" fill="none" stroke="#fff" stroke-width="5" opacity=".84"/>
 </g><g transform="matrix(.974 .052 0 .976 72 40)">
 <path d="${path}" transform="translate(11 -10)" fill="url(#edge)" stroke="#e6dfcd" stroke-width="2"/>
 ${Array.from({ length: 10 }, (_, i) => '<path d="' + path + '" transform="translate(' + (10 - i) + ' ' + (i - 9) + ')" fill="url(#edge)" stroke="#6b5d46" stroke-opacity=".24"/>').join('')}
 </g></svg>`
    const front =
      head +
      `<g transform="matrix(.974 .052 0 .976 72 40)"><g clip-path="url(#top)"><path d="${path}" fill="url(#gleam)" stroke="#fff" stroke-opacity=".65" stroke-width="3"/></g>
 <g transform="translate(${(w - 462) / 2} ${h - 68})">
 <path d="M0 68L-11 84H451L462 68V0H0Z" fill="url(#lip)" stroke="#d8f6ff" stroke-width="3"/>
 <path d="M0 0L-11 14V84H451V14L462 0Z" fill="url(#surface)" stroke="#d8f6ff" stroke-width="2"/>
 <path d="M-11 14H451M-11 80H451" stroke="url(#rim)" stroke-width="6"/>
 <path d="M12 6H185M365 6H445M-8 19V73M447 18V73" stroke="#fff" stroke-width="3" opacity=".9"/>
 </g></g></svg>`
    const layer = (svg: string) =>
      'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") center/100% 100% no-repeat'
    return { W, H, w, h, base: layer(base), front: layer(front) }
  }
  // Same acrylic holder and board geometry as release/standees.ts, with a live local image.
  const holders = new Map<boolean, ReturnType<typeof standLayers>>()
  function stand(wrap: HTMLElement, im: HTMLImageElement, wide: boolean) {
    if (!holders.has(wide)) holders.set(wide, standLayers(wide))
    const { W, H, w, h, base, front } = holders.get(wide)
    wrap.classList.add('acrylic')
    wrap.style.aspectRatio = W + '/' + H
    wrap.style.setProperty('--ratio', String(W / H))
    wrap.style.background = base
    Object.assign(im.style, {
      left: 7200 / W + '%',
      top: 4000 / H + '%',
      width: (100 * w) / W + '%',
      height: (100 * h) / H + '%',
      transformOrigin: '0 0',
      transform: 'matrix(.974,.052,0,.976,0,0)',
      borderRadius: `${10600 / w}% ${10600 / w}% 0 0 / ${10600 / h}% ${10600 / h}% 0 0`,
    })
    Object.assign(wrap.appendChild(document.createElement('span')).style, {
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      background: front,
    })
  }
  function printFrame(x: Model, img: HTMLImageElement, full: boolean) {
    if (x.cat === 'stands') {
      const box = make('span', 'art')
      img.className = ''
      img.style.aspectRatio = ''
      box.append(img)
      stand(box, img, x.type === 'Транспорт')
      return box
    }
    const back = x.cat === 'backs',
      perk = x.cat === 'perks' || (back && x.type === 'Преимущества')
    const small = ['items', 'people', 'kits'].includes(x.cat) || (back && x.type === 'Малые карты')
    const state = x.cat === 'tokens' && x.code === 'Заражён'
    const special = x.cat === 'special'
    if (
      !(
        perk ||
        small ||
        state ||
        special ||
        back ||
        ['quests', 'encounters', 'errata', 'branches', 'references'].includes(x.cat)
      )
    )
      return img
    const [w, h, r] = x.raw.aid
      ? [70, 120, 3]
      : state
        ? [16, 16, 8]
        : special
          ? [13, 16, 4.2]
          : perk
            ? [63, 41, 2.5]
            : small
              ? [41, 63, 2.5]
              : [57, 89, 3.2]
    const box = make('span', img.className + ' printFrame' + (state ? ' stateCoin' : ''))
    box.style.setProperty('--paper', String(w / h))
    box.style.borderRadius = (100 * r) / w + '% / ' + (100 * r) / h + '%'
    img.className = ''
    img.style.aspectRatio = ''
    const reverse = idx(x) > 0
    function fit() {
      const W = img.naturalWidth,
        H = img.naturalHeight
      // Select thumbnail cuts by source type AND side. Two different originals
      // use a 463x680 preview with different trim rectangles.
      const kit = x.cat === 'kits' || x.cat === 'people'
      const format =
        !full && kit && W === 463 && H === 680
          ? reverse
            ? [1040, 1598, 1194, 1752]
            : [646, 992, 740, 1087]
          : !full && kit && W === 453 && H === 680
            ? [1040, 1598, 1152, 1728]
            : !full && small && reverse && W === 475 && H === 680
              ? [2666, 4096, 3316, 4746]
              : null
      const cut = format
        ? [
            (W * (1 - format[0] / format[2])) / 2,
            (H * (1 - format[1] / format[3])) / 2,
            (W * format[0]) / format[2],
            (H * format[1]) / format[3],
            W,
            H,
          ]
        : questFaceCut(W, H, x.cat)
      if (cut) {
        const [l, t, w, h, W, H] = cut
        box.style.setProperty('--paper', String(w / h))
        Object.assign(img.style, {
          width: (100 * W) / w + '%',
          height: (100 * H) / h + '%',
          left: (-100 * l) / w + '%',
          top: (-100 * t) / h + '%',
        })
        return
      }
      const ratio = img.naturalWidth / img.naturalHeight
      const bleed =
        ((back && x.code === 'unique') || (x.cat === 'items' && reverse)) &&
        Math.abs(ratio - 3316 / 4746) < 0.002
      const [sx, sy] = bleed
        ? [3316 / 2666, 4746 / 4096]
        : special && Math.abs(ratio - 29 / 32) < 0.003
          ? [29 / 13, 2]
          : [1, 1]
      if (bleed) box.style.setProperty('--paper', String(2666 / 4096))
      else if (!state && sx === 1) box.style.setProperty('--paper', String(ratio))
      Object.assign(img.style, {
        width: 100 * sx + '%',
        height: 100 * sy + '%',
        left: 50 - 50 * sx + '%',
        top: 50 - 50 * sy + '%',
      })
    }
    img.addEventListener('load', fit, { once: true })
    if (img.naturalWidth) fit()
    box.append(img)
    return box
  }
  function art(x: Model, full = false) {
    const f = x.faces[idx(x)],
      img = make('img', 'art')
    img.alt = x.title
    img.draggable = false
    img.loading = full ? 'eager' : 'lazy'
    if (x.cat === 'radio') {
      const box = make('span', 'art radioFrame')
      box.dataset.radio = x.code
      img.className = idx(x) === 1 ? 'radioBack' : 'radioFront'
      img.src = full ? f.p.cache : f.p.preview
      if (idx(x) === 1) img.alt = x.title + ' · Рубашка'
      box.append(img)
      return box
    }
    if (!full)
      img.style.aspectRatio =
        {
          tokens: '1',
          people: '41/63',
          stands: '1',
          sheets: '2200/2783',
          postcards: '12/7',
          kits: '41/63',
          items: '41/63',
          perks: '63/41',
          enemies: '1',
          hexes: '2398/2740',
        }[x.cat] || '57/89'
    if (!full) img.classList.toggle('turned', turned.has(f.p.cache))
    if (upright.has(f.p.cache)) {
      if (!faceUrls.has(f))
        faceUrls.set(
          f,
          pairPNG(f).then((b) => URL.createObjectURL(b)),
        )
      faceUrls.get(f).then(
        (url) => (img.src = url),
        () => {
          faceUrls.delete(f)
          upright.delete(f.p.cache)
          img.src = full ? f.p.cache : f.p.preview
        },
      )
    } else img.src = full ? f.p.cache : f.p.preview
    return printFrame(x, img, full)
  }
  function syntheticStarter(card: Card, m: number): Model {
    const title = 'Первое задание ' + card.code
    const raw: Card = { cat: 'quests', id: card.code, m: card.m ?? m, title, faces: [card.task] }
    return {
      cat: 'quests',
      title,
      code: card.code,
      m: raw.m,
      raw,
      type: 'Задание',
      group: '',
      faces: [{ label: 'Лицо', p: { src: card.task, cache: card.task, preview: card.task } }],
    }
  }
  function starter(x: Model): Model | undefined {
    if (x.cat !== 'postcards') return
    if (extras.has(x.m) && !x.raw.thumbs) {
      const q = byId.get(x.m + '/' + x.raw.starter)
      if (q) return { ...q, faces: q.faces.slice(0, 1) }
      if (x.m === 22) {
        const entry = (window.publicSet ?? []).find(
          (c: Card) => 'postcard-' + c.id === x.code && c.code === x.raw.starter && c.task,
        )
        if (entry) return syntheticStarter(entry, x.m)
      }
    }
    if (x.m === 0 || x.code === '09a' || x.code === '09b') {
      const firstCard = byId.get(x.m === 0 ? '0/NV01' : '2/H01')
      if (firstCard) return { ...firstCard, faces: firstCard.faces.slice(0, 1) }
    }
    if (!x.raw.task) return
    return syntheticStarter(x.raw, x.m)
  }
  function startArt(q: Model, full: boolean) {
    const img = art(q, full)
    img.classList.add('starterRight')
    return img
  }
  function refresh(x: Model) {
    const tile = tiles.get(x)
    if (!tile) return
    const holder=tile.querySelector<HTMLElement>('.open')
    holder.replaceChildren(art(x))
    markCopies(holder,x.raw,idx(x))
    const bar = tools(x)
    bar.classList.add('controls')
    tile.querySelector('.controls').replaceWith(bar)
    const q = starter(x)
    tile.querySelector('.starterPanel')?.remove()
    tile.classList.toggle('paired', !!q && compare)
    if (q) {
      const readFirst = button('Первое задание', () => {
        open(x.raw)
        toggleFirst()
      })
      bar.append(readFirst)
      if (compare) {
        const box = make('div', 'starterPanel'),
          read = button('', () => {
            open(x.raw)
            toggleFirst()
          })
        read.className = 'showStarter'
        read.append(startArt(q, false))
        const save = button('Копировать ' + q.code + ' PNG', () => copy(save, q))
        box.append(read, save)
        tile.append(box)
      }
    }
  }
  function mount(c: Card, tile: HTMLElement) {
    const x = models.get(c)
    tiles.set(x, tile)
    tile.classList.add(x.cat)
    scheduleTools()
    tile.querySelector<HTMLElement>('.open').onclick = () => open(c)
    refresh(x)
    const links = pathsFor(x)
    if (links) tile.append(links)
  }
  function jump(x: Model, origin: Model) {
    if (dialog.open) {
      stack.push({
        x: active,
        first,
        side: idx(active),
        open: Array.from(($('links') as HTMLElement).querySelectorAll('details'), (d) => d.open),
        scroll: $('links').scrollTop,
      })
    } else {
      stack.length = 0
      stack.push({ x: origin, first: false, side: idx(origin), open: [], scroll: 0 })
    }
    side.set(x.raw, 0)
    refresh(x)
    present(x)
  }
  function present(x: Model) {
    active = x
    setCurrent(x.raw)
    first = false
    history[dialog.open || location.hash.endsWith('/comments') ? 'replaceState' : 'pushState'](
      null,
      '',
      stateUrl(x),
    )
    if (!dialog.open) dialog.showModal()
    show()
  }
  function toggleFirst() {
    first = !first
    show()
  }
  function show() {
    const x = active
    if (!x) return
    const q = starter(x)
    history.replaceState(null, '', stateUrl(x))
    stage.firstElementChild?.classList.toggle('turned', stage.classList.contains('turned'))
    const el = first && q ? art(q, true) : art(x, true)
    el.id = 'large'
    stage.firstElementChild?.removeAttribute('id')
    stage.className = ''
    stage.replaceChildren(el)
    if (!first) markCopies(stage,x.raw,idx(x))
    stage.classList.toggle('turned', !first && turned.has(x.faces[idx(x)].p.cache))
    if (q && compare && !first) {
      stage.classList.add('paired')
      stage.append(startArt(q, true))
    }
    $('title').textContent =
      first && q
        ? 'Первое задание · ' + q.code
        : (/^(?:NV|H)\d/.test(x.code)
            ? printedCardCode(x) + ' · '
            : x.raw.thumbs
              ? x.raw.label + ' · '
              : '') + x.title
    if (!first) questModalTitle($('title'), x.code)
    const owner = first && q ? q : x
    const direct =
      first && q && byId.has(owner.m + '/' + owner.code)
        ? '#' +
          (owner.m === 0 ? 'mojave' : owner.m === 2 ? 'all' : 'set' + owner.m) +
          '/' +
          encodeURIComponent(owner.code)
        : first && q
          ? stateUrl(x).split('/').slice(0, 2).join('/') + '/starter'
          : stateUrl(x)
    history.replaceState(null, '', direct)
    feedback(owner, location.href)
    const bar = first ? make('div', 'actions') : tools(x, true)
    if (!first) {
      bar.lastElementChild.id = 'copy'
      const flip = bar.querySelector('.cardFlip')
      if (flip) flip.id = 'reverse'
      const turn = bar.querySelector('.rotate180')
      if (turn) turn.id = 'rotate'
    }
    if (x.raw.faceLabels?.length > 1 && !first) $('title').textContent += ' · ' + x.faces[idx(x)].label
    $('actions').replaceChildren(bar)
    $('links').replaceChildren()
    attachLegend($('links'), owner.raw, idx(owner))
    if (x.raw.notice) $('links').append(make('p', 'qnotice', x.raw.notice))
    if (stack.length) {
      const prev = stack[stack.length - 1]
      $('links').append(
        button('← Назад · ' + (printedCardCode(prev.x) || prev.x.title), () => {
          stack.pop()
          side.set(prev.x.raw, prev.side)
          refresh(prev.x)
          present(prev.x)
          if (prev.first) toggleFirst()
          $('links')
            .querySelectorAll('details')
            .forEach((d: HTMLDetailsElement, i: number) => (d.open = prev.open[i]))
          $('links').scrollTop = prev.scroll
        }),
      )
    }
    if (q) {
      $('links').append(button(first ? 'К открытке' : 'Первое задание · ' + q.code, toggleFirst))
      if (!first) bar.append(modalPair)
      if (compare || first) {
        const save = button('Копировать ' + q.code + ' PNG', () => copy(save, q))
        bar.append(save)
      }
      const edition =
        x.m === 22 ? (window.publicSet ?? []).find((c: Card) => 'postcard-' + c.id === x.code)?.m : x.m
      if (edition != null)
        $('links').append(
          button(
            'Лист сценария',
            () =>
              (location.hash =
                x.m === 22
                  ? 'all-sheets/map-' + edition + '-0'
                  : x.raw.thumbs
                    ? 'all-sheets/map-' + x.raw.m + '-0'
                    : extra
                      ? sectionHash('sheets')
                      : x.m === 0
                        ? 'mojave-sheets/sheet69'
                        : 'sheets/sheet174'),
          ),
        )
    } else if (x.raw.thumbs && x.cat === 'sheets') {
      for (const c of (window.publicSet ?? []).filter((c: Card) => c.m === x.raw.m && c.task))
        $('links').append(button(c.title, () => (location.hash = 'all-postcards/' + c.id)))
    }
    const links = pathsFor(first && q ? q : x)
    if (links) $('links').append(links)
    if (story(x) && !first && (!extra || hasGraph(extra)))
      $('links').append(
        button('Граф квеста', () => {
          closeView()
          location.hash = globalTypes.has(group)
            ? x.m === 0
              ? 'mojave-quest'
              : x.m === 2
                ? 'quest'
                : 'set' + x.m + ([1, 3, 4, 5].includes(x.m) ? '-quest' : '-plot')
            : sectionHash(isNV ? 'quest' : 'plot')
        }),
      )
  }
  function open(c: Card, back?: number | 'starter') {
    const x = models.get(c)
    if (!x) return
    stack.length = 0
    if (back !== undefined) {
      side.set(x.raw, Number(back) < x.faces.length ? Number(back) : 0)
      refresh(x)
    }
    present(x)
    if (back === 'starter' && starter(x)) toggleFirst()
  }
  return {
    mount,
    open,
    updateTools,
    reset() {
      tiles.clear()
      updateTools()
    },
    move(n: number) {
      const a = shown.includes(current) ? shown : data.cards.includes(current) ? data.cards : collection()
      open(a[(a.indexOf(current) + n + a.length) % a.length])
    },
  }
}
