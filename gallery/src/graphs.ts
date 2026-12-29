// Story cards and directed transitions from the local catalog. No network dependencies.
type StoryCard = { id: string; cat: string; title: string; label?: string; group?: string }
type Relation = [source: string, destination: string, condition?: string]
type StoryDeck = { m?: number; cards: StoryCard[]; relations: string[][] }
type Point = { x: number; y: number; b: HTMLButtonElement; c: StoryCard }

function el<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, title = '') {
  const b = document.createElement(tag)
  b.textContent = title
  parent.append(b)
  return b
}

function layers(part: Set<string>, edges: Relation[]): string[][] {
  const todo = new Set(part)
  const rows: string[][] = []
  const incoming = new Map<string, string[]>()
  for (const [source, target] of edges) {
    if (!incoming.has(target)) incoming.set(target, [])
    incoming.get(target).push(source)
  }
  while (todo.size) {
    let row = [...todo].filter((a) => !incoming.get(a)?.some((source) => todo.has(source)))
    // Keep the entry from outside a cycle first.
    if (!row.length)
      row = [edges.find(([u, v]) => !todo.has(u) && todo.has(v))?.[1] || todo.values().next().value]
    rows.push(row)
    for (const id of row) todo.delete(id)
  }
  return rows
}

let serial = 0
export function renderStoryGraph(container: HTMLElement, openCard: (id: string) => void, data: StoryDeck) {
  const m = Number(data.m),
    all = data.cards.filter((c) => m === 21 || ['quests', 'encounters'].includes(c.cat))
  const links: Relation[] = data.relations.map(([a, b, condition]) => [a, b, condition])
  const story = { 1: /^Z(0[1-9]|1[0-3])$/, 3: /^FT\d+$/, 4: /^D(0[1-9]|10)$/, 5: /^RM(?!10)\d+$/ }[m]
  const root = document.createElement('section')
  root.className = 'storyGraph'
  root.innerHTML = `<style>
.storyGraph{background:#0b2226;border:1px solid #33565a;border-radius:14px;padding:clamp(7px,1.3vw,20px);color:#e7eee8;font:14px/1.4 system-ui,sans-serif;min-width:0}
.storyGraph *{box-sizing:border-box}
.storyGraph .tools{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.storyGraph button,.storyGraph select{min-height:40px;padding:7px 12px;border:1px solid #40706f;border-radius:9px;color:#cce2df;background:#173337;cursor:pointer;font:inherit;width:auto;max-width:100%;letter-spacing:normal}
.storyGraph button[aria-pressed=true]{background:#ffcb73;color:#0b2226;border-color:#ffcb73}
.storyGraph p{margin:12px 0;color:#a6c5c4}
.storyGraph .pan{overflow:auto;max-height:68dvh;overscroll-behavior:contain;cursor:grab;scrollbar-color:#678883 #0a1e21;position:relative;background:radial-gradient(#294145 1px, transparent 1px) 0 0/19px 19px;border-radius:9px}
.storyGraph .pan:active{cursor:grabbing}
.storyGraph .world{position:relative;user-select:none;margin:auto}
.storyGraph svg{position:absolute;inset:0;pointer-events:none}
.storyGraph button.point{position:absolute;transform:translate(-50%,-50%);width:112px;height:54px;display:grid;align-content:center;justify-items:center;gap:3px;padding:0;background:#133e35;border-color:#7bccac;color:#adf2d0;font-size:12px;line-height:1.1}
.storyGraph button.encounters{border-radius:26px;background:#44361c;color:#ffdf8a;border-color:#edb954}
.storyGraph button.items{background:#293753;border-color:#90bced;color:#c2dfff}
.storyGraph .point b{font:bold 16px/1 system-ui}
.storyGraph .point.active,.storyGraph button:focus-visible{outline:3px solid white;outline-offset:3px}
.storyGraph .info{min-height:3em;padding-top:10px;color:#ffd687}
.storyGraph h4{margin:0;padding:14px 6px 4px;position:sticky;left:0;width:fit-content;color:#fff4d8;font:600 16px/1.3 system-ui}
</style><div class="tools"></div><p>Зелёный прямоугольник — задание, жёлтый овал — встреча.${m === 21 ? ' Голубым отмечены спутники и награды.' : ''} Нажмите на карту, чтобы открыть её. Схему можно перемещать мышью или пальцем.</p><div class="pan" tabindex="0" aria-label="Граф карт"></div><div class="info" aria-live="polite"></div>`
  container.replaceChildren(root)
  const pan = root.querySelector<HTMLElement>('.pan'),
    tools = root.querySelector('.tools'),
    info = root.querySelector('.info')
  const byId = new Map(all.map((c) => [c.id, c]))
  const full = el(tools, 'button', (story ? 'Весь сценарий' : 'Все карты') + ' · ' + all.length)
  const main = story && el(tools, 'button', 'Основной сюжет · ' + all.filter((x) => story.test(x.id)).length)
  const groups = m === 6 || m === 21 ? [...new Set(all.map((x) => x.group))] : []
  const filter = groups.length ? el(tools, 'select') : null
  if (filter) {
    filter.setAttribute('aria-label', m === 6 ? 'Приключение' : 'Спутник')
    el(filter, 'option', m === 6 ? 'Все приключения и встречи' : 'Все спутники').value = ''
    for (const g of groups) el(filter, 'option', g)
    filter.onchange = () => show(false, filter.value)
  }
  const home = el(tools, 'button', 'К началу')
  let drag: [number, number] | null = null
  pan.onpointerdown = (e) => {
    if (e.pointerType !== 'mouse' || e.button || (e.target as Element).closest('button')) return
    pan.setPointerCapture(e.pointerId)
    drag = [e.clientX + pan.scrollLeft, e.clientY + pan.scrollTop]
  }
  pan.onpointermove = (e) => {
    if (drag) pan.scrollTo(drag[0] - e.clientX, drag[1] - e.clientY)
  }
  pan.onlostpointercapture =
    pan.onpointerup =
    pan.onpointercancel =
      () => {
        drag = null
      }
  function show(onlyStory: boolean, group = '') {
    full.setAttribute('aria-pressed', String(!onlyStory && !group))
    if (main) main.setAttribute('aria-pressed', String(onlyStory))
    if (filter) filter.value = group
    pan.replaceChildren()
    info.textContent =
      m === 4 && !onlyStory
        ? 'D04 → D12 действует только с дополнительной веткой после любой выполненной цели D04.'
        : 'Наведите указатель на карту, чтобы увидеть связи.'
    for (const g of group ? [group] : groups.length ? groups : ['']) {
      const subset = all.filter((x) => (!onlyStory || story.test(x.id)) && (!g || x.group === g))
      if (g) el(pan, 'h4', g)
      const ids = new Set(subset.map((c) => c.id)),
        adj = new Map<string, string[]>([...ids].map((k) => [k, [] as string[]]))
      const edges = links.filter(([a, b]) => ids.has(a) && ids.has(b))
      for (const [a, b] of edges) {
        adj.get(a).push(b)
        adj.get(b).push(a)
      }
      const lone: string[] = [],
        components: Set<string>[] = []
      for (const id of ids) {
        const part = new Set([id])
        for (const a of part) {
          ids.delete(a)
          for (const b of adj.get(a)) part.add(b)
        }
        if (part.size === 1) lone.push(id)
        else components.push(part)
      }
      for (const part of components) {
        const sub = edges.filter(([a]) => part.has(a))
        board(layers(part, sub), sub)
      }
      if (lone.length) {
        if (components.length) el(pan, 'h4', 'Карты без переходов внутри группы')
        const rows = []
        while (lone.length) rows.push(lone.splice(0, 3))
        board(rows, [])
      }
    }
    goHome()
  }
  function goHome() {
    const first = pan.querySelector<HTMLElement>('.point')
    pan.scrollTo(first ? Math.max(0, first.offsetLeft - pan.clientWidth / 2) : 0, 0)
  }
  home.onclick = goHome
  function board(rows: string[][], edges: Relation[]) {
    const dx = 144,
      dy = 110,
      cols = Math.max(...rows.map((r) => r.length)),
      w = dx * cols,
      h = dy * rows.length
    const world = el(pan, 'div')
    world.className = 'world'
    world.style.width = w + 'px'
    world.style.height = h + 'px'
    const nodes = new Map<string, Point>(),
      paths: string[] = [],
      arrow = 'storyArrow' + ++serial
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', String(w))
    svg.setAttribute('height', String(h))
    world.append(svg)
    rows.forEach((row, j) =>
      row.forEach((k, i) => {
        const c = byId.get(k),
          x = (Math.floor((cols - row.length) / 2) + i + 0.5) * dx,
          y = (j + 0.5) * dy
        const b = el(world, 'button')
        b.className = 'point ' + c.cat
        b.dataset.id = k
        b.title = c.title
        b.setAttribute('aria-label', k === c.title ? k : k + ' · ' + c.title)
        b.style.left = x + 'px'
        b.style.top = y + 'px'
        if (c.cat === 'items') el(b, 'span', k.includes('уникальный актив') ? 'Уникальный актив' : k)
        else {
          el(b, 'b', k)
          const label =
            c.cat === 'quests'
              ? 'Задание'
              : ['Пустошь', 'Поселение', 'Лабиринт', 'Мотор-Сити'].includes(c.label)
                ? c.label
                : 'Встреча'
          b.append(document.createTextNode(label))
        }
        b.onclick = () => openCard(k)
        b.onmouseenter = b.onfocus = () => highlight(k)
        nodes.set(k, { x, y, b, c })
      }),
    )
    edges.forEach(([a, b], i) => {
      const { x, y } = nodes.get(a),
        { x: u, y: v } = nodes.get(b),
        dir = Math.sign(v - y)
      const from = y + dir * 29,
        to = v - dir * 36,
        gap = y + dir * (dy / 2 + ((i % 5) - 2) * 5)
      const lane = x + ((dir < 0 ? -1 : 1) * dx) / 2 + ((i % 3) - 1) * 4
      const mid = Math.abs(v - y) <= dy ? '' : ' H' + lane + ' V' + (v - (dir * dy) / 2)
      paths.push(
        '<path d="M' +
          x +
          ' ' +
          from +
          ' V' +
          gap +
          mid +
          ' H' +
          u +
          ' V' +
          to +
          '" stroke="#739d9e" stroke-width="1.8" fill="none" stroke-linejoin="round" marker-end="url(#' +
          arrow +
          ')"/>',
      )
    })
    svg.innerHTML =
      '<defs><marker id="' +
      arrow +
      '" viewBox="0 0 8 8" refX="7" refY="4" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4 0 8Z" fill="#b9d1c9"/></marker></defs>' +
      paths.join('')
    function highlight(k: string) {
      root.querySelector('.active')?.classList.remove('active')
      root.querySelectorAll('svg > path[stroke-width="3"]').forEach((p) => {
        p.setAttribute('stroke', '#739d9e')
        p.setAttribute('stroke-width', '1.8')
      })
      const { b, c } = nodes.get(k)
      b.classList.add('active')
      const incoming: string[] = [],
        outgoing: string[] = [],
        note: string[] = []
      edges.forEach(([a, z, msg], i) => {
        if (k !== a && k !== z) return
        if (k === a) outgoing.push(z)
        else incoming.push(a)
        const p = svg.children[i + 1]
        p.setAttribute('stroke', a === k ? '#ffcd70' : '#94f4d0')
        p.setAttribute('stroke-width', '3')
        if ((a === 'D04' && z === 'D12') || (a === 'V076' && z === 'V069')) note.push(msg)
      })
      info.textContent = [
        k === c.title ? k : k + ' · ' + c.title,
        incoming.length && 'Из ' + incoming.join(', '),
        outgoing.length && 'К ' + outgoing.join(', '),
        ...note,
      ]
        .filter(Boolean)
        .join('   ·   ')
    }
  }
  full.onclick = () => show(false)
  if (main) main.onclick = () => show(true)
  show(false)
}
