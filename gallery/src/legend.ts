import './enemy-legend.js'
import css from './legend.css'
import type { Card } from './model'

interface Entry {
  icon: string
  title: string
  text: string
  kind: string
}
declare global {
  interface Window {
    EnemyLegend?: { get: (key: string) => Entry[] | undefined }
  }
}
const style = document.createElement('style')
style.textContent = css
document.head.append(style)

let expanded = true

/** The reverse carries only the enemy type. Never expose the hidden profile there. */
export function attachLegend(host: HTMLElement, card: Card, side: number) {
  if (card.cat !== 'enemies') return
  const all = window.EnemyLegend?.get?.(card.id)
  const entries = side === 0 ? all : all?.filter((e) => e.kind === 'type')
  if (!entries?.length) return
  const panel = document.createElement('details')
  panel.className = 'enemyLegend'
  panel.open = expanded
  panel.ontoggle = () => {
    if (panel.isConnected) expanded = panel.open
  }
  const summary = document.createElement('summary')
  summary.textContent = 'Значки на жетоне'
  const list = document.createElement('dl')
  for (const { icon, title, text, kind } of entries) {
    const row = document.createElement('div')
    row.dataset.kind = kind
    const heading = document.createElement('dt')
    const image = document.createElement('img')
    image.src = icon
    image.alt = ''
    heading.append(image, title)
    const description = document.createElement('dd')
    description.textContent = text
    row.append(heading, description)
    list.append(row)
  }
  panel.append(summary, list)
  host.prepend(panel)
  host.scrollTop = 0
}
