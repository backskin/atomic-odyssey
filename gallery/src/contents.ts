type Part = { id: string; name: string; size: string }
type Section = {
  note?: string
  id: string
  name: string
  group: number
  counts: Record<string, number>
}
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
  const total = (set: Section[], key: string) => set.reduce((n, s) => n + (s.counts[key] ?? 0), 0)
  const cards = (set: Section[]) => total(set, 'large') + total(set, 'small')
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
  function draw(grouped: boolean) {
    scroll.replaceChildren()
    const table = add(scroll, 'table')
    table.setAttribute('aria-label', id ? 'Состав раздела' : 'Состав дополнения')
    const header = add(add(table, 'thead'), 'tr'),
      body = add(table, 'tbody')
    const groups = ['Основные сценарии', 'Основные модули', 'Остальное']
    const cols: [string, Section[]][] = [['Всего', rows]]
    if (grouped) groups.forEach((g, i) => cols.push([g, rows.filter((s) => s.group === i)]))
    else if (rows.length > 1) rows.forEach((s) => cols.push([s.name, [s]]))
    const label = add(header, 'th', 'Компоненты')
    label.scope = 'col'
    for (const [title] of cols) add(header, 'th', title).scope = 'col'
    function row(name: string, size: string, fn: (set: Section[]) => number) {
      const tr = add(body, 'tr'),
        cell = add(tr, 'th', name)
      cell.scope = 'row'
      if (size) add(cell, 'span', size, 'ct-size')
      for (const [, set] of cols) {
        const n = fn(set)
        add(tr, 'td', n ? String(n) : '—', n ? '' : 'ct-empty')
      }
    }
    const parts = data.types.filter((t) => total(rows, t.id) > 0)
    for (const t of parts.filter((t) => ['large', 'small'].includes(t.id)))
      row(t.name, t.size, (s) => total(s, t.id))
    if (count) row('Всего карт', '', cards)
    for (const t of parts.filter((t) => !['large', 'small'].includes(t.id)))
      row(t.name, t.size, (s) => total(s, t.id))
    note.textContent =
      'Рабочий состав одной коробки. Памятки состава не учтены.' + (!id ? ' Общие компоненты посчитаны один раз. Включены 12 пробных крышек и 10 мест под таблички.' : '')
    if (id) { for(const s of rows) if(s.note) add(note,'div',s.note) }
    if (grouped)
      groups.forEach((title, i) =>
        add(note, 'div', title + ' — ' + cols[i + 1][1].map((s) => s.name).join(', ') + '.'),
      )
    scroll.scrollTo(0, 0)
    table.style.setProperty('--ct-left', '160px')
  }
  draw(false)
  const align = () => {
    const t = scroll.querySelector('table')
    if (t) t.style.setProperty('--ct-left', t.rows[0].cells[0].getBoundingClientRect().width + 'px')
  }
  if (!id) new ResizeObserver(align).observe(scroll)
  else box.addEventListener('toggle', align)
  return box
}
