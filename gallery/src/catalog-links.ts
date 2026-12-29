import type { Card, Deck } from './model'
// Match both catalog views to the exact sides used by each scenario.
export function connectCatalog(
  rows: Card[],
  decks: Map<number, Deck>,
  image: (card: Card, side: number, small: boolean, m?: number) => string,
) {
  const sheets = {
    0: ['sheet69', 'sheet68', 'sheet70'],
    1: ['sheet127', 'sheet129'],
    2: ['sheet174', 'sheet177'],
    3: ['sheet271', 'sheet270', 'sheet272'],
    4: ['sheet424', 'sheet423', 'sheet421'],
    5: ['sheetRM-Лицо'],
  }
  for (const [module, ids] of Object.entries(sheets)) {
    const m = Number(module),
      deck = decks.get(m)
    if (!deck) continue
    const find = (id: string) => deck.cards.find((c) => c.id === id)
    const sides: { src: string; thumb: string; label?: string }[] = []
    for (const id of ids) {
      const card = find(id)
      if (!card || card.faces.length !== 2) throw Error('Нет пары сторон ' + id)
      for (let i = 0; i < 2; i++) {
        const src = image(card, i, false, m)
        if (!sides.some((s) => s.src === src))
          sides.push({ src, thumb: image(card, i, true, m), label: card.faceLabels?.[i] })
      }
    }
    const maps = rows.filter((c) => c.m === m && c.cat === 'sheets')
    if (maps.length !== sides.length) throw Error('Число сторон листов в наборе ' + m)
    for (const row of maps) {
      const side = sides[Number(row.id.split('-').pop())]
      row.faces = [side.src]
      row.thumbs = [side.thumb]
      if (side.label) row.title = side.label
    }
    for (const row of rows.filter((c) => c.m === m && c.cat === 'postcards')) {
      const quest = find(row.code)
      if (!quest) throw Error('Нет первого задания ' + row.code)
      row.task = image(quest, 0, false, m)
    }
  }
}
