import { sections } from './model'
import {
  $,
  group,
  inCatalog,
  extra,
  data,
  isNV,
  isRadio,
  sectionHash,
  radioTabs,
  catalogs,
  scenario,
  cardTypes,
  tokenTypes,
  hasGraph,
  render,
  fold,
  mobile,
} from './app'
import { registry } from './store'
const symbols = [
  'M4 3H20V21H4Z M7 8H17 M7 12H16 M7 16H12',
  'M2 5H22V19H2Z M2 5L12 13 22 5',
  'M5 4H19V21H5Z M9 2H15V6H9Z M8 13L11 16 16 10',
  'M3 3H21V21H3Z M7 7H8V8H7Z M16 16H17V17H16Z M12 12H12.3',
  'M3 8H21V20H3Z M8 8V4H16V8 M3 12H21 M10 12V14H14V12',
  'M12 2L15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z',
  'M5 16C-2 1 26 1 19 16L16 17V21H8V17Z M8 12H9 M15 12H16 M12 18V21',
  'M12 2L21 7V17L12 22 3 17V7Z',
]
symbols.push(
  'M5 3H20V21H5Z M9 8H16 M9 12H16 M9 16H13',
  'M12 2L22 12 12 22 2 12Z M12 7V14 M12 16V17',
  'M8 8A4 4 0 1 1 16 8A4 4 0 1 1 8 8 M4 21V19Q4 14 12 14T20 19V21',
  'M3 19H21V22H3Z M7 19V4H17V19',
  'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12 M8 12H16',
  'M4 6H16V21H4Z M8 3H20V18',
  'M4 20L5 15 18 2 22 6 9 19Z',
)
symbols.push('M4 20V4H7V10H14V5L21 11L14 17V13H7V20Z')
symbols.splice(Object.keys(sections).indexOf('kits'), 0, symbols[4])
const icon = (d: string) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'

export function setupMenu() {
  fold(mobile.matches)
  mobile.onchange = () => fold(mobile.matches)
  $('shade').onclick = () => fold(true)
  for (const e of registry) {
    const a = document.createElement('a')
    a.id = 'setHome' + e.m
    a.href = '#set' + e.m
    const img = document.createElement('img'),
      label = document.createElement('span')
    img.src = e.m + '.svg'
    img.alt = ''
    label.textContent = e.title
    a.append(img, label)
    $(e.module ? 'moreModules' : 'moreScenarios').append(a)
  }
  for (const [key, title] of [
    ['errata', 'Эррата'],
    ['items', 'Дополнительная добыча и активы'],
    ['branches', 'Побочные задания'],
  ]) {
    const link = document.createElement('a')
    link.href = '#set22-' + key
    link.dataset.base = 'true'
    link.innerHTML = icon(symbols[0]) + '<span>' + title + '</span>'
    $('moreModules').append(link)
  }
  for (const [key, title] of Object.entries(catalogs)) {
    const a = document.createElement('a')
    a.href = '#' + key
    a.textContent = title
    $('catalogLinks').append(a)
  }
  const broadcasts = document.createElement('a')
  broadcasts.href = '#radio'
  broadcasts.textContent = 'Радиопередачи'
  $('catalogLinks').append(broadcasts)
  $('fold').onclick = () => {
    fold(!document.body.classList.contains('fold'))
    if (!document.body.classList.contains('fold'))
      $('sidebar').querySelector('a[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }
}
function tab(key: string, name: string, cls = '') {
  const a = document.createElement('a')
  a.href = '#' + sectionHash(key)
  a.textContent = name
  a.className = cls
  $('tabs').append(a)
  return a
}
function navigation() {
  const tabs = $('tabs')
  const available = (types: string[]) => data.cards.some((c) => types.includes(c.cat))
  const steps = [
    ['sheets', 'Листы сценария', 'Листы'],
    ['postcards', 'Открытки'],
    ['quest', 'Граф квеста', 'Граф'],
    ['components', 'Компоненты', 'Состав'],
  ].filter(([k]) => k !== 'postcards' || available([k]))
  const active = group === 'plot' ? 'quest' : steps.some(([k]) => k === group) ? group : 'components'
  tabs.replaceChildren()
  if (isRadio()) {
    for (const [k, name] of Object.entries(radioTabs)) tab(k, name)
    return
  }
  const story = scenario()
  if (story) {
    tabs.classList.add('reading')
    for (const [i, [k, name, short]] of steps.entries()) {
      const a = tab(k, '', 'step')
      a.dataset.step = k
      a.setAttribute('aria-label', i + 1 + '. ' + name)
      a.innerHTML = '<b>' + (i + 1) + '</b><span>' + name + '</span><small>' + (short || name) + '</small>'
      a.classList.toggle('selected', active === k)
    }
  } else tab('all', 'Всё')
  const cls = story ? 'detail' : ''
  if (!story || active === 'components') {
    if (available(cardTypes)) tab('cards', 'Карты', cls)
    if (available(tokenTypes)) tab('tokens', 'Жетоны', cls)
  }
  if (!isNV && (!extra || hasGraph(data)) && (!story || active === 'quest'))
    tab('plot', story ? 'Схема связей' : 'Сюжет и графы', cls)
  if (!story && data.memo) tab('rules', 'Памятка')
}
export function useModule() {
  $('tabs').classList.remove('reading')
  if (!inCatalog()) $('catalogMenu').open = false
  const radio = isRadio()
  const subset = $('subset')
  subset.hidden = !extra || ![6, 21, 22].includes(extra.m)
  const kind=$('cardKind')
  kind.hidden=extra?.m!==6 || inCatalog()
  kind.replaceChildren()
  $('tools').classList.toggle('splitFilters',!kind.hidden)
  subset.setAttribute('aria-label',kind.hidden?'Группа карт':'Приключение или серия встреч')
  subset.replaceChildren()
  if (!subset.hidden) {
    subset.add(
      new Option(
        extra.m === 21 ? 'Все истории' : extra.m === 6 ? 'Все приключения и встречи' : 'Все наборы',
        '',
      ),
    )
    const series=new Set(extra.cards.filter(c=>kind.hidden||c.cat==='quests'||c.cat==='encounters').map(c=>c.group).filter(Boolean))
    for (const name of series) subset.add(new Option(name,name))
    subset.onchange = render
    if (!kind.hidden) {
      for (const [label,value] of [['Все типы карт',''],['Задания','quests'],['Встречи','encounters'],['Уникальные активы','Уникальные активы'],['Рынок','Рынок'],['Добыча','Добыча'],['Рубашки','backs']]) kind.add(new Option(label,value))
      const choose=(other:HTMLSelectElement)=>{
        if (subset.value && kind.value && !extra.cards.some(c=>c.group===subset.value && (c.cat===kind.value || (c.cat==='items'&&c.label===kind.value)))) other.value=''
        render()
      }
      subset.onchange=()=>choose(kind)
      kind.onchange=()=>choose(subset)
    }
  }
  if (inCatalog()) {
    $('trail').textContent = 'По типу компонентов'
    $('types').hidden = ($('types').previousElementSibling as HTMLElement).hidden = true
    $('search').placeholder = 'Сценарий или фракция'
    $('search').setAttribute('aria-label', $('search').placeholder)
    $('catalogMenu').open = true
    const picker = document.createElement('select')
    picker.setAttribute('aria-label', 'Тип компонентов')
    for (const [k, v] of Object.entries(catalogs)) picker.add(new Option(v, k, false, k === group))
    picker.add(new Option('Радиопередачи', 'radio'))
    picker.onchange = () => (location.hash = picker.value)
    $('tabs').replaceChildren(picker)
    return
  }
  $('trail').textContent = radio
    ? 'Радио Пустоши'
    : extra
      ? extra.title
      : isNV
        ? 'Пустошь Мохаве · Г2'
        : 'Голливудская пустошь'
  $('search').placeholder = radio ? 'Поиск по передачам' : 'Поиск по сценарию'
  $('search').setAttribute('aria-label', $('search').placeholder)
  navigation()
  showTypes()
  $('types').hidden = radio
  ;($('types').previousElementSibling as HTMLElement).hidden = radio
}
function showTypes() {
  const counts = new Map<string, number>()
  for (const c of data.cards) counts.set(c.cat, (counts.get(c.cat) ?? 0) + 1)
  $('types').innerHTML = Object.entries(sections)
    .map(([k, v], i) => {
      const count = counts.get(k)
      return count
        ? '<a href="#' +
            sectionHash(k === 'tokens' ? 'markers' : k) +
            '">' +
            icon(symbols[i]) +
            '<span>' +
            v +
            '</span><b>' +
            count +
            '</b></a>'
        : ''
    })
    .join('')
}
