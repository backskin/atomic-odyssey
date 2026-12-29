import type { Card } from './model.ts'
import { sections } from './model.ts'
const normalize = (text: string) => text.toLowerCase().replaceAll('ё', 'е').replaceAll('–', '-')
const terms = new WeakMap<Card, string>()
function matches(c: Card, query: string) {
  if (!query) return true
  if (!terms.has(c))
    terms.set(c, normalize([c.id, c.title, c.group, c.label, c.text, sections[c.cat]].join(' ')))
  return terms.get(c).includes(query)
}
export function filterCards(
  cards: Card[],
  input: string,
  subset: string,
  group: string,
  source?: (c: Card) => string,
) {
  const query = normalize(input.trim()).replace(/^н(?=\d)/, 'h')
  const result = new Map<string, Card[]>()
  for (const c of cards) {
    if (subset && c.group !== subset) continue
    if (c.cat === 'radio') {
      const deck = group.split('-')[1]
      const mix = (c.id[0] === 'a') === (Number(c.id.slice(1)) % 2 === 1) ? 'x' : 'y'
      if (deck && deck !== mix && c.id[0] !== deck) continue
    }
    if (!matches(c, query) && !(source && normalize(source(c) || '').includes(query))) continue
    if (!result.has(c.cat)) result.set(c.cat, [])
    const bucket = result.get(c.cat)
    if (query && normalize(c.id) === query) bucket.unshift(c)
    else bucket.push(c)
  }
  return result
}
