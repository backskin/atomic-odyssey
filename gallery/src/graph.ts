// Both Hollywood routes display the same interactive passage.
export function renderGraph(host: HTMLElement, _openCard?: (id: string) => void) {
  if (host.querySelector('iframe[data-passage]')) return
  const link = document.createElement('a')
  link.href = 'hollywood-passage/#H01'
  link.textContent = 'Открыть на весь экран'
  const frame = document.createElement('iframe')
  frame.dataset.passage = ''
  frame.title = 'Голливудская пустошь · путь от Филли'
  frame.style.cssText = 'position:static;display:block;width:100%;height:85vh;border:0'
  frame.src = link.href
  host.replaceChildren(link, frame)
}
