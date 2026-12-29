// Only the first paint uses the full-screen placeholder. Never hide menu or
// navigation when waiting for a deck, image, comment or the graph layout.
let serial = 0
const root = document.documentElement
function finish() {
  root.classList.remove('is-loading', 'switching')
  document.body.setAttribute('aria-busy', 'false')
}
async function run<T>(render: () => T | Promise<T>) {
  const id = ++serial
  const timer = setTimeout(() => {
    if (id === serial) root.classList.add('switching')
  }, 120)
  document.body.setAttribute('aria-busy', 'true')
  try {
    return await render()
  } finally {
    clearTimeout(timer)
    if (id === serial) finish()
  }
}
export const galleryLoading = { run, finish }
