export type Cut = [
  left: number,
  top: number,
  width: number,
  height: number,
  imageWidth: number,
  imageHeight: number,
]
export type Format = [width: number, height: number, bleedWidth: number, bleedHeight: number, radius?: number]
export function questFaceCut(W: number, H: number, cat: string, format?: Format): Cut | null {
  const story = cat === 'quests' || cat === 'encounters',
    small = ['items', 'people', 'kits'].includes(cat)
  // These derivatives retain the bleed of the registered full image.
  if (small && W === 2096 && H === 3000) format = [2666, 4096, 3316, 4746]
  if (small && W === 1194 && H === 1752) return [77, 77, 1040, 1598, W, H]
  if (small && W === 1152 && H === 1728) return [56, 65, 1040, 1598, W, H]
  if (story && W === 893 && H === 1346) return [42, 42, 808, 1261, W, H]
  if (story && W === 808 && H === 1261) return null
  if (story && W === 1488 && H === 2244) return [71, 71, 1346, 2102, W, H]
  if (small && W === 740 && H === 1087) return [47, 47, 646, 992, W, H]
  if (small && W === 1110 && H === 1630) return [71, 71, 968, 1488, W, H]
  if (small && W === 3316 && H === 4746) return [325, 325, 2666, 4096, W, H]
  if (!format) return null
  const [tw, th, bw, bh] = format
  const w = Math.round((W * tw) / bw),
    h = Math.round((H * th) / bh)
  return [Math.floor((W - w) / 2), Math.floor((H - h) / 2), w, h, W, H]
}
export const questVariant = (id: string): string | undefined =>
  ({ 'NV21-v': 'NV21 🛡', 'NV21-c': 'NV21 ★', 'NV21-g': 'NV21 🤖' })[id]
export const questModalTitle = (el: HTMLElement, id: string) => {
  const text = questVariant(id)
  if (!text) return
  const [before, after] = el.textContent.split(text)
  if (after === undefined) return
  const code = document.createElement('span')
  code.textContent = text
  code.style.fontFamily = 'QuestSigns,' + getComputedStyle(el).fontFamily
  el.replaceChildren(before, code, after)
}
const signs = document.createElement('style')
signs.textContent =
  "@font-face{font-family:QuestSigns;src:url(data:font/woff2;base64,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) format('woff2');unicode-range:U+1F6E1,U+2605,U+1F916;font-weight:100 900;font-display:swap}"
document.head.append(signs)
