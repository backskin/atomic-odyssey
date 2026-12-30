import { enemyFilter } from './physical'
import { composition } from './contents'
import contents from './contents.json'
import { path } from './media'
import { filterCards } from './search'
import type { Card, Deck } from './model'
import { connectRouter, type Route } from './router'
import { resources, scenarioIds } from './store'
import { connectCatalog } from './catalog-links'
import { setupMenu, useModule } from './menu'
import { galleryHome } from './home'
import './feedback'
interface Controls {
  size: HTMLInputElement
  search: HTMLInputElement
  subset: HTMLSelectElement
  cardKind: HTMLSelectElement
  toc: HTMLSelectElement
  catalogMenu: HTMLDetailsElement
  stats: HTMLTableSectionElement
}
export function $<K extends keyof Controls>(id: K): Controls[K]
export function $(id: string): HTMLElement
export function $(id: string) {
  return document.getElementById(id)
}
export const viewer = document.querySelector<HTMLDialogElement>('#viewer'),
  list = $('list'),
  mobile = matchMedia('(max-width:960px)')
import { sections } from './model'
const esc = (s: unknown) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const extras = new Map<number, Deck>()
const empty = (): Deck => ({ cards: [], relations: [] })
let hw = empty(),
  nv = empty(),
  extra: Deck = null,
  isNV = false
const sectionHash = (k: string) => {
  const prefix = extra ? 'set' + extra.m : isNV ? 'mojave' : ''
  return prefix ? prefix + (k === 'all' ? '' : '-' + k) : k
}
const hasGraph = (d: Deck) =>
  d.cards.some((c) => c.cat === 'quests' || c.cat === 'encounters') && d.relations.length > 0
function canonicalId(id: string) {
  const exact = collection().find((c) => c.id === id)
  if (exact) return id
  const padded = id
    .replace(/^(Z|D|E|FT)([0-9])$/i, (_, prefix, digit) => prefix + '0' + digit)
    .replace(/^A0([0-9]{2})$/i, 'A$1')
  return collection().find((c) => c.id.toUpperCase() === padded.toUpperCase())?.id || id
}
const decodeId = (id: string) => {
  try {
    return decodeURIComponent(id || '')
  } catch {
    return ''
  }
}
const cardTypes = [
  'quests',
  'encounters',
  'items',
  'perks',
  'people',
  'kits',
  'references',
  'special',
  'backs',
  'errata',
  'branches',
]
const tokenTypes = ['tokens', 'enemies', 'hexes', 'stands']

let reader: ReturnType<typeof import('./reader').createReader>,
  data = hw,
  shown: Card[] = [],
  current: Card,
  group = '',
  graphBuilt: boolean | number = false
export function setCurrent(c: Card) {
  current = c
}
const radioTabs: Record<string, string> = {
  radio: 'Все карты',
  'radio-a': 'Голубая',
  'radio-b': 'Фиолетовая',
  'radio-x': 'Набор X',
  'radio-y': 'Набор Y',
  'radio-odds': 'Вероятности',
}
let mountQuest: typeof import('./quest-view').mountQuest
let renderGraph: typeof import('./graph').renderGraph
let renderStoryGraph: typeof import('./graphs').renderStoryGraph
let questEdges: Record<number, [string, string, string?][]>,
  questSession: ReturnType<typeof mountQuest>,
  questId: string

let radioCards: Card[] = []
const isRadio = () => Object.hasOwn(radioTabs, group)
// catalog-v1
const catalogs: Record<string, string> = {
  'all-postcards': 'Открытки',
  'all-sheets': 'Листы сценариев',
  'all-stands': 'Стенды',
  'all-hexes': 'Гексы местности',
  'all-references': 'Памятки состава',
}
const globalTypes = new Map<string, Card[]>()
const inCatalog = () => Object.hasOwn(catalogs, group)
const allStands = () => [nv, hw, ...extras.values()].flatMap((s) => s.cards.filter((c) => c.cat === 'stands'))
const allHexes = () =>
  [nv, hw, ...extras.values()]
    .flatMap((s) => s.cards.filter((c) => c.cat === 'hexes'))
    .sort((a, b) => a.id.localeCompare(b.id))
let aids: Card[] = []
const collection = (): Card[] =>
  globalTypes.get(group) ??
  (group === 'all-references'
    ? aids
    : group === 'all-hexes'
      ? allHexes()
      : group === 'all-stands'
        ? allStands()
        : inCatalog()
          ? window.publicSet.filter((x) => group === 'all-' + x.cat)
          : isRadio()
            ? radioCards
            : data.cards)
const scenario = () => !isRadio() && !inCatalog() && (!extra || [1, 3, 4, 5].includes(extra.m))
const fold = (x: boolean) => {
  document.body.classList.toggle('fold', x)
  $('fold').setAttribute('aria-expanded', String(!x))
  $('sidebar').inert = x
}
const slider = $('size'),
  sizeLabel = document.createElement('output')
sizeLabel.setAttribute('for', slider.id)
slider.after(sizeLabel)
slider.min = '140'
slider.max = '460'
slider.step = '1'
function resizeGrid() {
  const content = $('content'),
    top = $('tools').getBoundingClientRect().bottom + 2
  const anchor = document.elementFromPoint(content.getBoundingClientRect().left + 44, top)?.closest('article')
  const before = anchor?.getBoundingClientRect().top
  document.body.style.setProperty('--width', slider.value + 'px')
  sizeLabel.textContent = Math.round(Number(slider.value) / 2.15) + '%'
  if (anchor) content.scrollTop += anchor.getBoundingClientRect().top - before
}
slider.oninput = resizeGrid
resizeGrid()
new ResizeObserver(() => {
  $('content').style.setProperty('--bar-height', $('tools').offsetHeight + 'px')
}).observe($('tools'))

for (const [type, title] of Object.entries(sections)) catalogs['all-' + type] ??= title
catalogs['all-guides'] = 'Игровые памятки'
window.publicSet = []
export function resetPage() {
  questSession?.destroy()
  questSession = null
  viewer.close()
  reader?.reset()
  group = ''
  shown = []
}
let showComments: typeof import('./comments').showComments
let radioReady = false,
  connected = false
async function prepare(r: Route) {
  if (!r.raw || r.raw === 'start') return
  const [result, readerModule, comments, stats, quest, plot, story] = await Promise.all([
    resources(r),
    import('./reader'),
    r.raw === 'comments' ? import('./comments') : null,
    r.raw.startsWith('radio') ? import('./radio') : null,
    r.key === 'quest' ? import('./quest-view') : null,
    r.key === 'plot' && r.m === 2 ? import('./graph') : null,
    r.key === 'plot' && r.m !== 2 ? import('./graphs') : null,
  ])
  return { result, createReader: readerModule.createReader, comments, stats, quest, plot, story }
}
function accept({
  result,
  createReader,
  comments,
  stats,
  quest,
  plot,
  story,
}: Awaited<ReturnType<typeof prepare>>) {
  const { loaded, publicSet, refs, edges, combined, category } = result
  if (quest) mountQuest = quest.mountQuest
  if (plot) renderGraph = plot.renderGraph
  if (story) renderStoryGraph = story.renderStoryGraph
  if (comments) showComments = comments.showComments
  if (stats && !radioReady) {
    stats.radioStats(
      loaded[0].cards.filter((c) => c.cat === 'radio'),
      $('stats'),
    )
    radioReady = true
  }
  let changed = !reader
  for (const d of loaded) {
    if (d.m === 0) {
      changed ||= nv !== d
      nv = d
    } else if (d.m === 2) {
      changed ||= hw !== d
      hw = d
    } else if (d.m === 20) {
      changed ||= radioCards !== d.cards
      radioCards = d.cards
    } else if (!extras.has(d.m)) {
      extras.set(d.m, d)
      changed = true
    }
  }
  if (edges) questEdges = edges
  if (publicSet && window.publicSet !== publicSet) {
    window.publicSet = publicSet
    changed = true
  }
  if (combined && !connected) {
    connectCatalog(window.publicSet, new Map([...extras, [0, nv], [2, hw]]), path)
    connected = true
    changed = true
  }
  if (refs) aids = refs
  if (category && !globalTypes.has(category)) {
    const cat = category === 'all-guides' ? 'references' : category.slice(4)
    globalTypes.set(
      category,
      loaded.flatMap((d) => d.cards.filter((c) => c.cat === cat && !c.aid)),
    )
  }
  if (changed) reader = createReader()
}
setupMenu()
let searchFrame = 0
$('search').oninput = () => {
  cancelAnimationFrame(searchFrame)
  searchFrame = requestAnimationFrame(() => {
    if (group) render()
  })
}
$('toggleTools').onclick = () => {
  const show = $('tools').classList.toggle('moreTools')
  $('toggleTools').setAttribute('aria-expanded', String(show))
}
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('nav a,#tabs a')
  if (!a) return
  if (mobile.matches) fold(true)
  $('search').value = ''
  if (a.hash === location.hash && group) {
    anchorKey = ''
    $('content').scrollTop = 0
    if (group !== 'quest') render()
  }
})
let grouped = true,
  anchorKey = ''
try {
  grouped = localStorage.getItem('ao-group') !== 'off'
} catch {}
const originName = (c: Card) =>
  c.sourceName ||
  {
    0: 'Пустошь Мохаве',
    1: 'Вторжение гулей',
    2: 'Голливудская пустошь',
    3: 'Среднезападная Сталь',
    4: 'Мотор-Сити',
    5: 'Красная угроза',
    7: 'Общие компоненты',
    11: 'Красный караван',
    22: 'Базовая игра',
  }[c.m ?? 2] ||
  extras.get(c.m)?.title ||
  c.label
function sourceKey(c: Card) {
  if (c.title === 'Вишнёвая бомба') return '1'
  if (c.m === 22 && c.group === 'Новая Калифорния') return 'nc'
  return String(c.m ?? 2)
}
function sectionsFor(cat: string, arr: Card[]): [string, string, Card[]][] {
  if (extra?.m === 22 && cat === 'items' && !inCatalog())
    return [...new Set(arr.map((x) => x.group))].map((name, i) => [
      'copies-' + i,
      name,
      arr.filter((x) => x.group === name),
    ])
  if (!globalTypes.has(group) && (group !== 'all-stands' || !grouped)) return [[cat, null, arr]]
  const map = new Map<string, Card[]>()
  for (const c of arr) {
    const k = sourceKey(c)
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(c)
  }
  return [
    '0',
    '2',
    '4',
    '3',
    '1',
    '5',
    '11',
    '7',
    '22',
    'nc',
    ...[...map.keys()].filter((k) => !['0', '2', '4', '3', '1', '5', '11', '7', '22', 'nc'].includes(k)),
  ]
    .filter((k) => map.has(k))
    .map((k) => [
      'from-' + k,
      k === 'nc' ? 'Новая Калифорния' : k === '1' ? 'Вторжение гулей' : originName(map.get(k)[0]),
      map.get(k),
    ])
}
function jumpSection(key: string) {
  const el = Array.from(list.querySelectorAll<HTMLElement>(':scope > section')).find(
    (x) => x.dataset.section === key,
  )
  if (!el) return
  for (const row of list.children)
    row.classList.toggle('linked-end', row === el && row === list.lastElementChild)
  anchorKey = key
  $('toc').value = key
  const box = $('content')
  box.scrollTop += el.getBoundingClientRect().top - $('tools').getBoundingClientRect().bottom - 8
}
function sectionAddress() {
  const k = $('toc').value
  return '#' + sectionHash(group) + (k ? '/section/' + encodeURIComponent(k) : '')
}
$('toc').onchange = () => {
  const link = sectionAddress()
  if (location.hash === link) jumpSection($('toc').value)
  else location.hash = link
}
$('sectionLink').onclick = async () => {
  const url = new URL(location.pathname, location.origin)
  url.hash = sectionAddress()
  try {
    await navigator.clipboard.writeText(url.href)
    notice($('sectionLink'), 'Скопировано')
  } catch {
    prompt('Ссылка на раздел', url.href)
  }
}
$('groupStands').onclick = () => {
  grouped = !grouped
  try {
    localStorage.setItem('ao-group', grouped ? 'on' : 'off')
  } catch {}
  anchorKey = ''
  history.replaceState(null, '', '#all-stands')
  render()
}
// Keep a deep link attached to its heading while images above it acquire their real heights.
let trackFrame = 0
const releaseAnchor = () => {
  anchorKey = ''
}
for (const name of ['wheel', 'touchmove'])
  $('content').addEventListener(name, releaseAnchor, { passive: true })
$('content').addEventListener('pointerdown', (e) => {
  if (e.target === $('content')) releaseAnchor()
})
window.addEventListener('keydown', (e) => {
  if (
    ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key) &&
    !(e.target as Element).closest('button,select,input,dialog')
  )
    releaseAnchor()
})
const headingObserver = new ResizeObserver(() => {
  if (anchorKey && !$('tools').hidden) jumpSection(anchorKey)
})
headingObserver.observe(list)
headingObserver.observe($('tools'))

$('content').addEventListener(
  'scroll',
  () => {
    if (trackFrame || $('toc').hidden || $('tools').hidden) return
    trackFrame = requestAnimationFrame(() => {
      trackFrame = 0
      if (anchorKey) return
      const top = $('tools').getBoundingClientRect().bottom + 22

      const here = Array.from(list.querySelectorAll<HTMLElement>(':scope > section'))
        .filter((x) => x.getBoundingClientRect().top <= top)
        .at(-1)
      if (here?.dataset.section) $('toc').value = here.dataset.section
    })
  },
  { passive: true },
)

let fromHistory = false

function showRoute(r: Route, prepared: Awaited<ReturnType<typeof prepare>>) {
  if (prepared) accept(prepared)
  fromHistory = location.hash.endsWith('/comments')
  if (showComments) {
    const feed = showComments()
    if (feed) return
  }
  if (galleryHome()) return
  const { routeKey, rawId, back, raw, nextNV, nextSet, legacySpecial } = r
  let id = decodeId(rawId)
  if (routeKey === 'steel' && id) {
    const legacy = window.publicSet.find((c) => c.id === id && c.m === 3)
    if (legacy?.cat === 'postcards') id = 'postcard-' + id
    if (legacy?.cat === 'sheets')
      id = extras.get(3)?.cards.filter((c) => c.cat === 'sheets')[Number(id.split('-').pop())]?.id || id
  }
  const retired =
    /^(?:all-references|mojave|all|set[1-5]|cards|mojave-cards|set[1-5]-cards)\/aid-([0-5])(?:\/|$)/.exec(
      location.hash.slice(1),
    )
  if (retired) {
    const m = Number(retired[1])
    location.replace('#' + (m === 0 ? 'mojave-' : m === 2 ? '' : 'set' + m + '-') + 'sheets')
    return
  }
  if (raw.startsWith('set7') && id === 'stands-7748ff0489') {
    location.replace('#set1-stands/' + id + (back ? '/' + back : ''))
    return
  }
  const selected = nextSet ? extras.get(Number(nextSet[1])) || null : null
  const changed = nextNV !== isNV || selected !== extra
  extra = selected
  isNV = nextNV
  data = extra || (isNV ? nv : hw)
  const key = r.key
  const valid = [...Object.keys(sections), 'all', 'cards', 'tokens', 'markers', 'plot', 'rules', 'quest']

  if (!extra && !isNV) valid.push(...Object.keys(catalogs), ...Object.keys(radioTabs))
  if (
    (!extra || scenarioIds.has(extra.m)) &&
    (key === 'rules' || key === 'references' || (id === 'section' && back === 'references'))
  ) {
    location.replace('#' + sectionHash('sheets'))
    return
  }
  const isScenario = !extra || scenarioIds.has(extra.m)
  const unavailable = (key === 'quest' && !isScenario) || (key === 'plot' && extra && !hasGraph(extra))
  const validSection = valid.includes(key) || (key === 'components' && isScenario)
  const section =
    isScenario && key === 'all' && !rawId ? 'sheets' : validSection && !unavailable ? key : 'all'
  const anchor = rawId === 'section' ? decodeId(back) : ''
  const forceGroup = anchor.startsWith('from-') && !grouped
  if (forceGroup) grouped = true
  if (changed || group !== section || forceGroup || (anchor && ($('search').value || $('subset').value || $('cardKind').value))) {
    anchorKey = ''
    group = section
    useModule()
    $('search').value = ''
    render()
  }
  if (anchor) {
    viewer.close()
    jumpSection(anchor)
    requestAnimationFrame(() => jumpSection(anchor))
    return
  }
  if (!id && group !== 'quest' && !changed && group === section) {
    anchorKey = ''
    $('content').scrollTop = 0
    list.lastElementChild?.classList.remove('linked-end')
  }
  if (section === 'quest') {
    if (id && questSession && questId !== id && shown.some((c) => c.id === id)) questSession.visit(id)
    if (!back) {
      viewer.close()
      return
    }
  }
  if (legacySpecial && !id) {
    $('cardKind').value = ''
    $('subset').value = 'Особые встречи'
    render()
  }
  if (globalTypes.has(group) && id.includes('~')) {
    const [m, code] = id.split('~')
    const row = collection().find((c) => String(c.m ?? 2) === m && c.id === code)
    if (row) {
      reader.open(row, back === 'back' ? 1 : back === '3' ? 2 : 0)
      return
    }
  }
  if (isNV && id === 'NV21') {
    location.hash = 'mojave/section/quests'
    return
  }
  if (id) id = canonicalId(id)
  if (id && collection().some((c) => c.id === id)) {
    reader.open(
      collection().find((c) => c.id === id),
      back === 'back' ? 1 : back === '3' ? 2 : back === 'starter' ? 'starter' : 0,
    )
    if (back === 'comments' && $('feedback').hidden) $('discuss').click()
  } else viewer.close()
}
// Build options from the whole section, independent of the current search.
function filterSection(cards: Card[], cats: string[]) {
  const source=$('subset'), type=$('cardKind')
  const rows=cards.filter(c=>cats.includes(c.cat))
  const moduleId=inCatalog()?undefined:extra?.m
  const story=moduleId===6
  const sourceOf=(c:Card)=>{
    if(inCatalog())return sourceKey(c)==='nc'?'Новая Калифорния':sourceKey(c)==='1'?'Вторжение гулей':originName(c)
    if(moduleId===21)return c.group
    if(moduleId===22 && c.cat!=='items')return c.group
    return ''
  }
  const stories=story?new Set(rows.filter(c=>['quests','encounters'].includes(c.cat)).map(c=>c.group)):null
  const series=(c:Card)=>story?(stories.has(c.group)?c.group:''):sourceOf(c)
  const kind=(c:Card)=>{
    if(c.cat==='items' && (story||moduleId===22))return c.label.split(' ×')[0]
    return c.cat
  }
  const populate=(el:HTMLSelectElement,title:string,values:string[],format:(s:string)=>string)=>{
    const unique=[...new Set(values.filter(Boolean))]
    const prev=el.value
    const keys=['',...unique]
    if(el.options.length!==keys.length || keys.some((k,i)=>el.options[i].value!==k) || el.options[0]?.text!==title){
      el.replaceChildren(new Option(title,''),...unique.map(v=>new Option(format(v),v)))
      if(unique.includes(prev))el.value=prev
    }
    el.hidden=unique.length<2
    if(el.hidden)el.value=''
    el.setAttribute('aria-label',title)
  }
  populate(source,story?'Все приключения и встречи':moduleId===21?'Все истории':'Все источники',rows.map(series),v=>v)
  populate(type,story?'Все типы карт':'Все типы компонентов',rows.map(kind),v=>sections[v]||v)
  const matches=(c:Card)=>(!source.value||series(c)===source.value)&&(!type.value||kind(c)===type.value)
  const choose=(other:HTMLSelectElement)=>{
    if(source.value&&type.value&&!rows.some(matches))other.value=''
    render()
  }
  source.onchange=()=>choose(type)
  type.onchange=()=>choose(source)
  return rows.filter(matches)
}
function render() {
  document.querySelector('#tools > .enemyFilter')?.remove()
  anchorKey = ''
  questSession?.destroy()
  questSession = null
  $('questHost').hidden = group !== 'quest'
  $('content').classList.toggle('questOpen', !$('questHost').hidden)
  reader?.reset()
  document.querySelectorAll('nav a,#tabs a').forEach((a) => {
    if (
      (a as HTMLAnchorElement).hash === '#' + sectionHash(group) ||
      (!inCatalog() &&
        !(extra?.m === 22 && ['items', 'branches', 'errata'].includes(group)) &&
        a.id === (isRadio() ? 'radioHome' : extra ? 'setHome' + extra.m : isNV ? 'nvHome' : 'home'))
    )
      a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  })
  const tabs = $('tabs')
  if (tabs.classList.contains('reading')) {
    const target =
      tabs.querySelector<HTMLElement>('[aria-current]') || tabs.querySelector<HTMLElement>('.selected')
    if (target) tabs.scrollLeft = Math.max(0, target.offsetLeft + target.offsetWidth - tabs.clientWidth + 12)
  }
  $('content').scrollTop = 0
  const stats = group === 'radio-odds'
  $('odds').hidden = !stats
  if (group === 'quest') {
    $('graph').hidden = list.hidden = $('tools').hidden = true
    const host = $('questHost'),
      m = extra?.m ?? (isNV ? 0 : 2)
    if (!questEdges?.[m]) {
      host.textContent = 'Не удалось загрузить граф. Обновите страницу.'
      return
    }
    const edges = questEdges[m],
      used = new Set(edges.flatMap(([a, b]) => [a, b]))
    shown = data.cards.filter(
      (c) =>
        ['quests', 'encounters', 'items', 'people', 'kits', 'perks', 'backs'].includes(c.cat) ||
        used.has(c.id),
    )
    const cards = shown.map((c) => ({
      ...c,
      src: path(c),
      thumb: path(c, 0, true),
      back: c.faces.length > 1 ? path(c, 1) : null,
    }))
    questSession = mountQuest(host, {
      cards,
      edges,
      includeAll: true,
      start: decodeId(location.hash.split('/')[1]),
      onSelect(id) {
        questId = id
        history.replaceState(null, '', '#' + sectionHash('quest') + '/' + encodeURIComponent(id))
      },
      onOpen(id) {
        const c = shown.find((c) => c.id === id)
        if (c) reader.open(c, 0)
      },
      onClose() {
        location.hash = sectionHash('all')
      },
    })
    return
  }
  if (stats) {
    $('graph').hidden = list.hidden = $('tools').hidden = true
    shown = []
    return
  }
  const plot = group === 'plot',
    rules = group === 'rules'
  $('graph').hidden = !plot
  list.hidden = plot
  $('tools').hidden = plot || rules
  if (plot && extra) {
    shown = data.cards.filter(
      (c) => ['quests', 'encounters'].includes(c.cat) || (data.m === 21 && c.cat === 'items'),
    )
    if (graphBuilt !== extra.m) {
      $('graph').replaceChildren()
      renderStoryGraph($('graph'), openCard, data)
      graphBuilt = extra.m
    }
    return
  }
  if (plot) {
    shown = data.cards.filter((c) => /^H\d\d$/.test(c.id))
    if (graphBuilt !== true) {
      renderGraph($('graph'))
      graphBuilt = true
    }
    return
  }
  if (rules) {
    shown = data.cards
    list.innerHTML = data.memo
      .split(/\n+/)
      .filter(Boolean)
      .map((s) => {
        let t = s.startsWith('#') ? 'h3' : 'p'
        return (
          '<' +
          t +
          '>' +
          esc(s.replace(/^#+ /, ''))
            .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
            .replace(/(?:NV|H)\d{2}(?:-[vcg])?/g, (k) =>
              k === 'NV21'
                ? '<a href="#mojave/section/quests" style="color:var(--sand)">NV21</a>'
                : '<a style="color:var(--sand);text-decoration:underline" href="#' +
                  sectionHash('rules') +
                  '/' +
                  k +
                  '">' +
                  k +
                  '</a>',
            ) +
          '</' +
          t +
          '>'
        )
      })
      .join('')
    return
  }
  const q = canonicalId($('search').value.trim())
  const cats = inCatalog()
    ? [group === 'all-guides' ? 'references' : group.slice(4)]
    : isRadio()
      ? group === 'radio'
        ? ['radio', 'references']
        : ['radio']
      : group === 'components'
        ? Object.keys(sections).slice(2)
        : group === 'all'
          ? Object.keys(sections)
          : group === 'cards'
            ? cardTypes
            : group === 'tokens'
              ? tokenTypes
              : group === 'markers'
                ? ['tokens']
                : [group]
  shown = []
  const toc = $('toc')
  toc.replaceChildren()
  $('groupStands').hidden = group !== 'all-stands'
  $('groupStands').setAttribute('aria-pressed', String(grouped))
  $('groupStands').textContent = grouped ? 'Единым списком' : 'По сценариям'
  const buckets = filterCards(
    filterSection(collection(),cats), q, '', group,
    inCatalog() ? originName : undefined,
  )
  const fragment = document.createDocumentFragment()
  for (const cat of cats) {
    let matches = buckets.get(cat)
    if (!matches) continue
    if (cat==='enemies' && group==='tokens') {
      matches=matches.filter(c=>c.id!=='infectious-cut')
      if (!matches.length) continue
    }
    if(cat==='enemies' && matches.length){
      const f=enemyFilter(matches,sectionHash(group),render)
      document.getElementById('tools').append(f.panel)
      matches=f.rows
    }
    for (const [sectionKey, heading, arr] of sectionsFor(cat, matches)) {
      if (cat === 'enemies') {
        const types = ['Зверь', 'Человек', 'Робот', 'Супермутант', 'Чудовище']
        const rank = (card: Card) => {
          const type = window.EnemyLegend?.get(card.id)?.find(item => item.kind === 'type')?.title
          const index = types.indexOf(type)
          return index < 0 ? types.length : index
        }
        arr.sort((a,b) => rank(a) - rank(b))
      }
      shown.push(...arr)
      const section = document.createElement('section')
      section.innerHTML =
        '<h3>' +
        (cat === 'radio'
          ? (
              {
                radio: 'Все передачи',
                'radio-a': 'Голубая колода',
                'radio-b': 'Фиолетовая колода',
                'radio-x': 'Набор X · нечётные А и чётные Б',
                'radio-y': 'Набор Y · чётные А и нечётные Б',
              } as Record<string, string>
            )[group]
          : sections[cat]) +
        ' <span>' +
        arr.length +
        '</span></h3><div class="grid ' +
        cat +
        '"></div>'
      section.dataset.section = sectionKey
      if (heading) section.querySelector('h3').firstChild.nodeValue = heading + ' '
      toc.add(new Option((heading || sections[cat] || 'Радио Пустоши') + ' · ' + arr.length, sectionKey))
      for (const c of arr) {
        const a = document.createElement('article')
        a.dataset.key = c.id
        const id = ['quests', 'encounters', 'branches', 'errata'].includes(c.cat)
          ? '<b>' +
            esc(c.variant ? 'NV21 · ' + c.variant : c.id) +
            (c.cat === 'branches' ? '′' : '') +
            '</b> · '
          : ''
        a.innerHTML =
          '<button class="open" aria-label="Открыть ' +
          esc(c.title) +
          '"></button><h4>' +
          id +
          esc(c.title) +
          '</h4><small>' +
          esc(c.label) +
          '</small><div class="controls"></div>'
        if (c.group && extra && [6, 21, 22].includes(extra.m)) {
          const caption = a.querySelector('small')
          caption.textContent = c.group + ' · ' + caption.textContent
        }
        if (c.notice) a.querySelector('small').textContent = c.notice
        if (group === 'all-stands' && !grouped)
          a.querySelector('small').textContent =
            sourceKey(c) === 'nc'
              ? 'Новая Калифорния'
              : sourceKey(c) === '1'
                ? 'Вторжение гулей'
                : originName(c)
        reader.mount(c, a)
        section.lastElementChild.append(a)
      }
      fragment.append(section)
    }
  }
  if (!inCatalog() && (group === 'components' || group === 'radio' || (!scenario() && group === 'all'))) {
    const id = isRadio() ? 'radio' : extra ? 'set' + extra.m : isNV ? 'mojave' : 'all'
    fragment.prepend(composition(contents, id))
  }
  if (extra?.m === 22 && ['items', 'errata', 'branches'].includes(group)) {
    const section = contents.sections.find((s) => s.id === 'set22')
    const parts =
      group === 'branches'
        ? contents.sections.find((s) => s.id === 'set22/section/branches').parts
        : section.parts.filter((p) =>
            group === 'items' ? ['loot', 'assets'].includes(p.id) : p.id === group,
          )
    const counts: Record<string, number> = {}
    for (const part of parts)
      for (const [k, n] of Object.entries(part.counts)) counts[k] = (counts[k] || 0) + Number(n)
    fragment.prepend(
      composition(
        {
          ...contents,
          sections: [{ ...section, counts, parts, note: group === 'items' ? section.note : '' }],
        },
        'set22',
      ),
    )
  }
  list.replaceChildren(fragment)
  toc.hidden = false
  toc.disabled = toc.options.length < 2
  if (!toc.options.length) toc.add(new Option('Нет разделов',''))
  $('sectionLink').hidden = false
  ;($('sectionLink') as HTMLButtonElement).disabled = !shown.length
  const backs = extra?.m === 6 ? shown.filter((x) => x.cat === 'backs').length : 0
  const aidCount = shown.filter((x) => x.aid).length
  $('count').textContent =
    backs && shown.length > backs
      ? 'Карт ' + (shown.length - backs - aidCount) + ' · Рубашек ' + backs + (aidCount ? ' · Памятка' : '')
      : 'Найдено ' + shown.length
  if (!shown.length) list.innerHTML = '<p>Совпадений в этом разделе нет. Попробуйте другой запрос.</p>'
}
function openCard(id: string) {
  const c = collection().find((x) => x.id === id)
  if (c) reader.open(c)
}
function closeView() {
  viewer.close()
  if (fromHistory) {
    fromHistory = false
    location.replace('#comments')
    return
  }
  if (group === 'quest' && questSession) {
    questSession.visit(shown.includes(current) ? current.id : questId, false)
    return
  }
  history.replaceState(null, '', '#' + sectionHash(group) + (anchorKey ? '/section/' + anchorKey : ''))
}
viewer.oncancel = (e) => {
  e.preventDefault()
  closeView()
}
$('close').onclick = closeView
{
  // Pointer capture retargets clicks to the stage, even when they start on the card.
  const stage = $('stage')
  let marginPress: { id: number; x: number; y: number; side: number }
  function margin(e: MouseEvent) {
    const cards = [...stage.querySelectorAll(':scope > .art')].map((el) => el.getBoundingClientRect())
    if (!cards.length || e.target !== stage) return 0
    return e.clientX < Math.min(...cards.map((r) => r.left))
      ? -1
      : e.clientX > Math.max(...cards.map((r) => r.right))
        ? 1
        : 0
  }
  stage.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return
    marginPress = { id: e.pointerId, x: e.clientX, y: e.clientY, side: margin(e) }
  })
  stage.addEventListener('pointermove', (e) => {
    if (
      marginPress?.id === e.pointerId &&
      Math.hypot(e.clientX - marginPress.x, e.clientY - marginPress.y) > 4
    )
      marginPress = null
  })
  stage.addEventListener('pointercancel', () => (marginPress = null))
  stage.addEventListener('click', (e) => {
    const down = marginPress
    marginPress = null
    if (down?.side && down.side === margin(e) && Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 4)
      closeView()
  })
}
$('prev').onclick = () => reader.move(-1)
$('next').onclick = () => reader.move(1)
window.onkeydown = (e) => {
  if (viewer.open) {
    if (e.key === 'ArrowLeft') reader.move(-1)
    if (e.key === 'ArrowRight') reader.move(1)
    if (e.key === 'f') $('reverse')?.click()
  } else if (e.key === 'Escape' && mobile.matches) fold(true)
}
for (const [id, key] of [
  ['bigger', '+'],
  ['smaller', '-'],
  ['zoom', '0'],
])
  $(id).onclick = () => viewer.dispatchEvent(new KeyboardEvent('keydown', { key }))
function notice(b: HTMLElement, msg: string) {
  const old = b.textContent
  b.textContent = msg
  setTimeout(() => (b.textContent = old), 1800)
}
$('share').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href)
    notice($('share'), 'Готово')
  } catch {
    prompt('Ссылка на карту', location.href)
  }
}

export {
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
  current,
  extra,
  hasGraph,
  closeView,
  isNV,
  shown,
  data,
  originName,
  fold,
  sections,
  radioTabs,
  catalogs,
  scenario,
  cardTypes,
  tokenTypes,
  render,
  openCard,
}
connectRouter(prepare, showRoute)
