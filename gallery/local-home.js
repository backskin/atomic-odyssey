function galleryHome(){
 const main=document.querySelector('main'),nav=document.querySelector('#sidebar nav');
 let panel=document.getElementById('landing');
 if(!panel){
  nav.insertAdjacentHTML('afterbegin','<a id="startLink" href="#start"><svg viewBox="0 0 24 24"><path d="M3 11 12 3 21 11V21H15V14H9V21H3Z"/></svg>Главная</a>');
  panel=document.createElement('main');panel.id='landing';panel.hidden=true;main.after(panel);
  const css=document.createElement('style');
  css.textContent=`
  #startLink{margin-top:12px}
  #landing{display:block;overflow:auto;background:radial-gradient(ellipse at 82% 0,#223f3b,transparent 58%),var(--bg);padding:clamp(24px,4vw,70px)}
  #landing>div{max-width:1180px;margin:auto}
  #landing h1{font:clamp(38px,5vw,68px)/1 cond;margin:9px 0 24px;color:var(--sand)}
  #landing small,#landing h2{color:var(--green);font:13px demi;letter-spacing:2px;text-transform:uppercase;margin:26px 0 10px}
  #landing section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:10px}
  #landing a{display:flex;align-items:center;gap:14px;padding:14px;background:#1d3031;border:1px solid #405857;border-radius:8px;min-height:74px;font:22px cond}
  #landing a:hover,#landing a:focus-visible{background:#294340;border-color:var(--green)}
  #landing a::after{content:'›';margin-left:auto;color:var(--green);font-size:26px}
  #landing img,#landing svg{width:38px;height:38px;object-fit:contain;flex:none;color:var(--sand)}
  #landing img{filter:brightness(0) invert(89%)}
  #landing b{font:14px demi;color:var(--sand)}
  #landing section:first-of-type a{min-height:98px;background:linear-gradient(115deg,#27433f,#192c2c)}
  #landing section:first-of-type a:hover{border-color:var(--sand)}
  #landing section:first-of-type img{width:54px;height:54px}
  @media(max-width:700px){#landing{padding:64px 16px 30px}#landing section:first-of-type a{min-height:74px}}
  `;
  document.head.append(css);
  panel.innerHTML='<div><small>Fallout · Галерея</small><h1>Атомная Одиссея</h1></div>';
  for(const [title,selector] of [['Сценарии','#nvHome,#home,#moreScenarios a'],['Модули','#radioHome,#moreModules a'],['Все сценарии','a[href="#all-postcards"],a[href="#all-sheets"],a[href="#all-stands"]']]){
   const section=document.createElement('section'),heading=document.createElement('h2');
   heading.textContent=title;
   for(const link of nav.querySelectorAll(selector)){
    const card=link.cloneNode(true);card.removeAttribute('id');card.removeAttribute('aria-current');section.append(card);
   }
   panel.firstChild.append(heading,section);
  }
 }
 const active=!location.hash||location.hash==='#start';
 main.hidden=active;panel.hidden=!active;
 if(active){
  viewer.close();reader.reset();group='';shown=[];panel.scrollTop=0;
  nav.querySelectorAll('[aria-current]').forEach(a=>a.removeAttribute('aria-current'));
  $('startLink').setAttribute('aria-current','page');
  $('types').hidden=$('types').previousElementSibling.hidden=true;
 }
 return active;
}
