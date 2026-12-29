export interface Card {
  id: string
  cat: string
  title: string
  faces: string[]
  m?: number
  label?: string
  text?: string
  group?: string
  keyBeforeG2?: string
  revision?: string
  faceLabels?: string[]
  backRev?: string
  variant?: string
  previews?: string[]
  thumbs?: string[]
  kitId?: string
  tracks?: string[]
  starter?: string
  mediaSet?: number
  backSet?: number
  aid?: boolean
  task?: string
  code?: string
  signs?: string
  body?: string
  note?: string
  name?: string
  notice?: string
  sourceName?: string
}
export interface Deck {
  cards: Card[]
  relations: [string, string, string?][]
  m?: number
  title?: string
  memo?: string
  module?: boolean
}
declare global {
  interface Window {
    publicSet: Card[]
    extraMediaBase?: string
  }
}

export const sections: Record<string, string> = {
  sheets: 'Листы сценария',
  postcards: 'Открытки',
  quests: 'Задания',
  encounters: 'Встречи',
  items: 'Снаряжение',
  perks: 'Преимущества',
  enemies: 'Враги',
  hexes: 'Гексы',
  references: 'Памятки',
  special: 'Жетоны S.P.E.C.I.A.L.',
  people: 'Листы выживших',
  kits: 'Снаряжение выживших',
  stands: 'Стенды',
  tokens: 'Жетоны',
  backs: 'Рубашки',
  errata: 'Эррата',
  branches: 'Побочные задания',
}
