import geometry from './geometry.json'
import storyData from './stories.json'

import { questFaceCut, questVariant, type Cut, type Format } from './face'
import questCss from './quest.css'
type QuestCard = {
  id: string
  cat: string
  title: string
  label?: string
  src: string
  thumb?: string
  back?: string
  rect?: Cut
  backRect?: Cut
  trim?: Format
  backTrim?: Format
}
type Edge = [from: string, to: string, note?: string]
type QuestOptions = {
  cards: QuestCard[]
  edges: Edge[]
  start?: string
  includeAll?: boolean
  onSelect?: (id: string) => void
  onOpen?: (id: string) => void
  onClose?: () => void
  alternative?: (id: string) => [string, string][]
  trial?: boolean
}
type QuestHost = HTMLElement & { _questCleanup?: () => void }
type Story = {
  main: string[]
  branches: { name: string; ids: string[] }[]
  labels: Record<string, string>
}
type Point = { x: number; y: number }
type Arc = { v: string; w: string }
interface Layout {
  setGraph(options: Record<string, number | string>): this
  setDefaultEdgeLabel(make: () => object): this
  hasNode(id: string): boolean
  setNode(id: string, box: { width: number; height: number }): void
  setEdge(from: string, to: string): void
  graph(): { width: number; height: number }
  node(id: string): Point
  edges(): Arc[]
  edge(arc: Arc): { points: Point[] }
}
interface Dagre {
  graphlib: { Graph: new () => Layout }
  layout: (graph: Layout) => void
}
declare global {
  interface Window {
    dagre?: Dagre
  }
}

// Load once, on first quest view.
let vendorRequest: Promise<void> | undefined
function loadDiagram(): Promise<void> {
  if (window.dagre) return Promise.resolve()
  return (vendorRequest ??= new Promise<void>((resolve, reject) => {
    const lib = document.createElement('script')
    lib.src = new URL('vendor/dagre.min.js', document.baseURI).href
    lib.onload = () => resolve()
    lib.onerror = () => {
      lib.remove()
      vendorRequest = undefined
      reject(new Error('Не удалось загрузить схему'))
    }
    document.head.append(lib)
  }))
}

function createLayout(dagre: Dagre, seq: string[], links: Edge[], compact: boolean) {
  const layout = new dagre.graphlib.Graph()
    .setGraph({
      rankdir: 'TB',
      nodesep: compact ? 12 : 24,
      ranksep: compact ? 29 : 50,
      marginx: 12,
      marginy: 16,
    })
    .setDefaultEdgeLabel(() => ({}))
  seq.forEach((k) => layout.setNode(k, compact ? { width: 78, height: 40 } : { width: 186, height: 74 }))
  for (const [a, b] of links) if (layout.hasNode(a) && layout.hasNode(b)) layout.setEdge(a, b)
  dagre.layout(layout)
  return layout
}

// PrintFormat.TRIM and trim_cq._geometry. Explicit pixel cuts preserve asymmetric
// 42/43 px margins. Never subtract bleed from a finished face or a scan atlas.
const style = document.createElement('style')
style.textContent = questCss
document.head.append(style)
const stories: Record<number, Story> = storyData
const types: Record<string, string> = {
  kits: 'Комплект',
  people: 'Выживший',
  perks: 'Преимущество',
  backs: 'Рубашка',
  quests: 'Задание',
  encounters: 'Встреча',
  items: 'Предмет',
  sheets: 'Лист сценария',
  references: 'Памятка',
}
function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, cls = '', label?: string) {
  const node = document.createElement(tag)
  node.className = cls
  if (label !== undefined) node.textContent = label
  parent.append(node)
  return node
}
function btn(parent: HTMLElement, cls: string, text: string, tip: string, click: () => void) {
  const b = add(parent, 'button', cls, text)
  b.type = 'button'
  b.title = tip
  b.setAttribute('aria-label', tip)
  b.onclick = click
  return b
}

export function mountQuest(host: QuestHost, opts: QuestOptions) {
  host._questCleanup?.()
  const root = document.createElement('div')
  root.className = 'qv'
  host.replaceChildren(root)

  const byId = new Map(opts.cards.map((c) => [String(c.id), c]))
  const links: Edge[] = [],
    unique = new Set<string>()
  for (const [a, b, l] of opts.edges) {
    const u = String(a),
      v = String(b),
      key = JSON.stringify([u, v, l])
    if (!byId.has(u) || !byId.has(v) || unique.has(key) || u === v) continue
    unique.add(key)
    links.push([u, v, l])
  }
  const story = (c: QuestCard) => ['quests', 'encounters'].includes(c.cat)
  const included = new Set(links.flatMap(([a, b]) => [a, b]))
  const cards = opts.cards.filter((c) => opts.includeAll || story(c) || included.has(String(c.id)))
  if (!cards.length) {
    add(root, 'p', '', 'Нет карт квеста')
    return
  }
  const ids = cards.map((c) => String(c.id))
  const caption = (id: string) =>
    questVariant(id) || (/^sheet/.test(id) ? 'Лист ' + id.slice(5).replace('-Лицо', '') : id)
  const origin = ids.find((k) => /^(NV|H|FT|D|Z|RM)0?1$/.test(k)) || ids[0]
  let here = ids.includes(opts.start) ? opts.start : origin,
    reverse = false,
    zoom = 1,
    backstack: string[] = []
  const grid = add(root, 'div', 'qgrid'),
    map = add(grid, 'div', 'qmap'),
    top = add(map, 'div', 'qtop')
  const reader = add(grid, 'div', 'qreader'),
    bar = add(reader, 'div', 'qbar')
  const prev = btn(bar, '', '←', 'Предыдущая карта', () => step(-1))
  const select = add(bar, 'select')
  select.setAttribute('aria-label', 'Выбрать карту квеста')
  const choices = new Map<string, HTMLOptGroupElement>()
  for (const c of cards) {
    const label = story(c)
      ? 'Задания и встречи'
      : {
          items: 'Активы',
          people: 'Выжившие',
          kits: 'Комплекты',
          perks: 'Преимущества',
          backs: 'Рубашки',
        }[c.cat] || 'Другие компоненты'
    if (!choices.has(label)) {
      const group = add(select, 'optgroup')
      group.label = label
      choices.set(label, group)
    }
    choices.get(label).append(new Option(caption(String(c.id)) + ' · ' + c.title, c.id))
  }
  select.onchange = () => visit(select.value)
  const next = btn(bar, '', '→', 'Следующая карта', () => step(1))
  const pic = add(reader, 'div', 'qpic'),
    foot = add(reader, 'div', 'qfoot')
  const flip = btn(foot, '', 'Оборот', 'Перевернуть карту', () => {
    reverse = !reverse
    picture()
  })
  btn(foot, '', 'Увеличить', 'Открыть карту целиком', enlarge)
  btn(foot, '', 'К графу', 'Перейти к графу квеста', () => open.click())
  const info = add(grid, 'div', 'qinfo')
  const norm = (s: string) => s.replace(/^([A-Z]+)0+(\d)/, '$1$2')
  const key = { NV: 0, Z: 1, H: 2, FT: 3, D: 4, RM: 5 }[origin.match(/^[A-Z]+/)?.[0]]
  const spec = stories[key] || { main: ids, branches: [], labels: {} }
  const actual = new Map(ids.map((i) => [norm(i), i])),
    names = new Map(Object.entries(spec.labels).map(([k, v]) => [actual.get(norm(k)), v]))
  const groups = [{ name: 'Главный квест', ids: spec.main }, ...spec.branches]
    .map((g) => ({
      ...g,
      ids: g.ids.map((i) => actual.get(norm(i))).filter(Boolean),
    }))
    .filter((g) => g.ids.length)
  const line = (id: string) => groups.find((g) => g.ids.includes(id))
  const menu = add(top, 'div', 'qmodes'),
    main = btn(menu, '', 'Главный квест', 'Главный квест', () => visit(groups[0].ids[0]))
  let lastSide = 1
  const sub = btn(menu, '', 'Побочные', 'Побочные задания', () => visit(groups[lastSide].ids[0]))
  sub.hidden = groups.length < 2
  const branch = add(top, 'select', 'qbranch')
  branch.setAttribute('aria-label', 'Побочная история')
  groups.slice(1).forEach((g, i) => branch.add(new Option(g.name, String(i + 1))))
  branch.onchange = () => visit(groups[+branch.value].ids[0])
  const dialog = add(root, 'dialog', 'qfull')
  const open = btn(top, 'qwide', 'Развернуть граф', 'Развернуть граф', () => {
    if (dialog.open) {
      dialog.close()
      return
    }
    dialog.append(map)
    dialog.showModal()
    graph()
  })
  dialog.onclose = () => {
    grid.prepend(map)
    graph()
  }
  const pan = add(map, 'div', 'qpan'),
    world = add(pan, 'div', 'qworld'),
    legend = add(map, 'div', 'qlegend')
  const active = () => line(here)?.ids || ids
  type Plan = { xy: Record<string, number[]>; paths: string[][] }
  const plans: Record<string, Plan> = {}
  for (const [id, plan] of Object.entries(geometry)) {
    const first = actual.get(norm(id))
    if (first) plans[first] = plan
  }
  let miniZoom = 0,
    previousBranch = ''
  const layouts = new Map<string, Layout>()
  function graph() {
    const g =
        line(here) ||
        groups.find((group) =>
          Object.keys(plans[group.ids[0]]?.xy || {}).some((k) => actual.get(norm(k)) === here),
        ),
      i = groups.indexOf(g)
    if (i > 0) lastSide = i
    branch.hidden = i <= 0
    branch.value = String(lastSide)
    main.setAttribute('aria-pressed', String(i === 0))
    sub.setAttribute('aria-pressed', String(i > 0))
    open.textContent = dialog.open ? 'К карте' : 'Развернуть граф'
    world.replaceChildren()
    const availableHeight = pan.clientHeight - (legend.childElementCount ? 0 : 38)
    legend.replaceChildren()
    const seq = g?.ids || active()
    prev.disabled = !seq.includes(here) || here === seq[0]
    next.disabled = !seq.includes(here) || here === seq.at(-1)
    function node(parent: HTMLElement, id: string) {
      const c = byId.get(id),
        b = btn(parent, 'qnode', '', caption(id) + ' · ' + c.title, () => {
          visit(id)
          if (dialog.open) dialog.close()
        })
      b.dataset.cat = c.cat
      b.setAttribute('aria-current', String(id === here))
      add(b, 'b', '', caption(id))
      add(b, 'span', '', id.startsWith('NV21-') ? c.title : names.get(id) || c.title)
      return b
    }

    const compact = !dialog.open
    const plan = g && plans[g.ids[0]]
    const xy = new Map<string, number[]>()
    const lines: [string, string, string][] = []
    const related = links.filter(([a, b]) => a === here || b === here)
    const near = new Set(related.flatMap(([a, b]) => [a, b]))
    if (plan) {
      for (const [k, point] of Object.entries(plan.xy)) {
        const id = actual.get(norm(k))
        if (id) xy.set(id, point)
      }
      for (const [from, to, path] of plan.paths) {
        const a = actual.get(norm(from)),
          b = actual.get(norm(to))
        if (xy.has(a) && xy.has(b) && links.some(([u, v]) => a === u && b === v)) lines.push([a, b, path])
      }
    }
    if (!xy.has(here)) {
      xy.clear()
      lines.length = 0
      const keys = [here, ...[...near].filter((k) => k !== here)]
      if (!window.dagre) {
        add(world, 'p', '', 'Загрузка схемы…')
        loadDiagram()
          .then(() => {
            if (root.isConnected) graph()
          })
          .catch(() => {
            world.replaceChildren()
            btn(world, '', 'Загрузить схему ещё раз', 'Повторить загрузку', graph)
          })
        return
      }
      let layout = layouts.get(here)
      if (!layout) {
        layout = createLayout(window.dagre, keys, links, true)
        layouts.set(here, layout)
      }
      for (const id of keys) {
        const p = layout.node(id)
        xy.set(id, [p.x, p.y])
      }
      for (const e of layout.edges())
        lines.push([
          e.v,
          e.w,
          'M' +
            layout
              .edge(e)
              .points.map((p) => p.x + ' ' + p.y)
              .join('L'),
        ])
    }
    const branchKey = g?.ids[0] || here
    if (branchKey !== previousBranch) {
      miniZoom = 0
      zoom = 0
      previousBranch = branchKey
    }
    const points = [...xy.values()]
    let left = Math.min(...points.map((p) => p[0])) - 48,
      topEdge = Math.min(...points.map((p) => p[1])) - 29
    let right = Math.max(...points.map((p) => p[0])) + 48,
      bottom = Math.max(...points.map((p) => p[1])) + 29
    const ns = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(ns, 'svg')
    svg.innerHTML =
      '<defs>' +
      ['#a8c9c4', '#ffd38d']
        .map(
          (color, j) =>
            '<marker id="questArrow' +
            j +
            '" viewBox="0 0 7 8" refX="6.6" refY="4" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="8" orient="auto"><path d="M0 0L7 4L0 8Z" fill="' +
            color +
            '"/></marker>',
        )
        .join('') +
      '</defs>'
    world.append(svg)
    const lit = (e: string[]) => Number(e[0] === here || e[1] === here)
    for (const edge of lines.sort((a, b) => lit(a) - lit(b))) {
      const [a, b, d] = edge
      const path = document.createElementNS(ns, 'path')
      path.setAttribute('d', d)
      path.setAttribute('class', 'qroute')
      path.setAttribute('data-edge', a + '>' + b)
      path.setAttribute('fill', 'none')
      path.setAttribute('stroke-linejoin', 'round')
      path.setAttribute('stroke', lit(edge) ? '#ffd38d' : '#a8c9c4')
      path.setAttribute('stroke-width', lit(edge) ? '2.4' : '1.4')
      path.setAttribute('opacity', lit(edge) ? '1' : '0.16')
      path.setAttribute('marker-end', 'url(#questArrow' + lit(edge) + ')')
      svg.append(path)
    }
    if (lines.length) {
      const r = svg.getBBox()
      left = Math.min(left, r.x - 7)
      topEdge = Math.min(topEdge, r.y - 7)
      right = Math.max(right, r.x + r.width + 7)
      bottom = Math.max(bottom, r.y + r.height + 7)
    }
    const width = right - left,
      height = bottom - topEdge
    svg.setAttribute('viewBox', [left, topEdge, width, height].join(' '))
    const fit = Math.min((pan.clientWidth - 10) / width, (availableHeight - 10) / height)
    const scale = compact ? (miniZoom > 0 ? miniZoom : Math.min(1.12, fit)) : zoom || Math.min(2, fit)
    world.style.cssText = 'width:' + width + 'px;height:' + height + 'px;zoom:' + Math.max(0.25, scale)
    for (const [id, [x, y]] of xy) {
      const b = node(world, id)
      b.dataset.linked = String(near.has(id) && id !== here)
      b.dataset.other = String(!seq.includes(id))
      b.style.cssText =
        'position:absolute;width:78px;height:40px;left:' +
        (x - left - 39) +
        'px;top:' +
        (y - topEdge - 20) +
        'px'
    }
    function resize(n: number) {
      if (compact) miniZoom = n
      else zoom = n
      graph()
    }
    btn(legend, '', '−', 'Уменьшить', () => resize(Math.max(0.25, scale - 0.15)))
    btn(legend, '', '+', 'Увеличить', () => resize(Math.min(2.5, scale + 0.15)))
    btn(legend, '', 'Вся ветка', 'Показать ветку целиком', () => resize(0))
    btn(legend, '', compact ? 'К карте' : 'К выбранной карте', 'К выбранной карте', center)
    center()
  }
  function center() {
    const b = world.querySelector('[aria-current=true]')
    if (b) {
      const r = b.getBoundingClientRect(),
        p = pan.getBoundingClientRect()
      pan.scrollBy(r.left - p.left + (r.width - p.width) / 2, r.top - p.top + (r.height - p.height) / 2)
    }
  }

  let drag: [number, number] | null = null
  pan.onpointerdown = (e) => {
    if (e.pointerType === 'mouse' && e.button === 0 && !(e.target as Element).closest('button')) {
      pan.setPointerCapture(e.pointerId)
      drag = [e.clientX + pan.scrollLeft, e.clientY + pan.scrollTop]
    }
  }
  pan.onpointermove = (e) => {
    if (drag) pan.scrollTo(drag[0] - e.clientX, drag[1] - e.clientY)
  }
  pan.onpointerup = pan.onpointercancel = pan.onlostpointercapture = () => (drag = null)
  function place(target: HTMLElement, c: QuestCard, full: boolean) {
    const image = add(target, 'img')
    image.alt = c.title
    image.draggable = false
    const rect = reverse ? c.backRect : c.rect,
      trim = reverse ? c.backTrim : c.trim
    const fit = () => {
      if (!image.isConnected || !image.naturalWidth) return
      const W = image.naturalWidth,
        H = image.naturalHeight
      const [x, y, w, h, aw, ah] = rect || questFaceCut(W, H, c.cat, trim) || [0, 0, W, H, W, H]
      const [tw, th, , , radius] =
        trim ||
        (['items', 'people', 'kits'].includes(c.cat)
          ? [41, 63, 0, 0, 2.5]
          : c.cat === 'perks'
            ? [63, 41, 0, 0, 2.5]
            : [57, 89, 0, 0, 3.2])
      target.style.borderRadius = (100 * radius) / tw + '% / ' + (100 * radius) / th + '%'
      const bounds = target.parentElement
      const frame = bounds.getBoundingClientRect()
      const k = Math.min(frame.width / w, frame.height / h)
      Object.assign(target.style, {
        width: w * k + 'px',
        height: h * k + 'px',
      })
      Object.assign(image.style, {
        width: aw * k + 'px',
        height: ah * k + 'px',
        marginLeft: -x * k + 'px',
        marginTop: -y * k + 'px',
      })
    }
    image.onload = fit
    image.onerror = () => {
      if (!reverse && !full && c.thumb && !rect && image.getAttribute('src') !== c.thumb) image.src = c.thumb
      else image.alt = 'Не удалось загрузить карту ' + c.id
    }
    image.src = reverse ? c.back : c.src
    if (image.complete) fit()
    return fit
  }
  let resizeImage: (() => void) | undefined
  function picture() {
    const c = byId.get(here)
    pic.replaceChildren()
    const box = btn(pic, 'qimage', '', 'Увеличить ' + here, enlarge)
    resizeImage = place(box, c, false)
    flip.hidden = !c.back
    flip.textContent = reverse ? 'Лицо' : 'Оборот'
  }
  function enlarge() {
    const c = byId.get(here)
    if (opts.onOpen && !reverse) {
      opts.onOpen(here)
      return
    }
    const d = add(root, 'dialog', 'qzoom')
    d.style.cssText =
      'position:fixed;inset:0;margin:auto;padding:0;width:98vw;height:97dvh;max-width:98vw;max-height:97dvh;background:#101b1e;border:0;overflow:auto'
    d.onclose = () => d.remove()
    d.showModal()
    const holder = add(d, 'div')
    holder.style.cssText = 'display:flex;align-items:center;justify-content:center;width:100%;height:100%'
    const img = btn(holder, 'qimage', '', 'Увеличить или уменьшить', () => {
      holder.style.width = holder.style.width === '100%' ? '180%' : '100%'
      holder.style.height = holder.style.width
      resizeZoom()
    })
    const resizeZoom = place(img, c, true)
    const close = btn(d, '', '✕', 'Закрыть', () => d.close())
    close.style.cssText = 'position:fixed;top:3dvh;right:4vw;z-index:5'
  }
  function step(delta: number) {
    const seq = active(),
      k = seq[seq.indexOf(here) + delta]
    if (k) visit(k)
  }
  function visit(id: string, remember = true) {
    if (!byId.has(id)) return
    if (remember && id !== here) backstack.push(here)
    if (here !== id && root.clientWidth <= 570) reader.scrollIntoView({ block: 'start' })
    here = id
    reverse = false
    select.value = id
    prev.disabled = id === ids[0]
    next.disabled = id === ids.at(-1)
    const c = byId.get(id)
    info.replaceChildren()
    info.scrollTop = 0
    const tag = add(info, 'div', 'qtag')
    add(tag, 'b', '', caption(id))
    tag.append(types[c.cat] || c.label || 'Карта')
    add(info, 'h3', '', c.title)
    const aux = add(info, 'div', 'qaux')
    if (backstack.length)
      btn(aux, '', '← Назад', 'Вернуться к предыдущему выбору', () => visit(backstack.pop(), false))
    if (id !== origin) btn(aux, '', 'В начало', 'Открыть начало квеста', () => visit(origin))
    const edges = (forward: boolean) => {
      const rows = links.filter((e) => e[forward ? 0 : 1] === id)
      if (!rows.length) return
      add(info, 'h4', '', forward ? 'Дальше' : 'Откуда пришли')
      for (const e of rows) {
        const target = e[forward ? 1 : 0],
          other = byId.get(target)
        const label =
          forward && e[2] && String(e[2]) !== other.title ? other.title + ' · ' + String(e[2]) : other.title
        const b = btn(info, 'qedge', '', target + ' · ' + label, () => visit(target))
        add(b, 'b', '', caption(target))
        add(b, 'span', '', label)
        add(b, 'span', '', forward ? '→' : '↩')
      }
    }
    if (!links.some((e) => e[0] === id)) add(info, 'p', '', 'В графе нет исходящих переходов для этой карты.')
    edges(true)
    edges(false)
    if (opts.alternative) {
      const alt = add(info, 'div', 'qaux')
      for (const [title, href] of opts.alternative(id))
        btn(alt, 'qreturn', title, title, () => (location.href = href))
    }
    if (opts.onClose)
      btn(
        info,
        'qreturn',
        opts.trial ? 'Прежняя колода' : 'Все компоненты',
        'Вернуться к сценарию',
        opts.onClose,
      )
    picture()
    graph()
    opts.onSelect?.(id)
  }
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target === pic) resizeImage?.()
      if (target === pan) graph()
    }
  })
  observer.observe(pic)
  observer.observe(pan)
  root.addEventListener('keydown', (e) => {
    if ((e.target as Element).closest('select,dialog,input')) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      step(e.key === 'ArrowRight' ? 1 : -1)
    }
  })
  host._questCleanup = () => {
    observer.disconnect()
    layouts.clear()
    root.remove()
    delete host._questCleanup
  }
  visit(here, false)
  return { visit, destroy: host._questCleanup }
}
