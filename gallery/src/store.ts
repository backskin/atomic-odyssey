import type { Card, Deck } from './model'
import type { Route } from './router'
import { ResourceCache } from './cache.ts'
import entries from '../ready.json'
import contents from './contents.json'
export const registry = entries
  .filter((e) => e.m !== 18)
  .map((e) => (e.m === 7 ? { ...e, title: contents.sections.find((s) => s.id === 'set7').name } : e))
export const scenarioIds = new Set([0, 1, 2, 3, 4, 5])
const metadata = new Map(registry.map((row) => [row.m, row]))
declare const VERSIONS: Record<string, string>
const versions = VERSIONS
declare const TYPE_DECKS: Record<string, number[]>
const typeDecks = TYPE_DECKS
const blobs = new ResourceCache<unknown>()
function resource<T>(file: string, script = false): Promise<T> {
  const version = versions[file]
  if (!version) throw Error('Unknown resource: ' + file)
  return blobs.get(file, async () => {
    const response = await fetch(file + '?v=' + version, { signal: AbortSignal.timeout(25000) })
    if (!response.ok) throw Error(file + ': ' + response.status)
    if (!script) return response.json()
    // Data-only assignments also consumed by the standalone radio and postcard sites.
    const text = await response.text()
    return JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1))
  }) as Promise<T>
}
const decks = new ResourceCache<Deck>()
const aids = async () => (await resource<Card[]>('aids.json')).filter((c) => !scenarioIds.has(c.m))
async function deck(m: number) {
  return decks.get(String(m), async () => {
    if (m === 20) {
      const [cards, refs] = await Promise.all([resource<Card[]>('../radio/cards.js', true), aids()])
      return {
        m,
        cards: cards
          .map<Card>((c) => ({
            ...c,
            m,
            cat: 'radio',
            title: c.code + ' · ' + c.name,
            label: c.note,
            text: c.body,
            faces: [c.id, c.id[0] + '-back'],
          }))
          .concat(refs.filter((c) => c.m === m)),
        relations: [],
        title: 'Радио Пустоши',
      } as Deck
    }
    const file = m === 0 ? 'mojave' : m === 2 ? 'hollywood' : 'set' + m
    const [raw, refs] = await Promise.all([resource<Deck>(file + '.json'), scenarioIds.has(m) ? [] : aids()])
    if (!raw.cards?.length) throw Error('Empty deck ' + file)
    const cards = raw.cards.filter((c) => !c.aid).map<Card>((c) => ({ ...c, m }))
    cards.push(...refs.filter((c) => c.m === m))
    return {
      ...metadata.get(m),
      m,
      cards,
      relations: raw.relations || [],
      memo: scenarioIds.has(m) ? '' : raw.memo || '',
    }
  })
}
const allIds = [0, 2, ...registry.map((e) => e.m)]
export async function resources(r: Route) {
  const history = r.raw === 'comments',
    catalog = r.raw.startsWith('all-')
  const combined = history || r.raw === 'all-sheets' || r.raw === 'all-postcards'
  const includePublic = combined || r.routeKey === 'steel' || r.m === 22
  const type = r.raw === 'all-guides' ? 'references' : r.raw.slice(4)
  const category =
    catalog && !combined && !['all-stands', 'all-hexes', 'all-references'].includes(r.raw) ? r.raw : null
  const ids = history
    ? [...allIds, 20]
    : combined
      ? [...scenarioIds]
      : r.raw === 'all-references'
        ? [6, 7, 8, 11, 19, 20]
        : catalog
          ? typeDecks[type] || []
          : r.raw.startsWith('radio')
            ? [20]
            : [allIds.includes(r.m) ? r.m : 2]
  const [loaded, edges, publicSet, refs] = await Promise.all([
    Promise.all(ids.map(deck)),
    r.key === 'quest' ? resource<Record<number, [string, string, string?][]>>('quest-links.json') : undefined,
    includePublic ? resource<Card[]>('collection.js', true) : undefined,
    r.raw === 'all-references' ? aids() : undefined,
  ])
  return { loaded, edges, publicSet, refs, combined, category }
}
