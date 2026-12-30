import { composition } from './contents'
import contents from './contents.json'
import { $, resetPage, mobile, fold } from './app'
export function galleryHome() {
  const main = document.querySelector('main'),
    nav = document.querySelector('#sidebar nav')
  let panel = document.getElementById('landing')
  if (!panel) {
    nav.insertAdjacentHTML(
      'afterbegin',
      '<a id="startLink" href="#start"><svg viewBox="0 0 24 24"><path d="M3 11 12 3 21 11V21H15V14H9V21H3Z"/></svg>Главная</a>',
    )
    const rulesLink = document.createElement('a')
    rulesLink.href = 'rules/index.html'
    rulesLink.title = 'Книга правил'
    rulesLink.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg><span>Книга правил</span>'
    nav.querySelector('#startLink').after(rulesLink)
    panel = document.createElement('main')
    panel.id = 'landing'
    panel.hidden = true
    main.after(panel)
    const css = document.createElement('style')
    css.textContent = `
  #landing[hidden]{display:none!important}
  #sidebar nav a{font-size:15px}
  #sidebar footer{margin-top:16px}
  body.fold #fold img{display:none}
  body.fold #fold::before{content:"";display:block;width:24px;height:2px;margin:auto;background:var(--sand);box-shadow:0 7px var(--sand),0 -7px var(--sand)}
  #startLink{margin-top:12px}
  #landing{display:block;overflow:auto;background:radial-gradient(ellipse at 82% 0,#223f3b,transparent 58%),var(--bg);padding:clamp(24px,4vw,70px)}
  #landing>div{max-width:1180px;margin:auto}
  #landing .galleryGuides{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,248px),1fr));gap:10px}
  #landing h1{font:clamp(38px,5vw,68px)/1 cond;margin:9px 0 24px;color:var(--sand)}
  #landing small,#landing h2{color:var(--green);font:13px demi;letter-spacing:2px;text-transform:uppercase;margin:26px 0 10px}
  #landing section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,248px),1fr));gap:10px}
  #landing a{display:flex;align-items:center;gap:14px;padding:14px;background:#1d3031;border:1px solid #405857;border-radius:8px;min-height:74px;font:22px cond}
  #landing a:hover,#landing a:focus-visible{background:#294340;border-color:var(--green)}
  #landing a::after{content:'›';margin-left:auto;color:var(--green);font-size:26px}
  #landing img,#landing svg{width:38px;height:38px;object-fit:contain;flex:none;color:var(--sand)}
  #landing img{filter:brightness(0) invert(89%)}
  #landing b{font:14px demi;color:var(--sand)}
  #landing section:first-of-type a{min-height:98px;background:linear-gradient(115deg,#27433f,#192c2c)}
  #landing section:first-of-type a:hover{border-color:var(--sand)}
  #landing section:first-of-type img{width:54px;height:54px}
  @media(min-width:1000px){#landing section:first-of-type{grid-template-columns:repeat(3,minmax(0,1fr))}}
  @media(max-width:960px){#landing{padding:64px 16px 30px}#landing section:first-of-type a{min-height:74px}}
  `
    document.head.append(css)
    panel.innerHTML = '<div><small>Fallout · Галерея</small><h1>Атомная Одиссея</h1></div>'
    const historyLink = document.createElement('a')
    historyLink.href = '#comments'
    historyLink.textContent = 'История комментариев'
    historyLink.className = 'historyLink'
    const guides = document.createElement('div')
    guides.className = 'galleryGuides'
    guides.append(rulesLink.cloneNode(true), historyLink)
    panel.firstElementChild.append(guides)
    for (const [title, selector] of [
      ['Сценарии', '#nvHome,#home,#moreScenarios a'],
      ['Модули', '#radioHome,#moreModules a:not([data-base])'],
      ['Наборы к базовой игре', '#moreModules a[data-base]'],
      ['По типу компонентов', '#catalogLinks a:not([href="#radio"])'],
    ]) {
      const section = document.createElement('section'),
        heading = document.createElement('h2')
      heading.textContent = title
      for (const link of nav.querySelectorAll(selector)) {
        const card = link.cloneNode(true) as HTMLAnchorElement
        card.removeAttribute('id')
        card.removeAttribute('aria-current')
        section.append(card)
      }
      panel.firstElementChild.append(heading, section)
    }
    panel.firstElementChild.append(composition(contents))
  }
  const active = !location.hash || location.hash === '#start'
  main.hidden = active
  panel.hidden = !active
  if (active) {
    if (mobile.matches) fold(true)
    resetPage()
    panel.scrollTop = 0
    nav.querySelectorAll('[aria-current]').forEach((a) => a.removeAttribute('aria-current'))
    $('startLink').setAttribute('aria-current', 'page')
    $('types').hidden = ($('types').previousElementSibling as HTMLElement).hidden = true
  }
  return active
}
