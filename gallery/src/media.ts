import type { Card } from './model'
const mediaBase = (window.extraMediaBase || './').replace(/\/?$/, '/')
export function path(c: Card, side = 0, small = false) {
  const file = c.faces[side],
    variant = small ? '-small' : '',
    suffix = variant + '.webp'
  if (side === 1 && c.backSet) return mediaBase + 'set' + c.backSet + '/' + file + suffix
  if (c.tracks?.[side]) return c.tracks[side] + suffix + '?v=badge684'
  if (c.keyBeforeG2 && !side) return 'mojave-g2/' + file + '?v=' + c.revision
  if (c.backRev && side === 1) return 'mojave-g2/' + file + suffix + '?v=' + c.backRev
  const thumbs = c.previews || c.thumbs
  if (thumbs) return small ? thumbs[side] : file
  if (c.cat === 'radio') return '../radio/img/' + file + (small && !side ? '-sm' : '') + '.png?v=jack-cd1f6f'
  const dir =
    c.m === 0
      ? 'mojave/'
      : c.m === 2 || c.m == null
        ? 'hollywood/'
        : mediaBase + 'set' + (c.mediaSet ?? c.m) + '/'
  return dir + file + suffix
}
