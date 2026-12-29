import type { Card } from './model'
export function radioStats(cards: Card[], target: HTMLTableSectionElement) {
  const bonds = ['CR*', 'RO', 'CM', 'CH#', 'HO', 'HR#', 'CM*', 'MO']
  const sets = [
    bonds,
    ...['a', 'x', 'y', 'b', 'all'].map((k) =>
      cards
        .filter((c) => {
          const m = (c.id[0] === 'a') === (Number(c.id.slice(1)) % 2 === 1) ? 'x' : 'y'
          return k === 'all' || k === m || k === c.id[0]
        })
        .map((c) => c.signs),
    ),
  ]
  const rows = [
    ['Твари', 'C'],
    ['Люди', 'H'],
    ['Роботы', 'R'],
    ['Супермутанты', 'M'],
    ['Монстры', 'O'],
    ['★ Звезда', '*'],
    ['Щит', '#'],
    ['Тяжёлая пара', 'pair'],
    ['Без активаций', 'none'],
    ['Хотя бы одна тяжёлая пара за 3 открытия', 'three'],
    ['Знак противника дважды подряд', 'repeat'],
  ]
  for (const [name, key] of rows) {
    const tr = target.insertRow()
    const th = document.createElement('th')
    th.scope = 'row'
    th.textContent = name
    tr.append(th)
    for (const s of sets) {
      const n = s.length
      const k = s.filter((v) =>
        key === 'pair' || key === 'three'
          ? v.replace(/[^ROM]/g, '').length >= 2
          : key === 'none'
            ? !v
            : v.includes(key === 'repeat' ? '*' : key),
      ).length
      const p =
        key === 'three'
          ? 1 - ((n - k) * (n - k - 1) * (n - k - 2)) / (n * (n - 1) * (n - 2))
          : key === 'repeat'
            ? (k * (k - 1)) / (n * (n - 1))
            : k / n
      const cell = tr.insertCell()
      cell.textContent = p.toLocaleString('ru-RU', { style: 'percent', maximumFractionDigits: 2 })
      if (!['three', 'repeat'].includes(key)) {
        const small = document.createElement('small')
        small.textContent = k + ' из ' + n
        cell.append(small)
      }
    }
  }
}
