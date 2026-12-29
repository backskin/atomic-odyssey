import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LatestRoute, ResourceCache } from '../src/cache.ts'
import { filterCards } from '../src/search.ts'
test('Concurrent readers share one load. Failure permits retry.', async () => {
  const cache = new ResourceCache<number>()
  let calls = 0
  const load = async () => ++calls
  assert.deepEqual(await Promise.all([cache.get('one', load), cache.get('one', load)]), [1, 1])
  await assert.rejects(
    cache.get('two', async () => {
      throw Error('offline')
    }),
  )
  assert.equal(await cache.get('two', load), 2)
  assert.equal(await cache.get('one', load), 1)
})
test('Late navigation cannot override a newer visit to the same URL', () => {
  const gate = new LatestRoute(),
    a = gate.start(),
    b = gate.start(),
    c = gate.start()
  assert.deepEqual([a(), b(), c()], [false, false, true])
})
test('Exact card code outranks a mention; filtering preserves original order', () => {
  const cards = ['NV01', 'NV06', 'NV07'].map((id) => ({
    id,
    title: 'Карта',
    cat: 'quests',
    faces: [],
    text: id === 'NV01' ? 'См. NV06' : '',
  }))
  const find = (text: string) =>
    filterCards(cards, text, '', 'cards')
      .get('quests')
      ?.map((c) => c.id)
  assert.deepEqual(find('nv06'), ['NV06', 'NV01'])
  assert.deepEqual(find(''), ['NV01', 'NV06', 'NV07'])
})

import { readFileSync as readGalleryFile } from 'node:fs'
test('NV27 controls the robot directly and keeps both paths', () => {
  const d = JSON.parse(readGalleryFile(new URL('../mojave.json', import.meta.url), 'utf8'))
  assert.ok(!d.cards.some((c: { id: string }) => c.id === 'NV-PULT'))
  assert.deepEqual(d.relations.filter(([a]: string[]) => a === 'NV27').map(([, b]: string[]) => b).sort(), ['NV36', 'NV41'])
})
