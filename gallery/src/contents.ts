type Part = { id: string; name: string; size: string }
type Bundle = {
  id: string
  name: string
  counts: Record<string, number>
}
type Section = Bundle & { group: number; parts?: Bundle[]; note?: string }
type Contents = { types: Part[]; sections: Section[]; note?: string }

const styles = `
.composition{margin:0 0 20px;min-width:0;max-width:100%;grid-column:1/-1;color:#e3ebe9;font:15px/1.35 demi,Arial,sans-serif}
div.composition{margin-top:38px}
.composition summary{cursor:pointer;padding:12px 14px;background:#1d3031;border:1px solid #405857;border-radius:6px;color:#ffda99;font-size:17px}
.composition .ct-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin:12px 0}
.composition .ct-title{font:28px/1.1 cond,Arial,sans-serif;color:#ffda99}
.composition .ct-switch{display:flex;gap:4px}
.composition .ct-switch button{cursor:pointer;font:14px demi,Arial,sans-serif;padding:7px 12px;color:#deebe7;background:#1d3031;border:1px solid #46615a;border-radius:5px}
.composition .ct-switch button[aria-pressed=true]{color:#102324;background:#aee6cf}
.composition .ct-scroll{overflow:auto;max-height:70vh;border:1px solid #405857;border-radius:7px;scrollbar-color:#66877f #101b1e}
.composition table{width:100%;border-spacing:0;border-collapse:separate;table-layout:auto;font:inherit;color:inherit;margin:0}
.composition :is(th,td){padding:9px 13px;text-align:right;vertical-align:middle;border:0;border-bottom:1px solid #344848;background:#142326;font-variant-numeric:tabular-nums}
.composition th{font-weight:500;line-height:1.2}
.composition thead th{position:sticky;top:0;z-index:2;min-width:104px;max-width:200px;background:#253938;color:#b4e8d2}
.composition tr>:first-child{position:sticky;left:0;z-index:1;text-align:left;min-width:136px;max-width:240px}
.composition thead tr>:first-child{z-index:3}
.composition .ct-size{display:block;color:#a6bcb9;font:13px/1.4 demi,Arial,sans-serif;white-space:nowrap}
.composition tr>:nth-child(2){color:#ffd390;background:#203333;font-weight:600;min-width:62px}
.composition tr:hover td,.composition tr:hover th[scope=row]{background:#284342}
.composition .ct-note{margin-top:9px;font:14px/1.45 demi,Arial,sans-serif;color:#b4c9c4}
.composition .ct-empty{color:#69837e}
.composition .ct-sub{display:block;color:#b8c5c2;font-size:13px;margin-top:4px}
.composition .ct-expand{cursor:pointer;background:#152727;color:#ffda99;font:inherit;border:1px solid #67817f;border-radius:4px;padding:8px;white-space:nowrap}
.composition .ct-expand::after{content:' +'}
.composition .ct-expand[aria-expanded=true]::after{content:' −'}
.composition .ct-detail{background:#1b3030}
.composition tbody tr:last-child>*{border-top:2px solid #66877f;color:#ffda99}
@media(min-width:700px){.composition tr>:nth-child(2){position:sticky;left:var(--ct-left);z-index:1}.composition thead tr>:nth-child(2){z-index:3}}
@media(max-width:600px){.composition :is(th,td){padding:8px;font-size:14px}.composition tr>:first-child{min-width:110px}.composition thead th{min-width:86px}.composition .ct-size{font-size:12px}}
`

export function composition(data: Contents, id?: string): HTMLElement {
  const box = document.createElement(id ? 'details' : 'div')
  const rows = data.sections.filter((s) => !id || s.id === id || s.id.startsWith(id + '/'))
  if (!rows.length) {
    box.hidden = true
    return box
  }
  if (!document.getElementById('composition-css')) {
    const sheet = document.createElement('style')
    sheet.id = 'composition-css'
    sheet.textContent = styles
    document.head.append(sheet)
  }
  box.className = 'composition'
  function add<K extends keyof HTMLElementTagNameMap>(p: HTMLElement, k: K, text = '', cls = '') {
    const el = document.createElement(k)
    el.className = cls
    el.textContent = text
    p.append(el)
    return el
  }
  const total = (set: Bundle[], key: string) => set.reduce((n, s) => n + (s.counts[key] ?? 0), 0)
  const cards = (set: Bundle[]) => total(set, 'large') + total(set, 'small')
  const physical = (set: Bundle[]) => data.types.reduce((n, t) => n + total(set, t.id), 0)
  const count = cards(rows)
  if (id) add(box, 'summary', 'Состав раздела' + (count ? ' · Карт всего — ' + count : ''))
  else {
    const head = add(box, 'div', '', 'ct-head')
    add(head, 'div', 'Состав дополнения', 'ct-title')
    const controls = add(head, 'div', '', 'ct-switch')
    for (const [i, title] of ['По разделам', 'По группам'].entries()) {
      const button = add(controls, 'button', title)
      button.type = 'button'
      button.setAttribute('aria-pressed', String(i === 0))
      button.onclick = () => {
        for (const b of controls.children) b.setAttribute('aria-pressed', String(b === button))
        draw(i === 1)
      }
    }
  }
  const scroll = add(box, 'div', '', 'ct-scroll')
  scroll.tabIndex = 0
  const note = add(box, 'div', '', 'ct-note')
  function draw(grouped: boolean, expanded = false, toggled = false) {
    const top = scroll.scrollTop
    scroll.replaceChildren()
    const table = add(scroll, 'table')
    table.setAttribute('aria-label', id ? 'Состав раздела' : 'Состав дополнения')
    const header = add(add(table, 'thead'), 'tr'),
      body = add(table, 'tbody')
    const groups = ['4 основных сценария', '4 основных модуля', 'Остальное']
    const cols: [string, Bundle[]][] = [['Всего', rows]]
    const append = (s: Bundle) => cols.push([s.name, [s]])
    let toggle: HTMLButtonElement | undefined
    if (grouped) {
      const withoutPostcards = (s: Bundle) => ({ ...s, counts: { ...s.counts, postcard: 0 } })
      const order = ['set5', 'set1', 'set6', 'set21', 'set7', 'set22/section/branches']
      const rank = (s: Section) => (order.includes(s.id) ? order.indexOf(s.id) : order.length)
      const other = rows.filter((s) => s.group === 2).sort((a, b) => rank(a) - rank(b))
      const remainder = other
        .flatMap((s) => (s.id === 'set7' && s.parts?.length ? s.parts : [s]))
        .map(withoutPostcards)
      cols.push(
        [groups[0], rows.filter((s) => s.group === 0).map(withoutPostcards)],
        [
          groups[1],
          [
            ...rows.filter((s) => s.group === 1).map(withoutPostcards),
            { id: 'postcards', name: 'Открытки', counts: { postcard: total(rows, 'postcard') } },
          ],
        ],
        [groups[2], remainder],
      )
      if (expanded) remainder.forEach(append)
    } else if (id && rows.some((s) => s.parts?.length)) {
      for (const s of rows) (s.parts?.length ? s.parts : [s]).forEach(append)
    } else if (rows.length > 1) {
      for (const s of rows) {
        const split = ['set7', 'set22'].includes(s.id)
        if (split && s.parts?.length) s.parts.forEach(append)
        else append(s)
      }
    }
    const label = add(header, 'th', 'Компоненты')
    label.scope = 'col'
    for (const [i, [title]] of cols.entries()) {
      const th = add(header, 'th', title)
      th.scope = 'col'
      if (grouped && i === 2) add(th, 'span', '+ дополнения к базе и открытки', 'ct-sub')
      if (grouped && i === 3) {
        th.textContent = ''
        toggle = add(th, 'button', title, 'ct-expand')
        toggle.type = 'button'
        toggle.setAttribute('aria-expanded', String(expanded))
        toggle.onclick = () => draw(true, !expanded, true)
      }
      if (grouped && i > 3) {
        th.className = 'ct-detail'
        th.prepend(add(th, 'span', 'В том числе', 'ct-sub'))
      }
    }
    function row(name: string, size: string, fn: (set: Bundle[]) => number) {
      const tr = add(body, 'tr'),
        cell = add(tr, 'th', name)
      cell.scope = 'row'
      if (size) add(cell, 'span', size, 'ct-size')
      for (const [i, [, set]] of cols.entries()) {
        const n = fn(set)
        const td = add(tr, 'td', n ? String(n) : '—', n ? '' : 'ct-empty')
        if (grouped && i > 3) td.classList.add('ct-detail')
      }
    }
    const parts = data.types.filter((t) => total(rows, t.id) > 0)
    for (const t of parts.filter((t) => ['large', 'small'].includes(t.id)))
      row(t.name, t.size, (s) => total(s, t.id))
    if (count) row('Всего карт', '', cards)
    for (const t of parts.filter((t) => !['large', 'small'].includes(t.id)))
      row(t.name, t.size, (s) => total(s, t.id))
    row('Всего компонентов', '', physical)
    note.textContent =
      'Рабочий состав одной коробки. Памятки состава не учтены.' +
      (!id ? ' Общие компоненты посчитаны один раз. Включены 12 пробных крышек и 10 мест под таблички.' : '')
    if (!id || id === 'set21') add(note, 'div', '«Свои люди» — опциональный модуль.')
    if (!id || id === 'set22')
      add(note, 'div', 'Обязательная часть — «Радио Пустоши», «Красный караван», «Старые и не добрые», Ex Machina, эррата, дополнительная добыча и активы.')
    if (id) {
      for (const s of rows) if (s.note) add(note, 'div', s.note)
    }
    if (grouped)
      groups.forEach((title, i) =>
        add(
          note,
          'div',
          (i === 1 ? '4 основных модуля и дополнения' : title) +
            ' — ' +
            cols[i + 1][1].map((s) => s.name).join(', ') +
            '.',
        ),
      )
    table.style.setProperty('--ct-left', label.offsetWidth + 'px')
    if (toggle && toggled) {
      toggle.focus({ preventScroll: true })
      scroll.scrollLeft = 0
      const pinned =
        label.offsetWidth + (matchMedia('(min-width:700px)').matches ? header.cells[1].offsetWidth : 0)
      scroll.scrollTo(Math.max(0, header.cells[4].offsetLeft - label.offsetLeft - pinned), top)
    } else scroll.scrollTo(0, 0)
  }
  draw(false)
  const align = () => {
    const t = scroll.querySelector('table')
    if (t) t.style.setProperty('--ct-left', t.rows[0].cells[0].getBoundingClientRect().width + 'px')
  }
  new ResizeObserver(align).observe(scroll)
  return box
}
